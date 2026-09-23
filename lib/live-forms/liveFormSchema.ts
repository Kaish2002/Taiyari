/**
 * Taiyarii Live Government Forms Canonical JSON Import Schema (v1.0)
 * Validation engine, TypeScript interfaces, and issue classification.
 */

import type { LiveFormCategory } from '../types.ts';
import { validateCutoffVerificationIntegrity, normalizeSingleDataset } from '../cutoffs/cutoffNormalizer.ts';

export const SUPPORTED_SCHEMA_VERSION = '1.0';

export const LIVE_FORM_CATEGORIES: LiveFormCategory[] = [
  'SSC',
  'Banking',
  'Railways',
  'UPSC',
  'CUET',
  'NEET',
  'Defence',
  'Teaching',
  'Police',
  'State Government',
  'University',
  'Other',
];

export interface ValidationIssue {
  severity: 'error' | 'warning' | 'info';
  section: 'Overview' | 'Cutoff Trends' | 'Exam Guide' | 'Official Documents' | 'Lifecycle' | 'Quiz Config' | 'Schema';
  path: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  canImport: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  info: ValidationIssue[];
  summary: {
    importedSections: string[];
    cutoffDatasetsCount: number;
    cutoffEntriesCount: number;
    documentsCount: number;
    lifecycleEventsCount: number;
    quizQuestionsCount: number;
    hasExamGuide: boolean;
  };
  parsedData?: LiveFormJsonPayload;
}

// Canonical JSON Input Interfaces
export interface LiveFormJsonOverview {
  title?: string;
  slug?: string;
  organization?: string;
  category?: LiveFormCategory | string;
  description?: string;
  vacancies?: string | number;
  notificationDate?: string | null;
  notification_date?: string | null;
  examDate?: string;
  applicationStartDate?: string;
  application_start_date?: string;
  applicationLastDate?: string;
  application_last_date?: string;
  feePaymentLastDate?: string;
  fee_payment_last_date?: string;
  correctionStartDate?: string;
  correction_start_date?: string;
  correctionLastDate?: string;
  correction_last_date?: string;
  eligibilitySummary?: string;
  eligibility?: string;
  eligibility_summary?: string;
  educationalQualification?: string;
  educational_qualification?: string;
  education?: string;
  minAge?: number;
  maxAge?: number;
  age?: string | number | { min?: number; max?: number; asOnDate?: string; relaxation?: string };
  ageRelaxation?: string;
  age_relaxation?: string;
  ageAsOnDate?: string;
  age_as_on_date?: string;
  feeStructure?: string;
  applicationFee?: string;
  application_fee?: string;
  fee?: string | Record<string, any>;
  selectionProcess?: string;
  selection_process?: string;
  selection?: string;
  examPatternScheme?: string;
  examPattern?: string;
  exam_pattern?: string;
  officialWebsite?: string;
  official_website?: string;
  officialApplicationUrl?: string;
  official_application_url?: string;
  appUrl?: string;
  publicationStatus?: 'published' | 'draft' | string;
  publication_status?: 'published' | 'draft' | string;
  status?: 'published' | 'draft' | 'archived' | string;
  featured?: boolean;
}

export interface LiveFormJsonCutoffEntry {
  year: number;
  category: string;
  cutoffValue?: number;
  cutoff_value?: number;
  zone?: string;
  discipline?: string;
  stage?: string;
  paper?: string;
  maxMarks?: number;
  notes?: string;
}

export interface LiveFormJsonCutoffDataset {
  id?: string;
  datasetTitle?: string;
  title?: string;
  stage?: string;
  maxMarks?: number;
  max_marks?: number;
  cutoffScoreType?: string;
  cutoff_type?: string;
  sourceName?: string;
  source_name?: string;
  sourceUrl?: string;
  source_url?: string;
  sourceImageUrl?: string;
  source_image_url?: string;
  verifiedOfficialSource?: boolean;
  is_verified?: boolean;
  datasetPubliclyActive?: boolean;
  is_enabled?: boolean;
  verificationDate?: string;
  verified_date?: string;
  notes?: string;
  availableDisciplines?: string[];
  availableZones?: string[];
  availableCategories?: string[];
  entries?: LiveFormJsonCutoffEntry[];
  records?: LiveFormJsonCutoffEntry[];
  categoryScores?: Record<string, Record<string, number>>;
}

export interface LiveFormJsonSyllabusTopic {
  subject: string;
  topics: string[];
}

export interface LiveFormJsonStructuredExamGuide {
  overview?: string;
  eligibility?: string;
  ageLimit?: string;
  applicationProcess?: string[];
  examPattern?: string;
  syllabus?: LiveFormJsonSyllabusTopic[];
  preparationTips?: string[];
}

