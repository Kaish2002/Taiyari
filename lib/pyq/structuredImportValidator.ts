import katex from 'katex';
import type { ExtractedQuestionData } from './types.ts';

export interface PaperMetadata {
  exam?: string;
  year?: number;
  tier?: string;
  stage?: string;
  shift?: string;
  exam_date?: string;
}

export interface CanonicalOption {
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
  text_hi?: string | null;
  option_image?: string | null;
}

export interface CanonicalQuestion {
  question_number: number;
  question_text: string;
  question_text_hi?: string | null;
  question_image?: string | null;
  options: CanonicalOption[];
  correct_answer: 'A' | 'B' | 'C' | 'D';
  explanation?: string;
  explanation_hi?: string | null;
  explanation_image?: string | null;
  topic?: string;
  subtopic?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface ValidationSummary {
  totalQuestions: number;
  englishQuestions: number;
  hindiQuestions: number;
  validOptionsCount: number;
  questionImagesCount: number;
  optionImagesCount: number;
  explanationImagesCount: number;
  errors: string[];
  warnings: string[];
  isValid: boolean;
}

export interface MetadataConflictResult {
  hasConflict: boolean;
  message?: string;
  details: string[];
}

export interface StructuredImportResult {
  paperMetadata?: PaperMetadata;
  questions: ExtractedQuestionData[];
  summary: ValidationSummary;
  metadataConflict?: MetadataConflictResult;
}

/**
 * Validates LaTeX / Math formulas using KaTeX.
 */
export function isValidLaTeX(text: string): boolean {
  if (!text) return true;
  const mathParts = text.match(/(\$\$[\s\S]+?\$\$|\$[^\$\n]+?\$)/g);
  if (!mathParts) return true;

  for (const part of mathParts) {
    const rawMath = part.startsWith('$$') ? part.slice(2, -2) : part.slice(1, -1);
    try {
      katex.renderToString(rawMath, { throwOnError: true });
    } catch {
      return false;
    }
  }
  return true;
}

import { isSafeExternalUrl } from '../security/ssrfProtection.ts';
export { isSafeExternalUrl };

const ALLOWED_MIME_MAP: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

/**
 * Validates and decodes a base64 raster image data URI (PNG, JPEG, WEBP, GIF).
 * Rejects SVG/HTML data URIs, malformed base64 payloads, and oversized binaries.
 */
export function parseAndValidateBase64ImageDataUri(
  dataUri: string,
  maxBytes = 5 * 1024 * 1024
): { buffer: Buffer; mimeType: string; extension: string } {
  const match = dataUri.match(/^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) {
    throw new Error('Malformed base64 image data URI. Expected data:image/(png|jpeg|webp|gif);base64,...');
  }

  const mimeType = match[1].toLowerCase().trim();
  const extension = ALLOWED_MIME_MAP[mimeType];
  if (!extension) {
    throw new Error(
      `Disallowed data URI MIME type "${mimeType}". Only PNG, JPEG, WEBP, and GIF raster images are allowed.`
    );
  }

  const cleanBase64 = match[2].replace(/\s+/g, '');
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0) {
    throw new Error('Decoded base64 image payload is empty.');
  }
  if (buffer.length > maxBytes) {
    throw new Error(
      `Embedded base64 image (${(buffer.length / (1024 * 1024)).toFixed(1)}MB) exceeds 5.0MB limit.`
    );
  }

  return { buffer, mimeType, extension };
}

/**
 * Safely fetches an external image with redirect validation, SSRF checks on every hop,
 * response size limits, and Content-Type raster verification.
 */
