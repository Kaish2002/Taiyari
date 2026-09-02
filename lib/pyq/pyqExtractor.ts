import zlib from 'zlib';
import { RawExtractedPage } from './types';

export interface ExtractedPdfDocument {
  totalPages: number;
  extractedCharacters: number;
  pages: RawExtractedPage[];
  isScanned: boolean;
}

/**
 * Extracts plain text from a raw PDF Buffer using native stream decompression
 * with page boundary preservation.
 */
export function extractTextFromPdfBuffer(pdfBuffer: Buffer): string {
  try {
    const pdfString = pdfBuffer.toString('binary');
    const pageTexts: string[] = [];

    // Find all stream ... endstream blocks in PDF
    const streamRegex = /stream[\r\n]+([\s\S]*?)[\r\n]+endstream/g;
    let match;
    let pageCount = 0;

    while ((match = streamRegex.exec(pdfString)) !== null) {
      let streamData = Buffer.from(match[1], 'binary');

      // Attempt to decompress FlateDecode stream
      try {
        const decompressed = zlib.inflateSync(streamData);
        streamData = decompressed;
      } catch {
        // Stream might not be zlib compressed, proceed with raw stream
      }

      const streamContent = streamData.toString('utf-8');

      // Check if this stream contains Text Operators (BT ... ET)
      if (streamContent.includes('BT') && streamContent.includes('ET')) {
        pageCount++;
        const extractedText = parsePdfTextOperators(streamContent);
        if (extractedText.trim().length > 0) {
          pageTexts.push(`--- Page ${pageCount} ---\n${extractedText}`);
        }
      }
    }

    if (pageTexts.length > 0) {
      return pageTexts.join('\n\n');
    }

    // Fallback: If no BT/ET streams were extracted
    const rawAsciiText = parsePdfTextOperators(pdfString);
    if (rawAsciiText.trim().length > 0) {
      return rawAsciiText;
    }
  } catch (err) {
    console.warn('PDF stream extraction error:', err);
  }

  // Fallback to UTF-8 string conversion
  return pdfBuffer.toString('utf-8');
}

/**
 * Parses PDF text instructions Tj, TJ, ', " inside text objects.
 * Properly unescapes backslash-escaped characters such as \( and \).
 */
function parsePdfTextOperators(content: string): string {
  const lines: string[] = [];
  
  // Extract text inside parentheses (text) Tj or [(text1) (text2)] TJ
  const tjRegex = /\(([^)]+)\)\s*Tj/g;
  const arrayTjRegex = /\[\s*((?:\([^)]+\)\s*)*)\]\s*TJ/g;

  let match;
  while ((match = tjRegex.exec(content)) !== null) {
    const textStr = unescapePdfString(match[1]);
    if (textStr) lines.push(textStr);
  }

  while ((match = arrayTjRegex.exec(content)) !== null) {
    const innerText = match[1];
    const innerMatches = innerText.match(/\(([^)]+)\)/g);
    if (innerMatches) {
      const combined = innerMatches.map((m) => unescapePdfString(m.slice(1, -1))).join('');
      if (combined) lines.push(combined);
    }
  }

  return lines.join('\n');
}

export function unescapePdfString(str: string): string {
  return str
    .replace(/\\([0-7]{3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)))
    .replace(/\\([()])/g, '$1') // unescape \( and \) to ( and )
    .replace(/\\r/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, ' ')
    .trim();
}

/**
 * Parses raw text extracted from a PDF document into page-indexed data.
 */
export function processRawPdfText(rawText: string): RawExtractedPage[] {
  if (!rawText) return [];

  // Split by page markers (e.g. "--- Page 1 ---" or "\f")
  const pageParts = rawText.split(/--- Page (\d+) ---/i);

  if (pageParts.length > 1) {
    const pages: RawExtractedPage[] = [];
    for (let i = 1; i < pageParts.length; i += 2) {
      const pNum = parseInt(pageParts[i], 10);
      const content = pageParts[i + 1]?.trim() || '';
      if (content.length > 0) {
        pages.push({
          pageNumber: pNum,
          text: content,
          lines: content.split('\n').map((l) => l.trim()).filter(Boolean),
        });
      }
    }
    if (pages.length > 0) return pages;
  }

  // Single page or unpaginated text fallback
  const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
  return [
    {
      pageNumber: 1,
      text: rawText.trim(),
      lines,
    },
  ];
}

export interface RawQuestionChunk {
  questionNumber: number;
  rawText: string;
  sourcePage: number;
  attachedAnswer?: 'A' | 'B' | 'C' | 'D' | 'E';
  attachedExplanation?: string;
}

/**
 * Advanced multi-pass segmenter that extracts questions, options, and matching solutions
 * from raw extracted exam PDF text.
 */
