/**
 * TaiyariBook Age Eligibility Calculator Utilities
 *
 * Production-quality calendar-based age calculation, category-specific
 * relaxation parsing, and cutoff date resolution.
 * Timezone-safe, leap-year aware, and boundary-precise.
 */

import { extractDateOnly, formatIndianDate, getIndianTodayDateString } from './deadlineHelper.ts';

export interface CompletedAge {
  years: number;
  months: number;
  days: number;
  formattedAge: string; // e.g. "28 Years, 4 Months, 0 Days"
  isExactCutoff: boolean;
}

export interface AgeRelaxationRule {
  category: string;
  years: number;
  description?: string;
}

export interface AgeEligibilityEvaluation {
  isValid: boolean;
  error?: string;
  calculatedAge?: CompletedAge;
  minAge?: number | null;
  baseMaxAge?: number | null;
  relaxationYears: number;
  effectiveMaxAge?: number | null;
  isEligible: boolean;
  status: 'eligible' | 'underage' | 'overage' | 'invalid';
  statusTitle: string;
  message: string;
  selectedCategory: string;
  asOnDateStr: string;
  asOnDateFormatted: string;
  isOfficialCutoffDate: boolean;
  cutoffSourceNote?: string;
}

/**
 * Checks if a given year is a leap year.
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

/**
 * Returns number of days in a given month of a specific year.
 * Month is 1-indexed (1 = Jan, 12 = Dec).
 */
export function getDaysInMonth(year: number, month: number): number {
  if (month < 1 || month > 12) return 31;
  const daysMap = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return daysMap[month - 1];
}

/**
 * Parses a date string into { year, month, day } numbers.
 * Supports YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY formats.
 * Returns null if invalid or impossible date (e.g. 31 Feb).
 */
export function parseDateParts(dateStr?: string | null): { year: number; month: number; day: number } | null {
  if (!dateStr) return null;
  const clean = extractDateOnly(dateStr);
  if (!clean) return null;

  const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  if (month < 1 || month > 12) return null;
  const maxDays = getDaysInMonth(year, month);
  if (day < 1 || day > maxDays) return null;

  return { year, month, day };
}

/**
 * Formats a duration of years, months, days into a natural English string.
 */
export function formatAgeString(years: number, months: number, days: number): string {
  const parts: string[] = [];
  parts.push(`${years} ${years === 1 ? 'Year' : 'Years'}`);
  parts.push(`${months} ${months === 1 ? 'Month' : 'Months'}`);
  parts.push(`${days} ${days === 1 ? 'Day' : 'Days'}`);
  return parts.join(', ');
}

/**
 * Formats non-zero difference between ages (e.g. "2 Years, 6 Months" or "1 Day").
 */