export async function fetchAndValidateExternalImage(
  initialUrl: string,
  maxBytes = 5 * 1024 * 1024
): Promise<{ buffer: Buffer; mimeType: string; extension: string }> {
  let currentUrl = initialUrl;
  let redirectsRemaining = 3;

  while (true) {
    const check = isSafeExternalUrl(currentUrl);
    if (!check.safe) {
      throw new Error(`SSRF blocked: ${check.reason}`);
    }

    const res = await fetch(currentUrl, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(5000),
      headers: {
        Accept: 'image/png,image/jpeg,image/webp,image/gif',
      },
    });

    if ([301, 302, 303, 307, 308].includes(res.status)) {
      if (redirectsRemaining <= 0) {
        throw new Error('Too many redirects while fetching external image.');
      }
      redirectsRemaining--;
      const location = res.headers.get('location');
      if (!location) {
        throw new Error('Redirect response missing Location header.');
      }
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    if (!res.ok) {
      throw new Error(`Failed to fetch image: HTTP ${res.status} ${res.statusText}`);
    }

    const rawContentType = (res.headers.get('content-type') || '').toLowerCase().split(';')[0].trim();
    const extension = ALLOWED_MIME_MAP[rawContentType];
    if (!extension) {
      throw new Error(
        `Disallowed Content-Type "${rawContentType}". Only PNG, JPEG, WEBP, and GIF raster images are permitted.`
      );
    }

    const contentLengthHeader = res.headers.get('content-length');
    if (contentLengthHeader) {
      const contentLength = parseInt(contentLengthHeader, 10);
      if (!isNaN(contentLength) && contentLength > maxBytes) {
        throw new Error(
          `Image size (${(contentLength / (1024 * 1024)).toFixed(1)}MB) exceeds maximum limit of ${(maxBytes / (1024 * 1024)).toFixed(1)}MB.`
        );
      }
    }

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength > maxBytes) {
      throw new Error(
        `Downloaded image size (${(arrayBuf.byteLength / (1024 * 1024)).toFixed(1)}MB) exceeds maximum limit of ${(maxBytes / (1024 * 1024)).toFixed(1)}MB.`
      );
    }

    return {
      buffer: Buffer.from(arrayBuf),
      mimeType: rawContentType,
      extension,
    };
  }
}

/**
 * Detects discrepancies between the metadata selected in the Admin form
 * and the metadata embedded inside the imported JSON paper object.
 */
export function detectMetadataConflicts(
  formMeta: { examName?: string; year?: number; tier?: string; shift?: string; examDate?: string },
  jsonMeta?: PaperMetadata
): MetadataConflictResult {
  if (!jsonMeta) {
    return { hasConflict: false, details: [] };
  }

  const details: string[] = [];

  // Year check
  if (jsonMeta.year && formMeta.year && Number(jsonMeta.year) !== Number(formMeta.year)) {
    details.push(`Exam Year conflict: Form has "${formMeta.year}" but JSON specifies "${jsonMeta.year}".`);
  }

  // Shift check
  if (jsonMeta.shift && formMeta.shift) {
    const s1 = formMeta.shift.toLowerCase().replace(/[^a-z0-9]/g, '');
    const s2 = jsonMeta.shift.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (s1 !== s2 && !s1.includes(s2) && !s2.includes(s1)) {
      details.push(`Shift conflict: Form has "${formMeta.shift}" but JSON specifies "${jsonMeta.shift}".`);
    }
  }

  // Tier check
  if (jsonMeta.tier && formMeta.tier) {
    const t1 = formMeta.tier.toLowerCase().replace(/[^a-z0-9]/g, '');
    const t2 = jsonMeta.tier.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (t1 !== t2 && !t1.includes(t2) && !t2.includes(t1)) {
      details.push(`Tier / Stage conflict: Form has "${formMeta.tier}" but JSON specifies "${jsonMeta.tier}".`);
    }
  }

  // Date check
  if (jsonMeta.exam_date && formMeta.examDate) {
    const d1 = formMeta.examDate.trim().toLowerCase();
    const d2 = jsonMeta.exam_date.trim().toLowerCase();
    if (d1 !== d2) {
      details.push(`Exam Date conflict: Form has "${formMeta.examDate}" but JSON specifies "${jsonMeta.exam_date}".`);
    }
  }

  // Exam name check
  if (jsonMeta.exam && formMeta.examName) {
    const e1 = formMeta.examName.toLowerCase().replace(/[^a-z0-9]/g, '');
    const e2 = jsonMeta.exam.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (e1 !== e2 && !e1.includes(e2) && !e2.includes(e1)) {
      details.push(`Target Exam conflict: Form has "${formMeta.examName}" but JSON specifies "${jsonMeta.exam}".`);
    }
  }

  const hasConflict = details.length > 0;
  return {
    hasConflict,
    details,
    message: hasConflict
      ? `Paper metadata conflict: Discrepancies detected between the import form and JSON metadata. Please review and resolve.`
      : undefined,
  };
}

