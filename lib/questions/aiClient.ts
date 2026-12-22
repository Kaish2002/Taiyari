import { joinPages, type AiPages, type AiQuestion, type AiSuggestion } from './aiQuestions';

/** Browser side of the AI question reader. */

export interface AiScope {
  examId: string;
  stageId?: string | null;
  sectionId?: string | null;
}

const PAGES_PER_GROUP = 4;
// The host refuses uploads over 4.5 MB
const MAX_GROUP_BYTES = 4 * 1024 * 1024;
const PARALLEL = 3;

async function post(body: BodyInit, headers?: HeadersInit): Promise<any> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch('/api/admin/questions/ai', { method: 'POST', body, headers }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (res?.ok && data?.success) return data;
    const canRetry = !res || !data || data.canRetry === true;
    if (!canRetry || attempt === 3) throw new Error(data?.error || 'The AI service could not be reached.');
    await new Promise((resolve) => setTimeout(resolve, attempt * 4000));
  }
}

/** Runs the jobs a few at a time and keeps the results in order. Stops at the first failure. */
async function runAll<T, R>(jobs: T[], work: (job: T) => Promise<R>, onDone: (done: number) => void): Promise<R[]> {
  const results: R[] = new Array(jobs.length);
  let next = 0;
  let done = 0;
  let failed = false;
  const worker = async () => {
    while (next < jobs.length && !failed) {
      const index = next++;
      try {
        results[index] = await work(jobs[index]);
      } catch (err) {
        failed = true;
        throw err;
      }
      onDone(++done);
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, jobs.length) }, worker));
  return results;
}

/** Cuts a PDF into small groups of pages. Neighbouring groups share a page. */
export async function splitPdf(bytes: ArrayBuffer): Promise<Array<{ from: number; to: number; bytes: Uint8Array }>> {
  const { PDFDocument } = await import('pdf-lib');
  let source;
  try {
    source = await PDFDocument.load(bytes);
  } catch (err: any) {
    throw new Error(
      /encrypted/i.test(err?.message || '')
        ? 'This PDF is locked. Save a copy without a password and upload that.'
        : 'This PDF could not be opened. It may be damaged.'
    );
  }
  const total = source.getPageCount();
  const take = async (from: number, count: number) => {
    const part = await PDFDocument.create();
    const pages = await part.copyPages(source, Array.from({ length: count }, (_, i) => from + i));
    pages.forEach((page) => part.addPage(page));
    return part.save();
  };

  const groups: Array<{ from: number; to: number; bytes: Uint8Array }> = [];
  for (let from = 0; from < total; ) {
    let count = Math.min(PAGES_PER_GROUP, total - from);
    let part = await take(from, count);
    while (part.byteLength > MAX_GROUP_BYTES && count > 1) part = await take(from, --count);
    if (part.byteLength > MAX_GROUP_BYTES) {
      throw new Error(`Page ${from + 1} is too large (over 4 MB). Compress the PDF and upload it again.`);
    }
    groups.push({ from: from + 1, to: from + count, bytes: part });
    if (from + count >= total) break;
    from += Math.max(1, count - 1);
  }
  return groups;
}

export async function readPdfQuestions(
  file: File,
  scope: AiScope,
  onProgress: (message: string) => void
): Promise<AiQuestion[]> {
  onProgress('Opening the PDF...');
  const groups = await splitPdf(await file.arrayBuffer());
  const pageCount = groups[groups.length - 1]?.to || 0;
  onProgress(`AI is reading ${pageCount} pages...`);
  const pages = await runAll(
    groups,
    (group) => {
      const form = new FormData();
      form.append('file', new Blob([group.bytes as BlobPart], { type: 'application/pdf' }), 'pages.pdf');
      form.append('exam_id', scope.examId);
      if (scope.stageId) form.append('stage_id', scope.stageId);
      if (scope.sectionId) form.append('section_id', scope.sectionId);
      return post(form) as Promise<AiPages>;
    },
    (done) => onProgress(`AI is reading ${pageCount} pages: ${Math.round((done / groups.length) * 100)}% done`)
  );
  return joinPages(pages);
}

export async function suggestTopics(
  questions: Array<{ n: number; text: string; options: string[] }>,
  scope: AiScope,
  onProgress: (message: string) => void
): Promise<Map<number, AiSuggestion>> {
  const batches: (typeof questions)[] = [];
  for (let i = 0; i < questions.length; i += 25) batches.push(questions.slice(i, i + 25));
  onProgress(`AI is finding topics for ${questions.length} questions...`);
  const replies = await runAll(
    batches,
    (batch) =>
      post(
        JSON.stringify({ exam_id: scope.examId, stage_id: scope.stageId, section_id: scope.sectionId, questions: batch }),
        { 'Content-Type': 'application/json' }
      ),
    (done) => onProgress(`AI is finding topics: ${Math.min(done * 25, questions.length)} of ${questions.length} questions`)
  );
  return new Map(replies.flatMap((r) => (r.suggestions as AiSuggestion[]).map((s) => [s.n, s] as const)));
}
