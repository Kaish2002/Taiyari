import { PdfDocumentData } from '../types';

export interface PaperValidationIssue {
  type: 'error' | 'warning';
  message: string;
  field?: string;
  questionNumber?: number;
}

export interface PaperValidationResult {
  valid: boolean;
  canGeneratePdf: boolean;
  examName: string;
  tier?: string;
  shift?: string;
  expectedQuestions: number | null;
  actualQuestions: number;
  isCountMatched: boolean;
  errors: string[];
  warnings: string[];
  issues: PaperValidationIssue[];
}

/**
 * Validates a normalized PdfDocumentData prior to PDF rendering.
 * All validation rules and expected counts are derived from live database relationships.
 * If the database does not specify an expected count, it is reported explicitly without inventing one.
 */
export function validatePaperForPdf(
  data: PdfDocumentData,
  explicitExpectedCount?: number
): PaperValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const issues: PaperValidationIssue[] = [];

  const { meta, sections } = data;

  // 1. Validate Exam Metadata
  if (!meta.examName || meta.examName.trim() === '') {
    errors.push('Exam name is missing from paper metadata.');
    issues.push({ type: 'error', message: 'Exam name is missing.', field: 'meta.examName' });
  }

  // 2. Validate Sections & Questions
  if (!sections || sections.length === 0) {
    errors.push('Paper contains no sections.');
    issues.push({ type: 'error', message: 'Paper contains no sections.', field: 'sections' });
  }

  const allQuestions = (sections || []).flatMap((sec) => sec.questions || []);
  const actualCount = allQuestions.length;

  if (actualCount === 0) {
    errors.push('Paper contains 0 questions. Cannot generate an empty examination paper.');
    issues.push({ type: 'error', message: 'Paper contains 0 questions.', field: 'questions' });
  }

  // 3. Expected vs Actual Question Count Check (derived from live database exam_pattern)
  const dbExpected = explicitExpectedCount || meta.expectedQuestions;

  let isCountMatched = false;
  let expectedCount: number | null = null;

  if (typeof dbExpected === 'number' && dbExpected > 0) {
    expectedCount = dbExpected;
    isCountMatched = actualCount === expectedCount;

    if (actualCount > 0 && !isCountMatched) {
      const countWarning = `Question count mismatch: expected ${expectedCount} questions for ${meta.examName} ${meta.tier || ''} according to database exam pattern, but retrieved ${actualCount} questions.`;
      warnings.push(countWarning);
      issues.push({
        type: 'warning',
        message: countWarning,
        field: 'totalQuestions',
      });
    }
  } else {
    // Database has no exam_pattern or stage configuration specifying expected count
    expectedCount = null;
    isCountMatched = true; // Not mismatched against any configured rule
    const configNotice = `No expected question count configured in database for ${meta.examName} ${meta.tier || ''}. Retrieved ${actualCount} questions from database.`;
    warnings.push(configNotice);
    issues.push({
      type: 'warning',
      message: configNotice,
      field: 'totalQuestions',
    });
  }

  // 4. Validate Individual Questions
  const seenQuestionNumbers = new Set<number>();

  allQuestions.forEach((q, idx) => {
    const qNum = q.questionNumber || idx + 1;

    // Check for duplicate question numbers
    if (seenQuestionNumbers.has(qNum)) {
      warnings.push(`Duplicate question number Q.${qNum} detected.`);
      issues.push({
        type: 'warning',
        message: `Duplicate question number Q.${qNum}.`,
        questionNumber: qNum,
      });
    }
    seenQuestionNumbers.add(qNum);

    // Check question stem text
    if (!q.questionText || q.questionText.trim() === '') {
      errors.push(`Q.${qNum} has empty question text.`);
      issues.push({
        type: 'error',
        message: `Q.${qNum} has empty question text.`,
        questionNumber: qNum,
      });
    }

    // Check options
    if (!q.options || q.options.length < 2) {
      errors.push(`Q.${qNum} has fewer than 2 answer options.`);
      issues.push({
        type: 'error',
        message: `Q.${qNum} must have at least 2 options.`,
        questionNumber: qNum,
      });
    }

    // Check correct answer key
    if (!q.correctOption || q.correctOption.trim() === '') {
      warnings.push(`Q.${qNum} has no verified answer option specified.`);
      issues.push({
        type: 'warning',
        message: `Q.${qNum} has no verified answer option.`,
        questionNumber: qNum,
      });
    }
  });

  const valid = errors.length === 0;
  // Admin can proceed if there are no fatal structural errors (e.g. count warnings can still be printed if intended)
  const canGeneratePdf = valid && actualCount > 0;

  return {
    valid,
    canGeneratePdf,
    examName: meta.examName,
    tier: meta.tier,
    shift: meta.shift,
    expectedQuestions: expectedCount,
    actualQuestions: actualCount,
    isCountMatched,
    errors,
    warnings,
    issues,
  };
}