/**
 * Validates and normalizes raw JSON/CSV data into canonical ExtractedQuestionData array.
 * Strips client-supplied identity fields (id, uuid, admin_code, etc.).
 * Validates 4 options, duplicate question numbers, images in ZIP, KaTeX, and SSRF.
 */
export function validateStructuredPyqImport(
  rawInput: any,
  zipFiles?: Map<string, Buffer>,
  formMeta?: { examName?: string; year?: number; tier?: string; shift?: string; examDate?: string }
): StructuredImportResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  let paperMeta: PaperMetadata | undefined;
  let rawQuestions: any[] = [];

  // 1. Unwrap JSON payload
  if (!rawInput) {
    errors.push('No data provided. JSON input is empty.');
    return {
      questions: [],
      summary: createSummary(0, 0, 0, 0, 0, 0, 0, errors, warnings),
    };
  }

  if (Array.isArray(rawInput)) {
    rawQuestions = rawInput;
  } else if (typeof rawInput === 'object') {
    if (rawInput.paper && typeof rawInput.paper === 'object') {
      const paperTier = rawInput.paper.tier ? String(rawInput.paper.tier).trim() : undefined;
      const paperStage = rawInput.paper.stage ? String(rawInput.paper.stage).trim() : undefined;
      const paperDate = rawInput.paper.exam_date || rawInput.paper.date;
      paperMeta = {
        exam: rawInput.paper.exam ? String(rawInput.paper.exam).trim() : undefined,
        year: rawInput.paper.year ? Number(rawInput.paper.year) : undefined,
        tier: paperTier || paperStage,
        stage: paperStage || paperTier,
        shift: rawInput.paper.shift ? String(rawInput.paper.shift).trim() : undefined,
        exam_date: paperDate ? String(paperDate).trim() : undefined,
      };
    }

    if (Array.isArray(rawInput.questions)) {
      rawQuestions = rawInput.questions;
    } else if (Array.isArray(rawInput.data)) {
      rawQuestions = rawInput.data;
    } else {
      errors.push('Invalid JSON format: "questions" array was not found.');
      return {
        paperMetadata: paperMeta,
        questions: [],
        summary: createSummary(0, 0, 0, 0, 0, 0, 0, errors, warnings),
      };
    }
  } else {
    errors.push('Invalid JSON: Root must be an object with "questions" or an array of questions.');
    return {
      questions: [],
      summary: createSummary(0, 0, 0, 0, 0, 0, 0, errors, warnings),
    };
  }

  if (rawQuestions.length === 0) {
    errors.push('Question list is empty. At least one question is required.');
  }

  // 2. Metadata conflict analysis
  let metadataConflict: MetadataConflictResult | undefined;
  if (formMeta && paperMeta) {
    metadataConflict = detectMetadataConflicts(formMeta, paperMeta);
    if (metadataConflict.hasConflict) {
      warnings.push(...metadataConflict.details);
    }
  }

  // 3. Process and validate questions
  const seenNumbers = new Set<number>();
  const normalizedQuestions: ExtractedQuestionData[] = [];

  let englishCount = 0;
  let hindiCount = 0;
  let validOptionsCount = 0;
  let questionImagesCount = 0;
  let optionImagesCount = 0;
  let explanationImagesCount = 0;

  for (let idx = 0; idx < rawQuestions.length; idx++) {
    const rawQ = rawQuestions[idx];
    const pos = idx + 1;

    if (!rawQ || typeof rawQ !== 'object') {
      errors.push(`Question at index ${pos} is not a valid object.`);
      continue;
    }

    // IDENTITY STRIPPER: Never let client define A-codes, B-codes, or UUIDs
    delete rawQ.id;
    delete rawQ.uuid;
    delete rawQ.admin_code;
    delete rawQ.a_code;
    delete rawQ.b_code;
    delete rawQ.question_id;
    delete rawQ.paper_id;
    delete rawQ.created_at;
    delete rawQ.updated_at;

    // Validate Question Number
    const rawQNum = rawQ.question_number ?? rawQ.q_num ?? rawQ.number ?? rawQ.qno;
    if (rawQNum === undefined || rawQNum === null || rawQNum === '') {
      errors.push(`Question at position ${pos}: question_number is missing.`);
      continue;
    }

    const qNum = Number(rawQNum);
    if (!Number.isInteger(qNum) || qNum <= 0) {
      errors.push(`Question at position ${pos}: question_number "${rawQNum}" must be a positive integer.`);
      continue;
    }

    if (seenNumbers.has(qNum)) {
      errors.push(`Duplicate question_number detected: Question #${qNum} appears multiple times.`);
      continue;
    }
    seenNumbers.add(qNum);

    // Validate Question Text
    const qText = (rawQ.question_text || rawQ.question || rawQ.statement || '').toString().trim();
    if (!qText) {
      errors.push(`Question #${qNum}: question_text is missing or empty.`);
      continue;
    }
    englishCount++;

    const qTextHi = rawQ.question_text_hi ? String(rawQ.question_text_hi).trim() : null;
    if (qTextHi) {
      hindiCount++;
    } else {
      warnings.push(`Question #${qNum}: Hindi translation is missing.`);
    }

    // LaTeX Math verification
    if (!isValidLaTeX(qText)) {
      warnings.push(`Question #${qNum}: KaTeX syntax error detected in English statement.`);
    }
    if (qTextHi && !isValidLaTeX(qTextHi)) {
      warnings.push(`Question #${qNum}: KaTeX syntax error detected in Hindi statement.`);
    }

    // Validate Options
    const {
      options,
      optionsHi,
      optionImages,
      optionsError,
      optImagesFound,
    } = normalizeOptions(rawQ, qNum);

    if (optionsError) {
      errors.push(optionsError);
      continue;
    }

    validOptionsCount++;
    optionImagesCount += optImagesFound;

    // Validate Correct Answer
    const rawCorrect = (rawQ.correct_answer || rawQ.correct_option || rawQ.answer || '').toString().trim().toUpperCase();
    let correctOption: 'A' | 'B' | 'C' | 'D' | null = null;

    if (['A', 'B', 'C', 'D'].includes(rawCorrect)) {
      correctOption = rawCorrect as 'A' | 'B' | 'C' | 'D';
    } else if (['1', '2', '3', '4'].includes(rawCorrect)) {
      const mapNum: Record<string, 'A' | 'B' | 'C' | 'D'> = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
      correctOption = mapNum[rawCorrect];
    } else {
      // Check if text matches option text
      for (const key of ['A', 'B', 'C', 'D'] as const) {
        if (options[key] && options[key].trim().toLowerCase() === rawCorrect.toLowerCase()) {
          correctOption = key;
          break;
        }
      }
    }

    if (!correctOption) {
      errors.push(`Question #${qNum}: correct_answer must be A, B, C, or D (got "${rawCorrect || 'empty'}").`);
      continue;
    }

    // Explanation
    const explanation = (rawQ.explanation || '').toString().trim() || 'Official verified solution.';
    const explanationHi = rawQ.explanation_hi ? String(rawQ.explanation_hi).trim() : null;
    if (!rawQ.explanation) {
      warnings.push(`Question #${qNum}: explanation is missing (using default).`);
    }

    // Image Validations: Question Image
    let questionImage: string | null = null;
    if (rawQ.question_image) {
      const qImgStr = String(rawQ.question_image).trim();
      const imgErr = validateImageRef(qImgStr, qNum, 'question_image', zipFiles, warnings);
      if (imgErr) {
        errors.push(imgErr);
      } else {
        questionImage = qImgStr;
        questionImagesCount++;
      }
    }

    // Image Validations: Explanation Image
    let explanationImage: string | null = null;
    if (rawQ.explanation_image) {
      const expImgStr = String(rawQ.explanation_image).trim();
      const expErr = validateImageRef(expImgStr, qNum, 'explanation_image', zipFiles, warnings);
      if (expErr) {
        errors.push(expErr);
      } else {
        explanationImage = expImgStr;
        explanationImagesCount++;
      }
    }

    // Image Validations: Option Images in ZIP / URL / Data URI
    if (optionImages) {
      for (const [optKey, optImg] of Object.entries(optionImages)) {
        if (optImg) {
          const optImgErr = validateImageRef(
            optImg,
            qNum,
            `option_${optKey.toLowerCase()}_image`,
            zipFiles,
            warnings
          );
          if (optImgErr) {
            errors.push(optImgErr);
          }
        }
      }
    }

    // Contiguous numbering warnings
    if (idx > 0) {
      const prevQNum = rawQuestions[idx - 1]?.question_number;
      if (prevQNum && qNum !== prevQNum + 1) {
        warnings.push(`Numbering gap detected: Question #${prevQNum} is followed by Question #${qNum}.`);
      }
    }

    const rawStage = rawQ.stage ? String(rawQ.stage).trim() : '';
    const rawTier = rawQ.tier ? String(rawQ.tier).trim() : '';
    const resolvedTier = rawTier || rawStage || paperMeta?.tier || paperMeta?.stage || formMeta?.tier || 'Tier 1';
    const resolvedStage = rawStage || rawTier || paperMeta?.stage || paperMeta?.tier || formMeta?.tier || 'Tier 1';
    const resolvedSection = String(rawQ.section || rawQ.section_name || '').trim() || 'Default Section';
    const resolvedSubject = String(rawQ.subject || rawQ.subject_name || '').trim() || (resolvedSection !== 'Default Section' ? resolvedSection : 'General');
    const resolvedTopic = String(rawQ.topic || rawQ.topic_name || rawQ.chapter || '').trim() || 'General';
    const resolvedSubtopic = String(rawQ.subtopic || rawQ.sub_topic || rawQ.subtopic_name || '').trim();

    normalizedQuestions.push({
      exam: (rawQ.exam ? String(rawQ.exam).trim() : '') || paperMeta?.exam || formMeta?.examName || 'Competitive Exam',
      year: (rawQ.year ? Number(rawQ.year) : 0) || paperMeta?.year || formMeta?.year || new Date().getFullYear(),
      tier: resolvedTier,
      stage: resolvedStage,
      shift: (rawQ.shift ? String(rawQ.shift).trim() : '') || paperMeta?.shift || formMeta?.shift || 'Shift 1',
      date: (rawQ.exam_date || rawQ.date ? String(rawQ.exam_date || rawQ.date).trim() : '') || paperMeta?.exam_date || formMeta?.examDate || '',
      subject: resolvedSubject,
      section: resolvedSection,
      question_number: qNum,
      question_text: qText,
      question_text_hi: qTextHi,
      options,
      options_hi: Object.keys(optionsHi).length > 0 ? optionsHi : null,
      correct_option: correctOption,
      explanation,
      explanation_hi: explanationHi,
      topic: resolvedTopic,
      subtopic: resolvedSubtopic,
      difficulty: (['easy', 'medium', 'hard'].includes(rawQ.difficulty) ? rawQ.difficulty : 'medium') as 'easy' | 'medium' | 'hard',
      source_page: rawQ.source_page || 1,
      confidence: 1.0,
      question_image: questionImage,
      explanation_image: explanationImage,
      explanation_image_path: explanationImage,
      option_images: Object.keys(optionImages).length > 0 ? optionImages : null,
    });
  }

  const summary = createSummary(
    rawQuestions.length,
    englishCount,
    hindiCount,
    validOptionsCount,
    questionImagesCount,
    optionImagesCount,
    explanationImagesCount,
    errors,
    warnings
  );

  return {
    paperMetadata: paperMeta,
    questions: normalizedQuestions,
    summary,
    metadataConflict,
  };
}