export function formatAgeDifference(years: number, months: number, days: number): string {
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? 'Year' : 'Years'}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? 'Month' : 'Months'}`);
  if (days > 0 || parts.length === 0) parts.push(`${days} ${days === 1 ? 'Day' : 'Days'}`);
  return parts.join(', ');
}

/**
 * Calculates completed calendar age (completed years, months, and days).
 *
 * Correctly accounts for:
 * - Leap years
 * - Feb 29 birthdays
 * - Variable month lengths (28, 29, 30, 31)
 * - Dates before/after birthday within a year
 *
 * Throws error if DOB is in the future or after asOnDate.
 */
export function calculateCompletedAge(dobStr: string, asOnStr: string): CompletedAge {
  const dob = parseDateParts(dobStr);
  const asOn = parseDateParts(asOnStr);

  if (!dob) {
    throw new Error(`Invalid Date of Birth: "${dobStr}"`);
  }
  if (!asOn) {
    throw new Error(`Invalid Reference/Cutoff Date: "${asOnStr}"`);
  }

  // Check if DOB is in the future relative to asOn date
  if (
    dob.year > asOn.year ||
    (dob.year === asOn.year && dob.month > asOn.month) ||
    (dob.year === asOn.year && dob.month === asOn.month && dob.day > asOn.day)
  ) {
    throw new Error('Date of birth cannot be in the future or after the reference date.');
  }

  // Exact same date check
  if (dob.year === asOn.year && dob.month === asOn.month && dob.day === asOn.day) {
    return {
      years: 0,
      months: 0,
      days: 0,
      formattedAge: '0 Years, 0 Months, 0 Days',
      isExactCutoff: true,
    };
  }

  let years = asOn.year - dob.year;
  let months = asOn.month - dob.month;
  let days = asOn.day - dob.day;

  // If day difference is negative, borrow days from the preceding month of asOn date
  if (days < 0) {
    months -= 1;
    let prevMonth = asOn.month - 1;
    let prevYear = asOn.year;
    if (prevMonth < 1) {
      prevMonth = 12;
      prevYear -= 1;
    }
    days += getDaysInMonth(prevYear, prevMonth);
  }

  // If month difference is negative, borrow 1 year
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  return {
    years,
    months,
    days,
    formattedAge: formatAgeString(years, months, days),
    isExactCutoff: false,
  };
}

/**
 * Parses unstructured age relaxation text into structured category rules.
 * Examples:
 * - "SC/ST: 5 Years, OBC: 3 Years, PwD: 10 Years"
 * - "SC/ST: 5 years | OBC (Non-Creamy Layer): 3 years | PwBD: 10 years"
 * - "SC/ST/OBC of Uttar Pradesh: 5 Years"
 */
export function parseAgeRelaxationRules(text?: string | null): AgeRelaxationRule[] {
  const defaultRules: AgeRelaxationRule[] = [
    { category: 'General / UR (Unreserved)', years: 0 },
  ];

  if (!text || !text.trim()) {
    return defaultRules;
  }

  const rawRules: AgeRelaxationRule[] = [];
  // Split by comma, semicolon, pipe, or newline
  const segments = text.split(/[,;\n|]/).map((s) => s.trim()).filter(Boolean);

  for (const segment of segments) {
    // Pattern: Category name : X Years / yrs
    const match = segment.match(/^([A-Za-z0-9/&() -]+?)\s*[:=-]\s*(\d+)\s*(?:years?|yrs?)/i);
    if (match) {
      const rawCategory = match[1].trim();
      const years = parseInt(match[2], 10);
      if (!isNaN(years) && years > 0) {
        // Standardize category display
        let cleanCategory = rawCategory;
        if (/^sc\s*\/\s*st$/i.test(rawCategory)) {
          cleanCategory = 'SC / ST';
        } else if (/^obc$/i.test(rawCategory)) {
          cleanCategory = 'OBC (Non-Creamy Layer)';
        } else if (/^pw[b]?d$/i.test(rawCategory)) {
          cleanCategory = 'PwD / PwBD';
        } else if (/^esm$|^ex-servicemen/i.test(rawCategory)) {
          cleanCategory = 'Ex-Servicemen';
        }

        // Avoid duplicates
        if (!rawRules.some((r) => r.category.toLowerCase() === cleanCategory.toLowerCase())) {
          rawRules.push({
            category: cleanCategory,
            years,
            description: segment,
          });
        }
      }
    }
  }

  if (rawRules.length === 0) {
    return defaultRules;
  }

  // Put General / UR first, followed by parsed rules
  return [...defaultRules, ...rawRules];
}

/**
 * Resolves the official cutoff date from recruitment data.
 * Does NOT invent or guess a date.
 */
export function resolveOfficialCutoffDate(data: {
  ageAsOnDate?: string | null;
  age_as_on_date?: string | null;
  ageRelaxation?: string | null;
  age_relaxation?: string | null;
  eligibility?: string | null;
  description?: string | null;
  applicationLastDate?: string | null;
  application_last_date?: string | null;
}): {
  cutoffDate: string;
  isOfficial: boolean;
  sourceLabel: string;
} {
  // 1. Explicit database/prop field
  const explicit = data.ageAsOnDate || data.age_as_on_date;
  if (explicit && extractDateOnly(explicit)) {
    return {
      cutoffDate: extractDateOnly(explicit),
      isOfficial: true,
      sourceLabel: 'Official Notification Reference Date',
    };
  }

  // 2. Scan text for explicit date pattern: e.g. "as on 01.01.2026", "as on 01/08/2026", "as on 01-09-2026"
  const combinedText = `${data.ageRelaxation || ''} ${data.age_relaxation || ''} ${data.eligibility || ''} ${data.description || ''}`;

  // Match: as on DD[./-]MM[./-]YYYY or YYYY[./-]MM[./-]DD
  const dateMatch = combinedText.match(/as\s+on\s+([0-3]?\d[./-][0-1]?\d[./-]\d{4})/i);
  if (dateMatch) {
    const extracted = extractDateOnly(dateMatch[1]);
    if (extracted) {
      return {
        cutoffDate: extracted,
        isOfficial: true,
        sourceLabel: 'Notification Text ("as on")',
      };
    }
  }

  // Match: as on 1st August 2026 or 1 August 2026
  const textMonthMatch = combinedText.match(/as\s+on\s+(\d{1,2})(?:st|nd|rd|th)?\s+(January|February|March|April|May|June|July|August|September|October|November|December),?\s+(\d{4})/i);
  if (textMonthMatch) {
    const months = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
    const day = parseInt(textMonthMatch[1], 10);
    const monthIdx = months.indexOf(textMonthMatch[2].toLowerCase()) + 1;
    const year = parseInt(textMonthMatch[3], 10);
    if (monthIdx > 0) {
      const dStr = `${year}-${String(monthIdx).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return {
        cutoffDate: dStr,
        isOfficial: true,
        sourceLabel: 'Notification Text ("as on")',
      };
    }
  }

  // 3. Match explicit clause: "as on last date of submission of application" or "as on closing date"
  if (/as\s+on\s+(the\s+)?(last\s+date|closing\s+date)/i.test(combinedText)) {
    const lastDate = data.applicationLastDate || data.application_last_date;
    if (lastDate && extractDateOnly(lastDate)) {
      return {
        cutoffDate: extractDateOnly(lastDate),
        isOfficial: true,
        sourceLabel: 'Application Closing Date (As per Notification)',
      };
    }
  }

  // 4. Fallback safe handling: Do not fabricate a cutoff date.
  // Default to today's date in IST with transparent disclosure
  const todayIst = getIndianTodayDateString();
  return {
    cutoffDate: todayIst,
    isOfficial: false,
    sourceLabel: 'Official cutoff date not specified in notification (Calculated as on Today)',
  };
}

