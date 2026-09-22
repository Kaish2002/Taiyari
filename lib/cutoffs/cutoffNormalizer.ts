/**
 * Canonical Cutoff Dataset Normalizer
 * Bridges legacy schemas, camelCase JSON imports, API extraction payloads,
 * and current database JSONB structures into clean, strongly-typed LiveFormCutoffDataset instances.
 */

import type { LiveFormCutoffDataset, LiveFormCutoffRecord } from '@/lib/types';

/**
 * Standard default categories for common displays.
 */
export const DEFAULT_CORE_CATEGORIES = ['UR', 'OBC', 'EWS', 'SC', 'ST'] as const;

/**
 * Normalizes an array of raw datasets from any source (DB, JSON import, API).
 */
export function normalizeCutoffDatasets(rawDatasets: any): LiveFormCutoffDataset[] {
  if (!rawDatasets) return [];

  const list = Array.isArray(rawDatasets)
    ? rawDatasets
    : typeof rawDatasets === 'object'
    ? Object.keys(rawDatasets).length === 0
      ? []
      : [rawDatasets]
    : [];

  return list
    .map((ds, idx) => normalizeSingleDataset(ds, idx))
    .filter((ds): ds is LiveFormCutoffDataset => ds !== null);
}

/**
 * Normalizes a single cutoff dataset object.
 */