/**
 * Validates an image path, external URL, or base64 data URI.
 * In ZIP mode: verifies file exists in archive.
 * In URL mode: verifies SSRF safety.
 * In Data URI mode: validates raster base64 MIME & size.
 */
function validateImageRef(
  imgRef: string,
  qNum: number,
  fieldLabel: string,
  zipFiles?: Map<string, Buffer>,
  warnings?: string[]
): string | null {
  if (!imgRef) return null;

  // Check if it's a base64 Data URI
  if (imgRef.startsWith('data:')) {
    try {
      parseAndValidateBase64ImageDataUri(imgRef);
      return null;
    } catch (err: any) {
      return `Question #${qNum} ${fieldLabel}: ${err.message}`;
    }
  }

  // Check if it's an external URL
  if (imgRef.startsWith('http://') || imgRef.startsWith('https://')) {
    const ssrf = isSafeExternalUrl(imgRef);
    if (!ssrf.safe) {
      return `Question #${qNum} ${fieldLabel}: unsafe external image URL rejected (${ssrf.reason}).`;
    }
    return null;
  }

  // Otherwise, it's a local/relative path
  const normalizedPath = imgRef.replace(/\\/g, '/').replace(/^\.?\//, '').trim();

  if (zipFiles) {
    if (!zipFiles.has(normalizedPath)) {
      const alt1 = normalizedPath.startsWith('images/') ? normalizedPath.slice(7) : `images/${normalizedPath}`;
      if (!zipFiles.has(alt1)) {
        return `Question #${qNum}: "${imgRef}" was referenced but was not found in the ZIP archive.`;
      }
    }
  } else if (warnings) {
    warnings.push(
      `Question #${qNum} (${fieldLabel}): local image path "${imgRef}" has no uploaded binary yet — attach the image in Preview or use a ZIP package / URL / Base64 Data URI.`
    );
  }

  return null;
}

/**
 * Normalizes options from canonical array, key-value map, or flat CSV fields.
 */
function normalizeOptions(rawQ: any, qNum: number): {
  options: Record<string, string>;
  optionsHi: Record<string, string>;
  optionImages: Record<string, string>;
  optionsError: string | null;
  optImagesFound: number;
} {
  const options: Record<string, string> = {};
  const optionsHi: Record<string, string> = {};
  const optionImages: Record<string, string> = {};
  let optImagesFound = 0;

  // Case A: options is an Array of objects: [{ label: 'A', text: '...', text_hi: '...', option_image: '...' }]
  if (Array.isArray(rawQ.options)) {
    if (rawQ.options.length !== 4) {
      return {
        options: {},
        optionsHi: {},
        optionImages: {},
        optionsError: `Question #${qNum}: exactly four options (A, B, C, D) are required (found ${rawQ.options.length}).`,
        optImagesFound: 0,
      };
    }

    for (let i = 0; i < rawQ.options.length; i++) {
      const opt = rawQ.options[i];
      const fallbackKey = (['A', 'B', 'C', 'D'] as const)[i];
      const key = (opt.label || opt.key || opt.option || fallbackKey).toString().trim().toUpperCase();

      if (!['A', 'B', 'C', 'D'].includes(key)) {
        return {
          options: {},
          optionsHi: {},
          optionImages: {},
          optionsError: `Question #${qNum}: invalid option label "${key}". Expected A, B, C, or D.`,
          optImagesFound: 0,
        };
      }

      const text = (opt.text || opt.option_text || opt.value || '').toString().trim();
      if (!text) {
        return {
          options: {},
          optionsHi: {},
          optionImages: {},
          optionsError: `Question #${qNum}: Option ${key} text is missing or empty.`,
          optImagesFound: 0,
        };
      }

      options[key] = text;
      if (opt.text_hi || opt.option_text_hi) {
        optionsHi[key] = String(opt.text_hi || opt.option_text_hi).trim();
      }
      if (opt.option_image || opt.image) {
        optionImages[key] = String(opt.option_image || opt.image).trim();
        optImagesFound++;
      }
    }
  }
  // Case B: options is an Object: { A: "...", B: "..." }
  else if (rawQ.options && typeof rawQ.options === 'object') {
    for (const key of ['A', 'B', 'C', 'D'] as const) {
      const text = (rawQ.options[key] || rawQ.options[key.toLowerCase()] || '').toString().trim();
      if (!text) {
        return {
          options: {},
          optionsHi: {},
          optionImages: {},
          optionsError: `Question #${qNum}: Option ${key} is missing in options object. Exactly four options (A, B, C, D) are required.`,
          optImagesFound: 0,
        };
      }
      options[key] = text;

      if (rawQ.options_hi && typeof rawQ.options_hi === 'object') {
        const textHi = (rawQ.options_hi[key] || rawQ.options_hi[key.toLowerCase()] || '').toString().trim();
        if (textHi) optionsHi[key] = textHi;
      }

      if (rawQ.option_images && typeof rawQ.option_images === 'object') {
        const img = (rawQ.option_images[key] || rawQ.option_images[key.toLowerCase()] || '').toString().trim();
        if (img) {
          optionImages[key] = img;
          optImagesFound++;
        }
      }
    }
  }
  // Case C: Flat fields like option_a, option_b, etc.
  else {
    for (const key of ['A', 'B', 'C', 'D'] as const) {
      const lower = key.toLowerCase();
      const text = (
        rawQ[`option_${lower}`] ||
        rawQ[`option${lower}`] ||
        rawQ[`opt_${lower}`] ||
        rawQ[lower] ||
        ''
      )
        .toString()
        .trim();

      if (!text) {
        return {
          options: {},
          optionsHi: {},
          optionImages: {},
          optionsError: `Question #${qNum}: Option ${key} is missing or empty. Exactly four options (A, B, C, D) are required.`,
          optImagesFound: 0,
        };
      }

      options[key] = text;

      const textHi = (
        rawQ[`option_${lower}_hi`] ||
        rawQ[`option${lower}_hi`] ||
        rawQ[`opt_${lower}_hi`] ||
        rawQ[`${lower}_hi`] ||
        ''
      )
        .toString()
        .trim();
      if (textHi) optionsHi[key] = textHi;

      const img = (
        rawQ[`option_${lower}_image`] ||
        rawQ[`option${lower}_image`] ||
        rawQ[`opt_${lower}_image`] ||
        ''
      )
        .toString()
        .trim();
      if (img) {
        optionImages[key] = img;
        optImagesFound++;
      }
    }
  }

  // Ensure all 4 keys exist
  for (const k of ['A', 'B', 'C', 'D']) {
    if (!options[k]) {
      return {
        options: {},
        optionsHi: {},
        optionImages: {},
        optionsError: `Question #${qNum}: Option ${k} is missing. Exactly four options (A, B, C, D) are required.`,
        optImagesFound: 0,
      };
    }
  }

  return {
    options,
    optionsHi,
    optionImages,
    optionsError: null,
    optImagesFound,
  };
}

function createSummary(
  total: number,
  english: number,
  hindi: number,
  validOptions: number,
  qImages: number,
  optImages: number,
  expImages: number,
  errors: string[],
  warnings: string[]
): ValidationSummary {
  return {
    totalQuestions: total,
    englishQuestions: english,
    hindiQuestions: hindi,
    validOptionsCount: validOptions,
    questionImagesCount: qImages,
    optionImagesCount: optImages,
    explanationImagesCount: expImages,
    errors,
    warnings,
    isValid: errors.length === 0,
  };
}

/**
 * Parses raw CSV string into normalized question objects for validation.
 */
export function parseCsvQuestions(csvText: string): any[] {
  if (!csvText || typeof csvText !== 'string') return [];

  // Parse CSV rows handling quotes and newlines
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentField.trim());
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentField.trim());
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    rows.push(currentRow);
  }

  const table = rows.filter((r) => r.length > 0 && r.some((f) => f.trim() !== ''));
  if (table.length < 2) return [];

  const headers = table[0].map((h) => h.toLowerCase().trim().replace(/[\s_-]+/g, '_'));
  const questions: any[] = [];

  for (let r = 1; r < table.length; r++) {
    const row = table[r];
    const qObj: Record<string, any> = {};
    for (let c = 0; c < headers.length; c++) {
      const header = headers[c];
      const val = row[c] !== undefined ? row[c].trim() : '';
      qObj[header] = val;
    }

    const qNum = qObj.question_number || qObj.q_num || qObj.number || qObj.qno || r;
    const qText = qObj.question_text || qObj.question || qObj.statement || '';
    const qTextHi = qObj.question_text_hi || qObj.question_hi || qObj.statement_hi;

    const optA = qObj.option_a || qObj.optiona || qObj.a || '';
    const optAHi = qObj.option_a_hi || qObj.optiona_hi || qObj.a_hi;
    const optAImg = qObj.option_a_image || qObj.optiona_image || qObj.a_image;

    const optB = qObj.option_b || qObj.optionb || qObj.b || '';
    const optBHi = qObj.option_b_hi || qObj.optionb_hi || qObj.b_hi;
    const optBImg = qObj.option_b_image || qObj.optionb_image || qObj.b_image;

    const optC = qObj.option_c || qObj.optionc || qObj.c || '';
    const optCHi = qObj.option_c_hi || qObj.optionc_hi || qObj.c_hi;
    const optCImg = qObj.option_c_image || qObj.optionc_image || qObj.c_image;

    const optD = qObj.option_d || qObj.optiond || qObj.d || '';
    const optDHi = qObj.option_d_hi || qObj.optiond_hi || qObj.d_hi;
    const optDImg = qObj.option_d_image || qObj.optiond_image || qObj.d_image;

    const correct = qObj.correct_answer || qObj.correct_option || qObj.answer || '';
    const explanation = qObj.explanation || qObj.solution;
    const explanationHi = qObj.explanation_hi || qObj.solution_hi;

    questions.push({
      question_number: qNum,
      question_text: qText,
      question_text_hi: qTextHi || null,
      question_image: qObj.question_image || null,
      option_a: optA,
      option_a_hi: optAHi || null,
      option_a_image: optAImg || null,
      option_b: optB,
      option_b_hi: optBHi || null,
      option_b_image: optBImg || null,
      option_c: optC,
      option_c_hi: optCHi || null,
      option_c_image: optCImg || null,
      option_d: optD,
      option_d_hi: optDHi || null,
      option_d_image: optDImg || null,
      correct_answer: correct,
      explanation: explanation,
      explanation_hi: explanationHi || null,
      explanation_image: qObj.explanation_image || null,
      tier: qObj.tier || qObj.stage || '',
      stage: qObj.stage || qObj.tier || '',
      section: qObj.section || qObj.section_name || 'Default Section',
      subject: qObj.subject || qObj.subject_name || 'General',
      topic: qObj.topic || qObj.topic_name || qObj.chapter || 'General',
      subtopic: qObj.subtopic || qObj.sub_topic || '',
      difficulty: qObj.difficulty || 'medium',
    });
  }

  return questions;
}
