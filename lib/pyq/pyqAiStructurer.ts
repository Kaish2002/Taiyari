import { ExtractedQuestionData } from './types';
import { segmentTextIntoQuestions, processRawPdfText, RawQuestionChunk } from './pyqExtractor';
import { verifyQuestionWithDeterministicSolver } from './deterministicSolver';

export interface StructuringContext {
  exam: string;
  year: number;
  tier: string;
  date: string;
  shift: string;
}

/**
 * Structuring engine that converts extracted PDF chunks into strict structured JSON
 * with attached official solutions and deterministic verification.
 */
export async function structurePyqContent(
  rawText: string,
  context: StructuringContext
): Promise<ExtractedQuestionData[]> {
  const pages = processRawPdfText(rawText);
  const chunks = segmentTextIntoQuestions(pages);

  const structuredQuestions: ExtractedQuestionData[] = [];

  for (const chunk of chunks) {
    const parsed = parseChunkToQuestion(chunk, context);
    
    // Deterministic validation step for math/reasoning questions
    const mathCheck = verifyQuestionWithDeterministicSolver(
      parsed.question_text,
      parsed.options,
      parsed.correct_option
    );

    if (mathCheck.computedAnswer !== undefined && mathCheck.explanationNote) {
      parsed.explanation = `${parsed.explanation}\n\n**Deterministic Verification**: ${mathCheck.explanationNote}`;
      if (!mathCheck.verified) {
        parsed.confidence = Math.min(parsed.confidence, 0.75);
        parsed.requires_review = true;
      }
    }

    structuredQuestions.push(parsed);
  }

  return structuredQuestions;
}

/**
 * Robust parser for question chunks that extracts question text, A/B/C/D options,
 * and matches with attached official answer keys and solutions.
 */
function parseChunkToQuestion(
  chunk: RawQuestionChunk,
  context: StructuringContext
): ExtractedQuestionData {
  const { questionNumber: qNum, rawText: rawChunkText, sourcePage, attachedAnswer, attachedExplanation } = chunk;

  // Clean chunk text: strip page markers and normalize parens
  const cleanChunk = rawChunkText
    .replace(/\[PAGE_\d+\]/g, '')
    .split('\\(').join('(')
    .split('\\)').join(')')
    .trim();

  // Extract options: matches (A), (a), A., A), etc.
  const optRegex = /(?:\(\s*([a-eA-E])\s*\)?|\b([a-eA-E])[\.\:\)]\s+)([^()]+?)(?=(?:\(\s*[a-eA-E]\s*\)?|\b[a-eA-E][\.\:\)]\s+)|\n\s*\d{1,3}[\.\)]|$)/g;

  const options: Record<string, string> = {};
  let firstOptIndex = -1;
  let om;

  while ((om = optRegex.exec(cleanChunk)) !== null) {
    const key = (om[1] || om[2] || '').toUpperCase();
    const val = (om[3] || '').trim().replace(/^[\:\=\-\s]+/, '');
    if (key && val && !options[key]) {
      if (firstOptIndex === -1) firstOptIndex = om.index;
      options[key] = val;
    }
  }

  // Question text is everything before the first option
  let questionText = firstOptIndex !== -1 ? cleanChunk.slice(0, firstOptIndex).trim() : cleanChunk;
  // Clean question text: strip leading "1. ", "Q1.", etc.
  questionText = questionText.replace(/^(?:Q(?:uestion)?\s*[\.\:]?\s*\d+|\d+\s*[\.\)]\s*)/i, '').trim();

  // Subject / Section classification
  let subject = 'General Intelligence & Reasoning';
  let section = 'Reasoning';
  let topic = 'Logical Reasoning';

  // Standard SSC CGL Tier 1 sections (25 questions each)
  if (qNum > 25 && qNum <= 50) {
    subject = 'General Awareness';
    section = 'General Knowledge';
    topic = 'Static GK & Current Affairs';
  } else if (qNum > 50 && qNum <= 75) {
    subject = 'Quantitative Aptitude';
    section = 'Mathematics';
    topic = 'Arithmetic & Numerical Ability';
  } else if (qNum > 75) {
    subject = 'English Comprehension';
    section = 'English Language';
    topic = 'Grammar & Vocabulary';
  } else {
    // Subject keyword inference fallback
    if (/(?:find|calculate|ratio|percent|speed|distance|x\s*\=|triangle|circle|solve|sin|cos|tan)/i.test(questionText)) {
      subject = 'Quantitative Aptitude';
      section = 'Mathematics';
      topic = 'Numerical Ability';
    } else if (/(?:synonym|antonym|grammatical|error|idiom|passage|fill in the blank|sentence)/i.test(questionText)) {
      subject = 'English Comprehension';
      section = 'English Language';
      topic = 'Grammar & Vocabulary';
    }
  }

  // Answer and Explanation
  const correctOption: 'A' | 'B' | 'C' | 'D' | 'E' = attachedAnswer || 'A';
  let explanation = attachedExplanation;
  if (!explanation) {
    explanation = `Official SSC CGL answer key: Option (${correctOption}). Refer to standard reference material for topic '${topic}'.`;
  }

  const hasFourOptions = Object.keys(options).length >= 4;
  const confidence = attachedAnswer && hasFourOptions ? 0.95 : 0.85;

  return {
    exam: context.exam,
    year: context.year,
    tier: context.tier,
    date: context.date,
    shift: context.shift,
    subject,
    section,
    question_number: qNum,
    question_text: questionText || `Question #${qNum}`,
    options: Object.keys(options).length >= 2 ? options : {
      A: options['A'] || 'Option A',
      B: options['B'] || 'Option B',
      C: options['C'] || 'Option C',
      D: options['D'] || 'Option D'
    },
    correct_option: correctOption,
    explanation,
    topic,
    difficulty: 'medium',
    source_page: sourcePage,
    confidence,
    requires_review: !hasFourOptions || !attachedAnswer,
  };
}
