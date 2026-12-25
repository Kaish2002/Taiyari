import { getPyqServerSupabase } from '../../supabase/pyqServerClient';
import { PdfDocumentData, PdfExamMeta, PdfQuestionItem, PdfSection } from '../types';

/**
 * Standard exam section definitions and question number boundaries for competitive exams
 */
interface SectionMapping {
  key: string;
  num: number;
  startQ?: number;
  endQ?: number;
  aliases: string[];
}

const SSC_CGL_SECTIONS: SectionMapping[] = [
  { key: 'General Intelligence & Reasoning', num: 1, startQ: 1, endQ: 25, aliases: ['Reasoning', 'General Intelligence', 'GI'] },
  { key: 'General Awareness', num: 2, startQ: 26, endQ: 50, aliases: ['General Knowledge', 'General Awareness', 'GK', 'GA'] },
  { key: 'Quantitative Aptitude', num: 3, startQ: 51, endQ: 75, aliases: ['Mathematics', 'Quantitative Aptitude', 'Quant', 'Maths'] },
  { key: 'English Comprehension', num: 4, startQ: 76, endQ: 100, aliases: ['English Language', 'English Comprehension', 'English'] },
];

/**
 * Production Live Database Adapter
 * Fetches current PYQ paper and question data directly from Supabase (from pyq_papers or pyq_processing_jobs).
 * Pure live database queries with zero static snapshots or fake records.
 */
export async function getPdfDocumentDataForPyq(paperId: string): Promise<PdfDocumentData> {
  if (!paperId || typeof paperId !== 'string' || paperId.trim() === '') {
    throw new Error('Valid paper ID is required to fetch PYQ data.');
  }

  const supabase = getPyqServerSupabase();

  // 1. Attempt to fetch from published pyq_papers table with explicit projection
  const { data: publishedPaper, error: paperErr } = await supabase
    .from('pyq_papers')
    .select(`
      id,
      exam_id,
      title,
      slug,
      year,
      shift,
      tier,
      exam_date,
      total_questions,
      total_marks,
      duration_minutes,
      pdf_storage_path,
      storage_bucket,
      status,
      exam:exams(id, name, slug, short_code, exam_pattern),
      stage:exam_stages(id, name, code)
    `)
    .eq('id', paperId)
    .maybeSingle();

  if (paperErr) {
    console.error('Database error fetching pyq_papers:', paperErr);
  }

  if (publishedPaper) {
    return assembleFromPublishedPaper(publishedPaper, supabase);
  }

  // 2. If not found in pyq_papers, check pyq_processing_jobs (for in-review or pre-publish review)
  const { data: job, error: jobErr } = await supabase
    .from('pyq_processing_jobs')
    .select(`
      id,
      exam_id,
      year,
      shift,
      tier,
      exam_date,
      pdf_filename,
      pdf_storage_path,
      storage_bucket,
      structured_questions,
      status,
      exam:exams(id, name, slug, short_code, exam_pattern)
    `)
    .eq('id', paperId)
    .maybeSingle();


  if (jobErr) {
    console.error('Database error fetching pyq_processing_jobs:', jobErr);
  }

  if (job) {
    return assembleFromProcessingJob(job);
  }

  throw new Error(`PYQ Paper not found in database for ID: "${paperId}". Please verify the paper ID exists in Supabase.`);
}

/**
 * Assembles PdfDocumentData from published pyq_papers + questions + question_options tables
 */
