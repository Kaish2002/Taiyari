'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  Briefcase,
  Camera,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  HardDrive,
  Maximize2,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import {
  LiveForm,
  LiveFormCategory,
  LiveFormDocument,
  LiveFormUpdateItem,
  LiveFormQuizConfig,
  LiveFormUpdateStatus,
  LiveFormCutoffDataset,
  LiveFormCutoffRecord,
  LiveFormExamGuide
} from '@/lib/types';
import { formatIndianDate, extractDateOnly, getIndianTodayDateString } from '@/lib/utils/deadlineHelper';
import {
  validateCutoffImageFile,
  sanitizeStorageFileName,
  validateAndSanitizeCutoffRecords,
  detectCutoffDuplicates,
  mergeCutoffRecords,
  convertReviewRowsToCandidateRecords,
  type ExtractedReviewRow,
  type CutoffDuplicateDetectionResult,
} from '@/lib/cutoffs/cutoffImportPipeline';
import { normalizeCutoffDatasets } from '@/lib/cutoffs/cutoffNormalizer';
import LiveFormJsonImporter from './LiveFormJsonImporter';
import { isFormPublished } from '@/lib/live-forms/liveFormsService';
import { NormalizedFormState } from '@/lib/live-forms/liveFormNormalizer';
import { isSafeUrl } from '@/lib/live-forms/liveFormSchema';
import { slugify } from '@/lib/live-forms/formText';
import { LIST_SETTING_KEYS, parseListSettings, RANKS_SETTING_KEY, type FormRanks } from '@/lib/live-forms/formRanks';
import { PRIORITY_SETTING_KEY } from '@/lib/live-forms/priorityForms';
import { logAdminActivity } from '@/lib/admin/rbac';
import { normalizeQuiz } from '@/lib/live-forms/quizLink';
import { checkLiveForm, EMPTY_DRAFT, type EditorDraft, type EditorSection } from '@/lib/live-forms/editorChecks';
import { DocumentPreviewModal } from '@/components/live-forms/DocumentPreviewModal';
import { postFileForm } from '@/lib/uploads/postFileForm';
import { DetailsPane } from './live-forms/DetailsPane';
import { DocumentsPane, GuidePane, QuizPane, TrackerPane } from './live-forms/ExtraPanes';
import { EditorShell } from './live-forms/EditorShell';
import { LiveFormsTable, type EditorPane } from './live-forms/LiveFormsTable';
import { EditorCard, EmptyPane, Notice, Toggle, btn } from './live-forms/editorUi';

const DEFAULT_LIFECYCLE_STAGES = [
  'Application Form',
  'Application Correction',
  'Exam Date',
  'Admit Card',
  'Answer Key',
  'Result',
  'Cut Off',
  'Merit List',
  'Document Verification',
  'Final Result'
];

const STANDARD_CATEGORIES = ['UR', 'OBC', 'EWS', 'SC', 'ST'];

// The exam and the link stay empty, so the page takes them from the category of the form.
const DEFAULT_QUIZ: LiveFormQuizConfig = {
  enabled: true,
  title: 'Test Your Preparation',
  subtitle: 'How well do you know this recruitment?',
  questions_count: 10,
  duration_minutes: 15,
  quiz_type: 'practice_drill',
  target_url: '',
  exam_slug: '',
};

/** The editable text fields of a saved form. Missing values stay empty instead of getting a made-up default. */
function draftFromForm(f: LiveForm): EditorDraft {
  return {
    title: f.title,
    slug: f.slug,
    organization: f.organization,
    category: f.category,
    description: f.description || '',
    vacancies: f.vacancies ? String(f.vacancies) : '',
    notificationDate: extractDateOnly(f.notification_date),
    startDate: extractDateOnly(f.application_start_date),
    lastDate: extractDateOnly(f.application_last_date),
    feePaymentLastDate: extractDateOnly(f.fee_payment_last_date),
    correctionStart: extractDateOnly(f.correction_start_date),
    correctionLast: extractDateOnly(f.correction_last_date),
    examDate: f.exam_date || '',
    eligibility: f.eligibility || '',
    eduQual: f.educational_qualification || '',
    ageMin: f.age_min || null,
    ageMax: f.age_max || null,
    ageAsOnDate: extractDateOnly(f.age_as_on_date),
    ageRelaxation: f.age_relaxation || '',
    fee: f.application_fee || '',
    selectionProcess: f.selection_process || '',
    examPattern: f.exam_pattern || '',
    requiredDocuments: Array.isArray(f.required_documents) ? f.required_documents.join('\n') : '',
    website: f.official_website || '',
    applyUrl: f.official_application_url || '',
  };
}