export function normalizeSingleDataset(rawDs: any, index = 0): LiveFormCutoffDataset | null {
  if (!rawDs || typeof rawDs !== 'object' || Object.keys(rawDs).length === 0) return null;

  const id = String(rawDs.id || rawDs.datasetId || `ds-${Date.now()}-${index}`);
  const title = String(rawDs.title || rawDs.datasetTitle || rawDs.name || `Cutoff Dataset ${index + 1}`).trim();
  const stage = String(rawDs.stage || rawDs.examStage || rawDs.stageName || 'Tier-I').trim();

  // Max Marks
  let maxMarks: number | undefined = undefined;
  const rawMax = rawDs.max_marks !== undefined ? rawDs.max_marks : rawDs.maxMarks;
  if (rawMax !== undefined && rawMax !== null && String(rawMax).trim() !== '') {
    const parsed = Number(rawMax);
    if (!isNaN(parsed) && parsed > 0) maxMarks = parsed;
  }

  // Score Type
  const cutoffType = String(rawDs.cutoff_type || rawDs.cutoffScoreType || 'Normalized Marks').trim();

  // Source & Verification
  const sourceName = rawDs.source_name || rawDs.sourceName ? String(rawDs.source_name || rawDs.sourceName).trim() : undefined;
  const sourceUrl = rawDs.source_url || rawDs.sourceUrl ? String(rawDs.source_url || rawDs.sourceUrl).trim() : undefined;
  const sourceImageUrl = rawDs.source_image_url || rawDs.sourceImageUrl || rawDs.imageUrl ? String(rawDs.source_image_url || rawDs.sourceImageUrl || rawDs.imageUrl).trim() : undefined;
  const sourceImagePath = rawDs.source_image_path || rawDs.sourceImagePath ? String(rawDs.source_image_path || rawDs.sourceImagePath).trim() : undefined;
  const sourceImageName = rawDs.source_image_name || rawDs.sourceImageName ? String(rawDs.source_image_name || rawDs.sourceImageName).trim() : undefined;
  const sourceImageSize = rawDs.source_image_size || rawDs.sourceImageSize ? String(rawDs.source_image_size || rawDs.sourceImageSize).trim() : undefined;
  const uploadedAt = rawDs.uploaded_at || rawDs.uploadedAt ? String(rawDs.uploaded_at || rawDs.uploadedAt).trim() : undefined;

  // Flags: respect both boolean and truthy variations
  const isVerified = rawDs.is_verified !== undefined
    ? Boolean(rawDs.is_verified)
    : rawDs.verifiedOfficialSource !== undefined
    ? Boolean(rawDs.verifiedOfficialSource)
    : false;

  const isEnabled = rawDs.is_enabled !== undefined
    ? Boolean(rawDs.is_enabled)
    : rawDs.datasetPubliclyActive !== undefined
    ? Boolean(rawDs.datasetPubliclyActive)
    : true;

  const verifiedDate = rawDs.verified_date || rawDs.verificationDate || rawDs.verifiedDate
    ? String(rawDs.verified_date || rawDs.verificationDate || rawDs.verifiedDate).trim()
    : undefined;

  const notes = rawDs.notes ? String(rawDs.notes).trim() : '';

  // Parse records from `records` OR `entries`
  const rawItems = Array.isArray(rawDs.records)
    ? rawDs.records
    : Array.isArray(rawDs.entries)
    ? rawDs.entries
    : [];

  const records: LiveFormCutoffRecord[] = [];
  const disciplinesSet = new Set<string>();
  const zonesSet = new Set<string>();
  const categoriesSet = new Set<string>();

  // Support dataset-level year-grouped categoryScores: { "2025": { UR: 156.42531, ... } }
  if (rawDs.categoryScores && typeof rawDs.categoryScores === 'object' && !Array.isArray(rawDs.categoryScores)) {
    Object.entries(rawDs.categoryScores).forEach(([yearKey, scoresObj]) => {
      const year = Number(yearKey);
      if (isNaN(year) || year < 1990 || !scoresObj || typeof scoresObj !== 'object') return;
      Object.entries(scoresObj as Record<string, any>).forEach(([catKey, scoreVal]) => {
        const catTrimmed = String(catKey).trim();
        if (!catTrimmed) return;
        const numScore = parseScoreValue(scoreVal);
        if (numScore === null) return;
        categoriesSet.add(catTrimmed);
        records.push({
          year,
          category: catTrimmed,
          cutoff_value: numScore,
          stage,
          max_marks: maxMarks,
          cutoff_type: cutoffType,
        });
      });
    });
  }

  rawItems.forEach((item: any) => {
    if (!item || typeof item !== 'object') return;

    // Check if this item uses year-grouped `categoryScores` dictionary
    // e.g. { year: 2025, categoryScores: { UR: 144.25858, OBC: 143.83055 } }
    if (item.categoryScores && typeof item.categoryScores === 'object') {
      const year = Number(item.year);
      if (isNaN(year) || year < 1990) return;

      const discipline = item.discipline ? String(item.discipline).trim() : undefined;
      const zone = item.zone || item.region ? String(item.zone || item.region).trim() : undefined;
      const stageOverride = item.stage ? String(item.stage).trim() : stage;

      if (discipline) disciplinesSet.add(discipline);
      if (zone) zonesSet.add(zone);

      Object.entries(item.categoryScores).forEach(([catKey, scoreVal]) => {
        const catTrimmed = String(catKey).trim();
        if (!catTrimmed) return;

        const numScore = parseScoreValue(scoreVal);
        if (numScore === null) return;

        categoriesSet.add(catTrimmed);

        records.push({
          year,
          category: catTrimmed,
          cutoff_value: numScore,
          stage: stageOverride,
          discipline,
          zone,
          max_marks: maxMarks,
          cutoff_type: cutoffType,
          notes: item.notes ? String(item.notes).trim() : undefined,
        });
      });
      return;
    }

    // Otherwise standard flat record / entry
    const yearVal = item.year !== undefined ? Number(item.year) : undefined;
    if (yearVal === undefined || isNaN(yearVal) || yearVal < 1990) return;

    const rawCategory = String(item.category || '').trim();
    if (!rawCategory) return;

    const numScore = parseScoreValue(item.cutoff_value !== undefined ? item.cutoff_value : item.cutoffValue);
    if (numScore === null) return;

    const discipline = item.discipline || item.post ? String(item.discipline || item.post).trim() : undefined;
    const zone = item.zone || item.region ? String(item.zone || item.region).trim() : undefined;
    const recordStage = item.stage ? String(item.stage).trim() : stage;
    const recordMax = item.max_marks !== undefined ? Number(item.max_marks) : item.maxMarks !== undefined ? Number(item.maxMarks) : maxMarks;

    if (discipline) disciplinesSet.add(discipline);
    if (zone) zonesSet.add(zone);
    categoriesSet.add(rawCategory);

    records.push({
      year: yearVal,
      category: rawCategory,
      cutoff_value: numScore,
      stage: recordStage,
      discipline,
      zone,
      paper: item.paper ? String(item.paper).trim() : undefined,
      max_marks: !isNaN(Number(recordMax)) ? Number(recordMax) : undefined,
      cutoff_type: item.cutoff_type || item.cutoffType || cutoffType,
      candidates_qualified: item.candidates_qualified !== undefined ? Number(item.candidates_qualified) : undefined,
      notes: item.notes ? String(item.notes).trim() : undefined,
    });
  });

  // Sort descending by year
  records.sort((a, b) => b.year - a.year);

  // Available lists
  const availableDisciplines = Array.isArray(rawDs.available_disciplines) && rawDs.available_disciplines.length > 0
    ? rawDs.available_disciplines
    : Array.isArray(rawDs.availableDisciplines) && rawDs.availableDisciplines.length > 0
    ? rawDs.availableDisciplines
    : Array.from(disciplinesSet);

  const availableZones = Array.isArray(rawDs.available_zones) && rawDs.available_zones.length > 0
    ? rawDs.available_zones
    : Array.isArray(rawDs.availableZones) && rawDs.availableZones.length > 0
    ? rawDs.availableZones
    : Array.from(zonesSet);

  const availableCategories = Array.isArray(rawDs.available_categories) && rawDs.available_categories.length > 0
    ? rawDs.available_categories
    : Array.isArray(rawDs.availableCategories) && rawDs.availableCategories.length > 0
    ? rawDs.availableCategories
    : Array.from(categoriesSet);

  const integrityCheck = validateCutoffVerificationIntegrity({
    id,
    title,
    stage,
    max_marks: maxMarks,
    is_verified: isVerified,
    source_name: sourceName,
    source_url: sourceUrl || sourceImageUrl,
    verified_date: verifiedDate,
    records,
  });

  const finalIsVerified = isVerified && integrityCheck.canBeVerified;

  return {
    id,
    title,
    stage,
    max_marks: maxMarks,
    cutoff_type: cutoffType,
    available_disciplines: availableDisciplines,
    available_zones: availableZones,
    available_categories: availableCategories,
    records,
    source_name: sourceName,
    source_url: sourceUrl,
    source_image_url: sourceImageUrl,
    source_image_path: sourceImagePath,
    source_image_name: sourceImageName,
    source_image_size: sourceImageSize,
    uploaded_at: uploadedAt,
    is_verified: finalIsVerified,
    verified_date: verifiedDate,
    notes,
    is_enabled: isEnabled,
  };
}