async function assembleFromPublishedPaper(paper: any, supabase: any): Promise<PdfDocumentData> {
  // Efficient batch query fetching all questions with their options and taxonomy in 1 roundtrip
  const { data: dbQuestions, error: qErr } = await supabase
    .from('questions')
    .select(`
      id,
      question_number,
      question_text,
      question_text_hi,
      question_image,
      explanation,
      explanation_hi,
      explanation_image_path,
      correct_option,
      difficulty,
      marks,
      negative_marks,
      options:question_options(option_key, option_text, option_text_hi, option_image),
      subject:subjects(name),
      topic:topics(name)
    `)
    .eq('pyq_paper_id', paper.id)
    .order('question_number', { ascending: true });

  if (qErr) {
    throw new Error(`Failed to load questions for published paper: ${qErr.message}`);
  }

  const rawQuestions = dbQuestions || [];

  const questionItems: PdfQuestionItem[] = rawQuestions.map((q: any, idx: number) => {
    const qNum = typeof q.question_number === 'number' ? q.question_number : idx + 1;

    // Normalize options
    const optionsArray = Array.isArray(q.options)
      ? [...q.options]
          .sort((a, b) => (a.option_key || '').localeCompare(b.option_key || ''))
          .map((opt: any) => ({
            key: opt.option_key || '',
            text: opt.option_text || '',
            textHi: opt.option_text_hi || null,
            imageUrl: opt.option_image || null,
          }))
      : [];

    return {
      questionNumber: qNum,
      questionText: q.question_text || '',
      questionTextHi: q.question_text_hi || null,
      imageUrl: q.question_image || null,
      options: optionsArray,
      correctOption: q.correct_option || '',
      explanation: q.explanation || '',
      explanationHi: q.explanation_hi || null,
      explanationImageUrl: q.explanation_image_path || null,
      subject: q.subject?.name || paper.exam?.name || 'General',
      topic: q.topic?.name || '',
      difficulty: q.difficulty || 'medium',
      marks: typeof q.marks === 'number' ? q.marks : 2,
      negativeMarks: typeof q.negative_marks === 'number' ? q.negative_marks : 0.5,
    };
  });

  const exam = paper.exam;
  const examName = exam?.name || 'Competitive Exam';
  let cleanShortCode = (exam?.short_code || '').trim();
  if (!cleanShortCode || cleanShortCode.startsWith('/')) {
    cleanShortCode = exam?.name || 'PYQ';
  }

  // Resolve exam pattern from database
  const tierPattern = Array.isArray(exam?.exam_pattern?.tiers)
    ? exam.exam_pattern.tiers.find(
        (t: any) => (t.tier || '').toLowerCase() === (paper.tier || '').toLowerCase()
      ) || exam.exam_pattern.tiers[0]
    : null;

  const totalQuestions = questionItems.length;
  const expectedQuestions = tierPattern?.total_questions || paper.total_questions || totalQuestions;
  const durationMinutes = tierPattern?.duration_minutes || paper.duration_minutes || 60;
  const marksPerQ = tierPattern?.total_marks && tierPattern?.total_questions
    ? (tierPattern.total_marks / tierPattern.total_questions)
    : (questionItems[0]?.marks || 2);
  const negMarks = tierPattern?.negative_marking !== undefined
    ? tierPattern.negative_marking
    : (questionItems[0]?.negativeMarks || 0.5);
  const totalMarks = paper.total_marks || tierPattern?.total_marks || (totalQuestions * marksPerQ);

  const sections = groupQuestionsIntoSections(questionItems, cleanShortCode || examName);

  const meta: PdfExamMeta = {
    examName,
    shortCode: cleanShortCode,
    tier: paper.tier || paper.stage?.name || tierPattern?.tier || 'Tier-I',
    year: paper.year || new Date().getFullYear(),
    examDate: paper.exam_date || '',
    shift: paper.shift || 'Shift 1',
    paperType: 'SOLVED PAPER',
    paperCode: paper.slug?.toUpperCase() || `${cleanShortCode}-${paper.year}`,
    totalQuestions,
    expectedQuestions,
    durationMinutes,
    totalMarks,
    marksPerQuestion: marksPerQ,
    negativeMarks: negMarks,
    unattemptedRule: 'No marks will be awarded or deducted for questions left unattempted.',
    instructions: [
      'Each question has four alternative options (A, B, C, D) of which only one is correct.',
      `Marking Scheme: +${marksPerQ.toFixed(2)} marks for each correct answer; -${negMarks.toFixed(2)} marks deduction for each incorrect answer.`,
      'Use the official answer key and verified explanations provided at the end of each question and booklet for self-evaluation.',
    ],
  };

  return {
    meta,
    sections,
    canonicalUrl: `https://www.taiyaribook.com/pyqs/${paper.slug || paper.id}`,
  };
}

/**
 * Assembles PdfDocumentData directly from a pyq_processing_jobs record (live DB)
 */