export interface LiveFormJsonDocument {
  title: string;
  documentType?: string;
  type?: string;
  url: string;
  downloadUrl?: string;
  download_url?: string;
  description?: string;
  fileSize?: string;
  file_size?: string;
  isOfficial?: boolean;
  is_verified?: boolean;
  updatedDate?: string;
  updated_date?: string;
  storageBucket?: string;
  storage_bucket?: string;
  storagePath?: string;
  storage_path?: string;
  mimeType?: string;
  mime_type?: string;
}

export interface LiveFormJsonLifecycleEvent {
  event?: string;
  stage?: string;
  date?: string;
  date_text?: string;
  status?: 'completed' | 'active' | 'upcoming' | 'Released' | 'Not Released' | 'Closed' | string;
  description?: string;
  notes?: string;
  linkUrl?: string;
  link_url?: string;
  downloadUrl?: string;
  download_url?: string;
  actionLabel?: string;
  action_label?: string;
}

export interface LiveFormJsonQuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation?: string;
}

export interface LiveFormJsonQuizConfig {
  enabled?: boolean;
  title?: string;
  subtitle?: string;
  questionCount?: number;
  questions_count?: number;
  durationMinutes?: number;
  duration_minutes?: number;
  passingScore?: number;
  quizType?: string;
  quiz_type?: string;
  targetUrl?: string;
  target_url?: string;
  examSlug?: string;
  exam_slug?: string;
  questions?: LiveFormJsonQuizQuestion[];
}

export interface LiveFormJsonPayload {
  schemaVersion?: string;
  form?: {
    title?: string;
    organization?: string;
    category?: LiveFormCategory | string;
    vacancies?: string | number;
    notificationDate?: string | null;
    notification_date?: string | null;
    examDate?: string;
    applicationStartDate?: string;
    applicationLastDate?: string;
    feePaymentLastDate?: string;
    fee_payment_last_date?: string;
    correctionStartDate?: string;
    correctionLastDate?: string;
    eligibilitySummary?: string;
    eligibility?: string;
    educationalQualification?: string;
    minAge?: number;
    maxAge?: number;
    ageRelaxation?: string;
    ageAsOnDate?: string;
    age_as_on_date?: string;
    feeStructure?: string;
    applicationFee?: string;
    selectionProcess?: string;
    examPatternScheme?: string;
    examPattern?: string;
    officialWebsite?: string;
    officialApplicationUrl?: string;
    appUrl?: string;
    publicationStatus?: 'published' | 'draft' | string;
    publication_status?: 'published' | 'draft' | string;
    status?: 'published' | 'draft' | 'archived' | string;
    featured?: boolean;

    overview?: LiveFormJsonOverview;
    cutoffDatasets?: LiveFormJsonCutoffDataset[];
    cutoff_datasets?: LiveFormJsonCutoffDataset[];
    examGuide?: LiveFormJsonStructuredExamGuide | any;
    exam_guide?: LiveFormJsonStructuredExamGuide | any;
    officialDocuments?: LiveFormJsonDocument[];
    documents?: LiveFormJsonDocument[];
    lifecycle?: LiveFormJsonLifecycleEvent[];
    updates?: LiveFormJsonLifecycleEvent[];
    quizConfig?: LiveFormJsonQuizConfig;
    quiz?: LiveFormJsonQuizConfig;
  };
}

// Helpers
/**
 * Checks whether a URL is safe to use in href, iframe src, or storage URLs.
 * Permits strictly http: and https: protocols, and safe root-relative paths starting with '/' (excluding '//' or '/\\').
 * Explicitly rejects javascript:, data:, vbscript:, file:, blob:, about:, and protocol-relative '//'.
 */
