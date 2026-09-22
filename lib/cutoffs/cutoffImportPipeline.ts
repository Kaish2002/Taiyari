/**
 * Cutoff Trends Data Import & Normalization Pipeline
 * 
 * Shared pipeline architecture for:
 * 1. Manual Entry
 * 2. Official Image Import
 * 3. Future CSV/Excel Import
 * 
 * Enforces strict validation, category normalization, ambiguous column flagging,
 * and security integrity rules (no unverified data treated as official).
 */

import type { LiveFormCutoffRecord, LiveFormCutoffDataset } from '../types';

export const SUPPORTED_CUTOFF_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
];

export const MAX_CUTOFF_IMAGE_SIZE_BYTES = 15 * 1024 * 1024; // 15MB

export const STANDARD_CATEGORIES = ['UR', 'OBC', 'EWS', 'SC', 'ST'] as const;

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
}

export interface MagicBytesValidationResult {
  valid: boolean;
  detectedMime?: string;
  error?: string;
}

/**
 * Validates cutoff table image or PDF file format and size.
 */
export function validateCutoffImageFile(file: { type: string; size: number; name?: string }): ImageValidationResult {
  if (!file) {
    return { valid: false, error: 'No image or PDF file provided.' };
  }

  const normalizedType = (file.type || '').toLowerCase();
  const fileName = (file.name || '').toLowerCase();

  const isMimeValid = SUPPORTED_CUTOFF_IMAGE_MIME_TYPES.includes(normalizedType);
  const isExtensionValid = /\.(jpg|jpeg|png|webp|pdf)$/i.test(fileName);

  if (!isMimeValid && !isExtensionValid) {
    return {
      valid: false,
      error: 'Unsupported file format. Allowed formats: JPG, JPEG, PNG, WEBP, PDF.',
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'Uploaded file appears to be empty (0 bytes).',
    };
  }

  if (file.size > MAX_CUTOFF_IMAGE_SIZE_BYTES) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File size (${sizeMB} MB) exceeds maximum allowed limit of 15 MB.`,
    };
  }

  return { valid: true };
}

/**
 * Validates authentic image / PDF magic bytes from buffer to prevent corrupt or spoofed files.
 */
export function validateImageBufferMagicBytes(buffer: Buffer): MagicBytesValidationResult {
  if (!buffer || buffer.length < 4) {
    return { valid: false, error: 'File buffer is empty or too small to identify format.' };
  }

  // PDF: %PDF- (25 50 44 46)
  if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
    return { valid: true, detectedMime: 'application/pdf' };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) {
    return { valid: true, detectedMime: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47) {
    return { valid: true, detectedMime: 'image/png' };
  }

  // WEBP: RIFF....WEBP (52 49 46 46 .... 57 45 42 50)
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
    buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50
  ) {
    return { valid: true, detectedMime: 'image/webp' };
  }

  return {
    valid: false,
    error: 'File does not contain valid JPEG, PNG, WEBP, or PDF header bytes (corrupted or unrecognized format).',
  };
}

/**
 * Verifies if the file buffer has the expected magic bytes for a given MIME type.
 */
export function verifyFileMagicBytes(buffer: Buffer | Uint8Array, expectedMime: string): boolean {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  const result = validateImageBufferMagicBytes(buf);
  return result.valid && result.detectedMime === expectedMime;
}

/**
 * Sanitizes file names for Supabase storage paths, stripping path traversal and dangerous characters.
 */
export function sanitizeStorageFileName(originalName: string, prefixSlug = 'recruitment'): string {
  const cleanPrefix = (prefixSlug || 'recruitment')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'cutoff';

  const extMatch = originalName.match(/\.([a-zA-Z0-9]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'png';

  const safeExt = ['jpg', 'jpeg', 'png', 'webp', 'pdf'].includes(ext) ? ext : 'png';
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);

  return `live-forms/cutoffs/${cleanPrefix}-${timestamp}-${randomSuffix}.${safeExt}`;
}

/**
 * Known category normalization dictionary for Indian public recruitment cutoffs.
 */
const CATEGORY_MAP: Record<string, string> = {
  UR: 'UR',
  GEN: 'UR',
  GENERAL: 'UR',
  OPEN: 'UR',
  UNRESERVED: 'UR',
  OBC: 'OBC',
  'OBC-NCL': 'OBC',
  'OBC(NCL)': 'OBC',
  'OBC - NCL': 'OBC',
  EWS: 'EWS',
  'GEN-EWS': 'EWS',
  SC: 'SC',
  'SCHEDULED CASTE': 'SC',
  ST: 'ST',
  'SCHEDULED TRIBE': 'ST',
  PWD: 'PWD',
  PWBD: 'PwBD',
  'PWBD OTHERS': 'PwBD Others',
  'PWBD-OTHERS': 'PwBD Others',
  DIVYANG: 'PWD',
  PH: 'PWD',
  ESM: 'ESM',
  'EX-SERVICEMEN': 'ESM',
  'EX-SM': 'ESM',
  OH: 'OH',
  HH: 'HH',
  VH: 'VH',
};

export interface NormalizedCategoryResult {
  category: string;
  isStandard: boolean;
  isAmbiguous: boolean;
  original: string;
}

/**
 * Normalizes category identifiers while preserving official non-standard categories.
 * Never drops an official category like ESM, OH, HH, VH, PwBD.
 */
export function normalizeCategoryKey(rawCategory: string): NormalizedCategoryResult {
  const trimmed = (rawCategory || '').trim().toUpperCase();
  if (!trimmed) {
    return {
      category: 'UR',
      isStandard: true,
      isAmbiguous: true,
      original: rawCategory,
    };
  }

  const mapped = CATEGORY_MAP[trimmed];
  if (mapped) {
    const isStandard = STANDARD_CATEGORIES.includes(mapped as any);
    return {
      category: mapped,
      isStandard,
      isAmbiguous: false,
      original: rawCategory,
    };
  }

  // Preserve official category exactly as received without marking as invalid
  return {
    category: (rawCategory || '').trim(),
    isStandard: false,
    isAmbiguous: false,
    original: rawCategory,
  };
}

export interface CutoffValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  sanitizedRecords: LiveFormCutoffRecord[];
}

/**
 * Common validation and sanitation pipeline for candidate cutoff records
 * before merging into dataset.
 * Preserves exact numeric decimal precision without rounding (e.g. 144.25858).
 */
export function validateAndSanitizeCutoffRecords(
  rawRecords: Partial<LiveFormCutoffRecord>[]
): CutoffValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const sanitizedRecords: LiveFormCutoffRecord[] = [];

  if (!Array.isArray(rawRecords) || rawRecords.length === 0) {
    return {
      valid: false,
      errors: ['No cutoff records provided.'],
      warnings: [],
      sanitizedRecords: [],
    };
  }

  const currentYear = new Date().getFullYear();

  rawRecords.forEach((item, index) => {
    const rowNum = index + 1;

    // 1. Year validation
    const numYear = typeof item.year === 'number' ? item.year : parseInt(String(item.year || ''), 10);
    if (!numYear || isNaN(numYear) || numYear < 1990 || numYear > currentYear + 2) {
      errors.push(`Row ${rowNum}: Invalid year "${item.year}". Year must be between 1990 and ${currentYear + 2}.`);
      return;
    }

    // 2. Cutoff Value validation (preserves exact floating point precision)
    const numCutoff = typeof item.cutoff_value === 'number'
      ? item.cutoff_value
      : typeof (item as any).cutoffValue === 'number'
      ? (item as any).cutoffValue
      : parseFloat(String(item.cutoff_value || (item as any).cutoffValue || ''));

    if (typeof numCutoff !== 'number' || isNaN(numCutoff) || numCutoff < 0) {
      errors.push(`Row ${rowNum}: Invalid cutoff score "${item.cutoff_value || (item as any).cutoffValue}". Value must be a non-negative number.`);
      return;
    }

    // 3. Category validation & normalization
    const catNorm = normalizeCategoryKey(item.category || '');
    if (catNorm.isAmbiguous) {
      warnings.push(`Row ${rowNum}: Missing category name.`);
    }

    // 4. Max marks check
    let maxMarks: number | undefined = undefined;
    if (item.max_marks !== undefined && item.max_marks !== null && String(item.max_marks).trim() !== '') {
      const parsedMax = typeof item.max_marks === 'number' ? item.max_marks : parseFloat(String(item.max_marks));
      if (!isNaN(parsedMax) && parsedMax > 0) {
        maxMarks = parsedMax;
        if (numCutoff > parsedMax) {
          warnings.push(`Row ${rowNum}: Cutoff value (${numCutoff}) exceeds specified max marks (${parsedMax}).`);
        }
      }
    }

    sanitizedRecords.push({
      year: numYear,
      category: catNorm.category,
      cutoff_value: numCutoff,
      stage: item.stage?.trim() || undefined,
      discipline: item.discipline?.trim() || undefined,
      post: item.post?.trim() || undefined,
      zone: item.zone?.trim() || undefined,
      region: item.region?.trim() || undefined,
      max_marks: maxMarks,
      cutoff_type: item.cutoff_type?.trim() || undefined,
      notes: item.notes?.trim() || undefined,
    });
  });

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    sanitizedRecords,
  };
}

/**
 * Returns human-readable source label respecting verification status.
 * Requirement 8: Do NOT call the image/table "official" unless dataset.is_verified === true.
 */
export function getCutoffSourceLabel(dataset: Pick<LiveFormCutoffDataset, 'is_verified' | 'source_name'>): {
  buttonLabel: string;
  badgeLabel: string;
  isOfficial: boolean;
} {
  const isOfficial = dataset.is_verified === true;
  return {
    buttonLabel: isOfficial ? 'View Original Cutoff Table' : 'View Source Table',
    badgeLabel: isOfficial ? 'Verified Official Source' : 'Historical Archive',
    isOfficial,
  };
}

export interface ExtractedCutoffItem {
  year?: number;
  stage?: string;
  zone?: string;
  discipline?: string;
  post?: string;
  category: string;
  cutoff_value: number;
  max_marks?: number;
  confidence?: 'high' | 'medium' | 'low';
  needs_review?: boolean;
  review_reason?: string;
}

export interface ExtractedReviewRow {
  id: string;
  year: number;
  zone: string;
  discipline: string;
  stage?: string;
  UR?: string;
  OBC?: string;
  EWS?: string;
  SC?: string;
  ST?: string;
  confidence: 'high' | 'medium' | 'low';
  needs_review: boolean;
  review_reason?: string;
  cell_flags?: Record<string, { needs_review: boolean; reason?: string }>;
  [key: string]: any;
}

export interface CutoffConflictItem {
  existing: LiveFormCutoffRecord;
  incoming: LiveFormCutoffRecord;
  matchKey: string;
}

export interface CutoffDuplicateDetectionResult {
  hasDuplicates: boolean;
  duplicateCount: number;
  conflicts: CutoffConflictItem[];
  nonDuplicates: LiveFormCutoffRecord[];
}

/**
 * Computes a standardized match key for a cutoff record to identify duplicates.
 * Records match when they have the same: year, stage, zone/region, discipline/post, and category.
 */
export function getCutoffRecordMatchKey(r: Partial<LiveFormCutoffRecord>): string {
  const year = r.year || 0;
  const stage = (r.stage || '').trim().toLowerCase();
  const zone = (r.zone || r.region || '').trim().toLowerCase();
  const discipline = (r.discipline || r.post || '').trim().toLowerCase();
  const category = (r.category || '').trim().toUpperCase();

  return `${year}::${stage}::${zone}::${discipline}::${category}`;
}

/**
 * Detects duplicate entries between existing dataset records and incoming candidate records.
 */
export function detectCutoffDuplicates(
  existing: LiveFormCutoffRecord[] = [],
  incoming: LiveFormCutoffRecord[] = []
): CutoffDuplicateDetectionResult {
  const existingMap = new Map<string, LiveFormCutoffRecord>();
  existing.forEach((rec) => {
    const key = getCutoffRecordMatchKey(rec);
    existingMap.set(key, rec);
  });

  const conflicts: CutoffConflictItem[] = [];
  const nonDuplicates: LiveFormCutoffRecord[] = [];

  incoming.forEach((inRec) => {
    const key = getCutoffRecordMatchKey(inRec);
    const existingMatch = existingMap.get(key);
    if (existingMatch) {
      conflicts.push({
        existing: existingMatch,
        incoming: inRec,
        matchKey: key,
      });
    } else {
      nonDuplicates.push(inRec);
    }
  });

  return {
    hasDuplicates: conflicts.length > 0,
    duplicateCount: conflicts.length,
    conflicts,
    nonDuplicates,
  };
}

/**
 * Merges incoming candidate records into existing records with conflict resolution strategy.
 * - 'replace': overwrites existing conflicting records with incoming values.
 * - 'keep_existing': preserves existing records and appends non-duplicate incoming records.
 */
export function mergeCutoffRecords(
  existing: LiveFormCutoffRecord[] = [],
  incoming: LiveFormCutoffRecord[] = [],
  strategy: 'replace' | 'keep_existing' = 'replace'
): LiveFormCutoffRecord[] {
  if (strategy === 'keep_existing') {
    const existingKeys = new Set(existing.map((r) => getCutoffRecordMatchKey(r)));
    const filteredIncoming = incoming.filter((r) => !existingKeys.has(getCutoffRecordMatchKey(r)));
    return [...existing, ...filteredIncoming].sort((a, b) => b.year - a.year);
  }

  // Strategy === 'replace'
  const incomingMap = new Map<string, LiveFormCutoffRecord>();
  incoming.forEach((r) => {
    incomingMap.set(getCutoffRecordMatchKey(r), r);
  });

  // Keep existing items that do not collide with incoming
  const updatedList: LiveFormCutoffRecord[] = existing.filter((r) => !incomingMap.has(getCutoffRecordMatchKey(r)));

  // Add all incoming (replacing collided ones, plus brand new ones)
  updatedList.push(...incoming);

  return updatedList.sort((a, b) => b.year - a.year);
}

/**
 * Converts flat extracted AI records into grouped review matrix rows
 * supporting dynamic categories (UR, OBC, EWS, SC, ST, ESM, OH, HH, VH, PwBD, etc.)
 * for user-friendly inline review and editing.
 */
export function convertAiRecordsToReviewRows(
  records: ExtractedCutoffItem[] = [],
  defaultYear?: number
): ExtractedReviewRow[] {
  const currentYear = new Date().getFullYear();
  const fallbackYear = defaultYear || currentYear;

  // Group by (year, zone, discipline, stage)
  const groupMap = new Map<string, ExtractedReviewRow>();

  records.forEach((rec, idx) => {
    const year = rec.year && rec.year >= 1990 ? rec.year : fallbackYear;
    const zone = rec.zone?.trim() || '';
    const discipline = rec.discipline?.trim() || rec.post?.trim() || '';
    const stage = rec.stage?.trim() || undefined;
    const groupKey = `${year}::${zone.toLowerCase()}::${discipline.toLowerCase()}::${(stage || '').toLowerCase()}`;

    let row = groupMap.get(groupKey);
    if (!row) {
      row = {
        id: `extracted-row-${idx}-${Date.now()}`,
        year,
        zone,
        discipline,
        stage,
        confidence: rec.confidence || 'high',
        needs_review: !!rec.needs_review,
        review_reason: rec.review_reason,
        cell_flags: {},
      };
      groupMap.set(groupKey, row);
    }

    // Category mapping: preserves any valid category string
    const catNorm = normalizeCategoryKey(rec.category);
    const catKey = catNorm.category;
    const rawScore = (rec as any).cutoffValue !== undefined ? (rec as any).cutoffValue : rec.cutoff_value;
    const scoreVal = typeof rawScore === 'number' && !isNaN(rawScore)
      ? String(rawScore)
      : '';

    // Assign dynamically to row for any category (UR, OBC, ESM, OH, etc.)
    (row as any)[catKey] = scoreVal;

    // If item had uncertainty, escalate row review flag
    if (rec.needs_review || rec.confidence === 'low' || catNorm.isAmbiguous) {
      row.needs_review = true;
      if (row.confidence !== 'low') {
        row.confidence = rec.confidence || 'medium';
      }
      if (!row.review_reason && rec.review_reason) {
        row.review_reason = rec.review_reason;
      }
      if (!row.cell_flags) row.cell_flags = {};
      row.cell_flags[catKey] = {
        needs_review: true,
        reason: rec.review_reason || (catNorm.isAmbiguous ? `Ambiguous category "${rec.category}"` : undefined),
      };
    }
  });

  return Array.from(groupMap.values());
}

/**
 * Canonical extracted cutoff entry format requested by extraction prompt.
 */
export interface ExtractedCutoffEntry {
  year: number;
  zone: string;
  discipline: string;
  category: string;
  cutoffValue: number;
  stage?: string;
  maxMarks?: number;
  confidence?: 'high' | 'medium' | 'low';
  needs_review?: boolean;
  review_reason?: string;
}

/**
 * Converts edited review rows back into candidate LiveFormCutoffRecord items
 * across all category columns without discarding non-standard ones.
 */
export function convertReviewRowsToCandidateRecords(
  rows: ExtractedReviewRow[] = [],
  defaultStage?: string,
  defaultMaxMarks?: number,
  defaultCutoffType?: string,
  categoryColumns?: string[]
): Partial<LiveFormCutoffRecord>[] {
  const candidateRecords: Partial<LiveFormCutoffRecord>[] = [];
  const systemKeys = new Set(['id', 'year', 'zone', 'discipline', 'stage', 'confidence', 'needs_review', 'review_reason', 'cell_flags']);

  rows.forEach((row) => {
    const year = typeof row.year === 'number' ? row.year : parseInt(String(row.year || ''), 10);
    const stage = row.stage || defaultStage;
    const zone = row.zone?.trim() || undefined;
    const discipline = row.discipline?.trim() || undefined;

    const catsToCheck = categoryColumns && categoryColumns.length > 0
      ? categoryColumns
      : Array.from(new Set([
          ...STANDARD_CATEGORIES,
          ...Object.keys(row).filter((k) => !systemKeys.has(k)),
        ]));

    catsToCheck.forEach((cat) => {
      const valStr = String((row as any)[cat] || '').trim();
      if (valStr !== '') {
        const num = parseFloat(valStr);
        if (!isNaN(num) && num >= 0) {
          candidateRecords.push({
            year,
            category: cat,
            cutoff_value: num,
            stage,
            discipline,
            zone,
            max_marks: defaultMaxMarks,
            cutoff_type: defaultCutoffType,
          });
        }
      }
    });
  });

  return candidateRecords;
}

export interface CutoffExtractionResponse {
  success: boolean;
  error?: string;
  details?: string;
  message?: string;
  provider?: 'gemini' | 'openai' | 'mock';
  raw_title?: string;
  dataset_title?: string;
  detected_year?: number;
  detected_stage?: string;
  detected_max_marks?: number;
  detected_score_type?: string;
  detected_categories?: string[];
  datasets?: Array<{
    title: string;
    stage?: string;
    discipline?: string;
    entries: ExtractedCutoffEntry[];
    records: ExtractedCutoffItem[];
  }>;
  entries: ExtractedCutoffEntry[];
  records: ExtractedCutoffItem[];
  reviewRows?: ExtractedReviewRow[];
  warnings: string[];
  confidence_summary: {
    total_records: number;
    high_confidence: number;
    needs_review_count: number;
  };
}

/**
 * Parses, normalizes, and validates raw AI response JSON
 * Handles:
 * 1. Strict schema with entries array containing `categoryScores` dictionary
 * 2. Flat schema with individual entries
 * 3. Multi-year extraction
 * 4. Dynamic category preservation (UR, OBC, EWS, SC, ST, ESM, OH, HH, VH, PwBD, etc.)
 * 5. Full float precision (never rounds 144.25858 to 144 or 144.26)
 */
export function parseAiJsonResponse(
  rawJsonText: string,
  provider: 'gemini' | 'openai' | 'mock' = 'mock',
  fallbackYear?: number
): CutoffExtractionResponse {
  const emptySummary = { total_records: 0, high_confidence: 0, needs_review_count: 0 };
  const trimmedInput = (rawJsonText || '').trim();

  if (!trimmedInput) {
    return {
      success: false,
      error: 'EMPTY_EXTRACTION',
      details: 'Vision provider returned an empty response.',
      message: 'Vision provider returned an empty response.',
      entries: [],
      records: [],
      warnings: ['Received empty output from vision model.'],
      confidence_summary: emptySummary,
    };
  }

  try {
    // Strip markdown code fences if wrapped
    let cleanJson = trimmedInput;
    if (cleanJson.startsWith('```json')) {
      cleanJson = cleanJson.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
    } else if (cleanJson.startsWith('```')) {
      cleanJson = cleanJson.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }

    let parsed: any;
    try {
      parsed = JSON.parse(cleanJson);
    } catch (jsonErr: any) {
      return {
        success: false,
        error: 'INVALID_AI_JSON',
        details: `Vision provider returned invalid JSON: ${jsonErr.message}`,
        message: 'Vision provider returned invalid JSON syntax.',
        entries: [],
        records: [],
        warnings: [`JSON Parse Error: ${jsonErr.message}`],
        confidence_summary: emptySummary,
      };
    }

    // Support multiple datasets if AI identified distinct post groups/tables
    const detectedDatasets: any[] = Array.isArray(parsed?.datasets) ? parsed.datasets : [];

    // Support both `entries` (new canonical) and `records` (legacy/alternative) or direct array
    const rawItems: any[] = Array.isArray(parsed?.entries)
      ? parsed.entries
      : Array.isArray(parsed?.records)
      ? parsed.records
      : Array.isArray(parsed)
      ? parsed
      : detectedDatasets.length > 0 && Array.isArray(detectedDatasets[0]?.entries)
      ? detectedDatasets[0].entries
      : [];

    if (rawItems.length === 0) {
      return {
        success: false,
        error: 'EMPTY_EXTRACTION',
        details: 'No cutoff rows detected in the provided table.',
        message: 'No cutoff rows could be identified in the image or document.',
        entries: [],
        records: [],
        warnings: ['Parsed JSON contained zero table rows.'],
        confidence_summary: emptySummary,
      };
    }

    const currentYear = new Date().getFullYear();
    const defaultYear = parsed.detected_year || fallbackYear || currentYear;
    const detectedStage = parsed.detected_stage || parsed.stage || undefined;
    const datasetTitle = parsed.datasetTitle || parsed.dataset_title || parsed.raw_title || undefined;
    const detectedMaxMarks = parsed.maxMarks || parsed.max_marks || undefined;
    const detectedScoreType = parsed.scoreType || parsed.score_type || undefined;

    // Unpack year-grouped entries if using `categoryScores` dictionary format
    const flatCandidateItems: any[] = [];
    rawItems.forEach((item: any) => {
      if (item && item.categoryScores && typeof item.categoryScores === 'object') {
        const itemYear = item.year || defaultYear;
        const itemZone = item.zone || item.region || 'All Zones';
        const itemDiscipline = item.discipline || item.post || 'General / All Posts';
        const itemStage = item.stage || detectedStage;
        const itemMax = item.maxMarks || item.max_marks || detectedMaxMarks;
        Object.entries(item.categoryScores).forEach(([catKey, catVal]) => {
          flatCandidateItems.push({
            year: itemYear,
            zone: itemZone,
            discipline: itemDiscipline,
            stage: itemStage,
            category: catKey,
            cutoffValue: catVal,
            maxMarks: itemMax,
            confidence: item.confidence,
            needs_review: item.needs_review,
            review_reason: item.review_reason,
          });
        });
      } else {
        flatCandidateItems.push(item);
      }
    });

    const sanitizedEntries: ExtractedCutoffEntry[] = [];
    const sanitizedRecords: ExtractedCutoffItem[] = [];
    const warnings: string[] = Array.isArray(parsed.warnings) ? [...parsed.warnings] : [];
    const seenCombos = new Set<string>();
    const allCategories = new Set<string>();

    let highConfCount = 0;
    let needsReviewCount = 0;

    for (let i = 0; i < flatCandidateItems.length; i++) {
      const item = flatCandidateItems[i];
      const rowIdx = i + 1;

      // 1. Cutoff Value extraction: support both `cutoffValue` and `cutoff_value`
      const rawVal = item.cutoffValue !== undefined ? item.cutoffValue : item.cutoff_value;
      if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '') {
        warnings.push(`Row ${rowIdx}: Missing cutoff value — row skipped.`);
        continue;
      }

      const cutoffVal = typeof rawVal === 'number' ? rawVal : parseFloat(String(rawVal).replace(/[^0-9.-]/g, ''));
      if (typeof cutoffVal !== 'number' || isNaN(cutoffVal) || !isFinite(cutoffVal) || cutoffVal < 0) {
        warnings.push(`Row ${rowIdx}: Non-numeric or invalid cutoff value "${rawVal}" — row skipped.`);
        continue;
      }

      // 2. Year extraction and validation
      const rawYear = item.year !== undefined ? item.year : defaultYear;
      const numYear = typeof rawYear === 'number' ? Math.round(rawYear) : parseInt(String(rawYear || ''), 10);
      if (isNaN(numYear) || numYear < 1990 || numYear > currentYear + 2) {
        warnings.push(`Row ${rowIdx}: Invalid examination year "${rawYear}" — row skipped.`);
        continue;
      }

      // 3. Category extraction and normalization
      const rawCat = String(item.category || '').trim();
      if (!rawCat) {
        warnings.push(`Row ${rowIdx}: Missing category identifier — row skipped.`);
        continue;
      }
      const catNorm = normalizeCategoryKey(rawCat);
      allCategories.add(catNorm.category);

      // 4. Zone & Discipline
      const zone = (String(item.zone || item.region || '').trim()) || 'All Zones';
      const discipline = (String(item.discipline || item.post || '').trim()) || 'General / All Posts';

      // 5. Duplicate detection within image table entries
      const comboKey = `${numYear}::${zone.toLowerCase()}::${discipline.toLowerCase()}::${catNorm.category}`;
      if (seenCombos.has(comboKey)) {
        warnings.push(
          `Row ${rowIdx}: Duplicate entry detected for Year ${numYear}, Zone "${zone}", Discipline "${discipline}", Category "${catNorm.category}". Preserved first occurrence.`
        );
        continue;
      }
      seenCombos.add(comboKey);

      // 6. Confidence & review flags
      let confidence: 'high' | 'medium' | 'low' = 'high';
      if (item.confidence === 'low' || item.confidence === 'medium') {
        confidence = item.confidence;
      } else if (catNorm.isAmbiguous) {
        confidence = 'medium';
      }

      const maxMarks = typeof item.maxMarks === 'number' && item.maxMarks > 0
        ? item.maxMarks
        : typeof item.max_marks === 'number' && item.max_marks > 0
        ? item.max_marks
        : detectedMaxMarks;

      let isSuspiciousScore = false;
      if (maxMarks && cutoffVal > maxMarks) {
        isSuspiciousScore = true;
        warnings.push(`Row ${rowIdx}: Score ${cutoffVal} exceeds maximum marks (${maxMarks}).`);
      }

      const needsReview = Boolean(item.needs_review || confidence === 'low' || catNorm.isAmbiguous || isSuspiciousScore);
      let reviewReason = item.review_reason || undefined;
      if (isSuspiciousScore && !reviewReason) {
        reviewReason = `Score ${cutoffVal} exceeds maximum marks (${maxMarks}).`;
      } else if (catNorm.isAmbiguous && !reviewReason) {
        reviewReason = `Ambiguous category identifier "${rawCat}". Normalizes to ${catNorm.category}.`;
      }

      if (needsReview) {
        needsReviewCount++;
      } else {
        highConfCount++;
      }

      // Preserve exact numeric decimal precision without rounding (e.g. 144.25858)
      const finalCutoff = cutoffVal;

      // Canonical entry (matching user expected schema)
      sanitizedEntries.push({
        year: numYear,
        zone,
        discipline,
        category: catNorm.category,
        cutoffValue: finalCutoff,
        stage: item.stage?.trim() || detectedStage,
        maxMarks,
        confidence,
        needs_review: needsReview,
        review_reason: reviewReason,
      });

      // Backward compatible item
      sanitizedRecords.push({
        year: numYear,
        stage: item.stage?.trim() || detectedStage,
        zone,
        discipline,
        post: item.post?.trim() || undefined,
        category: catNorm.category,
        cutoff_value: finalCutoff,
        max_marks: maxMarks,
        confidence,
        needs_review: needsReview,
        review_reason: reviewReason,
      });
    }

    if (sanitizedEntries.length === 0) {
      return {
        success: false,
        error: 'SCHEMA_VALIDATION_FAILED',
        details: 'None of the extracted rows satisfied schema validation rules.',
        message: 'Could not validate cutoff records from this table.',
        entries: [],
        records: [],
        warnings,
        confidence_summary: emptySummary,
      };
    }

    return {
      success: true,
      provider,
      raw_title: parsed.raw_title || undefined,
      dataset_title: datasetTitle,
      detected_year: parsed.detected_year || undefined,
      detected_stage: detectedStage,
      detected_max_marks: detectedMaxMarks,
      detected_score_type: detectedScoreType,
      detected_categories: Array.from(allCategories),
      entries: sanitizedEntries,
      records: sanitizedRecords,
      warnings,
      confidence_summary: {
        total_records: sanitizedEntries.length,
        high_confidence: highConfCount,
        needs_review_count: needsReviewCount,
      },
    };
  } catch (err: any) {
    return {
      success: false,
      error: 'NORMALIZATION_FAILED',
      details: `Unexpected error normalizing extraction response: ${err.message}`,
      message: 'Failed to process extracted cutoff data.',
      entries: [],
      records: [],
      warnings: [err.message],
      confidence_summary: emptySummary,
    };
  }
}