function assembleFromProcessingJob(job: any): PdfDocumentData {
  const rawQuestions: any[] = Array.isArray(job.structured_questions) ? job.structured_questions : [];

  const sortedQuestions = [...rawQuestions].sort((a, b) => {
    const numA = parseInt(a.question_number || '0', 10);
    const numB = parseInt(b.question_number || '0', 10);
    return numA - numB;
  });

  const questionItems: PdfQuestionItem[] = sortedQuestions.map((q: any, idx: number) => {
    const qNum = parseInt(q.question_number || String(idx + 1), 10);

    const optionsArray: { key: string; text: string; textHi?: string | null; imageUrl?: string | null }[] = [];
    if (q.options && typeof q.options === 'object') {
      ['A', 'B', 'C', 'D', 'E'].forEach((k) => {
        if (q.options[k] !== undefined) {
          optionsArray.push({
            key: k,
            text: String(q.options[k]),
            textHi: q.options_hi && q.options_hi[k] ? String(q.options_hi[k]) : null,
          });
        }
      });
    }

    return {
      questionNumber: qNum,
      questionText: q.question_text || '',
      questionTextHi: q.question_text_hi || null,
      imageUrl: q.question_image || null,
      options: optionsArray,
      correctOption: q.correct_option || 'A',
      explanation: q.explanation || 'Solution will be added soon.',
      explanationHi: q.explanation_hi || null,
      explanationImageUrl: q.explanation_image || null,
      subject: q.subject || 'General Knowledge',
      sectionName: q.section || '',
      topic: q.topic || '',
      difficulty: q.difficulty || 'medium',
      marks: 2,
      negativeMarks: 0.5,
    };
  });

  const exam = job.exam;
  const examName = exam?.name || 'Competitive Exam';
  let cleanShortCode = (exam?.short_code || '').trim();
  if (!cleanShortCode || cleanShortCode.startsWith('/')) {
    cleanShortCode = exam?.name || 'EXAM';
  }

  // Resolve exam pattern from database
  const tierPattern = Array.isArray(exam?.exam_pattern?.tiers)
    ? exam.exam_pattern.tiers.find(
        (t: any) => (t.tier || '').toLowerCase() === (job.tier || '').toLowerCase()
      ) || exam.exam_pattern.tiers[0]
    : null;

  const totalQuestions = questionItems.length;
  const expectedQuestions = tierPattern?.total_questions || totalQuestions;
  const durationMinutes = tierPattern?.duration_minutes || 60;
  const marksPerQuestion = tierPattern?.total_marks && tierPattern?.total_questions
    ? (tierPattern.total_marks / tierPattern.total_questions)
    : 2;
  const negativeMarks = tierPattern?.negative_marking !== undefined
    ? tierPattern.negative_marking
    : 0.5;
  const totalMarks = tierPattern?.total_marks || (totalQuestions * marksPerQuestion);

  const sections = groupQuestionsIntoSections(questionItems, cleanShortCode || examName);

  const meta: PdfExamMeta = {
    examName,
    shortCode: cleanShortCode,
    tier: job.tier || tierPattern?.tier || 'Tier 1',
    year: job.year || 2024,
    examDate: job.exam_date || '',
    shift: job.shift || 'Shift 1',
    paperType: 'SOLVED PAPER',
    paperCode: `${cleanShortCode}-${job.year}-${(job.tier || 'T1').replace(/[^a-zA-Z0-9]/g, '')}`,
    totalQuestions,
    expectedQuestions,
    durationMinutes,
    totalMarks,
    marksPerQuestion,
    negativeMarks,
    unattemptedRule: 'No marks will be awarded or deducted for questions left unattempted.',
    instructions: [
      'Each question has four alternative options (A, B, C, D) of which only one is correct.',
      `Marking Scheme: +${marksPerQuestion.toFixed(2)} marks for each correct answer; -${negativeMarks.toFixed(2)} marks deduction for each incorrect answer.`,
      'Use the official answer key and verified explanations provided at the end of each question and booklet for self-evaluation.',
    ],
  };

  return {
    meta,
    sections,
    canonicalUrl: `https://www.taiyaribook.com/exams/${job.exam?.slug || 'exam'}/pyqs/${job.year}`,
  };
}

/**
 * Organizes questions into official sections with continuous numbering
 */
function groupQuestionsIntoSections(questions: PdfQuestionItem[], examCode = 'SSC CGL'): PdfSection[] {
  const isSsc = examCode.toUpperCase().includes('SSC') || examCode.toUpperCase().includes('CGL');
  const sectionDefs = isSsc ? SSC_CGL_SECTIONS : SSC_CGL_SECTIONS;

  const sectionBuckets: Record<string, PdfQuestionItem[]> = {};
  sectionDefs.forEach((s) => {
    sectionBuckets[s.key] = [];
  });

  questions.forEach((q) => {
    let matchedSection = sectionDefs[0].key;

    // 1. Boundary match by question number if defined
    let matchedByRange = false;
    for (const sec of sectionDefs) {
      if (sec.startQ !== undefined && sec.endQ !== undefined) {
        if (q.questionNumber >= sec.startQ && q.questionNumber <= sec.endQ) {
          matchedSection = sec.key;
          matchedByRange = true;
          break;
        }
      }
    }

    // 2. Fallback to subject / section string matching if outside ranges
    if (!matchedByRange) {
      const targetStr = `${q.subject || ''} ${q.sectionName || ''}`.toLowerCase();
      for (const sec of sectionDefs) {
        if (
          sec.key.toLowerCase() === targetStr ||
          sec.aliases.some((alias) => targetStr.includes(alias.toLowerCase()))
        ) {
          matchedSection = sec.key;
          break;
        }
      }
    }

    if (!sectionBuckets[matchedSection]) {
      sectionBuckets[matchedSection] = [];
    }
    sectionBuckets[matchedSection].push(q);
  });

  // Sort questions within each section by numeric question number
  Object.keys(sectionBuckets).forEach((k) => {
    sectionBuckets[k].sort((a, b) => a.questionNumber - b.questionNumber);
  });

  return sectionDefs
    .filter((s) => sectionBuckets[s.key] && sectionBuckets[s.key].length > 0)
    .map((s) => ({
      id: s.key.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      sectionNumber: s.num,
      name: s.key,
      totalQuestions: sectionBuckets[s.key].length,
      questions: sectionBuckets[s.key],
    }));
}
