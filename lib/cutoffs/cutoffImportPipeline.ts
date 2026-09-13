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
];

export const MAX_CUTOFF_IMAGE_SIZE_BYTES = 15 * 1024 * 1024; // 15MB

export const STANDARD_CATEGORIES = ['UR', 'OBC', 'EWS', 'SC', 'ST'] as const;

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates cutoff table image file format and size.
 */
export function validateCutoffImageFile(file: { type: string; size: number; name?: string }): ImageValidationResult {
  if (!file) {
    return { valid: false, error: 'No image file provided.' };
  }

  const normalizedType = (file.type || '').toLowerCase();
  const fileName = (file.name || '').toLowerCase();

  const isMimeValid = SUPPORTED_CUTOFF_IMAGE_MIME_TYPES.includes(normalizedType);
  const isExtensionValid = /\.(jpg|jpeg|png|webp)$/i.test(fileName);

  if (!isMimeValid && !isExtensionValid) {
    return {
      valid: false,
      error: 'Unsupported image format. Allowed formats: JPG, JPEG, PNG, WEBP.',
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

  const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'png';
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
  DIVYANG: 'PWD',
  PH: 'PWD',
  ESM: 'ESM',
  'EX-SERVICEMEN': 'ESM',
};

export interface NormalizedCategoryResult {
  category: string;
  isStandard: boolean;
  isAmbiguous: boolean;
  original: string;
}

/**
 * Normalizes category identifiers while preserving and flagging non-standard categories.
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

  // Category is unknown/ambiguous
  return {
    category: trimmed,
    isStandard: false,
    isAmbiguous: true,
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

    // 2. Cutoff Value validation
    const numCutoff = typeof item.cutoff_value === 'number' ? item.cutoff_value : parseFloat(String(item.cutoff_value || ''));
    if (typeof numCutoff !== 'number' || isNaN(numCutoff) || numCutoff < 0) {
      errors.push(`Row ${rowNum}: Invalid cutoff score "${item.cutoff_value}". Value must be a non-negative number.`);
      return;
    }

    // 3. Category validation & normalization
    const catNorm = normalizeCategoryKey(item.category || '');
    if (catNorm.isAmbiguous) {
      warnings.push(`Row ${rowNum}: Ambiguous category "${item.category}". Flagged for admin verification.`);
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
      cutoff_value: Number(numCutoff.toFixed(2)),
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
 * Converts flat extracted AI records into grouped review matrix rows (UR, OBC, EWS, SC, ST)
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

    // Category mapping
    const catNorm = normalizeCategoryKey(rec.category);
    const catKey = catNorm.category;
    const scoreVal = typeof rec.cutoff_value === 'number' && !isNaN(rec.cutoff_value)
      ? String(rec.cutoff_value)
      : '';

    if (STANDARD_CATEGORIES.includes(catKey as any)) {
      (row as any)[catKey] = scoreVal;
    }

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
 * Converts edited review rows back into candidate LiveFormCutoffRecord items.
 */
export function convertReviewRowsToCandidateRecords(
  rows: ExtractedReviewRow[] = [],
  defaultStage?: string,
  defaultMaxMarks?: number,
  defaultCutoffType?: string
): Partial<LiveFormCutoffRecord>[] {
  const candidateRecords: Partial<LiveFormCutoffRecord>[] = [];

  rows.forEach((row) => {
    const year = typeof row.year === 'number' ? row.year : parseInt(String(row.year || ''), 10);
    const stage = row.stage || defaultStage;
    const zone = row.zone?.trim() || undefined;
    const discipline = row.discipline?.trim() || undefined;

    STANDARD_CATEGORIES.forEach((cat) => {
      const valStr = String((row as any)[cat] || '').trim();
      if (valStr !== '') {
        const num = parseFloat(valStr);
        if (!isNaN(num)) {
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
  message?: string;
  provider?: 'gemini' | 'openai' | 'mock';
  raw_title?: string;
  detected_year?: number;
  detected_stage?: string;
  records: ExtractedCutoffItem[];
  confidence_summary: {
    total_records: number;
    high_confidence: number;
    needs_review_count: number;
  };
}

/**
 * Parses, normalizes, and validates raw AI response JSON
 */
export function parseAiJsonResponse(
  rawJsonText: string,
  provider: 'gemini' | 'openai' | 'mock' = 'mock',
  fallbackYear?: number
): CutoffExtractionResponse {
  try {
    // Strip markdown code fences if wrapped
    let cleanJson = (rawJsonText || '').trim();
    if (cleanJson.startsWith('```json')) {
      cleanJson = cleanJson.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
    } else if (cleanJson.startsWith('```')) {
      cleanJson = cleanJson.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }

    const parsed = JSON.parse(cleanJson);
    const rawRecords: any[] = Array.isArray(parsed.records) ? parsed.records : [];

    const defaultYear = parsed.detected_year || fallbackYear || new Date().getFullYear();
    const detectedStage = parsed.detected_stage || undefined;

    const sanitizedItems: ExtractedCutoffItem[] = [];
    let highConfCount = 0;
    let needsReviewCount = 0;

    for (const item of rawRecords) {
      const cutoffVal = typeof item.cutoff_value === 'number'
        ? item.cutoff_value
        : parseFloat(String(item.cutoff_value || ''));

      // If no valid numeric cutoff value, skip item
      if (isNaN(cutoffVal) || cutoffVal < 0) {
        continue;
      }

      const catNorm = normalizeCategoryKey(item.category || '');
      const year = typeof item.year === 'number' && item.year >= 1990 ? item.year : defaultYear;

      let confidence: 'high' | 'medium' | 'low' = 'high';
      if (item.confidence === 'low' || item.confidence === 'medium') {
        confidence = item.confidence;
      } else if (catNorm.isAmbiguous) {
        confidence = 'medium';
      }

      const needsReview = Boolean(item.needs_review || confidence === 'low' || catNorm.isAmbiguous);
      let reviewReason = item.review_reason || undefined;

      if (catNorm.isAmbiguous && !reviewReason) {
        reviewReason = `Ambiguous category identifier "${item.category}". Normalizes to ${catNorm.category}.`;
      }

      if (needsReview) {
        needsReviewCount++;
      } else {
        highConfCount++;
      }

      sanitizedItems.push({
        year,
        stage: item.stage?.trim() || detectedStage,
        zone: item.zone?.trim() || undefined,
        discipline: item.discipline?.trim() || item.post?.trim() || undefined,
        post: item.post?.trim() || undefined,
        category: catNorm.category,
        cutoff_value: Number(cutoffVal.toFixed(2)),
        max_marks: typeof item.max_marks === 'number' && item.max_marks > 0 ? item.max_marks : undefined,
        confidence,
        needs_review: needsReview,
        review_reason: reviewReason,
      });
    }

    return {
      success: true,
      provider,
      raw_title: parsed.raw_title || undefined,
      detected_year: parsed.detected_year || undefined,
      detected_stage: detectedStage,
      records: sanitizedItems,
      confidence_summary: {
        total_records: sanitizedItems.length,
        high_confidence: highConfCount,
        needs_review_count: needsReviewCount,
      },
    };
  } catch (err: any) {
    return {
      success: false,
      error: 'INVALID_AI_JSON',
      message: `Failed to parse AI JSON response: ${err.message}`,
      records: [],
      confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
    };
  }
}


