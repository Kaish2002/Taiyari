/**
 * Taiyarii Live Government Forms JSON Normalizer
 * Converts validated incoming JSON payload into client form state format.
 */

import type {
  LiveFormCategory,
  LiveFormDocument,
  LiveFormUpdateItem,
  LiveFormCutoffDataset,
  LiveFormCutoffRecord,
  LiveFormExamGuide,
  LiveFormQuizConfig,
  LiveFormDocumentType,
  LiveFormUpdateStatus,
} from '../types.ts';
import { LIVE_FORM_CATEGORIES } from './liveFormSchema.ts';
import type { LiveFormJsonPayload } from './liveFormSchema.ts';
import { extractDateOnly, getIndianTodayDateString } from '../utils/deadlineHelper.ts';
import { normalizePublicationStatus } from './liveFormsService.ts';

export interface NormalizedFormState {
  title?: string;
  slug?: string;
  organization?: string;
  category?: LiveFormCategory;
  description?: string;
  eligibility?: string;
  educationalQualification?: string;
  minAge?: number;
  maxAge?: number;
  ageRelaxation?: string;
  ageAsOnDate?: string;
  applicationFee?: string;
  vacancies?: string;
  applicationStartDate?: string;
  applicationLastDate?: string;
  feePaymentLastDate?: string;
  examDate?: string;
  correctionStartDate?: string;
  correctionLastDate?: string;
  selectionProcess?: string;
  examPattern?: string;
  officialWebsite?: string;
  officialApplicationUrl?: string;
  status?: 'published' | 'draft' | 'archived';
  featured?: boolean;
  documents?: LiveFormDocument[];
  updates?: LiveFormUpdateItem[];
  cutoffDatasets?: LiveFormCutoffDataset[];
  examGuide?: LiveFormExamGuide | null;
  quiz?: LiveFormQuizConfig;
  importedSections: string[];
}

/**
 * Normalizes raw validated JSON into structured state for AdminLiveFormsClient
 */