export interface VerificationIntegrityResult {
  canBeVerified: boolean;
  issues: string[];
}

/**
 * Strictly verifies whether a cutoff dataset satisfies official verification criteria.
 * Prevents placeholder, synthetic, or unverified seed data from being marked as is_verified=true.
 */
export function validateCutoffVerificationIntegrity(
  dataset: Partial<LiveFormCutoffDataset>,
  currentYear = new Date().getFullYear()
): VerificationIntegrityResult {
  const issues: string[] = [];

  if (!dataset.is_verified) {
    return { canBeVerified: true, issues: [] };
  }

  // 1. Source name checks
  const sourceName = (dataset.source_name || '').trim().toLowerCase();
  const genericTerms = ['placeholder', 'test', 'demo', 'sample', 'example', 'fake', 'seed', 'mock'];
  if (!sourceName) {
    issues.push('Verified datasets must specify a non-empty official source name.');
  } else if (genericTerms.some((term) => sourceName.includes(term))) {
    issues.push(`Source name contains generic/placeholder term: "${dataset.source_name}".`);
  }

  // 2. Source URL checks
  const sourceUrl = (dataset.source_url || dataset.source_image_url || '').trim();
  if (!sourceUrl) {
    issues.push('Verified datasets must provide an authentic official source URL or storage document.');
  } else if (!sourceUrl.startsWith('http://') && !sourceUrl.startsWith('https://') && !sourceUrl.startsWith('/')) {
    issues.push('Source URL must be a valid HTTP(S) link or relative storage path.');
  }

  // 3. Verification date checks
  const verifiedDate = (dataset.verified_date || '').trim();
  if (!verifiedDate || !/^\d{4}-\d{2}-\d{2}$/.test(verifiedDate)) {
    issues.push('Verified datasets must include a valid verification date in YYYY-MM-DD format.');
  }

  // 4. Record checks
  const records = dataset.records || [];
  if (records.length === 0) {
    issues.push('Verified datasets cannot be marked verified with zero records.');
  }

  // 5. Future or unannounced exam year records cannot be marked verified
  for (const rec of records) {
    if (rec.year > currentYear) {
      issues.push(`Record year ${rec.year} exceeds current examination cycle (${currentYear}). Future exam cutoffs cannot be verified.`);
    }
    if (rec.cutoff_value === undefined || rec.cutoff_value === null || isNaN(rec.cutoff_value) || rec.cutoff_value <= 0) {
      issues.push(`Invalid non-positive cutoff value for year ${rec.year}, category ${rec.category}.`);
    }
    if (dataset.max_marks && rec.cutoff_value > dataset.max_marks) {
      issues.push(`Cutoff score ${rec.cutoff_value} exceeds maximum marks (${dataset.max_marks}) for year ${rec.year}, category ${rec.category}.`);
    }
  }

  return {
    canBeVerified: issues.length === 0,
    issues,
  };
}