export function segmentTextIntoQuestions(pages: RawExtractedPage[]): RawQuestionChunk[] {
  if (pages.length === 0) return [];

  // Normalize escaped parentheses across pages for universal parsing
  const cleanPages = pages.map((p) => ({
    pageNumber: p.pageNumber,
    text: p.text.split('\\(').join('(').split('\\)').join(')'),
    lines: p.lines.map((l) => l.split('\\(').join('(').split('\\)').join(')')),
  }));

  // 1. Classify pages into Question pages vs Solution pages
  // Most competitive exam solved papers (e.g. SSC CGL) have questions in first half and solutions in second half
  const qPages: RawExtractedPage[] = [];
  const solPages: RawExtractedPage[] = [];

  // Find where solutions start
  let solutionSectionStarted = false;

  for (const page of cleanPages) {
    const isInstructionsPage = /INSTRUCTIONS/i.test(page.text) && /negative marking/i.test(page.text);
    if (isInstructionsPage) continue;

    const hasSolutionHeader = /(?:SOLUTIONS?|EXPLANATIONS?|ANSWER\s+KEYS?)/i.test(page.text) || 
      /(?:^|\s)\s*1\.\s*\(\s*[a-eA-E]\b/m.test(page.text);

    if (hasSolutionHeader && page.pageNumber > 5) {
      solutionSectionStarted = true;
    }

    if (solutionSectionStarted) {
      solPages.push(page);
    } else {
      qPages.push(page);
    }
  }

  // If no separate solution section was detected, use all pages as question pages
  const effectiveQPages = qPages.length > 0 ? qPages : cleanPages;

  // 2. Build solutions map from solution pages (if present)
  const fullSolText = solPages.map((p) => p.text).join('\n');
  const solutionsMap = new Map<number, { ans: 'A' | 'B' | 'C' | 'D' | 'E'; explanation: string }>();

  if (solPages.length > 0) {
    const solRegex = /(?:^|\s|\n)(\d{1,3})\s*[\.\)]\s*\(\s*([a-eA-E])\b/g;
    const solMatches: { num: number; ans: 'A' | 'B' | 'C' | 'D' | 'E'; start: number; rawStart: number }[] = [];
    let sm;
    while ((sm = solRegex.exec(fullSolText)) !== null) {
      solMatches.push({
        num: parseInt(sm[1], 10),
        ans: sm[2].toUpperCase() as any,
        start: sm.index + sm[0].length,
        rawStart: sm.index,
      });
    }

    for (let i = 0; i < solMatches.length; i++) {
      const curr = solMatches[i];
      const next = solMatches[i + 1];
      const expEnd = next ? next.rawStart : fullSolText.length;
      const rawExp = fullSolText.slice(curr.start, expEnd).trim().replace(/^[\:\=\-\s]+/, '');
      solutionsMap.set(curr.num, {
        ans: curr.ans,
        explanation: rawExp.length > 5 ? rawExp : 'Refer to official verified solution.',
      });
    }
  }

  // 3. Segment Question Chunks across question pages
  const fullQText = effectiveQPages.map((p) => `[PAGE_${p.pageNumber}]\n${p.text}`).join('\n');
  
  // Marker regex matches question numbers: e.g. " 1. ", "Q1.", " 12. "
  const qMarkerRegex = /(?:^|\s|\n)(?:Q(?:uestion)?\s*[\.\:]?\s*(\d{1,3})|(\d{1,3})\s*[\.\)]\s+(?=[A-Za-z\?\/\\"'`~$\%]))/g;
  let qm;
  const rawCandidates: { num: number; index: number; rawIndex: number }[] = [];
  while ((qm = qMarkerRegex.exec(fullQText)) !== null) {
    const num = parseInt(qm[1] || qm[2], 10);
    if (num >= 1 && num <= 100) {
      rawCandidates.push({
        num,
        index: qm.index + qm[0].length,
        rawIndex: qm.index,
      });
    }
  }

  // Deduplicate and filter sequence
  const candidates: { num: number; index: number; rawIndex: number }[] = [];
  const seenNums = new Set<number>();
  for (const cand of rawCandidates) {
    if (!seenNums.has(cand.num)) {
      candidates.push(cand);
      seenNums.add(cand.num);
    }
  }

  // Sort candidates by numerical order to handle multi-column layout out-of-order text streams
  candidates.sort((a, b) => a.num - b.num);

  const chunks: RawQuestionChunk[] = [];
  for (let i = 0; i < candidates.length; i++) {
    const curr = candidates[i];
    const next = candidates[i + 1];
    const chunkText = fullQText.slice(curr.index, next ? next.rawIndex : undefined).trim();

    // Determine source page
    const beforeText = fullQText.slice(0, curr.index);
    const pageMatch = [...beforeText.matchAll(/\[PAGE_(\d+)\]/g)].pop();
    const sourcePage = pageMatch ? parseInt(pageMatch[1], 10) : 1;

    const sol = solutionsMap.get(curr.num);

    chunks.push({
      questionNumber: curr.num,
      rawText: chunkText,
      sourcePage,
      attachedAnswer: sol?.ans,
      attachedExplanation: sol?.explanation,
    });
  }

  return chunks;
}
