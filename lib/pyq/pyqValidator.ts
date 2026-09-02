import katex from 'katex';
import { ExtractedQuestionData, PYQValidationReport, ValidationIssue } from './types';

/**
 * Validates KaTeX / LaTeX mathematical syntax inside question text and options.
 */
function validateLaTeX(text: string): boolean {
  if (!text) return true;
  const mathParts = text.match(/(\$\$[\s\S]+?\$\$|\$[^\$\n]+?\$)/g);
  if (!mathParts) return true;

  for (const part of mathParts) {
    const rawMath = part.startsWith('$$') ? part.slice(2, -2) : part.slice(1, -1);
    try {
      katex.renderToString(rawMath, { throwOnError: true });
    } catch {
      return false; // KaTeX syntax error
    }
  }
  return true;
}

/**
 * Checks for OCR corruption, garbled unicode, or invalid symbols.
 */
function isOcrCorrupted(text: string): boolean {
  if (!text) return false;
  // High density of replacement characters (\uFFFD) or unprintable control codes
  const garbledPattern = /[\uFFFD\u0000-\u0008\u000E-\u001F]/g;
  const matches = text.match(garbledPattern);
  if (matches && matches.length > 2) return true;

  // Words with excessive mixed special symbols like "q#$x%^"
  const weirdSymbols = text.match(/[\$\#\%\^\&\*]{3,}/g);
  if (weirdSymbols && weirdSymbols.length > 2) return true;

  return false;
}

/**
 * Validates array of ExtractedQuestionData against all rules specified in Architecture requirement 4.
 */
export function validatePyqQuestions(
  questions: ExtractedQuestionData[],
  expectedTotal?: number
): PYQValidationReport {
  const issues: ValidationIssue[] = [];
  const questionTextsSeen = new Map<string, number>();

  let reviewCount = 0;

  // Sort questions by question_number if available
  const sorted = [...questions].sort((a, b) => a.question_number - b.question_number);

  for (let i = 0; i < sorted.length; i++) {
    const q = sorted[i];
    const qNum = q.question_number || i + 1;

    // 1. Missing Question Number
    if (!q.question_number) {
      issues.push({
        questionNumber: qNum,
        severity: 'warning',
        code: 'MISSING_Q_NUM',
        message: `Question at index ${i + 1} lacks an explicit question number.`,
      });
    }

    // 2. Question Numbering Gaps
    if (i > 0) {
      const prevNum = sorted[i - 1].question_number;
      if (q.question_number && prevNum && q.question_number !== prevNum + 1) {
        issues.push({
          questionNumber: qNum,
          severity: 'warning',
          code: 'GAP_IN_NUMBERING',
          message: `Numbering jump detected: Question ${prevNum} is followed by Question ${q.question_number}.`,
        });
      }
    }

    // 3. Duplicate Questions
    const normalizedText = q.question_text.trim().toLowerCase().replace(/\s+/g, ' ');
    if (questionTextsSeen.has(normalizedText)) {
      const originalNum = questionTextsSeen.get(normalizedText)!;
      issues.push({
        questionNumber: qNum,
        severity: 'error',
        code: 'DUPLICATE_QUESTION',
        message: `Duplicate question content found! Matches Question #${originalNum}.`,
      });
    } else {
      questionTextsSeen.set(normalizedText, qNum);
    }

    // 4. Missing Options & Incorrect Option Count
    const optionsObj = q.options || {};
    const optionKeys = Object.keys(optionsObj).filter((k) => optionsObj[k] && optionsObj[k].trim() !== '');

    if (optionKeys.length === 0) {
      issues.push({
        questionNumber: qNum,
        severity: 'error',
        code: 'MISSING_OPTIONS',
        message: `Question #${qNum} has no options defined.`,
      });
    } else if (optionKeys.length < 4) {
      issues.push({
        questionNumber: qNum,
        severity: 'warning',
        code: 'INVALID_OPTION_COUNT',
        message: `Question #${qNum} has only ${optionKeys.length} options (expected 4 or 5).`,
      });
    }

    // 5. Missing Answer
    if (!q.correct_option || !['A', 'B', 'C', 'D', 'E'].includes(q.correct_option)) {
      issues.push({
        questionNumber: qNum,
        severity: 'error',
        code: 'MISSING_ANSWER',
        message: `Question #${qNum} is missing a valid correct answer key.`,
      });
    }

    // 6. OCR Corruption
    if (isOcrCorrupted(q.question_text) || Object.values(optionsObj).some((opt) => isOcrCorrupted(opt))) {
      issues.push({
        questionNumber: qNum,
        severity: 'error',
        code: 'OCR_CORRUPTION',
        message: `Question #${qNum} contains unreadable or garbled OCR text symbols.`,
      });
    }

    // 7. Invalid Math Syntax (KaTeX)
    if (!validateLaTeX(q.question_text) || Object.values(optionsObj).some((opt) => !validateLaTeX(opt))) {
      issues.push({
        questionNumber: qNum,
        severity: 'error',
        code: 'INVALID_MATH',
        message: `Question #${qNum} contains broken LaTeX / KaTeX mathematical formatting.`,
      });
    }

    // Track review requirement
    if (q.requires_review || q.confidence < 0.85) {
      reviewCount++;
    }
  }

  const hasCriticalErrors = issues.some((iss) => iss.severity === 'error');

  return {
    totalQuestions: questions.length,
    validQuestions: questions.length - issues.filter((iss) => iss.severity === 'error').length,
    reviewRequiredCount: reviewCount,
    issues,
    passed: !hasCriticalErrors,
  };
}