/**
 * Safely parses score to float while strictly preserving official precision.
 * Does NOT round or truncate decimals (e.g. 144.25858 remains 144.25858).
 */
export function parseScoreValue(val: any): number | null {
  if (val === undefined || val === null) return null;
  if (typeof val === 'number') {
    return isNaN(val) || !isFinite(val) || val < 0 ? null : val;
  }
  const str = String(val).trim();
  if (!str) return null;
  const parsed = parseFloat(str.replace(/[^0-9.-]/g, ''));
  if (isNaN(parsed) || !isFinite(parsed) || parsed < 0) return null;
  return parsed;
}

/**
 * Normalizes a single raw record object into a canonical LiveFormCutoffRecord.
 */
export function normalizeCutoffRecord(item: any, fallbackStage = 'Tier-I'): LiveFormCutoffRecord | null {
  if (!item || typeof item !== 'object') return null;
  const yearVal = item.year !== undefined ? Number(item.year) : undefined;
  if (yearVal === undefined || isNaN(yearVal) || yearVal < 1990) return null;

  const rawCategory = String(item.category || '').trim();
  if (!rawCategory) return null;

  const numScore = parseScoreValue(item.cutoff_value !== undefined ? item.cutoff_value : item.cutoffValue);
  if (numScore === null) return null;

  return {
    year: yearVal,
    category: rawCategory,
    cutoff_value: numScore,
    stage: item.stage ? String(item.stage).trim() : fallbackStage,
    discipline: item.discipline || item.post ? String(item.discipline || item.post).trim() : undefined,
    zone: item.zone || item.region ? String(item.zone || item.region).trim() : undefined,
    paper: item.paper ? String(item.paper).trim() : undefined,
    max_marks: item.max_marks !== undefined ? Number(item.max_marks) : item.maxMarks !== undefined ? Number(item.maxMarks) : undefined,
    cutoff_type: item.cutoff_type || item.cutoffType || 'Normalized Marks',
    candidates_qualified: item.candidates_qualified !== undefined ? Number(item.candidates_qualified) : undefined,
    notes: item.notes ? String(item.notes).trim() : undefined,
  };
}

export { normalizeSingleDataset as normalizeCutoffDataset };