export function isSafeUrl(urlString?: string | null): boolean {
  if (!urlString || typeof urlString !== 'string') return false;
  const trimmed = urlString.trim();
  if (!trimmed) return false;

  // Safe root-relative path (e.g. /live-forms/ssc-cgl, but NOT //malicious.com or /\\malicious.com)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) {
    return true;
  }

  // Absolute URL validation
  try {
    const url = new URL(trimmed);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Returns trimmed safe URL if valid, or fallback/null if unsafe or invalid.
 */
export function getSafeUrl(urlString?: string | null, fallback: string | null = null): string | null {
  if (!urlString || typeof urlString !== 'string') return fallback;
  const trimmed = urlString.trim();
  return isSafeUrl(trimmed) ? trimmed : fallback;
}

export function isValidUrl(urlString?: string | null): boolean {
  return isSafeUrl(urlString);
}

export function isValidDateFormat(dateString?: string): boolean {
  if (!dateString) return false;
  const isoRegex = /^\d{4}-\d{2}-\d{2}/;
  if (!isoRegex.test(dateString)) return false;
  const timestamp = Date.parse(dateString);
  return !isNaN(timestamp);
}

/**
 * Validate a Live Form JSON object
 */
export function validateLiveFormJson(json: any): ValidationResult {
  const issues: ValidationIssue[] = [];

  // Check 1: JSON Object Structure
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    return {
      valid: false,
      canImport: false,
      errors: [
        {
          severity: 'error',
          section: 'Schema',
          path: 'root',
          message: 'Uploaded JSON must be a valid JSON object.',
        },
      ],
      warnings: [],
      info: [],
      summary: {
        importedSections: [],
        cutoffDatasetsCount: 0,
        cutoffEntriesCount: 0,
        documentsCount: 0,
        lifecycleEventsCount: 0,
        quizQuestionsCount: 0,
        hasExamGuide: false,
      },
    };
  }

  // Check 2: Schema Version
  const schemaVersion = json.schemaVersion || json.schema_version;
  if (!schemaVersion) {
    issues.push({
      severity: 'warning',
      section: 'Schema',
      path: 'schemaVersion',
      message: `Missing "schemaVersion". Defaulting to version "${SUPPORTED_SCHEMA_VERSION}".`,
    });
  } else if (schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
    issues.push({
      severity: 'warning',
      section: 'Schema',
      path: 'schemaVersion',
      message: `Unknown schemaVersion "${schemaVersion}". Importer is designed for schemaVersion "${SUPPORTED_SCHEMA_VERSION}".`,
    });
  }

  // Check 3: Root "form" property vs direct properties
  const formData = json.form && typeof json.form === 'object' ? json.form : json;

  const importedSections: string[] = [];

  // --- OVERVIEW VALIDATION ---
  const overviewObj = formData.overview && typeof formData.overview === 'object' ? formData.overview : formData;
  const title = overviewObj.title || formData.title;
  const organization = overviewObj.organization || formData.organization;
  const category = overviewObj.category || formData.category;
  const notificationDate = overviewObj.notificationDate || overviewObj.notification_date || formData.notificationDate || formData.notification_date;
  const applicationStartDate = overviewObj.applicationStartDate || overviewObj.application_start_date || formData.applicationStartDate || formData.application_start_date;
  const applicationLastDate = overviewObj.applicationLastDate || overviewObj.application_last_date || formData.applicationLastDate || formData.application_last_date;
  const feePaymentLastDate = overviewObj.feePaymentLastDate || overviewObj.fee_payment_last_date || formData.feePaymentLastDate || formData.fee_payment_last_date;
  const officialApplicationUrl = overviewObj.officialApplicationUrl || overviewObj.appUrl || overviewObj.official_application_url || formData.officialApplicationUrl || formData.official_application_url || formData.appUrl;
  const eligibility = overviewObj.eligibilitySummary || overviewObj.eligibility || overviewObj.eligibility_summary || formData.eligibilitySummary || formData.eligibility || formData.eligibility_summary;
  const educationalQualification = overviewObj.educationalQualification || overviewObj.educational_qualification || overviewObj.education || formData.educationalQualification || formData.educational_qualification || formData.education;
  const feeStructure = overviewObj.feeStructure || overviewObj.applicationFee || overviewObj.application_fee || overviewObj.fee || formData.feeStructure || formData.applicationFee || formData.application_fee || formData.fee;
  const selectionProcess = overviewObj.selectionProcess || overviewObj.selection_process || overviewObj.selection || formData.selectionProcess || formData.selection_process || formData.selection;
  const examPattern = overviewObj.examPatternScheme || overviewObj.examPattern || overviewObj.exam_pattern || formData.examPatternScheme || formData.examPattern || formData.exam_pattern;
  const vacancies = overviewObj.vacancies !== undefined ? overviewObj.vacancies : formData.vacancies;
  const examDate = overviewObj.examDate || overviewObj.exam_date || formData.examDate || formData.exam_date;
  const correctionStartDate = overviewObj.correctionStartDate || overviewObj.correction_start_date || formData.correctionStartDate || formData.correction_start_date;
  const correctionLastDate = overviewObj.correctionLastDate || overviewObj.correction_last_date || formData.correctionLastDate || formData.correction_last_date;
  const publicationStatus = overviewObj.publicationStatus || overviewObj.publication_status || formData.publicationStatus || formData.publication_status;

  const hasOverviewFields = Boolean(
    title || organization || category || notificationDate || applicationStartDate || applicationLastDate || feePaymentLastDate ||
    vacancies !== undefined || examDate || correctionStartDate || correctionLastDate || eligibility ||
    educationalQualification || feeStructure !== undefined || selectionProcess || examPattern || officialApplicationUrl ||
    overviewObj.description || formData.description || overviewObj.slug || formData.slug ||
    overviewObj.minAge !== undefined || overviewObj.maxAge !== undefined || overviewObj.age !== undefined ||
    publicationStatus
  );

  if (hasOverviewFields) {
    importedSections.push('Overview');

    if (!title || typeof title !== 'string' || !title.trim()) {
      issues.push({
        severity: 'error',
        section: 'Overview',
        path: 'form.title',
        message: 'Overview: "title" is required.',
      });
    }

    if (!organization || typeof organization !== 'string' || !organization.trim()) {
      issues.push({
        severity: 'error',
        section: 'Overview',
        path: 'form.organization',
        message: 'Overview: "organization" is required.',
      });
    }

    if (category) {
      if (!LIVE_FORM_CATEGORIES.includes(category as LiveFormCategory)) {
        issues.push({
          severity: 'warning',
          section: 'Overview',
          path: 'form.category',
          message: `Overview: Unrecognized category "${category}". Defaulting to "SSC". Valid options: ${LIVE_FORM_CATEGORIES.join(', ')}.`,
        });
      }
    }

    if (notificationDate && !isValidDateFormat(notificationDate)) {
      issues.push({
        severity: 'error',
        section: 'Overview',
        path: 'form.notificationDate',
        message: `Overview: "notificationDate" must be a valid date in YYYY-MM-DD format (received: "${notificationDate}").`,
      });
    }

    if (publicationStatus) {
      const pubLower = String(publicationStatus).toLowerCase().trim();
      if (pubLower !== 'published' && pubLower !== 'draft') {
        issues.push({
          severity: 'warning',
          section: 'Overview',
          path: 'form.publicationStatus',
          message: `Overview: "publicationStatus" should be "published" or "draft" (received: "${publicationStatus}").`,
        });
      }
    }

    if (applicationStartDate && !isValidDateFormat(applicationStartDate)) {
      issues.push({
        severity: 'error',
        section: 'Overview',
        path: 'form.applicationStartDate',
        message: `Overview: "applicationStartDate" must be a valid date in YYYY-MM-DD format (received: "${applicationStartDate}").`,
      });
    }

    if (applicationLastDate) {
      if (!isValidDateFormat(applicationLastDate)) {
        issues.push({
          severity: 'error',
          section: 'Overview',
          path: 'form.applicationLastDate',
          message: `Overview: "applicationLastDate" must be a valid date in YYYY-MM-DD format (received: "${applicationLastDate}").`,
        });
      } else {
        const lastDateObj = new Date(applicationLastDate);
        const now = new Date();
        const diffDays = Math.ceil((lastDateObj.getTime() - now.getTime()) / (1000 * 3600 * 24));
        if (diffDays >= 0 && diffDays <= 20) {
          issues.push({
            severity: 'warning',
            section: 'Overview',
            path: 'form.applicationLastDate',
            message: `Overview Warning: Application deadline (${applicationLastDate}) is only ${diffDays} days away.`,
          });
        }
      }
    }

    if (feePaymentLastDate && !isValidDateFormat(feePaymentLastDate)) {
      issues.push({
        severity: 'error',
        section: 'Overview',
        path: 'form.feePaymentLastDate',
        message: `Overview: "feePaymentLastDate" must be a valid date in YYYY-MM-DD format (received: "${feePaymentLastDate}").`,
      });
    }

    if (officialApplicationUrl && !isSafeUrl(officialApplicationUrl)) {
      issues.push({
        severity: 'error',
        section: 'Overview',
        path: 'form.officialApplicationUrl',
        message: `Overview: "officialApplicationUrl" must be a valid HTTP/HTTPS URL (received: "${officialApplicationUrl}").`,
      });
    }

    const officialWebsite = overviewObj.officialWebsite || overviewObj.official_website || formData.officialWebsite || formData.official_website;
    if (officialWebsite && !isSafeUrl(officialWebsite)) {
      issues.push({
        severity: 'error',
        section: 'Overview',
        path: 'form.officialWebsite',
        message: `Overview: "officialWebsite" must be a valid HTTP/HTTPS URL (received: "${officialWebsite}").`,
      });
    }

    const rawMinAge = (overviewObj as any).minAge !== undefined ? (overviewObj as any).minAge : (overviewObj as any).age?.min;
    const parsedMinAge = typeof rawMinAge === 'number' ? rawMinAge : (typeof rawMinAge === 'string' && rawMinAge.trim() !== '' && !isNaN(Number(rawMinAge))) ? Number(rawMinAge) : rawMinAge;
    if (rawMinAge !== undefined && (typeof parsedMinAge !== 'number' || isNaN(parsedMinAge))) {
      issues.push({
        severity: 'error',
        section: 'Overview',
        path: 'form.minAge',
        message: 'Overview: "minAge" must be a number.',
      });
    }

    const rawMaxAge = (overviewObj as any).maxAge !== undefined ? (overviewObj as any).maxAge : (overviewObj as any).age?.max;
    const parsedMaxAge = typeof rawMaxAge === 'number' ? rawMaxAge : (typeof rawMaxAge === 'string' && rawMaxAge.trim() !== '' && !isNaN(Number(rawMaxAge))) ? Number(rawMaxAge) : rawMaxAge;
    if (rawMaxAge !== undefined && (typeof parsedMaxAge !== 'number' || isNaN(parsedMaxAge))) {
      issues.push({
        severity: 'error',
        section: 'Overview',
        path: 'form.maxAge',
        message: 'Overview: "maxAge" must be a number.',
      });
    }
  }

  // --- CUTOFF TRENDS VALIDATION ---
  const cutoffDatasetsRaw = formData.cutoffDatasets || formData.cutoff_datasets;
  let cutoffDatasetsCount = 0;
  let cutoffEntriesCount = 0;

  if (Array.isArray(cutoffDatasetsRaw) && cutoffDatasetsRaw.length > 0) {
    importedSections.push('Cutoff Trends');
    cutoffDatasetsCount = cutoffDatasetsRaw.length;

    cutoffDatasetsRaw.forEach((ds: LiveFormJsonCutoffDataset, dsIdx: number) => {
      const dsTitle = ds.datasetTitle || ds.title || `Dataset ${dsIdx + 1}`;
      const sourceUrl = ds.sourceUrl || ds.source_url;
      if (sourceUrl && !isSafeUrl(sourceUrl)) {
        issues.push({
          severity: 'error',
          section: 'Cutoff Trends',
          path: `cutoffDatasets[${dsIdx}].sourceUrl`,
          message: `Cutoff Trends → "${dsTitle}": "sourceUrl" must be a valid HTTP/HTTPS URL (received: "${sourceUrl}").`,
        });
      }

      // Strict Verification Integrity Check
      const isVerified = ds.is_verified !== undefined
        ? Boolean(ds.is_verified)
        : ds.verifiedOfficialSource !== undefined
        ? Boolean(ds.verifiedOfficialSource)
        : false;

      if (isVerified) {
        const normalizedDs = normalizeSingleDataset(ds, dsIdx);
        if (normalizedDs) {
          const integrityResult = validateCutoffVerificationIntegrity({
            ...normalizedDs,
            is_verified: true,
          }, 2026);
          if (!integrityResult.canBeVerified) {
            integrityResult.issues.forEach((issueMsg) => {
              issues.push({
                severity: 'error',
                section: 'Cutoff Trends',
                path: `cutoffDatasets[${dsIdx}]`,
                message: `Cutoff Trends → "${dsTitle}": Verification integrity check failed — ${issueMsg}`,
              });
            });
          }
        }
      }

      const dsMaxMarks = typeof ds.maxMarks === 'number' ? ds.maxMarks : typeof ds.max_marks === 'number' ? ds.max_marks : undefined;

      const entries = Array.isArray(ds.entries) ? ds.entries : Array.isArray(ds.records) ? ds.records : [];
      const hasCategoryScores = ds.categoryScores && typeof ds.categoryScores === 'object' && !Array.isArray(ds.categoryScores);

      if (!Array.isArray(ds.entries) && !Array.isArray(ds.records) && !hasCategoryScores) {
        issues.push({
          severity: 'error',
          section: 'Cutoff Trends',
          path: `cutoffDatasets[${dsIdx}].entries`,
          message: `Cutoff Trends → "${dsTitle}": "entries" or "records" must be an array.`,
        });
        return;
      }

      // Check dataset-level categoryScores if present
      if (hasCategoryScores) {
        Object.entries(ds.categoryScores as Record<string, Record<string, number>>).forEach(([yearStr, catMap]) => {
          const parsedYear = parseInt(yearStr, 10);
          if (isNaN(parsedYear) || parsedYear < 1990) {
            issues.push({
              severity: 'error',
              section: 'Cutoff Trends',
              path: `cutoffDatasets[${dsIdx}].categoryScores.${yearStr}`,
              message: `Cutoff Trends → "${dsTitle}": Year "${yearStr}" must be a valid numeric year >= 1990.`,
            });
          } else if (parsedYear > 2026) {
            issues.push({
              severity: 'error',
              section: 'Cutoff Trends',
              path: `cutoffDatasets[${dsIdx}].categoryScores.${yearStr}`,
              message: `Cutoff Trends → "${dsTitle}": Year "${yearStr}" cannot be in the future (maximum allowed: 2026).`,
            });
          }

          if (catMap && typeof catMap === 'object') {
            Object.entries(catMap).forEach(([catKey, scoreVal]) => {
              cutoffEntriesCount++;
              const val = Number(scoreVal);
              if (isNaN(val)) {
                issues.push({
                  severity: 'error',
                  section: 'Cutoff Trends',
                  path: `cutoffDatasets[${dsIdx}].categoryScores.${yearStr}.${catKey}`,
                  message: `Cutoff Trends → "${dsTitle}" → ${yearStr} ${catKey}: cutoff score must be a number.`,
                });
              } else if (val < 0) {
                issues.push({
                  severity: 'error',
                  section: 'Cutoff Trends',
                  path: `cutoffDatasets[${dsIdx}].categoryScores.${yearStr}.${catKey}`,
                  message: `Cutoff Trends → "${dsTitle}" → ${yearStr} ${catKey}: cutoff score cannot be negative (${val}).`,
                });
              } else if (dsMaxMarks !== undefined && val > dsMaxMarks) {
                issues.push({
                  severity: 'error',
                  section: 'Cutoff Trends',
                  path: `cutoffDatasets[${dsIdx}].categoryScores.${yearStr}.${catKey}`,
                  message: `Cutoff Trends → "${dsTitle}" → ${yearStr} ${catKey}: cutoff score (${val}) exceeds maximum marks (${dsMaxMarks}).`,
                });
              }
            });
          }
        });
      }

      cutoffEntriesCount += entries.length;
      const recordMap = new Set<string>();

      entries.forEach((entry: LiveFormJsonCutoffEntry, entryIdx: number) => {
        const pathPrefix = `cutoffDatasets[${dsIdx}].entries[${entryIdx}]`;

        // Check year (allow numeric strings)
        const rawYear = (entry as any).year;
        const parsedYear = typeof rawYear === 'number' ? rawYear : (typeof rawYear === 'string' && !isNaN(parseInt(rawYear, 10))) ? parseInt(rawYear, 10) : NaN;
        if (isNaN(parsedYear) || parsedYear < 1990) {
          issues.push({
            severity: 'error',
            section: 'Cutoff Trends',
            path: `${pathPrefix}.year`,
            message: `Cutoff Trends → "${dsTitle}" → Entry ${entryIdx + 1}: "year" must be a valid numeric year >= 1990 (received: ${rawYear}).`,
          });
        } else if (parsedYear > 2026) {
          issues.push({
            severity: 'error',
            section: 'Cutoff Trends',
            path: `${pathPrefix}.year`,
            message: `Cutoff Trends → "${dsTitle}" → Entry ${entryIdx + 1}: "year" (${parsedYear}) cannot be in the future (maximum allowed: 2026).`,
          });
        }

        // Support entry with categoryScores object: { year: 2025, categoryScores: { UR: 144.25858 } }
        if ((entry as any).categoryScores && typeof (entry as any).categoryScores === 'object') {
          Object.entries((entry as any).categoryScores).forEach(([catKey, scoreVal]) => {
            const val = Number(scoreVal);
            if (isNaN(val)) {
              issues.push({
                severity: 'error',
                section: 'Cutoff Trends',
                path: `${pathPrefix}.categoryScores.${catKey}`,
                message: `Cutoff Trends → "${dsTitle}" → Entry ${entryIdx + 1} (${catKey}): score must be a number.`,
              });
            } else if (val < 0) {
              issues.push({
                severity: 'error',
                section: 'Cutoff Trends',
                path: `${pathPrefix}.categoryScores.${catKey}`,
                message: `Cutoff Trends → "${dsTitle}" → Entry ${entryIdx + 1} (${catKey}): cutoff score cannot be negative (${val}).`,
              });
            } else if (dsMaxMarks !== undefined && val > dsMaxMarks) {
              issues.push({
                severity: 'error',
                section: 'Cutoff Trends',
                path: `${pathPrefix}.categoryScores.${catKey}`,
                message: `Cutoff Trends → "${dsTitle}" → Entry ${entryIdx + 1} (${catKey}): cutoff score (${val}) exceeds maximum marks (${dsMaxMarks}).`,
              });
            }
          });
          return;
        }

        // Check category
        if (!entry.category || typeof entry.category !== 'string' || !entry.category.trim()) {
          issues.push({
            severity: 'error',
            section: 'Cutoff Trends',
            path: `${pathPrefix}.category`,
            message: `Cutoff Trends → "${dsTitle}" → Entry ${entryIdx + 1}: "category" is required (e.g. UR, OBC, SC, ST).`,
          });
        }

        // Check cutoffValue (allow numeric strings)
        const rawVal = (entry as any).cutoffValue !== undefined ? (entry as any).cutoffValue : (entry as any).cutoff_value;
        const val = typeof rawVal === 'number' ? rawVal : (typeof rawVal === 'string' && rawVal.trim() !== '' && !isNaN(parseFloat(rawVal))) ? parseFloat(rawVal) : NaN;

        if (rawVal === undefined || rawVal === null || isNaN(val)) {
          issues.push({
            severity: 'error',
            section: 'Cutoff Trends',
            path: `${pathPrefix}.cutoffValue`,
            message: `Cutoff Trends → "${dsTitle}" → Entry ${entryIdx + 1}: "cutoffValue" must be a number (received: ${rawVal}).`,
          });
        } else if (val < 0) {
          issues.push({
            severity: 'error',
            section: 'Cutoff Trends',
            path: `${pathPrefix}.cutoffValue`,
            message: `Cutoff Trends → "${dsTitle}" → Entry ${entryIdx + 1}: "cutoffValue" cannot be negative (${val}).`,
          });
        } else {
          const entryMaxMarks = typeof (entry as any).maxMarks === 'number' ? (entry as any).maxMarks : typeof (entry as any).max_marks === 'number' ? (entry as any).max_marks : dsMaxMarks;
          if (entryMaxMarks !== undefined && val > entryMaxMarks) {
            issues.push({
              severity: 'error',
              section: 'Cutoff Trends',
              path: `${pathPrefix}.cutoffValue`,
              message: `Cutoff Trends → "${dsTitle}" → Entry ${entryIdx + 1}: "cutoffValue" (${val}) exceeds maximum marks (${entryMaxMarks}).`,
            });
          }
        }

        // Check duplicate record keys
        if (entry.year && entry.category) {
          const key = `${entry.year}|${(entry.discipline || '').toLowerCase()}|${(entry.zone || '').toLowerCase()}|${entry.category.toUpperCase()}`;
          if (recordMap.has(key)) {
            issues.push({
              severity: 'warning',
              section: 'Cutoff Trends',
              path: `${pathPrefix}`,
              message: `Cutoff Trends → "${dsTitle}": Duplicate entry detected for Year ${entry.year}, Category ${entry.category} ${entry.discipline ? `(${entry.discipline})` : ''}.`,
            });
          } else {
            recordMap.add(key);
          }
        }
      });
    });

    issues.push({
      severity: 'info',
      section: 'Cutoff Trends',
      path: 'cutoffDatasets',
      message: `Cutoff Trends: Found ${cutoffDatasetsCount} dataset(s) with ${cutoffEntriesCount} total cutoff entries.`,
    });
  }

  // --- EXAM GUIDE VALIDATION ---
  const examGuideRaw = formData.examGuide || formData.exam_guide;
  const hasExamGuide = Boolean(examGuideRaw && typeof examGuideRaw === 'object' && Object.keys(examGuideRaw).length > 0);

  if (hasExamGuide) {
    importedSections.push('Exam Guide');
    issues.push({
      severity: 'info',
      section: 'Exam Guide',
      path: 'examGuide',
      message: 'Exam Guide: Complete exam guide structure detected.',
    });
  }

  // --- OFFICIAL DOCUMENTS VALIDATION ---
  const docsRaw = formData.officialDocuments || formData.documents;
  let documentsCount = 0;

  if (Array.isArray(docsRaw) && docsRaw.length > 0) {
    importedSections.push('Official Documents');
    documentsCount = docsRaw.length;

    docsRaw.forEach((doc: LiveFormJsonDocument, docIdx: number) => {
      const pathPrefix = `officialDocuments[${docIdx}]`;
      if (!doc.title || typeof doc.title !== 'string') {
        issues.push({
          severity: 'error',
          section: 'Official Documents',
          path: `${pathPrefix}.title`,
          message: `Official Documents → Item ${docIdx + 1}: "title" is required.`,
        });
      }

      if (!doc.url || typeof doc.url !== 'string') {
        issues.push({
          severity: 'error',
          section: 'Official Documents',
          path: `${pathPrefix}.url`,
          message: `Official Documents → Item ${docIdx + 1}: "url" is required.`,
        });
      } else if (!isSafeUrl(doc.url)) {
        issues.push({
          severity: 'error',
          section: 'Official Documents',
          path: `${pathPrefix}.url`,
          message: `Official Documents → "${doc.title || docIdx + 1}": URL "${doc.url}" is invalid or uses an unsafe protocol. Must be HTTP/HTTPS or a safe relative path.`,
        });
      }

      const downloadUrl = doc.downloadUrl || doc.download_url;
      if (downloadUrl && !isSafeUrl(downloadUrl)) {
        issues.push({
          severity: 'error',
          section: 'Official Documents',
          path: `${pathPrefix}.download_url`,
          message: `Official Documents → "${doc.title || docIdx + 1}": Download URL "${downloadUrl}" is invalid or uses an unsafe protocol.`,
        });
      }
    });

    issues.push({
      severity: 'info',
      section: 'Official Documents',
      path: 'officialDocuments',
      message: `Official Documents: ${documentsCount} document link(s) found.`,
    });
  }

  // --- LIFECYCLE VALIDATION ---
  const lifecycleRaw = formData.lifecycle || formData.updates;
  let lifecycleEventsCount = 0;

  if (Array.isArray(lifecycleRaw) && lifecycleRaw.length > 0) {
    importedSections.push('Lifecycle');
    lifecycleEventsCount = lifecycleRaw.length;

    lifecycleRaw.forEach((event: LiveFormJsonLifecycleEvent, evtIdx: number) => {
      const pathPrefix = `lifecycle[${evtIdx}]`;
      const name = event.event || event.stage;
      if (!name || typeof name !== 'string') {
        issues.push({
          severity: 'error',
          section: 'Lifecycle',
          path: `${pathPrefix}.event`,
          message: `Lifecycle → Event ${evtIdx + 1}: "event" or "stage" name is required.`,
        });
      }

      const linkUrl = event.link_url || (event as any).linkUrl;
      if (linkUrl && !isSafeUrl(linkUrl)) {
        issues.push({
          severity: 'error',
          section: 'Lifecycle',
          path: `${pathPrefix}.linkUrl`,
          message: `Lifecycle → Event ${evtIdx + 1}: Link URL "${linkUrl}" is invalid or uses an unsafe protocol.`,
        });
      }

      const downloadUrl = event.download_url || (event as any).downloadUrl;
      if (downloadUrl && !isSafeUrl(downloadUrl)) {
        issues.push({
          severity: 'error',
          section: 'Lifecycle',
          path: `${pathPrefix}.downloadUrl`,
          message: `Lifecycle → Event ${evtIdx + 1}: Download URL "${downloadUrl}" is invalid or uses an unsafe protocol.`,
        });
      }
    });

    issues.push({
      severity: 'info',
      section: 'Lifecycle',
      path: 'lifecycle',
      message: `Lifecycle: ${lifecycleEventsCount} event update(s) found.`,
    });
  }

  // --- QUIZ CONFIG VALIDATION ---
  const quizRaw = formData.quizConfig || formData.quiz;
  let quizQuestionsCount = 0;

  if (quizRaw && typeof quizRaw === 'object') {
    importedSections.push('Quiz Config');
    if (Array.isArray(quizRaw.questions)) {
      quizQuestionsCount = quizRaw.questions.length;

      quizRaw.questions.forEach((q: LiveFormJsonQuizQuestion, qIdx: number) => {
        if (!q.question || typeof q.question !== 'string') {
          issues.push({
            severity: 'error',
            section: 'Quiz Config',
            path: `quizConfig.questions[${qIdx}].question`,
            message: `Quiz Config → Question ${qIdx + 1}: Question text is required.`,
          });
        }
        if (!Array.isArray(q.options) || q.options.length < 2) {
          issues.push({
            severity: 'error',
            section: 'Quiz Config',
            path: `quizConfig.questions[${qIdx}].options`,
            message: `Quiz Config → Question ${qIdx + 1}: Must provide at least 2 options.`,
          });
        }
        if (!q.correctAnswer) {
          issues.push({
            severity: 'error',
            section: 'Quiz Config',
            path: `quizConfig.questions[${qIdx}].correctAnswer`,
            message: `Quiz Config → Question ${qIdx + 1}: "correctAnswer" is required.`,
          });
        }
      });
    }

    const targetUrl = quizRaw.targetUrl || quizRaw.target_url;
    if (targetUrl && !isSafeUrl(targetUrl)) {
      issues.push({
        severity: 'error',
        section: 'Quiz Config',
        path: 'quizConfig.targetUrl',
        message: `Quiz Config: "targetUrl" ("${targetUrl}") is invalid or uses an unsafe protocol.`,
      });
    }

    issues.push({
      severity: 'info',
      section: 'Quiz Config',
      path: 'quizConfig',
      message: `Quiz Config: Quiz options configured ${quizQuestionsCount > 0 ? `with ${quizQuestionsCount} custom question(s)` : ''}.`,
    });
  }

  // Categorize issues
  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');
  const info = issues.filter((i) => i.severity === 'info');

  const canImport = errors.length === 0 && importedSections.length > 0;

  return {
    valid: errors.length === 0 && warnings.length === 0,
    canImport,
    errors,
    warnings,
    info,
    summary: {
      importedSections,
      cutoffDatasetsCount,
      cutoffEntriesCount,
      documentsCount,
      lifecycleEventsCount,
      quizQuestionsCount,
      hasExamGuide,
    },
    parsedData: json,
  };
}
