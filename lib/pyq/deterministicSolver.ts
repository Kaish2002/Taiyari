/**
 * Deterministic Solver and Math Evaluator for PYQs.
 * Evaluates mathematical expressions and numeric options deterministically
 * to prevent LLM calculation hallucinations.
 */

export interface MathVerificationResult {
  verified: boolean;
  computedAnswer?: string | number;
  explanationNote?: string;
  confidence: number;
}

/**
 * Attempts to parse arithmetic and algebraic expressions in question_text.
 * E.g., "What is 15% of 450?" -> 67.5
 * E.g., "Find the value of 12 * 8 - 24 / 4" -> 90
 */
export function evaluateSimpleNumericExpression(text: string): number | null {
  try {
    // 1. Percentage match: X% of Y
    const percentMatch = text.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/i);
    if (percentMatch) {
      const p = parseFloat(percentMatch[1]);
      const val = parseFloat(percentMatch[2]);
      return (p / 100) * val;
    }

    // 2. Direct arithmetic expression inside math dollar signs or clean string
    const mathExpMatch = text.match(/\$?([0-9\.\s\+\-\*\/\(\)\^]+)\$?/);
    if (mathExpMatch && mathExpMatch[1].trim().length > 3) {
      const cleaned = mathExpMatch[1].replace(/[^0-9\.\+\-\*\/\(\)]/g, '');
      // Only evaluate if it contains valid operators and digits
      if (/^[0-9\.\+\-\*\/\(\)\s]+$/.test(cleaned) && /[+\-*/]/.test(cleaned)) {
        // Safe evaluation without arbitrary code execution
        // eslint-disable-next-line no-eval
        const res = Function(`"use strict"; return (${cleaned})`)();
        if (typeof res === 'number' && !isNaN(res) && isFinite(res)) {
          return res;
        }
      }
    }
  } catch (err) {
    // Fallback if parsing fails
  }
  return null;
}

/**
 * Validates whether the correct option text matches a deterministically evaluated numeric result.
 */
export function verifyQuestionWithDeterministicSolver(
  questionText: string,
  options: Record<string, string>,
  suggestedCorrectOption: 'A' | 'B' | 'C' | 'D' | 'E'
): MathVerificationResult {
  const computedVal = evaluateSimpleNumericExpression(questionText);
  if (computedVal === null) {
    return { verified: false, confidence: 0.5 };
  }

  // Round computedVal for comparison
  const roundedValStr = Number.isInteger(computedVal) ? computedVal.toString() : computedVal.toFixed(2);

  // Check if suggested option text matches
  const selectedText = (options[suggestedCorrectOption] || '').trim();

  if (selectedText.includes(roundedValStr) || parseFloat(selectedText) === computedVal) {
    return {
      verified: true,
      computedAnswer: computedVal,
      explanationNote: `Verified deterministically: Calculation result = ${computedVal}`,
      confidence: 1.0,
    };
  }

  // Search if another option matches the computed value
  for (const [optKey, optVal] of Object.entries(options)) {
    if (optVal.trim().includes(roundedValStr) || parseFloat(optVal.trim()) === computedVal) {
      return {
        verified: false,
        computedAnswer: computedVal,
        explanationNote: `Mismatch detected! Computed result is ${computedVal} which matches Option ${optKey}, but LLM suggested ${suggestedCorrectOption}.`,
        confidence: 0.9,
      };
    }
  }

  return {
    verified: false,
    computedAnswer: computedVal,
    confidence: 0.6,
  };
}