export default function AdminLiveFormsClient() {
  const [forms, setForms] = useState<LiveForm[]>([]);
  const [loading, setLoading] = useState(true);
  // Null until the saved lists are read, so that a failed read can never overwrite them
  const [savedPriorityIds, setSavedPriorityIds] = useState<string[] | null>(null);
  const [ranks, setRanks] = useState<FormRanks | null>(null);
  const [notification, setNotification] = useState<{ message: string; error?: boolean } | null>(null);
  const notificationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Editor state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [modalTab, setModalTab] = useState<EditorPane>('general');
  const [editingForm, setEditingForm] = useState<LiveForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [hasTriedSaving, setHasTriedSaving] = useState(false);
  const savedSnapshot = useRef('');

  // Text fields of the form
  const [draft, setDraft] = useState<EditorDraft>(EMPTY_DRAFT);
  const patchDraft = (changes: Partial<EditorDraft>) => setDraft((prev) => ({ ...prev, ...changes }));
  const { title: formTitle, slug: formSlug, organization: formOrg, category: formCategory, examDate: formExamDate, website: formWebsite } = draft;
  const [isFormPriority, setIsFormPriority] = useState(false);

  // Documents Manager State
  const [formDocuments, setFormDocuments] = useState<LiveFormDocument[]>([]);
  const [uploadingDocIdx, setUploadingDocIdx] = useState<number | null>(null);
  const [adminPreviewDoc, setAdminPreviewDoc] = useState<LiveFormDocument | null>(null);

  // Results & Lifecycle Updates State
  const [formUpdates, setFormUpdates] = useState<LiveFormUpdateItem[]>([]);

  // Previous Year Cutoff Trends State
  const [formCutoffDatasets, setFormCutoffDatasets] = useState<LiveFormCutoffDataset[]>([]);
  const [activeDatasetIndex, setActiveDatasetIndex] = useState<number>(0);

  // Quick Year-Matrix input row state
  const [matrixYear, setMatrixYear] = useState<number>(new Date().getFullYear() - 1);
  const [matrixDiscipline, setMatrixDiscipline] = useState<string>('');
  const [matrixZone, setMatrixZone] = useState<string>('');
  const [matrixScores, setMatrixScores] = useState<Record<string, string>>({
    UR: '',
    OBC: '',
    EWS: '',
    SC: '',
    ST: '',
  });

  // Cutoff Entry Method & Image Import State
  const [cutoffEntryMethod, setCutoffEntryMethod] = useState<'manual' | 'image'>('manual');
  const [isUploadingCutoffImage, setIsUploadingCutoffImage] = useState(false);
  const [pendingCutoffFile, setPendingCutoffFile] = useState<File | null>(null);
  const [cutoffImagePreviewUrl, setCutoffPreviewUrl] = useState<string | null>(null);
  const [isExtractingCutoff, setIsExtractingCutoff] = useState(false);
  const [cutoffExtractionError, setCutoffExtractionError] = useState<{ message: string; details?: string } | null>(null);
  const [editingCutoffRowKey, setEditingCutoffRowKey] = useState<string | null>(null);
  const [extractedReviewRows, setExtractedReviewRows] = useState<ExtractedReviewRow[] | null>(null);
  const [extractionConfidenceSummary, setExtractionConfidenceSummary] = useState<{
    total_records: number;
    high_confidence: number;
    needs_review_count: number;
  } | null>(null);
  const [duplicateConflictData, setDuplicateConflictData] = useState<{
    dsIndex: number;
    detection: CutoffDuplicateDetectionResult;
    candidateRecords: LiveFormCutoffRecord[];
  } | null>(null);
  const [cutoffLightboxUrl, setCutoffLightboxUrl] = useState<{ url: string; title: string; isVerified?: boolean } | null>(null);
  const [aiReviewModalData, setAiReviewModalData] = useState<{
    dsIndex: number;
    records: LiveFormCutoffRecord[];
    reviewRows: ExtractedReviewRow[];
    detectedCategories: string[];
    detectedTitle?: string;
    detectedMaxMarks?: number;
    detectedScoreType?: string;
    confidenceSummary?: {
      total_records: number;
      high_confidence: number;
      needs_review_count: number;
    } | null;
    maxMarks: number;
  } | null>(null);
  const [newCustomCategoryInput, setNewCustomCategoryInput] = useState<string>('');
  const [showAddCategoryInput, setShowAddCategoryInput] = useState(false);
  const cutoffImageFileInputRef = useRef<HTMLInputElement>(null);

  // TaiyariBook Complete Exam Guide State
  const [formExamGuide, setFormExamGuide] = useState<LiveFormExamGuide | null>(null);
  const [isUploadingGuide, setIsUploadingGuide] = useState(false);
  // Quiz Configuration State
  const [formQuiz, setFormQuiz] = useState<LiveFormQuizConfig>(DEFAULT_QUIZ);

  // Overall Cutoff Feature Status Toggle in form
  const [cutoffGlobalEnabled, setCutoffGlobalEnabled] = useState(true);
  const [editingDatasetIndex, setEditingDatasetIndex] = useState<number | null>(null);

  useEffect(() => {
    loadForms();
  }, []);

  const showNotification = (message: string, error = false) => {
    if (notificationTimer.current) clearTimeout(notificationTimer.current);
    setNotification({ message, error });
    notificationTimer.current = setTimeout(() => setNotification(null), error ? 7000 : 3500);
  };

  const loadForms = async () => {
    setLoading(true);
    try {
      const [{ data, error }, settings] = await Promise.all([
        supabase.from('live_forms').select('*').order('created_at', { ascending: false }),
        supabase.from('website_settings').select('key, value').in('key', LIST_SETTING_KEYS),
      ]);

      const saved = settings.error ? null : parseListSettings(settings.data);
      setSavedPriorityIds(saved?.priorityIds ?? null);
      setRanks(saved?.ranks ?? null);
      if (error) throw error;
      if (data) setForms(data);
    } catch (err: any) {
      showNotification(err.message || 'Failed to load live forms', true);
    } finally {
      setLoading(false);
    }
  };

  // Deleted forms drop out of the priority list
  const priorityIds = savedPriorityIds?.filter((id) => forms.some((f) => f.id === id)) ?? null;

  const lastSave = useRef<Promise<unknown>>(Promise.resolve());

  /** Saves a setting of the Live Forms page and refreshes the page. False when it failed, which is shown. */
  const saveListSetting = async (key: string, value: object, name: string, count: number, message?: string): Promise<boolean> => {
    // One after the other, so that the last of several quick changes is the one that stays
    const save = lastSave.current.catch(() => null).then(() => supabase.from('website_settings').upsert([{ key, value, updated_at: new Date().toISOString() }]));
    lastSave.current = save;
    const { error } = await save;
    if (error) {
      showNotification(error.code === '42501' ? `Your admin role cannot change the ${name}. Ask a super admin.` : `The ${name} could not be saved. Try again.`, true);
      return false;
    }
    if (message) showNotification(message);
    await logAdminActivity(`${key === RANKS_SETTING_KEY ? 'live_forms.ranks' : 'live_forms.priority'}_updated`, 'website_settings', key, { count });
    await triggerLiveFormsRevalidation();
    return true;
  };

  /** Saves the forms that stay on top of the Live Forms page. After a failure the old list comes back. */
  const savePriority = async (ids: string[], message?: string) => {
    const previous = savedPriorityIds;
    setSavedPriorityIds(ids);
    if (!(await saveListSetting(PRIORITY_SETTING_KEY, { ids }, 'priority forms', ids.length, message))) setSavedPriorityIds(previous);
  };

  /** Saves the places in the list below them. After a failure the old order comes back. */
  const saveRanks = async (next: FormRanks, message: string) => {
    const previous = ranks;
    setRanks(next);
    if (!(await saveListSetting(RANKS_SETTING_KEY, { ranks: next }, 'order of the forms', Object.keys(next).length, message))) setRanks(previous);
  };

  // Everything the admin can change, to tell whether there is something to lose on closing.
  const editorSnapshot = isModalOpen
    ? JSON.stringify([draft, isFormPriority, formDocuments, formUpdates, formCutoffDatasets, cutoffGlobalEnabled, formExamGuide, formQuiz])
    : '';
  useEffect(() => {
    if (isModalOpen) savedSnapshot.current = editorSnapshot;
    // Only the state at the moment of opening counts as unchanged
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isModalOpen]);
  const hasChanges = isModalOpen && savedSnapshot.current !== '' && editorSnapshot !== savedSnapshot.current;

  const resetCutoffTools = () => {
    setActiveDatasetIndex(0);
    setEditingDatasetIndex(null);
    setPendingCutoffFile(null);
    setCutoffPreviewUrl(null);
    setCutoffExtractionError(null);
    setExtractedReviewRows(null);
    setExtractionConfidenceSummary(null);
    setCutoffEntryMethod('manual');
  };

  const openEditor = (f: LiveForm | null, pane: EditorPane = 'general', importing = false) => {
    const datasets = normalizeCutoffDatasets(f?.cutoff_datasets ?? []);
    setNotification(null);
    setEditingForm(f);
    setModalTab(pane);
    setIsImporting(importing);
    setHasTriedSaving(false);
    // Only today as the start date is filled in. Any other default could go live by mistake.
    setDraft(f ? draftFromForm(f) : { ...EMPTY_DRAFT, startDate: getIndianTodayDateString() });
    setIsFormPriority(Boolean(f && priorityIds?.includes(f.id)));
    setFormDocuments(Array.isArray(f?.documents) ? f.documents : []);
    setFormUpdates(Array.isArray(f?.updates) ? f.updates : []);
    setFormCutoffDatasets(datasets);
    setCutoffGlobalEnabled(datasets.length === 0 || datasets.some((ds) => ds.is_enabled !== false));
    resetCutoffTools();
    setFormExamGuide(f?.exam_guide || null);
    setFormQuiz(normalizeQuiz(f?.quiz || DEFAULT_QUIZ));
    savedSnapshot.current = '';
    setIsModalOpen(true);
  };

  const closeEditor = () => {
    if (hasChanges && !confirm('Close without saving? Your changes will be lost.')) return;
    setIsModalOpen(false);
  };

  // --- JSON Import Populate Handler ---
  const handleImportConfirmed = (normalized: NormalizedFormState) => {
    const fromFile: Partial<EditorDraft> = {
      title: normalized.title,
      slug: normalized.slug,
      organization: normalized.organization,
      category: normalized.category,
      description: normalized.description,
      eligibility: normalized.eligibility,
      eduQual: normalized.educationalQualification,
      ageMin: normalized.minAge === undefined ? undefined : normalized.minAge || null,
      ageMax: normalized.maxAge === undefined ? undefined : normalized.maxAge || null,
      ageRelaxation: normalized.ageRelaxation,
      ageAsOnDate: normalized.ageAsOnDate,
      fee: normalized.applicationFee,
      vacancies: normalized.vacancies,
      notificationDate: normalized.notificationDate === undefined ? undefined : normalized.notificationDate || '',
      startDate: normalized.applicationStartDate,
      lastDate: normalized.applicationLastDate,
      feePaymentLastDate: normalized.feePaymentLastDate,
      examDate: normalized.examDate,
      correctionStart: normalized.correctionStartDate,
      correctionLast: normalized.correctionLastDate,
      selectionProcess: normalized.selectionProcess,
      examPattern: normalized.examPattern,
      website: normalized.officialWebsite,
      applyUrl: normalized.officialApplicationUrl,
    };
    // Fields that the file leaves out keep what is already typed
    patchDraft(Object.fromEntries(Object.entries(fromFile).filter(([, v]) => v !== undefined)));

    if (normalized.cutoffDatasets !== undefined) {
      const normalizedDatasets = normalizeCutoffDatasets(normalized.cutoffDatasets);
      setFormCutoffDatasets(normalizedDatasets);
      setActiveDatasetIndex(0);
      setCutoffGlobalEnabled(normalizedDatasets.length > 0);
    }

    if (normalized.documents !== undefined) setFormDocuments(normalized.documents);
    if (normalized.updates !== undefined) setFormUpdates(normalized.updates);
    if (normalized.examGuide !== undefined) setFormExamGuide(normalized.examGuide);
    if (normalized.quiz !== undefined) setFormQuiz(normalizeQuiz(normalized.quiz));
    setIsImporting(false);

    showNotification(`Imported ${normalized.importedSections.length} ${normalized.importedSections.length === 1 ? 'section' : 'sections'}. Check the details, then publish.`);
  };

  // --- Document Manager Actions ---
  const handleAddDocument = () => {
    const newDoc: LiveFormDocument = {
      id: `doc-${Date.now()}`,
      title: formDocuments.length === 0 && formTitle ? `${formTitle} notification` : '',
      type: formDocuments.length === 0 ? 'Official Notification' : 'Other',
      url: '',
      download_url: '',
      file_size: '',
      updated_date: getIndianTodayDateString(),
      is_verified: false,
    };
    setFormDocuments((prev) => [...prev, newDoc]);
  };

  const handleUpdateDocument = (index: number, field: keyof LiveFormDocument, value: any) => {
    setFormDocuments((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleRemoveDocument = (index: number) => {
    setFormDocuments((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleMoveDocument = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= formDocuments.length) return;
    setFormDocuments((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };

  const handleUploadOfficialDocument = async (file: File, index: number) => {
    if (!file) return;
    if (file.size > 35 * 1024 * 1024) {
      showNotification('File size exceeds maximum 35MB limit.', true);
      return;
    }
    setUploadingDocIdx(index);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('slug', formSlug || formTitle || 'recruitment');

      const res = await postFileForm('/api/admin/live-forms/documents/upload', formData, 'live-form-document');

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to upload document file');
      }

      setFormDocuments((prev) => {
        const copy = [...prev];
        const currentDoc = copy[index] || {};
        const titleDerived = currentDoc.title || file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim();
        copy[index] = {
          ...currentDoc,
          title: titleDerived,
          url: data.previewUrl || currentDoc.url,
          download_url: currentDoc.download_url || data.previewUrl || currentDoc.url,
          storage_bucket: data.storageBucket,
          storage_path: data.storagePath,
          file_size: data.fileSize,
          mime_type: data.mimeType,
          updated_date: new Date().toISOString().split('T')[0],
          is_verified: true,
        };
        return copy;
      });

      showNotification(`"${file.name}" is uploaded. Save the form to show it.`);
    } catch (err: any) {
      showNotification(err.message || 'Failed to upload document file', true);
    } finally {
      setUploadingDocIdx(null);
    }
  };

  // --- Cutoff Datasets Actions ---
  const handleAddCutoffDataset = () => {
    const newDs: LiveFormCutoffDataset = {
      id: `ds-${Date.now()}`,
      title: `${formOrg || formCategory || 'Previous year'} cutoff`,
      stage: 'Stage 1',
      max_marks: 100,
      cutoff_type: 'Normalized Marks',
      available_disciplines: [],
      available_zones: [],
      available_categories: ['UR', 'OBC', 'EWS', 'SC', 'ST'],
      records: [],
      source_name: '',
      source_url: '',
      is_verified: false,
      notes: '',
      is_enabled: true,
    };
    const nextList = [...formCutoffDatasets, newDs];
    setFormCutoffDatasets(nextList);
    setActiveDatasetIndex(nextList.length - 1);
    setEditingDatasetIndex(nextList.length - 1);
    setCutoffGlobalEnabled(true);
    
  };

  const handleUpdateDataset = (index: number, field: keyof LiveFormCutoffDataset, value: any) => {
    setFormCutoffDatasets((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleRemoveDataset = (index: number) => {
    if (!confirm('Are you sure you want to delete this cutoff dataset and all its records?')) return;
    setFormCutoffDatasets((prev) => prev.filter((_, idx) => idx !== index));
    if (editingDatasetIndex === index) {
      setEditingDatasetIndex(null);
    } else if (editingDatasetIndex !== null && editingDatasetIndex > index) {
      setEditingDatasetIndex(editingDatasetIndex - 1);
    }
    setActiveDatasetIndex((prev) => Math.max(0, prev - 1));
    showNotification('Cutoff dataset removed.');
  };

  // Add matrix row of scores (e.g. Year: 2024, UR: 72.5, OBC: 68.2, etc.)
  const handleAddMatrixRecord = (dsIndex: number) => {
    if (!matrixYear || isNaN(matrixYear)) {
      showNotification('Please enter a valid numeric year (e.g. 2024)', true);
      return;
    }

    const ds = formCutoffDatasets[dsIndex];
    if (!ds) return;

    const newRecords: LiveFormCutoffRecord[] = [];

    Object.entries(matrixScores).forEach(([cat, valStr]) => {
      const trimmed = valStr.trim();
      if (trimmed !== '') {
        const numVal = parseFloat(trimmed);
        if (!isNaN(numVal)) {
          newRecords.push({
            year: Number(matrixYear),
            category: cat.toUpperCase(),
            cutoff_value: numVal,
            stage: ds.stage,
            discipline: matrixDiscipline.trim() || undefined,
            zone: matrixZone.trim() || undefined,
            max_marks: ds.max_marks,
            cutoff_type: ds.cutoff_type,
          });
        }
      }
    });

    if (newRecords.length === 0) {
      showNotification('Please enter at least one cutoff score value.', true);
      return;
    }

    // Filter out existing records for this year + discipline + zone + category combo to avoid duplicate collision
    const existingFiltered = (ds.records || []).filter((r) => {
      const isSameYear = r.year === Number(matrixYear);
      const isSameDisc = (r.discipline || '').toLowerCase() === (matrixDiscipline || '').toLowerCase();
      const isSameZone = (r.zone || '').toLowerCase() === (matrixZone || '').toLowerCase();
      const isSameCat = newRecords.some((nr) => nr.category === r.category);
      return !(isSameYear && isSameDisc && isSameZone && isSameCat);
    });

    const updatedList = [...existingFiltered, ...newRecords].sort((a, b) => b.year - a.year);

    // Update disciplines & zones lists if needed
    const discSet = new Set(ds.available_disciplines || []);
    if (matrixDiscipline.trim()) discSet.add(matrixDiscipline.trim());

    const zoneSet = new Set(ds.available_zones || []);
    if (matrixZone.trim()) zoneSet.add(matrixZone.trim());

    setFormCutoffDatasets((prev) => {
      const copy = [...prev];
      copy[dsIndex] = {
        ...copy[dsIndex],
        records: updatedList,
        available_disciplines: Array.from(discSet),
        available_zones: Array.from(zoneSet),
      };
      return copy;
    });

    // Reset scores input
    setMatrixScores({ UR: '', OBC: '', EWS: '', SC: '', ST: '' });
    showNotification(`Added ${newRecords.length} cutoff records for year ${matrixYear}!`);
  };

  const handleRemoveCutoffRecord = (dsIndex: number, recIndex: number) => {
    setFormCutoffDatasets((prev) => {
      const copy = [...prev];
      const targetDs = copy[dsIndex];
      if (!targetDs) return copy;
      const updatedRecs = targetDs.records.filter((_, idx) => idx !== recIndex);
      copy[dsIndex] = { ...targetDs, records: updatedRecs };
      return copy;
    });
  };

  const handleUpdateCutoffRecord = (
    dsIndex: number,
    recIndex: number,
    field: keyof LiveFormCutoffRecord,
    value: any
  ) => {
    setFormCutoffDatasets((prev) => {
      const copy = [...prev];
      const targetDs = copy[dsIndex];
      if (!targetDs || !targetDs.records?.[recIndex]) return copy;
      const updatedRecs = [...targetDs.records];
      let parsedVal = value;
      if (field === 'year') {
        parsedVal = parseInt(value, 10) || updatedRecs[recIndex].year;
      } else if (field === 'cutoff_value') {
        parsedVal = parseFloat(value) || 0;
      }
      updatedRecs[recIndex] = {
        ...updatedRecs[recIndex],
        [field]: parsedVal,
      };
      copy[dsIndex] = { ...targetDs, records: updatedRecs };
      return copy;
    });
  };

  // --- Dynamic Year x Category Matrix Handlers ---
  const handleAddYearRow = (dsIndex: number) => {
    const ds = formCutoffDatasets[dsIndex];
    if (!ds) return;
    const existingYears = (ds.records || []).map((r) => r.year);
    const nextYear = existingYears.length > 0 ? Math.min(...existingYears) - 1 : new Date().getFullYear();

    // Add default UR record with 0 so the row appears immediately in the table editor
    setFormCutoffDatasets((prev) => {
      const copy = [...prev];
      const cur = copy[dsIndex];
      const newRec: LiveFormCutoffRecord = {
        year: nextYear,
        category: 'UR',
        cutoff_value: 0,
        stage: cur.stage,
        max_marks: cur.max_marks,
        cutoff_type: cur.cutoff_type,
      };
      copy[dsIndex] = {
        ...cur,
        records: [newRec, ...(cur.records || [])].sort((a, b) => b.year - a.year),
      };
      return copy;
    });
    showNotification(`Added new year row for ${nextYear}. Click category cells to edit scores.`);
  };

  const handleDuplicateYearRow = (dsIndex: number, year: number, disc = '', zone = '') => {
    const ds = formCutoffDatasets[dsIndex];
    if (!ds) return;
    const targetRecords = (ds.records || []).filter(
      (r) => r.year === year && (r.discipline || '') === disc && (r.zone || '') === zone
    );
    if (targetRecords.length === 0) return;
    const newYear = year - 1;
    const duplicated = targetRecords.map((r) => ({
      ...r,
      year: newYear,
    }));
    const filtered = (ds.records || []).filter(
      (r) => !(r.year === newYear && (r.discipline || '') === disc && (r.zone || '') === zone)
    );
    setFormCutoffDatasets((prev) => {
      const copy = [...prev];
      copy[dsIndex] = {
        ...copy[dsIndex],
        records: [...filtered, ...duplicated].sort((a, b) => b.year - a.year),
      };
      return copy;
    });
    showNotification(`Duplicated year ${year} into year ${newYear}!`);
  };

  const handleClearYearRow = (dsIndex: number, year: number, disc = '', zone = '') => {
    const ds = formCutoffDatasets[dsIndex];
    if (!ds) return;
    const filtered = (ds.records || []).filter(
      (r) => !(r.year === year && (r.discipline || '') === disc && (r.zone || '') === zone)
    );
    setFormCutoffDatasets((prev) => {
      const copy = [...prev];
      copy[dsIndex] = { ...copy[dsIndex], records: filtered };
      return copy;
    });
    showNotification(`Cleared scores for year ${year}.`);
  };

  const handleDeleteYearRow = (dsIndex: number, year: number, disc = '', zone = '') => {
    if (!confirm(`Are you sure you want to delete all cutoff records for year ${year}?`)) return;
    const ds = formCutoffDatasets[dsIndex];
    if (!ds) return;
    const filtered = (ds.records || []).filter(
      (r) => !(r.year === year && (r.discipline || '') === disc && (r.zone || '') === zone)
    );
    setFormCutoffDatasets((prev) => {
      const copy = [...prev];
      copy[dsIndex] = { ...copy[dsIndex], records: filtered };
      return copy;
    });
    showNotification(`Deleted cutoff records for year ${year}.`);
  };

  const handleUpdateCellScore = (
    dsIndex: number,
    year: number,
    cat: string,
    valStr: string,
    disc = '',
    zone = ''
  ) => {
    const ds = formCutoffDatasets[dsIndex];
    if (!ds) return;
    const cleanCat = cat.trim().toUpperCase();
    const trimmed = valStr.trim();

    setFormCutoffDatasets((prev) => {
      const copy = [...prev];
      const targetDs = copy[dsIndex];
      const records = targetDs.records || [];
      const existingIndex = records.findIndex(
        (r) =>
          r.year === year &&
          r.category.toUpperCase() === cleanCat &&
          (r.discipline || '') === disc &&
          (r.zone || '') === zone
      );

      if (trimmed === '') {
        if (existingIndex >= 0) {
          const updated = records.filter((_, i) => i !== existingIndex);
          copy[dsIndex] = { ...targetDs, records: updated };
        }
      } else {
        const numVal = parseFloat(trimmed);
        if (!isNaN(numVal)) {
          // Exact float precision preserved (never rounded)
          const newRecord: LiveFormCutoffRecord = {
            year,
            category: cleanCat,
            cutoff_value: numVal,
            stage: targetDs.stage,
            discipline: disc || undefined,
            zone: zone || undefined,
            max_marks: targetDs.max_marks,
            cutoff_type: targetDs.cutoff_type,
          };
          const updated = [...records];
          if (existingIndex >= 0) {
            updated[existingIndex] = newRecord;
          } else {
            updated.push(newRecord);
          }
          copy[dsIndex] = { ...targetDs, records: updated };
        }
      }
      return copy;
    });
  };

  const handleAddCategoryColumn = (dsIndex: number, catName: string) => {
    const clean = catName.trim().toUpperCase();
    if (!clean) return;
    const ds = formCutoffDatasets[dsIndex];
    if (!ds) return;
    const cats = new Set(ds.available_categories || ['UR', 'OBC', 'EWS', 'SC', 'ST']);
    cats.add(clean);
    setFormCutoffDatasets((prev) => {
      const copy = [...prev];
      copy[dsIndex] = {
        ...copy[dsIndex],
        available_categories: Array.from(cats),
      };
      return copy;
    });
    setNewCustomCategoryInput('');
    setShowAddCategoryInput(false);
    showNotification(`Added category column: ${clean}`);
  };

  // --- AI Review Modal Handlers ---
  const handleApproveAiReviewData = () => {
    if (!aiReviewModalData) return;
    const { dsIndex, records, reviewRows } = aiReviewModalData;
    const ds = formCutoffDatasets[dsIndex];
    if (!ds) return;

    let candidateList: Partial<LiveFormCutoffRecord>[] = records;
    if (reviewRows && reviewRows.length > 0) {
      candidateList = convertReviewRowsToCandidateRecords(
        reviewRows,
        ds.stage,
        ds.max_marks || aiReviewModalData.detectedMaxMarks,
        ds.cutoff_type || aiReviewModalData.detectedScoreType
      );
    }

    if (candidateList.length === 0) {
      showNotification('Please provide at least one valid cutoff record.', true);
      return;
    }

    const validation = validateAndSanitizeCutoffRecords(candidateList);
    if (!validation.valid) {
      showNotification(validation.errors[0] || 'Validation failed for cutoff records.', true);
      return;
    }

    const dupResult = detectCutoffDuplicates(ds.records || [], validation.sanitizedRecords);
    if (dupResult.hasDuplicates) {
      setDuplicateConflictData({
        dsIndex,
        detection: dupResult,
        candidateRecords: validation.sanitizedRecords,
      });
      setAiReviewModalData(null);
      return;
    }

    applyMergedCutoffRecords(dsIndex, 'replace', validation.sanitizedRecords, false);
    setAiReviewModalData(null);
    showNotification(`Approved & saved ${validation.sanitizedRecords.length} cutoff records!`);
  };

  const handleUpdateAiReviewCell = (rowIndex: number, cat: string, val: string) => {
    if (!aiReviewModalData) return;
    const updatedReviewRows = [...aiReviewModalData.reviewRows];
    updatedReviewRows[rowIndex] = {
      ...updatedReviewRows[rowIndex],
      [cat]: val,
    };
    setAiReviewModalData({
      ...aiReviewModalData,
      reviewRows: updatedReviewRows,
    });
  };

  const handleUpdateAiReviewYear = (rowIndex: number, val: string) => {
    if (!aiReviewModalData) return;
    const yr = parseInt(val, 10) || aiReviewModalData.reviewRows[rowIndex]?.year || new Date().getFullYear();
    const updatedReviewRows = [...aiReviewModalData.reviewRows];
    updatedReviewRows[rowIndex] = {
      ...updatedReviewRows[rowIndex],
      year: yr,
    };
    setAiReviewModalData({
      ...aiReviewModalData,
      reviewRows: updatedReviewRows,
    });
  };

  // --- Cutoff Image Upload & Extraction Actions ---
  const handleSelectCutoffImage = (e: React.ChangeEvent<HTMLInputElement>, dsIndex: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCutoffExtractionError(null);

    const validation = validateCutoffImageFile(file);
    if (!validation.valid) {
      showNotification(validation.error || 'Invalid image file.', true);
      if (cutoffImageFileInputRef.current) cutoffImageFileInputRef.current.value = '';
      return;
    }

    setPendingCutoffFile(file);
    const objectUrl = URL.createObjectURL(file);
    setCutoffPreviewUrl(objectUrl);

    // If dataset doesn't have a source name yet, set a sensible default
    const ds = formCutoffDatasets[dsIndex];
    if (ds && !ds.source_name) {
      handleUpdateDataset(dsIndex, 'source_name', `Official ${formOrg || formCategory} Cutoff Notification`);
    }

    showNotification('Image selected! Click "Save Image Only" to attach or "Extract Cutoff Data" to review values.');
  };

  const handleSaveCutoffImageOnly = async (dsIndex: number) => {
    const ds = formCutoffDatasets[dsIndex];
    if (!ds) return;

    if (!pendingCutoffFile && !ds.source_image_url) {
      showNotification('Please choose an official cutoff table image first.', true);
      return;
    }

    // If already uploaded and just updating metadata
    if (!pendingCutoffFile && ds.source_image_url) {
      showNotification('Cutoff source details updated successfully!');
      return;
    }

    if (!pendingCutoffFile) return;

    setIsUploadingCutoffImage(true);
    try {
      const cleanSlug = formSlug.trim() || formTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'recruitment';
      const storagePath = sanitizeStorageFileName(pendingCutoffFile.name, `${cleanSlug}-cutoff-${ds.stage || 'cbt'}`);

      // Upload to Supabase 'public-assets' bucket (which has RLS policies for admin write & public read)
      const { error: uploadError } = await supabase.storage
        .from('public-assets')
        .upload(storagePath, pendingCutoffFile, {
          cacheControl: '3600',
          upsert: true,
          contentType: pendingCutoffFile.type || 'image/png',
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('public-assets')
        .getPublicUrl(storagePath);

      const publicUrl = publicUrlData?.publicUrl || '';
      const sizeMB = pendingCutoffFile.size > 1024 * 1024
        ? `${(pendingCutoffFile.size / (1024 * 1024)).toFixed(2)} MB`
        : `${Math.round(pendingCutoffFile.size / 1024)} KB`;

      // Remove previous storage file if replacing
      if (ds.source_image_path && ds.source_image_path !== storagePath) {
        await supabase.storage.from('public-assets').remove([ds.source_image_path]);
      }

      setFormCutoffDatasets((prev) => {
        const copy = [...prev];
        copy[dsIndex] = {
          ...copy[dsIndex],
          source_image_url: publicUrl,
          source_image_path: storagePath,
          source_image_name: pendingCutoffFile.name,
          source_image_size: sizeMB,
          uploaded_at: new Date().toISOString(),
          // Preserve records intact without adding fake data
        };
        return copy;
      });

      setPendingCutoffFile(null);
      setCutoffPreviewUrl(publicUrl);
      showNotification('Official cutoff table image saved to dataset (Image-Only Mode preserved)!');
    } catch (err: any) {
      showNotification(err.message || 'Failed to upload cutoff image.', true);
    } finally {
      setIsUploadingCutoffImage(false);
      if (cutoffImageFileInputRef.current) cutoffImageFileInputRef.current.value = '';
    }
  };

  const handleDeleteCutoffImage = async (dsIndex: number) => {
    const ds = formCutoffDatasets[dsIndex];
    if (!ds) return;
    if (!confirm('Are you sure you want to remove this official cutoff image from the dataset?')) return;

    try {
      if (ds.source_image_path) {
        await supabase.storage.from('public-assets').remove([ds.source_image_path]);
      }

      setFormCutoffDatasets((prev) => {
        const copy = [...prev];
        const updated = { ...copy[dsIndex] };
        delete updated.source_image_url;
        delete updated.source_image_path;
        delete updated.source_image_name;
        delete updated.source_image_size;
        delete updated.uploaded_at;
        copy[dsIndex] = updated;
        return copy;
      });

      setPendingCutoffFile(null);
      setCutoffPreviewUrl(null);
      showNotification('Cutoff source image removed.');
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete cutoff image.', true);
    }
  };

  const handleStartExtraction = async (dsIndex: number) => {
    const ds = formCutoffDatasets[dsIndex];
    if (!ds) return;
    if (!pendingCutoffFile && !ds.source_image_url) {
      showNotification('Please select or upload a cutoff table image first.', true);
      return;
    }

    setIsExtractingCutoff(true);
    setCutoffExtractionError(null);

    try {
      const payload: any = {
        context: {
          org: formOrg || '',
          title: formTitle || '',
          stage: ds.stage || '',
          year: matrixYear || ds.records?.[0]?.year || new Date().getFullYear(),
        },
      };

      if (pendingCutoffFile) {
        // Read file as base64
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(pendingCutoffFile);
        });
        payload.imageBase64 = base64Data;
        payload.mimeType = pendingCutoffFile.type;
      } else if (ds.source_image_url) {
        payload.imageUrl = ds.source_image_url;
      }

      const res = await fetch('/api/admin/live-forms/cutoffs/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        const errorMsg = data.message || 'Cutoff data could not be extracted from this image.';
        const errorDetails = data.details || data.error || (res.status === 422 ? 'Vision provider unable to extract table data' : 'Server error');
        setCutoffExtractionError({
          message: 'Cutoff data could not be extracted from this image.',
          details: errorDetails,
        });
        showNotification(errorMsg, true);
        return;
      }

      const rawCandidatesList: any[] = data.entries || data.records || [];
      if (rawCandidatesList.length === 0) {
        setCutoffExtractionError({
          message: 'Cutoff data could not be extracted from this image.',
          details: data.details || 'Vision model did not find structured cutoff table entries in this image.',
        });
        showNotification('Zero cutoff rows identified in this image. You can enter them manually below.', true);
        return;
      }

      // Convert candidates into LiveFormCutoffRecord items
      const rawCandidates: Partial<LiveFormCutoffRecord>[] = rawCandidatesList.map((item: any) => ({
        year: item.year,
        category: item.category,
        cutoff_value: typeof item.cutoffValue === 'number' ? item.cutoffValue : typeof item.cutoff_value === 'number' ? item.cutoff_value : parseFloat(String(item.cutoffValue || item.cutoff_value || 0)),
        stage: item.stage || ds.stage,
        discipline: item.discipline,
        zone: item.zone,
        max_marks: item.maxMarks || item.max_marks || ds.max_marks,
        cutoff_type: ds.cutoff_type,
      }));

      const validation = validateAndSanitizeCutoffRecords(rawCandidates);
      const incomingRecords = validation.valid ? validation.sanitizedRecords : (rawCandidates as LiveFormCutoffRecord[]);

      // Human review gate: Open AI Extraction Review modal instead of auto-committing to ds.records
      setAiReviewModalData({
        dsIndex,
        records: incomingRecords,
        reviewRows: data.reviewRows && data.reviewRows.length > 0 ? data.reviewRows : [],
        detectedCategories: data.detected_categories || [],
        detectedTitle: data.dataset_title,
        detectedMaxMarks: data.detected_max_marks,
        detectedScoreType: data.detected_score_type,
        confidenceSummary: data.confidence_summary || null,
        maxMarks: ds.max_marks || data.detected_max_marks || 200,
      });

      // Populate review rows for inline verification
      if (data.reviewRows && data.reviewRows.length > 0) {
        setExtractedReviewRows(data.reviewRows);
      }
      setExtractionConfidenceSummary(data.confidence_summary || null);

      const reviewCount = data.confidence_summary?.needs_review_count || 0;
      if (reviewCount > 0) {
        showNotification(`Extracted ${incomingRecords.length} scores (${reviewCount} flagged for review). Review in modal before saving.`);
      } else {
        showNotification(`Successfully extracted ${incomingRecords.length} cutoff scores! Review in modal before saving.`);
      }
    } catch (err: any) {
      setCutoffExtractionError({
        message: 'Cutoff data could not be extracted from this image.',
        details: err.message || 'Error occurred during AI cutoff extraction.',
      });
      showNotification(err.message || 'Error occurred during AI cutoff extraction.', true);
    } finally {
      setIsExtractingCutoff(false);
    }
  };

  const handleAddExtractedRow = () => {
    if (!extractedReviewRows) return;
    setExtractedReviewRows([
      ...extractedReviewRows,
      {
        id: `custom-row-${Date.now()}`,
        year: matrixYear || new Date().getFullYear(),
        zone: '',
        discipline: '',
        UR: '',
        OBC: '',
        EWS: '',
        SC: '',
        ST: '',
        confidence: 'high',
        needs_review: false,
      },
    ]);
  };

  const handleUpdateExtractedRow = (rowIndex: number, field: string, value: string) => {
    if (!extractedReviewRows) return;
    const copy = [...extractedReviewRows];
    copy[rowIndex] = { ...copy[rowIndex], [field]: value };
    // If admin explicitly edits a cell, clear that cell's review flag if present
    if (copy[rowIndex].cell_flags?.[field]) {
      const flags = { ...copy[rowIndex].cell_flags };
      delete flags[field];
      copy[rowIndex].cell_flags = flags;
      if (Object.keys(flags).length === 0) {
        copy[rowIndex].needs_review = false;
      }
    }
    setExtractedReviewRows(copy);
  };

  const handleRemoveExtractedRow = (rowIndex: number) => {
    if (!extractedReviewRows) return;
    setExtractedReviewRows(extractedReviewRows.filter((_, i) => i !== rowIndex));
  };

  const handleConfirmExtractedData = (dsIndex: number) => {
    if (!extractedReviewRows || extractedReviewRows.length === 0) {
      showNotification('No extracted data to confirm.', true);
      return;
    }

    const ds = formCutoffDatasets[dsIndex];
    if (!ds) return;

    // Convert reviewed rows into candidate LiveFormCutoffRecord items
    const rawCandidates = convertReviewRowsToCandidateRecords(
      extractedReviewRows,
      ds.stage,
      ds.max_marks,
      ds.cutoff_type
    );

    if (rawCandidates.length === 0) {
      showNotification('Please enter at least one valid numeric score before confirming.', true);
      return;
    }

    const validation = validateAndSanitizeCutoffRecords(rawCandidates);
    if (!validation.valid) {
      showNotification(validation.errors[0] || 'Validation failed for extracted records.', true);
      return;
    }

    // Duplicate detection check
    const dupResult = detectCutoffDuplicates(ds.records || [], validation.sanitizedRecords);
    if (dupResult.hasDuplicates) {
      setDuplicateConflictData({
        dsIndex,
        detection: dupResult,
        candidateRecords: validation.sanitizedRecords,
      });
      return;
    }

    // No duplicates -> direct merge
    applyMergedCutoffRecords(dsIndex, 'replace', validation.sanitizedRecords, false);
  };

  const applyMergedCutoffRecords = (
    dsIndex: number,
    strategy: 'replace' | 'keep_existing',
    incomingRecords: LiveFormCutoffRecord[],
    preserveReviewUi = false
  ) => {
    const ds = formCutoffDatasets[dsIndex];
    if (!ds) return;

    const merged = mergeCutoffRecords(ds.records || [], incomingRecords, strategy);

    const discSet = new Set(ds.available_disciplines || []);
    const zoneSet = new Set(ds.available_zones || []);
    merged.forEach((r) => {
      if (r.discipline) discSet.add(r.discipline);
      if (r.zone) zoneSet.add(r.zone);
    });

    setFormCutoffDatasets((prev) => {
      const copy = [...prev];
      copy[dsIndex] = {
        ...copy[dsIndex],
        records: merged,
        available_disciplines: Array.from(discSet),
        available_zones: Array.from(zoneSet),
      };
      return copy;
    });

    if (!preserveReviewUi) {
      setExtractedReviewRows(null);
      setExtractionConfidenceSummary(null);
    }
    setDuplicateConflictData(null);
    showNotification(
      `Populated ${incomingRecords.length} structured cutoff records into dataset (${
        strategy === 'replace' ? 'replaced conflicting duplicates' : 'preserved existing records'
      })!`
    );
  };

  // --- TaiyariBook Complete Exam Guide PDF Actions ---
  const handleUploadGuideFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      showNotification('Please select a valid PDF file.', true);
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      showNotification('File size exceeds maximum 25MB limit.', true);
      return;
    }

    setIsUploadingGuide(true);
    try {
      const cleanSlug = formSlug.trim() || formTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'recruitment';
      const storagePath = `live-forms/guides/${cleanSlug}-${Date.now()}.pdf`;

      // Upload to Supabase 'public-assets' bucket
      const { error: uploadError } = await supabase.storage
        .from('public-assets')
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: true,
          contentType: 'application/pdf',
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('public-assets')
        .getPublicUrl(storagePath);

      const publicUrl = publicUrlData?.publicUrl || '';
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);

      // Remove old file from storage if one existed
      if (formExamGuide?.file_storage_path && formExamGuide.file_storage_path !== storagePath) {
        await supabase.storage.from('public-assets').remove([formExamGuide.file_storage_path]);
      }

      setFormExamGuide({
        title: formExamGuide?.title || `${formTitle || 'Recruitment'} Complete Exam Guide`,
        description: formExamGuide?.description || 'Comprehensive TaiyariBook preparation guide covering eligibility, syllabus, CBT pattern, previous cutoff benchmarks, and step-by-step strategy.',
        file_url: publicUrl,
        file_storage_path: storagePath,
        file_size: `${sizeMB} MB`,
        updated_date: new Date().toISOString().split('T')[0],
        version: formExamGuide?.version || 'v1.0',
        is_published: true,
      });

      showNotification('Guide uploaded. Save the form to show it.');
    } catch (err: any) {
      showNotification(err.message || 'Failed to upload Exam Guide PDF', true);
    } finally {
      setIsUploadingGuide(false);
      e.target.value = '';
    }
  };

  const handleDeleteGuide = async () => {
    if (!confirm('Delete this exam guide PDF? The file is removed from storage right away.')) return;
    try {
      if (formExamGuide?.file_storage_path) {
        await supabase.storage.from('public-assets').remove([formExamGuide.file_storage_path]);
      }
      setFormExamGuide(null);
      showNotification('Guide removed.');
    } catch (err: any) {
      showNotification(err.message || 'Failed to remove guide PDF', true);
    }
  };

  // --- Lifecycle Updates Manager Actions ---
  const handleAddUpdate = () => {
    const newUpd: LiveFormUpdateItem = {
      id: `upd-${Date.now()}`,
      stage: 'Exam Date',
      status: 'Upcoming',
      date_text: 'To be notified',
      notes: '',
    };
    setFormUpdates((prev) => [...prev, newUpd]);
  };

  const handleLoadDefaultLifecycle = () => {
    const defaultList: LiveFormUpdateItem[] = DEFAULT_LIFECYCLE_STAGES.map((stage, idx) => {
      let status: LiveFormUpdateStatus = 'Not Released';
      let date_text = 'To be announced';
      let action_label = 'View';

      if (stage === 'Application Form') {
        status = 'Released';
        date_text = 'Active Now';
        action_label = 'Apply Online';
      } else if (stage === 'Exam Date') {
        status = formExamDate ? 'Released' : 'Not Released';
        date_text = formExamDate || 'To be announced';
      }

      return {
        id: `upd-${idx + 1}-${Date.now()}`,
        stage,
        status,
        date_text,
        action_label,
        notes: '',
      };
    });

    setFormUpdates(defaultList);
    
  };

  const handleUpdateLifecycleItem = (index: number, field: keyof LiveFormUpdateItem, value: any) => {
    setFormUpdates((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleRemoveUpdate = (index: number) => {
    setFormUpdates((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleMoveUpdate = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= formUpdates.length) return;
    setFormUpdates((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };
  // --- Save Handler ---
  const issues = checkLiveForm(draft, formDocuments);

  /** The row as it is written to the database, without the publication status. */
  const buildPayload = () => ({
    title: draft.title.trim(),
    slug: slugify(draft.slug) || slugify(draft.title),
    organization: draft.organization.trim(),
    category: draft.category as LiveFormCategory,
    description: draft.description.trim() || null,
    eligibility: draft.eligibility.trim(),
    educational_qualification: draft.eduQual.trim() || null,
    age_min: draft.ageMin,
    age_max: draft.ageMax,
    age_relaxation: draft.ageRelaxation.trim() || null,
    age_as_on_date: extractDateOnly(draft.ageAsOnDate) || null,
    application_fee: draft.fee.trim(),
    vacancies: draft.vacancies.trim() || null,
    notification_date: extractDateOnly(draft.notificationDate) || null,
    application_start_date: extractDateOnly(draft.startDate),
    application_last_date: extractDateOnly(draft.lastDate),
    fee_payment_last_date: extractDateOnly(draft.feePaymentLastDate) || null,
    exam_date: draft.examDate.trim() || null,
    correction_start_date: extractDateOnly(draft.correctionStart) || null,
    correction_last_date: extractDateOnly(draft.correctionLast) || null,
    selection_process: draft.selectionProcess.trim() || null,
    exam_pattern: draft.examPattern.trim() || null,
    required_documents: draft.requiredDocuments.split('\n').map((d) => d.trim()).filter(Boolean),
    official_website: draft.website.trim() || null,
    official_application_url: draft.applyUrl.trim(),
    documents: formDocuments,
    updates: formUpdates,
    cutoff_datasets: normalizeCutoffDatasets(formCutoffDatasets).map((ds) => ({
      ...ds,
      is_enabled: cutoffGlobalEnabled ? (ds.is_enabled ?? true) : false,
    })),
    exam_guide: formExamGuide,
    quiz: formQuiz,
  });

  /** Links outside the details pane. Unsafe ones are never stored. */
  const findUnsafeLink = (): { pane: EditorPane; message: string } | null => {
    for (const doc of formDocuments) {
      if ((doc.url && !isSafeUrl(doc.url)) || (doc.download_url && !isSafeUrl(doc.download_url))) {
        return { pane: 'documents', message: `The link of "${doc.title || 'Untitled document'}" must start with https:// or http://` };
      }
    }
    for (const ds of formCutoffDatasets) {
      if (ds.source_url && !isSafeUrl(ds.source_url)) return { pane: 'cutoffs', message: `The source link of "${ds.title || 'Untitled cutoff set'}" must start with https:// or http://` };
    }
    for (const upd of formUpdates) {
      if ((upd.link_url && !isSafeUrl(upd.link_url)) || (upd.download_url && !isSafeUrl(upd.download_url))) {
        return { pane: 'updates', message: `The link of the stage "${upd.stage || 'Untitled'}" must start with https:// or http://` };
      }
    }
    if (formExamGuide?.file_url && !isSafeUrl(formExamGuide.file_url)) return { pane: 'guide', message: 'The exam guide link is not safe to publish.' };
    if (formQuiz?.target_url && !isSafeUrl(formQuiz.target_url)) return { pane: 'quiz', message: 'The quiz page must be a full https:// link or start with /' };
    return null;
  };

  const handleSave = async (nextStatus: 'published' | 'draft') => {
    const blocking = issues.filter((i) => i.level === 'draft' || (nextStatus === 'published' && i.level === 'publish'));
    if (blocking.length > 0) {
      setHasTriedSaving(true);
      setModalTab('general');
      showNotification(blocking.length === 1 ? blocking[0].message : `${blocking[0].message}, and ${blocking.length - 1} more to fix`, true);
      return;
    }
    const unsafe = findUnsafeLink();
    if (unsafe) {
      setModalTab(unsafe.pane);
      showNotification(unsafe.message, true);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...buildPayload(),
        publication_status: nextStatus,
        status: nextStatus,
        updated_at: new Date().toISOString(),
        // The homepage strip lists forms by when they went live
        ...(nextStatus === 'published' && !(editingForm && isFormPublished(editingForm)) && { published_at: new Date().toISOString() }),
      };
      const { data: saved, error } = editingForm
        ? await supabase.from('live_forms').update(payload).eq('id', editingForm.id).select('id').maybeSingle()
        : await supabase.from('live_forms').insert([payload]).select('id').maybeSingle();
      if (error) {
        if (error.code === '23505') {
          setModalTab('general');
          throw new Error(`Another form already uses the web address "${payload.slug}". Change it under Basics.`);
        }
        throw error;
      }

      showNotification(nextStatus === 'draft' ? 'Saved as a draft. Students cannot see it.' : editingForm ? 'Changes are live.' : 'The form is live.');
      if (saved && priorityIds && isFormPriority !== priorityIds.includes(saved.id)) {
        await savePriority(isFormPriority ? [...priorityIds, saved.id] : priorityIds.filter((id) => id !== saved.id));
      }
      await triggerLiveFormsRevalidation();
      setIsModalOpen(false);
      loadForms();
    } catch (err: any) {
      showNotification(err.message || 'The form could not be saved. Try again.', true);
    } finally {
      setSaving(false);
    }
  };

  const triggerLiveFormsRevalidation = async () => {
    try {
      await fetch('/api/admin/live-forms/revalidate', { method: 'POST' });
    } catch (err) {
      console.warn('[AdminLiveFormsClient] Live forms revalidation warning:', err);
    }
  };

  const handleDeleteForm = async ({ id, title }: LiveForm) => {
    if (!confirm(`Delete "${title}"? It disappears from the website and cannot be restored.`)) return;
    try {
      const { error } = await supabase.from('live_forms').delete().eq('id', id);
      if (error) throw error;
      showNotification('Form deleted.');
      setForms((prev) => prev.filter((f) => f.id !== id));
      await triggerLiveFormsRevalidation();
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete form', true);
    }
  };

  const togglePublicationStatus = async (f: LiveForm) => {
    const isCurrentlyPublished = (f.publication_status || f.status) === 'published';
    const nextStatus: 'published' | 'draft' = isCurrentlyPublished ? 'draft' : 'published';

    try {
      const { error } = await supabase
        .from('live_forms')
        .update({
          publication_status: nextStatus,
          status: nextStatus,
          updated_at: new Date().toISOString(),
          ...(nextStatus === 'published' && { published_at: new Date().toISOString() }),
        })
        .eq('id', f.id);

      if (error) throw error;

      setForms((prev) =>
        prev.map((item) =>
          item.id === f.id
            ? { ...item, publication_status: nextStatus, publicationStatus: nextStatus, status: nextStatus }
            : item
        )
      );

      showNotification(
        nextStatus === 'published'
          ? `${f.title} is now live.`
          : `${f.title} moved to draft.`
      );

      await triggerLiveFormsRevalidation();
    } catch (err: any) {
      showNotification(err.message || 'Failed to update publication status', true);
    }
  };

  /** The form as students would see it, for the card and the page preview. */
  const now = new Date().toISOString();
  const previewForm: LiveForm = {
    ...(editingForm ?? { id: 'preview', views_count: 0, featured: false, created_at: now }),
    ...buildPayload(),
    title: draft.title.trim() || 'Form title',
    slug: slugify(draft.slug) || slugify(draft.title) || 'preview',
    organization: draft.organization.trim() || 'Organisation',
    age_min: draft.ageMin ?? 0,
    age_max: draft.ageMax ?? 0,
    status: 'published',
    updated_at: now,
  };

  const isSectionFilled = (section: EditorSection) =>
    ({
      basics: Boolean(draft.title && draft.organization && draft.category),
      dates: Boolean(draft.startDate && draft.lastDate),
      eligibility: Boolean(draft.eligibility && draft.fee),
      selection: Boolean(draft.selectionProcess),
      links: Boolean(draft.applyUrl),
    } as Partial<Record<EditorSection, boolean>>)[section] ?? false;

  const isLiveNow = Boolean(editingForm && (editingForm.publication_status || editingForm.status) === 'published');

  return (
    <div>
      {/* Above the editor, so a message is never hidden behind it */}
      {notification && (
        <div
          role={notification.error ? 'alert' : 'status'}
          className={`fixed bottom-5 left-1/2 z-[80] flex w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 items-start gap-3 rounded-2xl px-4 py-3.5 text-sm font-medium text-white shadow-2xl ${notification.error ? 'bg-rose-700' : 'bg-slate-900'}`}
        >
          {notification.error ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />}
          <span className="min-w-0 flex-1 break-words">{notification.message}</span>
          <button type="button" onClick={() => setNotification(null)} aria-label="Dismiss" className="-mr-1 rounded-lg p-0.5 text-white/70 hover:text-white"><X className="h-4 w-4" /></button>
        </div>
      )}

      <LiveFormsTable
        forms={forms}
        loading={loading}
        onCreate={() => openEditor(null)}
        onImport={() => openEditor(null, 'general', true)}
        onEdit={openEditor}
        onTogglePublication={togglePublicationStatus}
        priorityIds={priorityIds}
        onChangePriority={(ids) => savePriority(ids, 'Priority forms updated on the website.')}
        ranks={ranks}
        onChangeRanks={saveRanks}
        onDelete={handleDeleteForm}
      />

      {isModalOpen && (
        <EditorShell
          title={draft.title}
          isEditing={Boolean(editingForm)}
          isLiveNow={isLiveNow}
          hasChanges={hasChanges}
          saving={saving}
          pane={modalTab}
          onPaneChange={setModalTab}
          issues={issues}
          hasTriedSaving={hasTriedSaving}
          counts={{ documents: formDocuments.length, updates: formUpdates.length, cutoffs: formCutoffDatasets.length, guide: formExamGuide ? 1 : 0, quiz: formQuiz.enabled ? 1 : 0 }}
          isSectionFilled={isSectionFilled}
          previewForm={previewForm}
          isPriority={priorityIds ? isFormPriority : null}
          onPriorityChange={setIsFormPriority}
          onClose={closeEditor}
          onSave={handleSave}
        >
          {modalTab === 'general' && (
            <>
              {(!editingForm || isImporting) && (
                <LiveFormJsonImporter
                  onImportConfirmed={handleImportConfirmed}
                  hasExistingData={hasChanges}
                  isProminent={isImporting}
                />
              )}
              <DetailsPane draft={draft} patch={patchDraft} issues={issues} hasTriedSaving={hasTriedSaving} liveSlug={isLiveNow ? editingForm!.slug : null} />
              {editingForm && !isImporting && (
                <button type="button" onClick={() => setIsImporting(true)} className="mt-4 text-[13px] font-semibold text-slate-500 hover:text-brand-700">Update this form from a JSON file</button>
              )}
            </>
          )}

          {modalTab === 'documents' && (
            <DocumentsPane documents={formDocuments} uploadingIndex={uploadingDocIdx} onAdd={handleAddDocument} onChange={handleUpdateDocument} onMove={handleMoveDocument} onRemove={handleRemoveDocument} onUpload={handleUploadOfficialDocument} onPreview={setAdminPreviewDoc} />
          )}

          {modalTab === 'updates' && (
            <TrackerPane updates={formUpdates} onAdd={handleAddUpdate} onLoadStandard={handleLoadDefaultLifecycle} onChange={handleUpdateLifecycleItem} onMove={handleMoveUpdate} onRemove={handleRemoveUpdate} />
          )}

          {modalTab === 'guide' && (
            <GuidePane guide={formExamGuide} isUploading={isUploadingGuide} onUpload={handleUploadGuideFile} onChange={setFormExamGuide} onDelete={handleDeleteGuide} />
          )}

          {modalTab === 'quiz' && (
            <QuizPane quiz={formQuiz} category={draft.category} onChange={setFormQuiz} />
          )}

              {modalTab === 'cutoffs' && (
                <div className="space-y-5 text-[13px]">
                  <EditorCard
                    id="ed-cutoffs"
                    title="Previous year cutoffs"
                    description="Scores for each category and year. Students see them as a table and a chart."
                    action={
                      <div className="flex flex-wrap items-center gap-4">
                        <Toggle checked={cutoffGlobalEnabled} onChange={setCutoffGlobalEnabled} label={cutoffGlobalEnabled ? 'Shown on the page' : 'Hidden'} />
                        {formCutoffDatasets.length > 0 && <button type="button" onClick={handleAddCutoffDataset} className={btn.small}><Plus className="h-4 w-4" /> Add cutoff set</button>}
                      </div>
                    }
                  >
                    {formCutoffDatasets.length > 0 ? (cutoffGlobalEnabled ? undefined : <Notice tone="warning">Cutoffs are hidden from students. The scores stay saved here.</Notice>) : (
                      <EmptyPane icon={TrendingUp} title="No cutoffs yet" text="Add one set for each stage, such as Tier 1. You can type the scores or read them from a photo of the official table.">
                        <button type="button" onClick={handleAddCutoffDataset} className={btn.primary}><Plus className="h-4 w-4" /> Add cutoff set</button>
                      </EmptyPane>
                    )}
                  </EditorCard>

                  {/* Datasets List & Management */}
                  {formCutoffDatasets.length > 0 && (
                    <div className="space-y-4">
                      
                      {/* Dataset Summary Cards List */}
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-1 gap-2.5">
                          {formCutoffDatasets.map((ds, idx) => {
                            const isEditingThis = editingDatasetIndex === idx;
                            const totalScores = ds.records?.length || 0;
                            const yearsList = Array.from(new Set((ds.records || []).map(r => r.year))).sort((a, b) => b - a);

                            return (
                              <div
                                key={ds.id || idx}
                                className={`p-3.5 sm:p-4 rounded-2xl border transition-all ${
                                  isEditingThis
                                    ? 'bg-white border-brand-400 shadow-sm'
                                    : 'bg-white border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-bold text-slate-900 text-sm">
                                        {ds.title || `${formCategory} Cutoff Marks`}
                                      </span>
                                      <span className="px-2 py-0.5 rounded-md bg-brand-100 text-brand-800 text-xs font-bold uppercase">
                                        {ds.stage || 'Stage 1'}
                                      </span>
                                      {ds.is_verified ? (
                                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1">
                                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                                          <span>Official source</span>
                                        </span>
                                      ) : (
                                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-semibold">
                                          Not verified
                                        </span>
                                      )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                                      <span>Kind of score: <strong className="text-slate-700">{ds.cutoff_type || 'Normalized Marks'}</strong></span>
                                      {ds.max_marks && <span>Max Marks: <strong className="text-slate-700">{ds.max_marks}</strong></span>}
                                      <span>Saved: <strong className="text-brand-700">{totalScores} scores{yearsList.length > 0 ? `, ${yearsList.join(', ')}` : ''}</strong></span>
                                    </div>
                                  </div>

                                  <div className="flex items-center space-x-2 shrink-0 self-end sm:self-center">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (isEditingThis) {
                                          setEditingDatasetIndex(null);
                                        } else {
                                          setActiveDatasetIndex(idx);
                                          setEditingDatasetIndex(idx);
                                        }
                                      }}
                                      className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-colors flex items-center space-x-1 ${
                                        isEditingThis
                                          ? 'bg-brand-600 text-white shadow-xs'
                                          : 'bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200'
                                      }`}
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                      <span>{isEditingThis ? 'Close' : 'Edit scores'}</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleRemoveDataset(idx)}
                                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                                      title="Delete dataset"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>

                                {/* Active Dataset Inline Editor */}
                                {isEditingThis && (
                                  <div className="mt-4 pt-4 border-t border-slate-200 space-y-4">
                                    
                                    {/* Dataset Metadata Fields */}
                                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                      <div className="sm:col-span-2">
                                        <label className="font-semibold text-slate-700 block mb-1.5">Name of this set</label>
                                        <input
                                          type="text"
                                          value={ds.title}
                                          onChange={(e) => handleUpdateDataset(idx, 'title', e.target.value)}
                                          placeholder="e.g. RRB JE CBT 1 Cutoff Marks"
                                          className="w-full h-10 px-3 bg-white rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
                                        />
                                      </div>

                                      <div>
                                        <label className="font-semibold text-slate-700 block mb-1.5">Stage</label>
                                        <input
                                          type="text"
                                          value={ds.stage}
                                          onChange={(e) => handleUpdateDataset(idx, 'stage', e.target.value)}
                                          placeholder="e.g. CBT 1 / Prelims / Tier 1"
                                          className="w-full h-10 px-3 bg-white rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
                                        />
                                      </div>

                                      <div>
                                        <label className="font-semibold text-slate-700 block mb-1.5">Max Marks</label>
                                        <input
                                          type="number"
                                          value={ds.max_marks || ''}
                                          onChange={(e) => handleUpdateDataset(idx, 'max_marks', e.target.value ? parseFloat(e.target.value) : undefined)}
                                          placeholder="e.g. 100"
                                          className="w-full h-10 px-3 bg-white rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
                                        />
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                      <div>
                                        <label className="font-semibold text-slate-700 block mb-1.5">Kind of score</label>
                                        <select
                                          value={ds.cutoff_type || 'Normalized Marks'}
                                          onChange={(e) => handleUpdateDataset(idx, 'cutoff_type', e.target.value)}
                                          className="w-full h-10 px-3 bg-white rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
                                        >
                                          <option value="Normalized Marks">Normalized Marks</option>
                                          <option value="Raw Score">Raw Score</option>
                                          <option value="Percentile">Percentile</option>
                                          <option value="Closing Rank">Closing Rank</option>
                                        </select>
                                      </div>

                                      <div>
                                        <label className="font-semibold text-slate-700 block mb-1.5">Source</label>
                                        <input
                                          type="text"
                                          value={ds.source_name || ''}
                                          onChange={(e) => handleUpdateDataset(idx, 'source_name', e.target.value)}
                                          placeholder="e.g. Official Gazette CEN 03/2024"
                                          className="w-full h-10 px-3 bg-white rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
                                        />
                                      </div>

                                      <div>
                                        <label className="font-semibold text-slate-700 block mb-1.5">Link to the source</label>
                                        <input
                                          type="url"
                                          value={ds.source_url || ''}
                                          onChange={(e) => handleUpdateDataset(idx, 'source_url', e.target.value)}
                                          placeholder="https://..."
                                          className="w-full h-10 px-3 bg-white rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
                                        />
                                      </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/80">
                                      <div className="flex items-center space-x-4">
                                        <label className="flex items-center space-x-2 cursor-pointer">
                                          <input
                                            type="checkbox"
                                            checked={ds.is_verified ?? true}
                                            onChange={(e) => handleUpdateDataset(idx, 'is_verified', e.target.checked)}
                                            className="rounded text-emerald-600"
                                          />
                                          <span className="font-bold text-slate-700 text-xs">From the official source</span>
                                        </label>

                                        <label className="flex items-center space-x-2 cursor-pointer">
                                          <input
                                            type="checkbox"
                                            checked={ds.is_enabled ?? true}
                                            onChange={(e) => handleUpdateDataset(idx, 'is_enabled', e.target.checked)}
                                            className="rounded text-brand-600"
                                          />
                                          <span className="font-bold text-slate-700 text-xs">Show this set</span>
                                        </label>
                                      </div>

                                      <div className="flex items-center space-x-2">
                                        <span className="text-xs text-slate-500 font-semibold">Checked on</span>
                                        <input
                                          type="date"
                                          value={ds.verified_date || ''}
                                          onChange={(e) => handleUpdateDataset(idx, 'verified_date', e.target.value)}
                                          className="p-1 bg-white rounded-lg border border-slate-200 text-xs"
                                        />
                                      </div>
                                    </div>

                                    {/* 3 ENTRY METHODS SELECTOR */}
                                    <div className="p-3 bg-white rounded-xl border border-brand-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                      <div className="flex items-center space-x-2">
                                        <span className="text-[13px] font-semibold text-slate-700">
                                          Add scores
                                        </span>
                                      </div>

                                      <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl">
                                        <button
                                          type="button"
                                          onClick={() => setCutoffEntryMethod('manual')}
                                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                                            cutoffEntryMethod === 'manual'
                                              ? 'bg-white text-brand-700 shadow-2xs'
                                              : 'text-slate-600 hover:text-slate-900'
                                          }`}
                                        >
                                          <Edit3 className="w-3.5 h-3.5" />
                                          <span>Type scores</span>
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => setCutoffEntryMethod('image')}
                                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                                            cutoffEntryMethod === 'image'
                                              ? 'bg-white text-brand-700 shadow-2xs'
                                              : 'text-slate-600 hover:text-slate-900'
                                          }`}
                                        >
                                          <Camera className="w-3.5 h-3.5 text-brand-600" />
                                          <span>From an image or PDF</span>
                                          {ds.source_image_url && (
                                            <span className="w-2 h-2 rounded-full bg-emerald-500" title="Image Attached" />
                                          )}
                                        </button>
                                      </div>
                                    </div>

                                     {/* METHOD 1: DYNAMIC YEAR X CATEGORY MATRIX EDITOR */}
                                     {cutoffEntryMethod === 'manual' && (() => {
                                       const activeCategories = Array.from(
                                         new Set([
                                           ...STANDARD_CATEGORIES,
                                           ...(ds.available_categories || []),
                                           ...(ds.records || []).map((r) => r.category.toUpperCase()),
                                         ])
                                       );

                                       // Group records into distinct rows: (year, discipline, zone)
                                       const rowMap = new Map<string, { year: number; discipline: string; zone: string }>();
                                       (ds.records || []).forEach((r) => {
                                         const key = `${r.year}_${r.discipline || ''}_${r.zone || ''}`;
                                         if (!rowMap.has(key)) {
                                           rowMap.set(key, {
                                             year: r.year,
                                             discipline: r.discipline || '',
                                             zone: r.zone || '',
                                           });
                                         }
                                       });

                                       const matrixRows = Array.from(rowMap.values()).sort((a, b) => b.year - a.year);

                                       return (
                                         <div className="p-4 rounded-2xl bg-white border border-brand-200 space-y-4">
                                           <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                                             <div>
                                               <h5 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center space-x-2">
                                                 <Award className="w-4 h-4 text-brand-600" />
                                                 <span>Scores by year and category</span>
                                               </h5>
                                               <p className="text-xs text-slate-500">
                                                 Decimals are kept exactly as typed, for example 144.25858.
                                               </p>
                                             </div>

                                             <div className="flex flex-wrap items-center gap-2">
                                               {showAddCategoryInput ? (
                                                 <div className="flex items-center space-x-1 bg-slate-50 p-1 rounded-xl border border-brand-200">
                                                   <input
                                                     type="text"
                                                     placeholder="Category (e.g. ESM)"
                                                     value={newCustomCategoryInput}
                                                     onChange={(e) => setNewCustomCategoryInput(e.target.value)}
                                                     className="w-28 p-1 text-xs bg-white rounded-lg border border-slate-300 font-bold uppercase"
                                                   />
                                                   <button
                                                     type="button"
                                                     onClick={() => handleAddCategoryColumn(idx, newCustomCategoryInput)}
                                                     className="px-2 py-1 bg-brand-600 text-white rounded-lg text-xs font-bold"
                                                   >
                                                     Add
                                                   </button>
                                                   <button
                                                     type="button"
                                                     onClick={() => setShowAddCategoryInput(false)}
                                                     className="p-1 text-slate-400 hover:text-slate-600 text-xs"
                                                   >
                                                     <X className="w-3.5 h-3.5" />
                                                   </button>
                                                 </div>
                                               ) : (
                                                 <button
                                                   type="button"
                                                   onClick={() => setShowAddCategoryInput(true)}
                                                   className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1 shadow-2xs"
                                                 >
                                                   <Plus className="w-3.5 h-3.5 text-slate-500" />
                                                   <span>Add category</span>
                                                 </button>
                                               )}

                                               <button
                                                 type="button"
                                                 onClick={() => handleAddYearRow(idx)}
                                                 className="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1 shadow-xs"
                                               >
                                                 <Plus className="w-3.5 h-3.5" />
                                                 <span>Add year</span>
                                               </button>
                                             </div>
                                           </div>

                                           {matrixRows.length === 0 ? (
                                             <div className="p-8 text-center bg-slate-50/60 rounded-xl border border-dashed border-slate-200 space-y-3">
                                               <Award className="w-8 h-8 text-slate-300 mx-auto" />
                                               <p className="text-xs font-bold text-slate-600">No cutoff records in this dataset yet.</p>
                                               <p className="text-xs text-slate-400">Click &ldquo;Add year&rdquo; to start entering multi-year cutoffs, or use Image/PDF Import to extract automatically.</p>
                                               <button
                                                 type="button"
                                                 onClick={() => handleAddYearRow(idx)}
                                                 className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-xs inline-flex items-center space-x-1.5"
                                               >
                                                 <Plus className="w-3.5 h-3.5" />
                                                 <span>Add First Year Row</span>
                                               </button>
                                             </div>
                                           ) : (
                                             <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                                               <table className="w-full text-left text-xs border-collapse min-w-[700px]">
                                                 <thead className="bg-slate-100 font-bold text-slate-700 text-xs border-b border-slate-200">
                                                   <tr>
                                                     <th className="p-2.5">Year</th>
                                                     <th className="p-2.5">Discipline / Post</th>
                                                     <th className="p-2.5">Zone / Region</th>
                                                     {activeCategories.map((cat) => (
                                                       <th key={cat} className="p-2.5 text-center text-brand-900">
                                                         {cat}
                                                       </th>
                                                     ))}
                                                     <th className="p-2.5 text-right">Actions</th>
                                                   </tr>
                                                 </thead>
                                                 <tbody className="divide-y divide-slate-100 font-medium">
                                                   {matrixRows.map((row, rIdx) => {
                                                     const yrRecords = (ds.records || []).filter(
                                                       (r) =>
                                                         r.year === row.year &&
                                                         (r.discipline || '') === row.discipline &&
                                                         (r.zone || '') === row.zone
                                                     );

                                                     return (
                                                       <tr key={`${row.year}-${row.discipline}-${row.zone}-${rIdx}`} className="hover:bg-slate-50/80">
                                                         <td className="p-2 font-bold text-slate-900">
                                                           <span className="px-2 py-1 bg-slate-100 rounded-lg text-xs font-bold">
                                                             {row.year}
                                                           </span>
                                                         </td>
                                                         <td className="p-2 text-slate-600">
                                                           {row.discipline || <span className="text-slate-300 italic text-xs">All</span>}
                                                         </td>
                                                         <td className="p-2 text-slate-600">
                                                           {row.zone || <span className="text-slate-300 italic text-xs">All</span>}
                                                         </td>
                                                         {activeCategories.map((cat) => {
                                                           const rec = yrRecords.find((r) => r.category.toUpperCase() === cat);
                                                           const currentVal = rec && typeof rec.cutoff_value === 'number' ? rec.cutoff_value : '';

                                                           return (
                                                             <td key={cat} className="p-2 text-center">
                                                               <input
                                                                 type="number"
                                                                 step="any"
                                                                 value={currentVal}
                                                                 onChange={(e) =>
                                                                   handleUpdateCellScore(
                                                                     idx,
                                                                     row.year,
                                                                     cat,
                                                                     e.target.value,
                                                                     row.discipline,
                                                                     row.zone
                                                                   )
                                                                 }
                                                                 placeholder="—"
                                                                 className="w-20 p-1 text-center bg-slate-50 hover:bg-white focus:bg-white rounded-lg border border-slate-200 focus:border-brand-500 font-bold text-xs"
                                                               />
                                                             </td>
                                                           );
                                                         })}
                                                         <td className="p-2 text-right whitespace-nowrap space-x-1">
                                                           <button
                                                             type="button"
                                                             onClick={() => handleDuplicateYearRow(idx, row.year, row.discipline, row.zone)}
                                                             className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
                                                             title={`Duplicate year ${row.year} into year ${row.year - 1}`}
                                                           >
                                                             <Copy className="w-3.5 h-3.5" />
                                                           </button>
                                                           <button
                                                             type="button"
                                                             onClick={() => handleClearYearRow(idx, row.year, row.discipline, row.zone)}
                                                             className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                                                             title="Clear row scores"
                                                           >
                                                             <RotateCcw className="w-3.5 h-3.5" />
                                                           </button>
                                                           <button
                                                             type="button"
                                                             onClick={() => handleDeleteYearRow(idx, row.year, row.discipline, row.zone)}
                                                             className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                                             title="Delete year row"
                                                           >
                                                             <Trash2 className="w-3.5 h-3.5" />
                                                           </button>
                                                         </td>
                                                       </tr>
                                                     );
                                                   })}
                                                 </tbody>
                                               </table>
                                             </div>
                                           )}

                                           {/* Quick Add Row Expander if admin wants to add a specific year with custom zone/discipline */}
                                           <details className="text-xs text-slate-500">
                                             <summary className="cursor-pointer font-bold hover:text-brand-600 select-none">
                                               Add a year for one zone or discipline
                                             </summary>
                                             <div className="pt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 mt-2">
                                               <div>
                                                 <label className="font-semibold text-slate-700 block mb-1.5">Year *</label>
                                                 <input
                                                   type="number"
                                                   value={matrixYear}
                                                   onChange={(e) => setMatrixYear(parseInt(e.target.value, 10))}
                                                   className="w-full p-1.5 bg-white rounded-lg border border-slate-200 font-bold text-xs"
                                                 />
                                               </div>
                                               <div>
                                                 <label className="font-semibold text-slate-700 block mb-1.5">Discipline (Opt)</label>
                                                 <input
                                                   type="text"
                                                   value={matrixDiscipline}
                                                   onChange={(e) => setMatrixDiscipline(e.target.value)}
                                                   placeholder="e.g. Civil"
                                                   className="w-full p-1.5 bg-white rounded-lg border border-slate-200 text-xs"
                                                 />
                                               </div>
                                               <div>
                                                 <label className="font-semibold text-slate-700 block mb-1.5">Zone/Region (Opt)</label>
                                                 <input
                                                   type="text"
                                                   value={matrixZone}
                                                   onChange={(e) => setMatrixZone(e.target.value)}
                                                   placeholder="e.g. Chandigarh"
                                                   className="w-full p-1.5 bg-white rounded-lg border border-slate-200 text-xs"
                                                 />
                                               </div>
                                               <div className="flex items-end">
                                                 <button
                                                   type="button"
                                                   onClick={() => handleAddMatrixRecord(idx)}
                                                   className="w-full p-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-bold text-xs shadow-xs"
                                                 >
                                                   Add Entry
                                                 </button>
                                               </div>
                                             </div>
                                           </details>
                                         </div>
                                       );
                                     })()}

                                     {/* METHOD 2: IMAGE / PDF IMPORT UI */}
                                     {cutoffEntryMethod === 'image' && (
                                       <div className="p-4 sm:p-5 rounded-xl bg-white border border-brand-200 space-y-4">
                                         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                                           <div className="space-y-0.5">
                                             <div className="flex items-center space-x-2">
                                               <Camera className="w-4 h-4 text-brand-600" />
                                               <h5 className="font-bold text-slate-900 text-xs sm:text-sm">
                                                 Official cutoff table
                                               </h5>
                                               {ds.source_image_url && (
                                                 <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md text-xs font-bold flex items-center gap-1">
                                                   <ShieldCheck className="w-3 h-3 text-emerald-600" />
                                                   <span>Document Attached</span>
                                                 </span>
                                               )}
                                             </div>
                                             <p className="text-xs text-slate-500">
                                               Upload the official cutoff table for reference and optionally extract cutoff values automatically with AI vision.
                                             </p>
                                           </div>

                                           <div className="text-xs text-slate-400 font-medium shrink-0">
                                             Supported: JPG, PNG, WEBP, PDF (Max 15MB)
                                           </div>
                                         </div>

                                         <input
                                           type="file"
                                           ref={cutoffImageFileInputRef}
                                           onChange={(e) => handleSelectCutoffImage(e, idx)}
                                           accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
                                           className="hidden"
                                         />

                                        {!cutoffImagePreviewUrl && !ds.source_image_url && !pendingCutoffFile ? (
                                          <div
                                            onClick={() => cutoffImageFileInputRef.current?.click()}
                                            className="p-6 border-2 border-dashed border-brand-200 hover:border-brand-400 hover:bg-brand-50/40 rounded-2xl cursor-pointer transition-all text-center space-y-2"
                                          >
                                            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto">
                                              <Upload className="w-5 h-5" />
                                            </div>
                                            <div className="space-y-0.5">
                                              <p className="text-xs font-bold text-slate-800">
                                                Click to Choose Official Cutoff Table Image
                                              </p>
                                              <p className="text-xs text-slate-400">
                                                JPG, PNG or WEBP up to 15MB. Preserves authentic official evidence.
                                              </p>
                                            </div>
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                cutoffImageFileInputRef.current?.click();
                                              }}
                                              className="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-xs inline-flex items-center space-x-1.5"
                                            >
                                              <Camera className="w-3.5 h-3.5" />
                                              <span>Choose Image</span>
                                            </button>
                                          </div>
                                        ) : (
                                          <div className="space-y-4">
                                            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                              <div className="flex items-center space-x-3 min-w-0">
                                                <div
                                                  onClick={() => setCutoffLightboxUrl({
                                                    url: cutoffImagePreviewUrl || ds.source_image_url || '',
                                                    title: ds.source_name || `${formOrg} Official Cutoff Table`,
                                                    isVerified: ds.is_verified,
                                                  })}
                                                  className="relative w-16 h-16 rounded-xl border border-slate-200 overflow-hidden bg-slate-200 shrink-0 cursor-pointer group shadow-2xs"
                                                  title="Click to view full image"
                                                >
                                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                                  <img
                                                    src={cutoffImagePreviewUrl || ds.source_image_url || ''}
                                                    alt="Official Cutoff Table"
                                                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                                  />
                                                  <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                                                    <Maximize2 className="w-4 h-4" />
                                                  </div>
                                                </div>

                                                <div className="min-w-0 space-y-1">
                                                  <div className="flex items-center space-x-2">
                                                    <p className="font-bold text-xs text-slate-900 truncate max-w-xs">
                                                      {pendingCutoffFile?.name || ds.source_image_name || 'Official Cutoff Table Image'}
                                                    </p>
                                                    {ds.source_image_url && !pendingCutoffFile && (
                                                      <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded text-xs font-bold">
                                                        Saved in Storage
                                                      </span>
                                                    )}
                                                    {pendingCutoffFile && (
                                                      <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 rounded text-xs font-bold">
                                                        Ready to Save
                                                      </span>
                                                    )}
                                                  </div>
                                                  <p className="text-xs text-slate-500">
                                                    Size: <strong className="text-slate-700">{pendingCutoffFile ? (pendingCutoffFile.size > 1048576 ? `${(pendingCutoffFile.size / 1048576).toFixed(2)} MB` : `${Math.round(pendingCutoffFile.size / 1024)} KB`) : (ds.source_image_size || 'Attached')}</strong>
                                                    {ds.uploaded_at && (
                                                      <span>, uploaded {formatIndianDate(ds.uploaded_at)}</span>
                                                    )}
                                                  </p>
                                                </div>
                                              </div>

                                              <div className="flex items-center space-x-2 shrink-0 self-end sm:self-center">
                                                <button
                                                  type="button"
                                                  onClick={() => setCutoffLightboxUrl({
                                                    url: cutoffImagePreviewUrl || ds.source_image_url || '',
                                                    title: ds.source_name || `${formOrg} Official Cutoff Table`,
                                                    isVerified: ds.is_verified,
                                                  })}
                                                  className="px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1 shadow-2xs"
                                                >
                                                  <Eye className="w-3.5 h-3.5 text-slate-500" />
                                                  <span>Preview</span>
                                                </button>

                                                <button
                                                  type="button"
                                                  onClick={() => cutoffImageFileInputRef.current?.click()}
                                                  className="px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1 shadow-2xs"
                                                >
                                                  <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                                                  <span>Replace</span>
                                                </button>

                                                <button
                                                  type="button"
                                                  onClick={() => handleDeleteCutoffImage(idx)}
                                                  className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors"
                                                  title="Delete source image"
                                                >
                                                  <Trash2 className="w-4 h-4" />
                                                </button>
                                              </div>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                              <div>
                                                <label className="font-semibold text-slate-700 block mb-1.5">Source Name / Official Gazette</label>
                                                <input
                                                  type="text"
                                                  value={ds.source_name || ''}
                                                  onChange={(e) => handleUpdateDataset(idx, 'source_name', e.target.value)}
                                                  placeholder="e.g. Official Gazette CEN 03/2024 Cutoff Table"
                                                  className="w-full h-10 px-3 bg-white rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
                                                />
                                              </div>

                                              <div>
                                                <label className="font-semibold text-slate-700 block mb-1.5">Source Verification URL</label>
                                                <input
                                                  type="url"
                                                  value={ds.source_url || ''}
                                                  onChange={(e) => handleUpdateDataset(idx, 'source_url', e.target.value)}
                                                  placeholder="https://..."
                                                  className="w-full h-10 px-3 bg-white rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
                                                />
                                              </div>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                                              <div className="flex items-center space-x-2">
                                                <label className="flex items-center space-x-1.5 cursor-pointer">
                                                  <input
                                                    type="checkbox"
                                                    checked={ds.is_verified ?? true}
                                                    onChange={(e) => handleUpdateDataset(idx, 'is_verified', e.target.checked)}
                                                    className="rounded text-emerald-600 w-3.5 h-3.5"
                                                  />
                                                  <span className="font-bold text-slate-700 text-xs">From the official source</span>
                                                </label>
                                              </div>

                                              <div className="flex items-center space-x-2">
                                                <button
                                                  type="button"
                                                  onClick={() => handleSaveCutoffImageOnly(idx)}
                                                  disabled={isUploadingCutoffImage}
                                                  className="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold shadow-xs flex items-center space-x-1.5 transition-all disabled:opacity-50"
                                                >
                                                  <HardDrive className="w-3.5 h-3.5 text-brand-300" />
                                                  <span>{isUploadingCutoffImage ? 'Saving Image to Storage...' : 'Save Image Only'}</span>
                                                </button>

                                                <button
                                                  type="button"
                                                  onClick={() => handleStartExtraction(idx)}
                                                  disabled={isExtractingCutoff}
                                                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-brand-600/20 flex items-center space-x-1.5 transition-all disabled:opacity-50"
                                                >
                                                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                                                  <span>{isExtractingCutoff ? 'Extracting...' : 'Extract Cutoff Data'}</span>
                                                </button>
                                              </div>
                                            </div>

                                            <div className="p-2.5 rounded-xl bg-brand-50/70 border border-brand-100 text-xs text-slate-600 leading-relaxed flex items-start space-x-2">
                                              <ShieldCheck className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                                              <span>
                                                <strong>Image-Only Mode:</strong> Click &quot;Save Image Only&quot; to preserve the official gazette table for reference without creating artificial structured records. To convert the table into structured records, click &quot;Extract Cutoff Data&quot; to review and verify every score before publishing.
                                              </span>
                                            </div>

                                            {/* Visible Extraction Failure Banner */}
                                            {cutoffExtractionError && (
                                              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1">
                                                <div className="flex items-center space-x-2 font-bold text-rose-900">
                                                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                                                  <span>{cutoffExtractionError.message}</span>
                                                </div>
                                                {cutoffExtractionError.details && (
                                                  <p className="text-xs text-rose-700 pl-6 font-medium leading-relaxed">
                                                    Diagnostic: {cutoffExtractionError.details}
                                                  </p>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        )}

                                        {/* REVIEW EXTRACTED CUTOFF DATA UI */}
                                        {extractedReviewRows && extractedReviewRows.length > 0 && (
                                          <div className="mt-4 pt-4 border-t-2 border-brand-200/80 space-y-3 bg-brand-50/30 p-3.5 rounded-2xl border">
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                              <div className="space-y-0.5">
                                                <h5 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center space-x-2">
                                                  <Sparkles className="w-4 h-4 text-brand-600" />
                                                  <span>Review Extracted Cutoff Data</span>
                                                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                                                    Admin Review Required
                                                  </span>
                                                </h5>
                                                <p className="text-xs text-slate-500">
                                                  Verify every score cell before confirming. Ambiguous or low-contrast values are highlighted.
                                                </p>
                                              </div>

                                              <button
                                                type="button"
                                                onClick={handleAddExtractedRow}
                                                className="px-3 py-1 bg-white hover:bg-slate-100 border border-brand-200 text-brand-700 rounded-lg text-xs font-bold self-start sm:self-auto flex items-center space-x-1"
                                              >
                                                <Plus className="w-3 h-3" />
                                                <span>Add Row</span>
                                              </button>
                                            </div>

                                            {/* AI Extraction Confidence Summary */}
                                            {extractionConfidenceSummary && (
                                              <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-white border border-brand-100 text-xs text-slate-700">
                                                <span className="font-bold text-slate-900">Extraction Confidence:</span>
                                                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-xs">
                                                  {extractionConfidenceSummary.total_records} scores extracted
                                                </span>
                                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-xs">
                                                  {extractionConfidenceSummary.high_confidence} high confidence
                                                </span>
                                                {extractionConfidenceSummary.needs_review_count > 0 && (
                                                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-xs flex items-center space-x-1">
                                                    <AlertTriangle className="w-3 h-3 text-amber-600 inline" />
                                                    <span>{extractionConfidenceSummary.needs_review_count} flagged for verification</span>
                                                  </span>
                                                )}
                                              </div>
                                            )}

                                            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                                              <table className="w-full text-left text-xs border-collapse min-w-[650px]">
                                                <thead className="bg-slate-100 font-bold text-slate-700 text-xs border-b border-slate-200">
                                                  <tr>
                                                    <th className="p-2.5">Year</th>
                                                    <th className="p-2.5">Zone / Region</th>
                                                    <th className="p-2.5">Discipline / Post</th>
                                                    <th className="p-2.5 text-center">UR</th>
                                                    <th className="p-2.5 text-center">OBC</th>
                                                    <th className="p-2.5 text-center">EWS</th>
                                                    <th className="p-2.5 text-center">SC</th>
                                                    <th className="p-2.5 text-center">ST</th>
                                                    <th className="p-2.5 text-center">Status</th>
                                                    <th className="p-2.5 text-right">Action</th>
                                                  </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100 font-medium">
                                                  {extractedReviewRows.map((row, rIdx) => {
                                                    const isRowFlagged = row.needs_review || row.confidence === 'low';
                                                    return (
                                                      <tr key={row.id || rIdx} className={`hover:bg-slate-50/80 ${isRowFlagged ? 'bg-amber-50/40' : ''}`}>
                                                        <td className="p-2">
                                                          <input
                                                            type="number"
                                                            value={row.year}
                                                            onChange={(e) => handleUpdateExtractedRow(rIdx, 'year', e.target.value)}
                                                            className="w-16 p-1 bg-slate-50 rounded border border-slate-200 font-bold text-xs"
                                                          />
                                                        </td>
                                                        <td className="p-2">
                                                          <input
                                                            type="text"
                                                            value={row.zone}
                                                            onChange={(e) => handleUpdateExtractedRow(rIdx, 'zone', e.target.value)}
                                                            placeholder="e.g. Chandigarh"
                                                            className="w-24 p-1 bg-slate-50 rounded border border-slate-200 text-xs"
                                                          />
                                                        </td>
                                                        <td className="p-2">
                                                          <input
                                                            type="text"
                                                            value={row.discipline}
                                                            onChange={(e) => handleUpdateExtractedRow(rIdx, 'discipline', e.target.value)}
                                                            placeholder="e.g. Civil"
                                                            className="w-28 p-1 bg-slate-50 rounded border border-slate-200 text-xs"
                                                          />
                                                        </td>
                                                        {STANDARD_CATEGORIES.map((cat) => {
                                                          const isCellFlagged = row.cell_flags?.[cat]?.needs_review;
                                                          const cellReason = row.cell_flags?.[cat]?.reason;
                                                          return (
                                                            <td key={cat} className="p-2 text-center">
                                                              <input
                                                                type="number"
                                                                step="0.01"
                                                                value={(row as any)[cat] || ''}
                                                                onChange={(e) => handleUpdateExtractedRow(rIdx, cat, e.target.value)}
                                                                placeholder="—"
                                                                title={cellReason || (isCellFlagged ? 'Uncertain value, please check' : undefined)}
                                                                className={`w-16 p-1 text-center rounded border font-bold text-xs transition-colors ${
                                                                  isCellFlagged
                                                                    ? 'border-amber-400 bg-amber-50 text-amber-900 ring-1 ring-amber-300'
                                                                    : 'bg-slate-50 border-slate-200'
                                                                }`}
                                                              />
                                                            </td>
                                                          );
                                                        })}
                                                        <td className="p-2 text-center whitespace-nowrap">
                                                          {isRowFlagged ? (
                                                            <span 
                                                              className="inline-flex items-center space-x-1 px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-xs font-bold cursor-help"
                                                              title={row.review_reason || 'Uncertain or low-contrast values detected'}
                                                            >
                                                              <AlertTriangle className="w-2.5 h-2.5 text-amber-600" />
                                                              <span>Needs Review</span>
                                                            </span>
                                                          ) : (
                                                            <span className="inline-block px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded text-xs font-bold">
                                                              Ready
                                                            </span>
                                                          )}
                                                        </td>
                                                        <td className="p-2 text-right">
                                                          <button
                                                            type="button"
                                                            onClick={() => handleRemoveExtractedRow(rIdx)}
                                                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                                                            title="Remove row"
                                                          >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                          </button>
                                                        </td>
                                                      </tr>
                                                    );
                                                  })}
                                                </tbody>
                                              </table>
                                          </div>

                                            {/* Confirmation Buttons */}
                                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                                              <p className="text-xs text-slate-500">
                                                Click any score cell to correct values or remove uncertain rows.
                                              </p>
                                              <div className="flex items-center space-x-2">
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setExtractedReviewRows(null);
                                                    setExtractionConfidenceSummary(null);
                                                  }}
                                                  className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                                                >
                                                  Cancel Review
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => handleConfirmExtractedData(idx)}
                                                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center space-x-1"
                                                >
                                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                                  <span>Confirm & Save Structured Records</span>
                                                </button>
                                              </div>
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    {/* Existing Records Table */}
                                    <div className="space-y-2">
                                      <span className="font-bold text-slate-800 text-xs block">
                                        All saved scores ({ds.records?.length || 0})
                                      </span>

                                      {(!ds.records || ds.records.length === 0) ? (
                                        <div className="p-4 text-center text-slate-400 bg-white rounded-xl border border-dashed border-slate-200 text-xs">
                                          No scores yet. Add a year above.
                                        </div>
                                      ) : (
                                        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white max-h-56 overflow-y-auto">
                                          <table className="w-full text-left text-xs border-collapse">
                                            <thead className="bg-slate-100 sticky top-0 font-bold text-slate-700">
                                              <tr>
                                                <th className="p-2">Year</th>
                                                <th className="p-2">Stage</th>
                                                <th className="p-2">Discipline</th>
                                                <th className="p-2">Zone</th>
                                                <th className="p-2">Category</th>
                                                <th className="p-2">Cutoff Score</th>
                                                <th className="p-2 text-right">Action</th>
                                              </tr>
                                            </thead>
                                             <tbody className="divide-y divide-slate-100">
                                               {ds.records.map((rec, rIdx) => {
                                                 const isEditing = editingCutoffRowKey === `${idx}-${rIdx}`;
                                                 return (
                                                   <tr key={rIdx} className={`hover:bg-slate-50 ${isEditing ? 'bg-brand-50/40' : ''}`}>
                                                     <td className="p-2 font-bold text-slate-900">
                                                       {isEditing ? (
                                                         <input
                                                           type="number"
                                                           value={rec.year}
                                                           onChange={(e) => handleUpdateCutoffRecord(idx, rIdx, 'year', e.target.value)}
                                                           className="w-16 p-1 bg-white border border-slate-300 rounded font-bold text-xs"
                                                         />
                                                       ) : (
                                                         rec.year
                                                       )}
                                                     </td>
                                                     <td className="p-2 text-slate-600">{rec.stage || ds.stage}</td>
                                                     <td className="p-2 text-slate-600">
                                                       {isEditing ? (
                                                         <input
                                                           type="text"
                                                           value={rec.discipline || ''}
                                                           onChange={(e) => handleUpdateCutoffRecord(idx, rIdx, 'discipline', e.target.value)}
                                                           placeholder="Discipline"
                                                           className="w-24 p-1 bg-white border border-slate-300 rounded text-xs"
                                                         />
                                                       ) : (
                                                         rec.discipline || '—'
                                                       )}
                                                     </td>
                                                     <td className="p-2 text-slate-600">
                                                       {isEditing ? (
                                                         <input
                                                           type="text"
                                                           value={rec.zone || rec.region || ''}
                                                           onChange={(e) => handleUpdateCutoffRecord(idx, rIdx, 'zone', e.target.value)}
                                                           placeholder="Zone"
                                                           className="w-24 p-1 bg-white border border-slate-300 rounded text-xs"
                                                         />
                                                       ) : (
                                                         rec.zone || rec.region || '—'
                                                       )}
                                                     </td>
                                                     <td className="p-2 font-bold text-brand-700">
                                                       {isEditing ? (
                                                         <input
                                                           type="text"
                                                           value={rec.category}
                                                           onChange={(e) => handleUpdateCutoffRecord(idx, rIdx, 'category', e.target.value)}
                                                           className="w-16 p-1 bg-white border border-slate-300 rounded font-bold text-brand-700 text-xs"
                                                         />
                                                       ) : (
                                                         rec.category
                                                       )}
                                                     </td>
                                                     <td className="p-2 font-bold text-slate-900">
                                                       {isEditing ? (
                                                         <input
                                                           type="number"
                                                           step="0.01"
                                                           value={rec.cutoff_value}
                                                           onChange={(e) => handleUpdateCutoffRecord(idx, rIdx, 'cutoff_value', e.target.value)}
                                                           className="w-16 p-1 bg-white border border-slate-300 rounded font-bold text-slate-900 text-xs"
                                                         />
                                                       ) : (
                                                         rec.cutoff_value
                                                       )}
                                                     </td>
                                                     <td className="p-2 text-right whitespace-nowrap space-x-1">
                                                       <button
                                                         type="button"
                                                         onClick={() => setEditingCutoffRowKey(isEditing ? null : `${idx}-${rIdx}`)}
                                                         className={`p-1 rounded transition-colors ${
                                                           isEditing
                                                             ? 'text-emerald-700 hover:bg-emerald-100 bg-emerald-50'
                                                             : 'text-slate-400 hover:text-brand-600 hover:bg-slate-100'
                                                         }`}
                                                         title={isEditing ? 'Done editing' : 'Edit row'}
                                                       >
                                                         {isEditing ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Edit3 className="w-3.5 h-3.5" />}
                                                       </button>
                                                       <button
                                                         type="button"
                                                         onClick={() => handleRemoveCutoffRecord(idx, rIdx)}
                                                         className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-colors"
                                                         title="Delete record"
                                                       >
                                                         <Trash2 className="w-3.5 h-3.5" />
                                                       </button>
                                                     </td>
                                                   </tr>
                                                 );
                                               })}
                                             </tbody>
                                           </table>
                                         </div>
                                       )}
                                    </div>

                                    <div className="flex justify-end pt-2">
                                      <button
                                        type="button"
                                        onClick={() => setEditingDatasetIndex(null)}
                                        className="px-4 py-1.5 bg-slate-800 text-white rounded-xl font-bold text-xs hover:bg-slate-900"
                                      >
                                        Done
                                      </button>
                                    </div>

                                  </div>
                                )}

                              </div>
                            );
                          })}
                        </div>
                      </div>

                    </div>
                  )}
                </div>
              )}
        </EditorShell>
      )}

      {/* Cutoff Table Image Lightbox Modal */}
      {cutoffLightboxUrl && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setCutoffLightboxUrl(null)}
        >
          <div 
            className="relative max-w-5xl w-full max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center space-x-2">
                <Camera className="w-5 h-5 text-brand-600" />
                <h4 className="font-bold text-slate-900 text-sm">
                  {cutoffLightboxUrl.isVerified ? 'Official Cutoff Table Reference' : 'Cutoff Table Reference Image'}
                </h4>
                {cutoffLightboxUrl.isVerified && (
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md text-xs font-bold">
                    Official source
                  </span>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <a
                  href={cutoffLightboxUrl.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 text-slate-600 hover:text-brand-600 hover:bg-white rounded-xl transition-colors text-xs font-bold flex items-center space-x-1"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Full Size</span>
                </a>
                <button
                  type="button"
                  onClick={() => setCutoffLightboxUrl(null)}
                  className="p-2 text-slate-400 hover:text-slate-700 hover:bg-white rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 overflow-auto flex-1 flex items-center justify-center bg-slate-950/5">
              {cutoffLightboxUrl.url.toLowerCase().endsWith('.pdf') ? (
                <iframe
                  src={cutoffLightboxUrl.url}
                  title={cutoffLightboxUrl.title}
                  className="w-full h-[75vh] rounded-xl border border-slate-200 bg-white"
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={cutoffLightboxUrl.url}
                  alt={cutoffLightboxUrl.title}
                  className="max-w-full max-h-[75vh] object-contain rounded-xl shadow-xs"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI Extraction Review Screen Modal (Human Approval Gate) */}
      {aiReviewModalData && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col border border-slate-200 max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-brand-50/80">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                    <span>Check the scores read from the image</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                      Needs your check
                    </span>
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Compare them with the official table before you add them.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAiReviewModalData(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-white rounded-xl transition-colors"
                title="Discard extraction"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              {/* Extraction Confidence & Stats */}
              <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700">
                <span className="font-bold text-slate-900">Extracted Dataset:</span>
                <span className="px-2.5 py-1 rounded-xl bg-white border border-slate-200 font-bold text-slate-800">
                  {aiReviewModalData.detectedTitle || formCutoffDatasets[aiReviewModalData.dsIndex]?.title || 'Cutoff Dataset'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-brand-100 text-brand-800 font-bold text-xs">
                  {aiReviewModalData.records.length} scores detected
                </span>
                {aiReviewModalData.detectedMaxMarks && (
                  <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 font-semibold text-xs">
                    Max Marks: {aiReviewModalData.detectedMaxMarks}
                  </span>
                )}
                {aiReviewModalData.confidenceSummary?.high_confidence !== undefined && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-xs">
                    {aiReviewModalData.confidenceSummary.high_confidence} high confidence
                  </span>
                )}
                {(aiReviewModalData.confidenceSummary?.needs_review_count || 0) > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-xs flex items-center space-x-1">
                    <AlertTriangle className="w-3 h-3 text-amber-600 inline" />
                    <span>{aiReviewModalData.confidenceSummary?.needs_review_count} flagged for verification</span>
                  </span>
                )}
              </div>

              {/* Suspicious Score Alert Banner */}
              {(() => {
                const max = aiReviewModalData.maxMarks || 200;
                const suspicious: string[] = [];
                aiReviewModalData.reviewRows.forEach((row) => {
                  Object.entries(row).forEach(([k, v]) => {
                    if (['id', 'year', 'zone', 'discipline', 'confidence', 'needs_review', 'review_reason', 'cell_flags'].includes(k)) return;
                    const num = parseFloat(String(v));
                    if (!isNaN(num)) {
                      if (num < 0) suspicious.push(`Year ${row.year} ${k}: negative score (${num})`);
                      if (num > max) suspicious.push(`Year ${row.year} ${k}: exceeds max marks (${num} > ${max})`);
                    }
                  });
                });

                if (suspicious.length === 0) return null;

                return (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs flex items-start space-x-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block font-bold">Some scores look wrong</strong>
                      <p className="text-xs text-amber-800 mt-0.5">
                        The following scores might have OCR errors or exceed maximum marks ({max}):
                      </p>
                      <ul className="list-disc list-inside mt-1 space-y-0.5 text-xs text-amber-900 font-semibold">
                        {suspicious.slice(0, 4).map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                        {suspicious.length > 4 && <li>+{suspicious.length - 4} more warnings</li>}
                      </ul>
                      <p className="text-xs text-amber-700 mt-1">
                        Please inspect and correct any values in the table below before clicking &ldquo;Approve & Save Cutoff Data&rdquo;.
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Inline Editable Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs border-collapse min-w-[650px]">
                  <thead className="bg-slate-100 font-bold text-slate-700 text-xs border-b border-slate-200">
                    <tr>
                      <th className="p-2.5">Year</th>
                      <th className="p-2.5">Discipline</th>
                      <th className="p-2.5">Zone</th>
                      {(() => {
                        const cats = new Set<string>(STANDARD_CATEGORIES);
                        (aiReviewModalData.detectedCategories || []).forEach((c) => cats.add(c));
                        aiReviewModalData.reviewRows.forEach((r) => {
                          Object.keys(r).forEach((k) => {
                            if (!['id', 'year', 'zone', 'discipline', 'confidence', 'needs_review', 'review_reason', 'cell_flags'].includes(k)) {
                              cats.add(k);
                            }
                          });
                        });
                        return Array.from(cats).map((cat) => (
                          <th key={cat} className="p-2.5 text-center text-brand-950">
                            {cat}
                          </th>
                        ));
                      })()}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {aiReviewModalData.reviewRows.map((row, rIdx) => {
                      const cats = new Set<string>(STANDARD_CATEGORIES);
                      (aiReviewModalData.detectedCategories || []).forEach((c) => cats.add(c));
                      Object.keys(row).forEach((k) => {
                        if (!['id', 'year', 'zone', 'discipline', 'confidence', 'needs_review', 'review_reason', 'cell_flags'].includes(k)) {
                          cats.add(k);
                        }
                      });
                      const allCols = Array.from(cats);

                      return (
                        <tr key={row.id || rIdx} className="hover:bg-slate-50/80">
                          <td className="p-2">
                            <input
                              type="number"
                              value={row.year}
                              onChange={(e) => handleUpdateAiReviewYear(rIdx, e.target.value)}
                              className="w-16 p-1 bg-slate-50 rounded border border-slate-200 font-bold text-xs"
                            />
                          </td>
                          <td className="p-2 text-slate-600">
                            {row.discipline || '—'}
                          </td>
                          <td className="p-2 text-slate-600">
                            {row.zone || '—'}
                          </td>
                          {allCols.map((cat) => {
                            const val = (row as any)[cat] ?? '';
                            const isCellFlagged = row.cell_flags?.[cat]?.needs_review;
                            const num = parseFloat(String(val));
                            const isOutOfRange = !isNaN(num) && (num < 0 || num > (aiReviewModalData.maxMarks || 200));

                            return (
                              <td key={cat} className="p-2 text-center">
                                <input
                                  type="number"
                                  step="any"
                                  value={val}
                                  onChange={(e) => handleUpdateAiReviewCell(rIdx, cat, e.target.value)}
                                  placeholder="—"
                                  className={`w-20 p-1 text-center rounded border font-bold text-xs transition-colors ${
                                    isOutOfRange || isCellFlagged
                                      ? 'border-amber-400 bg-amber-50 text-amber-900 ring-1 ring-amber-300'
                                      : 'bg-slate-50 border-slate-200 hover:bg-white focus:bg-white'
                                  }`}
                                />
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center space-x-2 self-start sm:self-center">
                <button
                  type="button"
                  onClick={() => setAiReviewModalData(null)}
                  className="px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
                >
                  Discard / Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleSaveCutoffImageOnly(aiReviewModalData.dsIndex);
                    setAiReviewModalData(null);
                  }}
                  className="px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
                  title="Preserves the official image or PDF in storage without committing AI numbers"
                >
                  Save Image/PDF Only
                </button>
              </div>

              <div className="flex items-center space-x-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => {
                    const idx = aiReviewModalData.dsIndex;
                    setAiReviewModalData(null);
                    handleStartExtraction(idx);
                  }}
                  className="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry Extraction</span>
                </button>
                <button
                  type="button"
                  onClick={handleApproveAiReviewData}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center space-x-1.5 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve & Save Cutoff Data</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cutoff Duplicate Conflict Resolution Modal */}
      {duplicateConflictData && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div 
            className="relative max-w-2xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-amber-50/80">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <h4 className="font-bold text-slate-900 text-sm">
                  Duplicate Cutoff Records Detected
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setDuplicateConflictData(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              <p className="text-xs text-slate-600 leading-relaxed">
                <strong>{duplicateConflictData.detection.duplicateCount}</strong> of the extracted records conflict with existing records in this dataset (same Year, Stage, Zone, Discipline, and Category).
              </p>

              <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                <div className="bg-slate-100 p-2 font-bold text-slate-700 grid grid-cols-12 gap-2 text-xs">
                  <span className="col-span-3">Year / Category</span>
                  <span className="col-span-4">Zone / Discipline</span>
                  <span className="col-span-2 text-center text-slate-500">Existing</span>
                  <span className="col-span-3 text-right text-brand-600">New Extracted</span>
                </div>
                <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                  {duplicateConflictData.detection.conflicts.map((c, cIdx) => (
                    <div key={cIdx} className="p-2 grid grid-cols-12 gap-2 text-xs items-center bg-white hover:bg-slate-50">
                      <div className="col-span-3 font-semibold text-slate-800 truncate">
                        {c.incoming.year} • <strong className="text-brand-600">{c.incoming.category}</strong>
                      </div>
                      <div className="col-span-4 text-slate-600 truncate">
                        {c.incoming.zone || 'All'} • {c.incoming.discipline || 'All'}
                      </div>
                      <div className="col-span-2 text-center font-semibold text-slate-500 line-through">
                        {c.existing.cutoff_value}
                      </div>
                      <div className="col-span-3 text-right font-bold text-emerald-600">
                        {c.incoming.cutoff_value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
                <p className="font-bold text-slate-800">Choose how you want to resolve these duplicates:</p>
                <ul className="list-disc list-inside space-y-0.5 text-xs">
                  <li><strong>Replace Existing:</strong> Overwrites current scores with the newly extracted values.</li>
                  <li><strong>Keep Existing:</strong> Preserves current scores and only adds new non-conflicting records ({duplicateConflictData.detection.nonDuplicates.length} new records).</li>
                  <li><strong>Cancel:</strong> Returns to the review table so you can adjust individual numbers manually.</li>
                </ul>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={() => setDuplicateConflictData(null)}
                className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold"
              >
                Cancel (Edit Table)
              </button>
              <button
                type="button"
                onClick={() => applyMergedCutoffRecords(
                  duplicateConflictData.dsIndex,
                  'keep_existing',
                  duplicateConflictData.candidateRecords
                )}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold shadow-xs"
              >
                Keep Existing ({duplicateConflictData.detection.nonDuplicates.length} new)
              </button>
              <button
                type="button"
                onClick={() => applyMergedCutoffRecords(
                  duplicateConflictData.dsIndex,
                  'replace',
                  duplicateConflictData.candidateRecords
                )}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center space-x-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Replace Existing</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Document Preview Modal */}
      {adminPreviewDoc && (
        <DocumentPreviewModal
          document={adminPreviewDoc}
          formSlug={formSlug}
          isOpen={Boolean(adminPreviewDoc)}
          onClose={() => setAdminPreviewDoc(null)}
        />
      )}

    </div>
  );
}