export function normalizeLiveFormJson(payload: LiveFormJsonPayload): NormalizedFormState {
  const json = payload.form && typeof payload.form === 'object' ? payload.form : payload;
  const overviewObj = (json as any).overview && typeof (json as any).overview === 'object' ? (json as any).overview : json;

  const importedSections: string[] = [];

  const result: NormalizedFormState = {
    importedSections,
  };

  // --- 1. OVERVIEW ---
  const rawTitle = overviewObj.title || (json as any).title;
  const rawOrg = overviewObj.organization || (json as any).organization;
  const rawCategory = overviewObj.category || (json as any).category;
  const rawAppStart = overviewObj.applicationStartDate || overviewObj.application_start_date || (json as any).applicationStartDate || (json as any).application_start_date;
  const rawAppLast = overviewObj.applicationLastDate || overviewObj.application_last_date || (json as any).applicationLastDate || (json as any).application_last_date;

  if (rawTitle || rawOrg || rawCategory || rawAppStart || rawAppLast) {
    importedSections.push('Overview');

    result.title = rawTitle ? String(rawTitle).trim() : undefined;
    result.slug = overviewObj.slug || (json as any).slug ? String(overviewObj.slug || (json as any).slug).trim() : undefined;
    result.organization = rawOrg ? String(rawOrg).trim() : undefined;

    if (rawCategory) {
      const match = LIVE_FORM_CATEGORIES.find(
        (c) => c.toLowerCase() === String(rawCategory).trim().toLowerCase()
      );
      result.category = match || 'SSC';
    }

    result.description = overviewObj.description || (json as any).description ? String(overviewObj.description || (json as any).description).trim() : undefined;
    result.eligibility = overviewObj.eligibilitySummary || overviewObj.eligibility || (json as any).eligibilitySummary || (json as any).eligibility
      ? String(overviewObj.eligibilitySummary || overviewObj.eligibility || (json as any).eligibilitySummary || (json as any).eligibility).trim()
      : undefined;
    result.educationalQualification = overviewObj.educationalQualification || overviewObj.educational_qualification || (json as any).educationalQualification || (json as any).educational_qualification
      ? String(overviewObj.educationalQualification || overviewObj.educational_qualification || (json as any).educationalQualification || (json as any).educational_qualification).trim()
      : undefined;
    const rawMinAge = overviewObj.minAge !== undefined ? overviewObj.minAge : (json as any).minAge;
    const rawMaxAge = overviewObj.maxAge !== undefined ? overviewObj.maxAge : (json as any).maxAge;
    result.minAge = typeof rawMinAge === 'number' ? rawMinAge : (typeof rawMinAge === 'string' && !isNaN(Number(rawMinAge))) ? Number(rawMinAge) : undefined;
    result.maxAge = typeof rawMaxAge === 'number' ? rawMaxAge : (typeof rawMaxAge === 'string' && !isNaN(Number(rawMaxAge))) ? Number(rawMaxAge) : undefined;
    result.ageRelaxation = overviewObj.ageRelaxation || overviewObj.age_relaxation || (json as any).ageRelaxation || (json as any).age_relaxation
      ? String(overviewObj.ageRelaxation || overviewObj.age_relaxation || (json as any).ageRelaxation || (json as any).age_relaxation).trim()
      : undefined;
    const rawAgeAsOn = overviewObj.ageAsOnDate || overviewObj.age_as_on_date || (json as any).ageAsOnDate || (json as any).age_as_on_date;
    if (rawAgeAsOn) {
      result.ageAsOnDate = extractDateOnly(String(rawAgeAsOn));
    }
    const rawFee = overviewObj.feeStructure || overviewObj.applicationFee || overviewObj.application_fee || (json as any).feeStructure || (json as any).applicationFee || (json as any).application_fee;
    if (rawFee !== undefined && rawFee !== null) {
      if (typeof rawFee === 'object') {
        try {
          const feeEntries = Object.entries(rawFee).map(([k, v]) => {
            const label = k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
            const val = typeof v === 'number' || (typeof v === 'string' && !v.startsWith('₹') && !isNaN(Number(v))) ? `₹${v}` : String(v);
            return `${label}: ${val}`;
          });
          result.applicationFee = feeEntries.length > 0 ? feeEntries.join(' | ') : undefined;
        } catch {
          result.applicationFee = undefined;
        }
      } else {
        const feeStr = String(rawFee).trim();
        result.applicationFee = feeStr === '[object Object]' ? undefined : feeStr;
      }
    }
    result.vacancies = overviewObj.vacancies || (json as any).vacancies !== undefined ? String(overviewObj.vacancies || (json as any).vacancies).trim() : undefined;

    if (rawAppStart) {
      result.applicationStartDate = extractDateOnly(String(rawAppStart));
    }
    if (rawAppLast) {
      result.applicationLastDate = extractDateOnly(String(rawAppLast));
    }

    const rawFeePaymentLast = overviewObj.feePaymentLastDate || overviewObj.fee_payment_last_date || (json as any).feePaymentLastDate || (json as any).fee_payment_last_date;
    if (rawFeePaymentLast) {
      result.feePaymentLastDate = extractDateOnly(String(rawFeePaymentLast));
    }

    const rawExamDate = overviewObj.examDate || overviewObj.exam_date || (json as any).examDate || (json as any).exam_date;
    if (rawExamDate) {
      result.examDate = String(rawExamDate).trim();
    }

    const rawCorrStart = overviewObj.correctionStartDate || overviewObj.correction_start_date || (json as any).correctionStartDate || (json as any).correction_start_date;
    if (rawCorrStart) {
      result.correctionStartDate = extractDateOnly(String(rawCorrStart));
    }

    const rawCorrLast = overviewObj.correctionLastDate || overviewObj.correction_last_date || (json as any).correctionLastDate || (json as any).correction_last_date;
    if (rawCorrLast) {
      result.correctionLastDate = extractDateOnly(String(rawCorrLast));
    }

    result.selectionProcess = overviewObj.selectionProcess || overviewObj.selection_process || (json as any).selectionProcess || (json as any).selection_process
      ? String(overviewObj.selectionProcess || overviewObj.selection_process || (json as any).selectionProcess || (json as any).selection_process).trim()
      : undefined;

    result.examPattern = overviewObj.examPatternScheme || overviewObj.examPattern || overviewObj.exam_pattern || (json as any).examPatternScheme || (json as any).examPattern || (json as any).exam_pattern
      ? String(overviewObj.examPatternScheme || overviewObj.examPattern || overviewObj.exam_pattern || (json as any).examPatternScheme || (json as any).examPattern || (json as any).exam_pattern).trim()
      : undefined;

    result.officialWebsite = overviewObj.officialWebsite || overviewObj.official_website || (json as any).officialWebsite || (json as any).official_website
      ? String(overviewObj.officialWebsite || overviewObj.official_website || (json as any).officialWebsite || (json as any).official_website).trim()
      : undefined;

    result.officialApplicationUrl = overviewObj.officialApplicationUrl || overviewObj.appUrl || overviewObj.official_application_url || (json as any).officialApplicationUrl || (json as any).appUrl || (json as any).official_application_url
      ? String(overviewObj.officialApplicationUrl || overviewObj.appUrl || overviewObj.official_application_url || (json as any).officialApplicationUrl || (json as any).appUrl || (json as any).official_application_url).trim()
      : undefined;

    result.status = normalizePublicationStatus((json as any).status || overviewObj.status);
    result.featured = Boolean((json as any).featured || overviewObj.featured);
  }

  // --- 2. CUTOFF TRENDS ---
  const cutoffDatasetsRaw = (json as any).cutoffDatasets || (json as any).cutoff_datasets;
  if (Array.isArray(cutoffDatasetsRaw) && cutoffDatasetsRaw.length > 0) {
    importedSections.push('Cutoff Trends');

    result.cutoffDatasets = cutoffDatasetsRaw.map((ds: any, idx: number) => {
      const title = ds.datasetTitle || ds.title || `Cutoff Dataset ${idx + 1}`;
      const stage = ds.stage || 'CBT 1';
      const maxMarks = typeof ds.maxMarks === 'number' ? ds.maxMarks : typeof ds.max_marks === 'number' ? ds.max_marks : 100;
      const cutoffType = ds.cutoffScoreType || ds.cutoff_type || 'Normalized Marks';
      const sourceName = ds.sourceName || ds.source_name || 'Official Recruitment Result';
      const sourceUrl = ds.sourceUrl || ds.source_url || '';
      const isVerified = ds.verifiedOfficialSource !== undefined ? Boolean(ds.verifiedOfficialSource) : ds.is_verified !== undefined ? Boolean(ds.is_verified) : true;
      const isEnabled = ds.datasetPubliclyActive !== undefined ? Boolean(ds.datasetPubliclyActive) : ds.is_enabled !== undefined ? Boolean(ds.is_enabled) : true;
      const verifiedDate = extractDateOnly(ds.verificationDate || ds.verified_date) || getIndianTodayDateString();

      const entriesRaw = ds.entries || ds.records || [];
      const discSet = new Set<string>();
      const zoneSet = new Set<string>();
      const catSet = new Set<string>();

      const records: LiveFormCutoffRecord[] = Array.isArray(entriesRaw)
        ? entriesRaw.map((e: any) => {
            const year = Number(e.year);
            const category = String(e.category || 'UR').toUpperCase().trim();
            const cutoffValue = Number(e.cutoffValue !== undefined ? e.cutoffValue : e.cutoff_value || 0);
            const discipline = e.discipline ? String(e.discipline).trim() : undefined;
            const zone = e.zone ? String(e.zone).trim() : undefined;

            if (discipline) discSet.add(discipline);
            if (zone) zoneSet.add(zone);
            if (category) catSet.add(category);

            return {
              year,
              category,
              cutoff_value: cutoffValue,
              stage: e.stage || stage,
              discipline,
              zone,
              paper: e.paper ? String(e.paper).trim() : undefined,
              max_marks: typeof e.maxMarks === 'number' ? e.maxMarks : typeof e.max_marks === 'number' ? e.max_marks : maxMarks,
              cutoff_type: e.cutoff_type || cutoffType,
              notes: e.notes ? String(e.notes).trim() : undefined,
            };
          }).sort((a, b) => b.year - a.year)
        : [];

      return {
        id: ds.id || `ds-import-${Date.now()}-${idx}`,
        title,
        stage,
        max_marks: maxMarks,
        cutoff_type: cutoffType,
        available_disciplines: ds.availableDisciplines || Array.from(discSet),
        available_zones: ds.availableZones || Array.from(zoneSet),
        available_categories: ds.availableCategories || Array.from(catSet),
        records,
        source_name: sourceName,
        source_url: sourceUrl,
        is_verified: isVerified,
        verified_date: verifiedDate,
        notes: ds.notes || '',
        is_enabled: isEnabled,
      };
    });
  }

  // --- 3. EXAM GUIDE ---
  const examGuideRaw = (json as any).examGuide || (json as any).exam_guide;
  if (examGuideRaw && typeof examGuideRaw === 'object' && Object.keys(examGuideRaw).length > 0) {
    importedSections.push('Exam Guide');

    if (examGuideRaw.file_url || examGuideRaw.title) {
      // Standard DB format
      result.examGuide = {
        title: examGuideRaw.title || `${result.title || 'Recruitment'} Complete Exam Guide`,
        description: examGuideRaw.description || 'Comprehensive exam pattern, syllabus, and preparation guide.',
        file_url: examGuideRaw.file_url || examGuideRaw.fileUrl || '',
        file_size: examGuideRaw.file_size || examGuideRaw.fileSize || '1.5 MB',
        updated_date: extractDateOnly(examGuideRaw.updated_date || examGuideRaw.updatedDate) || getIndianTodayDateString(),
        version: examGuideRaw.version || '1.0',
        is_published: examGuideRaw.is_published !== undefined ? Boolean(examGuideRaw.is_published) : true,
      };
    } else {
      // Structured JSON Exam Guide -> convert to document / summary guide
      result.examGuide = {
        title: `${result.title || 'Recruitment'} Complete Exam Guide`,
        description: examGuideRaw.overview || 'Structured exam preparation guide and syllabus.',
        file_url: result.officialWebsite || 'https://taiyaribook.com',
        file_size: '1.2 MB',
        updated_date: getIndianTodayDateString(),
        version: '1.0',
        is_published: true,
      };
    }
  }

  // --- 4. OFFICIAL DOCUMENTS ---
  const docsRaw = (json as any).officialDocuments || (json as any).documents;
  if (Array.isArray(docsRaw) && docsRaw.length > 0) {
    importedSections.push('Official Documents');

    result.documents = docsRaw.map((doc: any, idx: number) => {
      let rawUrl = String(doc.url || doc.downloadUrl || doc.download_url || '').trim();
      let rawDownloadUrl = String(doc.downloadUrl || doc.download_url || doc.url || '').trim();

      // Sanitize accidental trailing domain concatenation in URL query parameters (e.g. token=...://rrb...)
      const accidentalUrlMatch = rawUrl.match(/^(https?:\/\/[^?]+(?:\?[^:]+)?):\/+(?:[a-zA-Z0-9.-]+.*)$/);
      if (accidentalUrlMatch) {
        rawUrl = accidentalUrlMatch[1];
      }

      // Check for storage bucket & storage path
      let storageBucket = (doc.storage_bucket || doc.storageBucket || null)?.trim() || null;
      let storagePath = (doc.storage_path || doc.storagePath || null)?.trim() || null;

      // If not explicitly provided, try to extract bucket and path from Supabase storage URL
      if (!storagePath && rawUrl) {
        const supabaseMatch = rawUrl.match(/\/storage\/v1\/object\/(?:sign|public|authenticated)\/([^\/]+)\/([^?#]+)/);
        if (supabaseMatch) {
          storageBucket = storageBucket || supabaseMatch[1];
          storagePath = decodeURIComponent(supabaseMatch[2]);
        }
      }

      return {
        id: doc.id || `doc-import-${Date.now()}-${idx}`,
        title: String(doc.title || `Official Document ${idx + 1}`).trim(),
        type: (doc.documentType || doc.type || 'Official Notification') as LiveFormDocumentType,
        url: rawUrl,
        download_url: rawDownloadUrl,
        description: doc.description ? String(doc.description).trim() : null,
        file_size: doc.fileSize || doc.file_size || 'Official Link',
        updated_date: extractDateOnly(doc.updatedDate || doc.updated_date) || getIndianTodayDateString(),
        is_verified: doc.isOfficial !== undefined ? Boolean(doc.isOfficial) : doc.is_verified !== undefined ? Boolean(doc.is_verified) : true,
        storage_bucket: storageBucket,
        storage_path: storagePath,
        mime_type: doc.mime_type || doc.mimeType || null,
      };
    });
  }

  // --- 5. LIFECYCLE ---
  const lifecycleRaw = (json as any).lifecycle || (json as any).updates;
  if (Array.isArray(lifecycleRaw) && lifecycleRaw.length > 0) {
    importedSections.push('Lifecycle');

    result.updates = lifecycleRaw.map((evt: any, idx: number) => {
      const stageName = evt.event || evt.stage || `Stage ${idx + 1}`;
      let status: LiveFormUpdateStatus = 'Not Released';

      const s = String(evt.status || '').toLowerCase();
      if (s === 'completed' || s === 'released') status = 'Released';
      else if (s === 'active' || s === 'upcoming') status = 'Upcoming';
      else if (s === 'closed') status = 'Closed';
      else status = (evt.status as LiveFormUpdateStatus) || 'Not Released';

      const rawDate = evt.date || evt.date_text;
      const normalizedDate = rawDate ? (extractDateOnly(String(rawDate)) || String(rawDate).trim()) : getIndianTodayDateString();

      return {
        id: evt.id || `update-import-${Date.now()}-${idx}`,
        stage: stageName,
        status,
        date_text: normalizedDate,
        link_url: evt.linkUrl || evt.link_url || null,
        download_url: evt.downloadUrl || evt.download_url || null,
        action_label: evt.actionLabel || evt.action_label || null,
        notes: evt.description || evt.notes || null,
      };
    });

    // If feePaymentLastDate was not explicitly set in overview, extract it from lifecycle events
    if (!result.feePaymentLastDate) {
      const feeEvt = lifecycleRaw.find((evt: any) => {
        const s = String(evt.event || evt.stage || '').toLowerCase();
        return (s.includes('fee') || s.includes('payment')) && (s.includes('last date') || s.includes('deadline') || s.includes('closing'));
      });
      if (feeEvt) {
        const rawFeeDate = feeEvt.date || feeEvt.date_text;
        if (rawFeeDate) {
          result.feePaymentLastDate = extractDateOnly(String(rawFeeDate));
        }
      }
    }
  }

  // --- 6. QUIZ CONFIG ---
  const quizRaw = (json as any).quizConfig || (json as any).quiz;
  if (quizRaw && typeof quizRaw === 'object') {
    importedSections.push('Quiz Config');

    result.quiz = {
      enabled: quizRaw.enabled !== undefined ? Boolean(quizRaw.enabled) : true,
      title: quizRaw.title || 'Test Your Preparation',
      subtitle: quizRaw.subtitle || 'How well do you know this recruitment?',
      questions_count: quizRaw.questionCount || quizRaw.questions_count || (Array.isArray(quizRaw.questions) ? quizRaw.questions.length : 10),
      duration_minutes: quizRaw.durationMinutes || quizRaw.duration_minutes || 15,
      quiz_type: quizRaw.quizType || quizRaw.quiz_type || 'practice_drill',
      target_url: quizRaw.targetUrl || quizRaw.target_url || '/pyqs/practice',
      exam_slug: quizRaw.examSlug || quizRaw.exam_slug || (result.category ? result.category.toLowerCase() : 'ssc'),
    };
  }

  return result;
}