/**
 * Evaluates age eligibility against minimum and maximum age bounds.
 */
export function evaluateAgeEligibility(params: {
  dob: string;
  asOnDate: string;
  minAge?: number | null;
  baseMaxAge?: number | null;
  selectedCategory?: string;
  relaxationYears?: number;
  isOfficialCutoffDate?: boolean;
  cutoffSourceNote?: string;
}): AgeEligibilityEvaluation {
  const {
    dob,
    asOnDate,
    minAge = 18,
    baseMaxAge = 40,
    selectedCategory = 'General / UR (Unreserved)',
    relaxationYears = 0,
    isOfficialCutoffDate = true,
    cutoffSourceNote,
  } = params;

  const asOnDateFormatted = formatIndianDate(asOnDate);

  // Validation 1: Missing DOB
  if (!dob || !dob.trim()) {
    return {
      isValid: false,
      error: 'Please enter your date of birth.',
      relaxationYears,
      isEligible: false,
      status: 'invalid',
      statusTitle: 'Date of Birth Required',
      message: 'Please enter your date of birth to check your eligibility.',
      selectedCategory,
      asOnDateStr: asOnDate,
      asOnDateFormatted,
      isOfficialCutoffDate,
      cutoffSourceNote,
    };
  }

  // Validation 2: Invalid Date format
  const parsedDob = parseDateParts(dob);
  if (!parsedDob) {
    return {
      isValid: false,
      error: 'Please enter a valid calendar date of birth (DD/MM/YYYY).',
      relaxationYears,
      isEligible: false,
      status: 'invalid',
      statusTitle: 'Invalid Date of Birth',
      message: 'The date of birth entered is not a valid calendar date.',
      selectedCategory,
      asOnDateStr: asOnDate,
      asOnDateFormatted,
      isOfficialCutoffDate,
      cutoffSourceNote,
    };
  }

  // Calculate completed age
  let calculatedAge: CompletedAge;
  try {
    calculatedAge = calculateCompletedAge(dob, asOnDate);
  } catch (err: any) {
    return {
      isValid: false,
      error: err.message || 'Error calculating age.',
      relaxationYears,
      isEligible: false,
      status: 'invalid',
      statusTitle: 'Invalid Date of Birth',
      message: err.message || 'Date of birth cannot be in the future or after reference date.',
      selectedCategory,
      asOnDateStr: asOnDate,
      asOnDateFormatted,
      isOfficialCutoffDate,
      cutoffSourceNote,
    };
  }

  // Effective maximum age (single category relaxation applied without automatic stacking)
  const effectiveMaxAge = typeof baseMaxAge === 'number' && baseMaxAge > 0
    ? baseMaxAge + (relaxationYears || 0)
    : null;

  // Condition A: Below minimum age
  if (typeof minAge === 'number' && minAge > 0) {
    if (calculatedAge.years < minAge) {
      return {
        isValid: true,
        calculatedAge,
        minAge,
        baseMaxAge,
        relaxationYears,
        effectiveMaxAge,
        isEligible: false,
        status: 'underage',
        statusTitle: '✕ Age Not Eligible',
        message: `You are below the minimum age requirement of ${minAge} years.`,
        selectedCategory,
        asOnDateStr: asOnDate,
        asOnDateFormatted,
        isOfficialCutoffDate,
        cutoffSourceNote,
      };
    }
  }

  // Condition B: Exceeded maximum age
  if (typeof effectiveMaxAge === 'number') {
    // A candidate who has reached exact effectiveMaxAge (X years, 0 months, 0 days) is eligible.
    // If they have exceeded effectiveMaxAge even by 1 day, they are not eligible.
    const isExceeded =
      calculatedAge.years > effectiveMaxAge ||
      (calculatedAge.years === effectiveMaxAge && (calculatedAge.months > 0 || calculatedAge.days > 0));

    if (isExceeded) {
      const excessYears = calculatedAge.years - effectiveMaxAge;
      const excessMonths = calculatedAge.months;
      const excessDays = calculatedAge.days;
      const excessStr = formatAgeDifference(excessYears, excessMonths, excessDays);

      return {
        isValid: true,
        calculatedAge,
        minAge,
        baseMaxAge,
        relaxationYears,
        effectiveMaxAge,
        isEligible: false,
        status: 'overage',
        statusTitle: '✕ Age Not Eligible',
        message: `You exceed the maximum permitted age by approximately ${excessStr}.`,
        selectedCategory,
        asOnDateStr: asOnDate,
        asOnDateFormatted,
        isOfficialCutoffDate,
        cutoffSourceNote,
      };
    }
  }

  // Condition C: Fully Eligible
  return {
    isValid: true,
    calculatedAge,
    minAge,
    baseMaxAge,
    relaxationYears,
    effectiveMaxAge,
    isEligible: true,
    status: 'eligible',
    statusTitle: '✓ Age Eligible',
    message: 'You meet the age requirement for this recruitment.',
    selectedCategory,
    asOnDateStr: asOnDate,
    asOnDateFormatted,
    isOfficialCutoffDate,
    cutoffSourceNote,
  };
}
