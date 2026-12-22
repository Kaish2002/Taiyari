'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { 
  FileCheck, 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  ExternalLink, 
  X, 
  Calendar, 
  Users, 
  Building2, 
  IndianRupee, 
  ArrowRight, 
  ShieldCheck, 
  AlertCircle,
  Eye,
  Star,
  Clock,
  FileText,
  Activity,
  Brain,
  Layers,
  ArrowUp,
  ArrowDown,
  Globe,
  Download,
  TrendingUp,
  BookOpen,
  Upload,
  HardDrive,
  Sparkles,
  MapPin,
  Briefcase,
  Award,
  Camera,
  Image as ImageIcon,
  FileSpreadsheet,
  Maximize2,
  RefreshCw,
  AlertTriangle,
  Copy,
  RotateCcw
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { 
  LiveForm, 
  LiveFormCategory, 
  LiveFormDocument, 
  LiveFormUpdateItem, 
  LiveFormQuizConfig,
  LiveFormUpdateStatus,
  LiveFormDocumentType,
  LiveFormCutoffDataset,
  LiveFormCutoffRecord,
  LiveFormExamGuide
} from '@/lib/types';
import { calculateFormDeadline, formatIndianDate, extractDateOnly, getIndianTodayDateString } from '@/lib/utils/deadlineHelper';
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
import { NormalizedFormState } from '@/lib/live-forms/liveFormNormalizer';
import { normalizePublicationStatus } from '@/lib/live-forms/liveFormsService';
import { isSafeUrl } from '@/lib/live-forms/liveFormSchema';
import { DocumentPreviewModal } from '@/components/live-forms/DocumentPreviewModal';
import { postFileForm } from '@/lib/uploads/postFileForm';

const CATEGORIES: LiveFormCategory[] = [
  'SSC',
  'Banking',
  'Railways',
  'UPSC',
  'State Government',
  'Teaching',
  'Defence',
  'Police',
  'Other',
];

const DOCUMENT_TYPES: LiveFormDocumentType[] = [
  'Official Notification',
  'Syllabus',
  'Exam Notice',
  'Corrigendum',
  'Information Brochure',
  'Admit Card Notice',
  'Answer Key Notice',
  'Result Notice',
  'Cut Off Notice',
  'Sample Paper',
  'Other'
];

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

export default function AdminLiveFormsClient() {
  const [forms, setForms] = useState<LiveForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [notification, setNotification] = useState<{ message: string; error?: boolean } | null>(null);

  // Form Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'general' | 'documents' | 'cutoffs' | 'guide' | 'updates' | 'quiz'>('general');
  const [editingForm, setEditingForm] = useState<LiveForm | null>(null);
  const [saving, setSaving] = useState(false);

  // General Form Fields
  const [formTitle, setFormTitle] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formOrg, setFormOrg] = useState('');
  const [formCategory, setFormCategory] = useState<LiveFormCategory>('SSC');
  const [formDescription, setFormDescription] = useState('');
  const [formEligibility, setFormEligibility] = useState('');
  const [formEduQual, setFormEduQual] = useState('');
  const [formAgeMin, setFormAgeMin] = useState<number>(18);
  const [formAgeMax, setFormAgeMax] = useState<number>(32);
  const [formAgeRelaxation, setFormAgeRelaxation] = useState('');
  const [formAgeAsOnDate, setFormAgeAsOnDate] = useState('');
  const [formFee, setFormFee] = useState('General/OBC: ₹100 | SC/ST/Female: ₹0');
  const [formVacancies, setFormVacancies] = useState('10,000+ Posts');
  const [formNotificationDate, setFormNotificationDate] = useState('');
  const [formStartDate, setFormStartDate] = useState('');
  const [formLastDate, setFormLastDate] = useState('');
  const [formFeePaymentLastDate, setFormFeePaymentLastDate] = useState('');
  const [formExamDate, setFormExamDate] = useState('');
  const [formCorrectionStart, setFormCorrectionStart] = useState('');
  const [formCorrectionLast, setFormCorrectionLast] = useState('');
  const [formSelectionProcess, setFormSelectionProcess] = useState('');
  const [formExamPattern, setFormExamPattern] = useState('');
  const [formWebsite, setFormWebsite] = useState('https://ssc.gov.in');
  const [formAppUrl, setFormAppUrl] = useState('https://ssc.gov.in');
  const [formPublicationStatus, setFormPublicationStatus] = useState<'published' | 'draft'>('published');
  const [formStatus, setFormStatus] = useState<'published' | 'draft' | 'archived'>('published');
  const [formFeatured, setFormFeatured] = useState(false);

  // Documents Manager State
  const [formDocuments, setFormDocuments] = useState<LiveFormDocument[]>([]);
  const [uploadingDocIdx, setUploadingDocIdx] = useState<number | null>(null);
  const [adminPreviewDoc, setAdminPreviewDoc] = useState<LiveFormDocument | null>(null);
  const docFileInputRefs = useRef<Record<number, HTMLInputElement | null>>({});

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
  const [cutoffEntryMethod, setCutoffEntryMethod] = useState<'manual' | 'image' | 'csv'>('manual');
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
  const guideFileInputRef = useRef<HTMLInputElement>(null);

  // Quiz Configuration State
  const [formQuiz, setFormQuiz] = useState<LiveFormQuizConfig>({
    enabled: true,
    title: 'Test Your Preparation',
    subtitle: 'How well do you know this recruitment?',
    questions_count: 10,
    duration_minutes: 15,
    quiz_type: 'practice_drill',
    target_url: '',
    exam_slug: '',
  });

  useEffect(() => {
    loadForms();
  }, []);

  const showNotification = (message: string, error = false) => {
    setNotification({ message, error });
    setTimeout(() => setNotification(null), 3500);
  };

  const loadForms = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('live_forms')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) setForms(data);
    } catch (err: any) {
      showNotification(err.message || 'Failed to load live forms', true);
    } finally {
      setLoading(false);
    }
  };

  // Overall Cutoff Feature Status Toggle in form
  const [cutoffGlobalEnabled, setCutoffGlobalEnabled] = useState(true);
  const [editingDatasetIndex, setEditingDatasetIndex] = useState<number | null>(null);

  const openCreateModal = (initialTab: 'general' | 'documents' | 'cutoffs' | 'guide' | 'updates' | 'quiz' = 'general') => {
    setEditingForm(null);
    setModalTab(initialTab);
    setFormTitle('');
    setFormSlug('');
    setFormOrg('');
    setFormCategory('SSC');
    setFormDescription('');
    setFormEligibility('Graduation in any discipline');
    setFormEduQual('');
    setFormAgeMin(18);
    setFormAgeMax(32);
    setFormAgeRelaxation('SC/ST: 5 Years, OBC: 3 Years, PwD: 10 Years');
    setFormAgeAsOnDate('');
    setFormFee('General/OBC: ₹100 | SC/ST/Female: ₹0');
    setFormVacancies('10,000+ Posts');
    setFormNotificationDate('');
    setFormStartDate(getIndianTodayDateString());
    const twentyDaysLater = new Date(Date.now() + 20 * 86400000);
    setFormLastDate(getIndianTodayDateString(twentyDaysLater));
    setFormFeePaymentLastDate('');
    setFormExamDate('December 2026');
    setFormCorrectionStart('');
    setFormCorrectionLast('');
    setFormSelectionProcess('Tier-1 (CBT), Tier-2 (CBT), Document Verification');
    setFormExamPattern('Tier-1 CBT: 100 MCQs (200 Marks) in 60 Minutes');
    setFormWebsite('https://ssc.gov.in');
    setFormAppUrl('https://ssc.gov.in');
    setFormPublicationStatus('published');
    setFormStatus('published');
    setFormFeatured(false);
    setFormDocuments([]);
    setFormUpdates([]);
    setFormCutoffDatasets([]);
    setActiveDatasetIndex(0);
    setEditingDatasetIndex(null);
    setCutoffGlobalEnabled(true);
    setFormExamGuide(null);
    setFormQuiz({
      enabled: true,
      title: 'Test Your Preparation',
      subtitle: 'How well do you know this recruitment?',
      questions_count: 10,
      duration_minutes: 15,
      quiz_type: 'practice_drill',
      target_url: '/pyqs/practice',
      exam_slug: 'ssc',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (f: LiveForm, initialTab: 'general' | 'documents' | 'cutoffs' | 'guide' | 'updates' | 'quiz' = 'general') => {
    setEditingForm(f);
    setModalTab(initialTab);
    setFormTitle(f.title);
    setFormSlug(f.slug);
    setFormOrg(f.organization);
    setFormCategory(f.category);
    setFormDescription(f.description || '');
    setFormEligibility(f.eligibility);
    setFormEduQual(f.educational_qualification || '');
    setFormAgeMin(f.age_min || 18);
    setFormAgeMax(f.age_max || 32);
    setFormAgeRelaxation(f.age_relaxation || '');
    setFormAgeAsOnDate(f.age_as_on_date ? extractDateOnly(f.age_as_on_date) : '');
    setFormFee(f.application_fee);
    setFormVacancies(f.vacancies ? String(f.vacancies) : '');
    setFormNotificationDate(f.notification_date ? extractDateOnly(f.notification_date) : '');
    setFormStartDate(extractDateOnly(f.application_start_date));
    setFormLastDate(extractDateOnly(f.application_last_date));
    setFormFeePaymentLastDate(extractDateOnly(f.fee_payment_last_date));
    setFormExamDate(f.exam_date || '');
    setFormCorrectionStart(extractDateOnly(f.correction_start_date));
    setFormCorrectionLast(extractDateOnly(f.correction_last_date));
    setFormSelectionProcess(f.selection_process || '');
    setFormExamPattern(f.exam_pattern || '');
    setFormWebsite(f.official_website || '');
    setFormAppUrl(f.official_application_url);
    const pubStatus = (f.publication_status || f.status) === 'draft' ? 'draft' : 'published';
    setFormPublicationStatus(pubStatus);
    setFormStatus(pubStatus);
    setFormFeatured(f.featured);
    setFormDocuments(Array.isArray(f.documents) ? f.documents : []);
    setFormUpdates(Array.isArray(f.updates) ? f.updates : []);
    const datasets = normalizeCutoffDatasets(f.cutoff_datasets);
    setFormCutoffDatasets(datasets);
    const hasActiveDatasets = datasets.length > 0 ? datasets.some(ds => ds.is_enabled !== false) : true;
    setCutoffGlobalEnabled(hasActiveDatasets);
    setActiveDatasetIndex(0);
    setEditingDatasetIndex(null);
    setFormExamGuide(f.exam_guide || null);
    setFormQuiz(f.quiz || {
      enabled: true,
      title: 'Test Your Preparation',
      subtitle: 'How well do you know this recruitment?',
      questions_count: 10,
      duration_minutes: 15,
      quiz_type: 'practice_drill',
      target_url: `/pyqs/practice?exam=${f.category.toLowerCase()}`,
      exam_slug: f.category.toLowerCase(),
    });
    setIsModalOpen(true);
  };

  // --- JSON Import Populate Handler ---
  const handleImportConfirmed = (normalized: NormalizedFormState) => {
    if (normalized.title !== undefined) setFormTitle(normalized.title);
    if (normalized.slug !== undefined) setFormSlug(normalized.slug);
    if (normalized.organization !== undefined) setFormOrg(normalized.organization);
    if (normalized.category !== undefined) setFormCategory(normalized.category);
    if (normalized.description !== undefined) setFormDescription(normalized.description);
    if (normalized.eligibility !== undefined) setFormEligibility(normalized.eligibility);
    if (normalized.educationalQualification !== undefined) setFormEduQual(normalized.educationalQualification);
    if (normalized.minAge !== undefined) setFormAgeMin(normalized.minAge);
    if (normalized.maxAge !== undefined) setFormAgeMax(normalized.maxAge);
    if (normalized.ageRelaxation !== undefined) setFormAgeRelaxation(normalized.ageRelaxation);
    if (normalized.ageAsOnDate !== undefined) setFormAgeAsOnDate(normalized.ageAsOnDate);
    if (normalized.applicationFee !== undefined) setFormFee(normalized.applicationFee);
    if (normalized.vacancies !== undefined) setFormVacancies(normalized.vacancies);
    if (normalized.notificationDate !== undefined) setFormNotificationDate(normalized.notificationDate || '');
    if (normalized.applicationStartDate !== undefined) setFormStartDate(normalized.applicationStartDate);
    if (normalized.applicationLastDate !== undefined) setFormLastDate(normalized.applicationLastDate);
    if (normalized.feePaymentLastDate !== undefined) setFormFeePaymentLastDate(normalized.feePaymentLastDate);
    if (normalized.examDate !== undefined) setFormExamDate(normalized.examDate);
    if (normalized.correctionStartDate !== undefined) setFormCorrectionStart(normalized.correctionStartDate);
    if (normalized.correctionLastDate !== undefined) setFormCorrectionLast(normalized.correctionLastDate);
    if (normalized.selectionProcess !== undefined) setFormSelectionProcess(normalized.selectionProcess);
    if (normalized.examPattern !== undefined) setFormExamPattern(normalized.examPattern);
    if (normalized.officialWebsite !== undefined) setFormWebsite(normalized.officialWebsite);
    if (normalized.officialApplicationUrl !== undefined) setFormAppUrl(normalized.officialApplicationUrl);
    if (normalized.publicationStatus !== undefined) setFormPublicationStatus(normalized.publicationStatus);
    if (normalized.status !== undefined) setFormStatus(normalized.status);
    if (normalized.featured !== undefined) setFormFeatured(normalized.featured);

    if (normalized.cutoffDatasets !== undefined) {
      const normalizedDatasets = normalizeCutoffDatasets(normalized.cutoffDatasets);
      setFormCutoffDatasets(normalizedDatasets);
      setActiveDatasetIndex(0);
      setCutoffGlobalEnabled(normalizedDatasets.length > 0);
    }

    if (normalized.documents !== undefined) setFormDocuments(normalized.documents);
    if (normalized.updates !== undefined) setFormUpdates(normalized.updates);
    if (normalized.examGuide !== undefined) setFormExamGuide(normalized.examGuide);
    if (normalized.quiz !== undefined) setFormQuiz(normalized.quiz);

    showNotification(`JSON imported successfully! ${normalized.importedSections.length} section(s) populated.`);
  };

  // --- Document Manager Actions ---
  const handleAddDocument = () => {
    const newDoc: LiveFormDocument = {
      id: `doc-${Date.now()}`,
      title: 'Official Notification PDF',
      type: 'Official Notification',
      url: formWebsite || 'https://ssc.gov.in',
      download_url: formWebsite || 'https://ssc.gov.in',
      file_size: '2.5 MB',
      updated_date: new Date().toISOString().split('T')[0],
      is_verified: true,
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

      showNotification(`Document "${file.name}" uploaded to Cloud Storage successfully!`);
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
      title: `${formOrg || formCategory} CBT 1 Cutoff Marks`,
      stage: 'CBT 1',
      max_marks: 100,
      cutoff_type: 'Normalized Marks',
      available_disciplines: [],
      available_zones: [],
      available_categories: ['UR', 'OBC', 'EWS', 'SC', 'ST'],
      records: [],
      source_name: `Official ${formOrg || formCategory} Results Notification`,
      source_url: formWebsite || '',
      is_verified: true,
      verified_date: new Date().toISOString().split('T')[0],
      notes: '',
      is_enabled: true,
    };
    const nextList = [...formCutoffDatasets, newDs];
    setFormCutoffDatasets(nextList);
    setActiveDatasetIndex(nextList.length - 1);
    setEditingDatasetIndex(nextList.length - 1);
    setCutoffGlobalEnabled(true);
    showNotification('New cutoff dataset created! Configure details and add year scores below.');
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

      showNotification('Complete Exam Guide PDF uploaded successfully!');
    } catch (err: any) {
      showNotification(err.message || 'Failed to upload Exam Guide PDF', true);
    } finally {
      setIsUploadingGuide(false);
      if (guideFileInputRef.current) guideFileInputRef.current.value = '';
    }
  };

  const handleDeleteGuide = async () => {
    if (!confirm('Are you sure you want to delete this Complete Exam Guide PDF?')) return;
    try {
      if (formExamGuide?.file_storage_path) {
        await supabase.storage.from('public-assets').remove([formExamGuide.file_storage_path]);
      }
      setFormExamGuide(null);
      showNotification('Complete Exam Guide PDF removed.');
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
        date_text = formExamDate || 'Expected 2026-2027';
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
    showNotification('Standard 10-stage recruitment lifecycle populated!');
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
  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formOrg || !formAppUrl || !formStartDate || !formLastDate) {
      showNotification('Please fill in all required fields in General tab.', true);
      return;
    }

    if (!isSafeUrl(formAppUrl)) {
      showNotification('Official Application URL must be a valid HTTP or HTTPS URL.', true);
      return;
    }

    if (formWebsite && !isSafeUrl(formWebsite)) {
      showNotification('Official Website URL must be a valid HTTP or HTTPS URL.', true);
      return;
    }

    for (const doc of formDocuments) {
      if (doc.url && !isSafeUrl(doc.url)) {
        showNotification(`Official Document "${doc.title || 'Untitled'}" has an invalid or unsafe URL.`, true);
        return;
      }
      if (doc.download_url && !isSafeUrl(doc.download_url)) {
        showNotification(`Official Document "${doc.title || 'Untitled'}" has an unsafe download URL.`, true);
        return;
      }
    }

    for (const ds of formCutoffDatasets) {
      if (ds.source_url && !isSafeUrl(ds.source_url)) {
        showNotification(`Cutoff Dataset "${ds.title || 'Untitled'}" has an unsafe source URL.`, true);
        return;
      }
    }

    for (const upd of formUpdates) {
      if (upd.link_url && !isSafeUrl(upd.link_url)) {
        showNotification(`Update stage "${upd.stage || 'Untitled'}" has an unsafe link URL.`, true);
        return;
      }
      if (upd.download_url && !isSafeUrl(upd.download_url)) {
        showNotification(`Update stage "${upd.stage || 'Untitled'}" has an unsafe download URL.`, true);
        return;
      }
    }

    if (formExamGuide?.file_url && !isSafeUrl(formExamGuide.file_url)) {
      showNotification('Exam Guide file URL is unsafe.', true);
      return;
    }

    if (formQuiz?.target_url && !isSafeUrl(formQuiz.target_url)) {
      showNotification('Quiz target URL is unsafe.', true);
      return;
    }

    setSaving(true);
    try {
      const slugValue = formSlug.trim() || formTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

      const payload = {
        title: formTitle.trim(),
        slug: slugValue,
        organization: formOrg.trim(),
        category: formCategory,
        description: formDescription.trim() || null,
        eligibility: formEligibility.trim(),
        educational_qualification: formEduQual.trim() || null,
        age_min: formAgeMin,
        age_max: formAgeMax,
        age_relaxation: formAgeRelaxation.trim() || null,
        age_as_on_date: formAgeAsOnDate ? extractDateOnly(formAgeAsOnDate) : null,
        application_fee: formFee.trim(),
        vacancies: formVacancies.trim() || null,
        notification_date: formNotificationDate ? extractDateOnly(formNotificationDate) : null,
        application_start_date: extractDateOnly(formStartDate),
        application_last_date: extractDateOnly(formLastDate),
        fee_payment_last_date: formFeePaymentLastDate ? extractDateOnly(formFeePaymentLastDate) : null,
        exam_date: formExamDate.trim() || null,
        correction_start_date: formCorrectionStart ? extractDateOnly(formCorrectionStart) : null,
        correction_last_date: formCorrectionLast ? extractDateOnly(formCorrectionLast) : null,
        selection_process: formSelectionProcess.trim() || null,
        exam_pattern: formExamPattern.trim() || null,
        official_website: formWebsite.trim() || null,
        official_application_url: formAppUrl.trim(),
        documents: formDocuments,
        updates: formUpdates,
        cutoff_datasets: normalizeCutoffDatasets(formCutoffDatasets).map((ds) => ({
          ...ds,
          is_enabled: cutoffGlobalEnabled ? (ds.is_enabled ?? true) : false,
        })),
        exam_guide: formExamGuide,
        quiz: formQuiz,
        publication_status: formPublicationStatus,
        status: formPublicationStatus,
        featured: formFeatured,
        updated_at: new Date().toISOString(),
      };

      if (editingForm) {
        const { error } = await supabase
          .from('live_forms')
          .update(payload)
          .eq('id', editingForm.id);
        if (error) throw error;
        showNotification('Recruitment form updated with cutoff trends and exam guide!');
      } else {
        const { error } = await supabase
          .from('live_forms')
          .insert([payload]);
        if (error) throw error;
        showNotification('New recruitment form published successfully!');
      }

      await triggerLiveFormsRevalidation();
      setIsModalOpen(false);
      loadForms();
    } catch (err: any) {
      showNotification(err.message || 'Failed to save form', true);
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

  const handleDeleteForm = async (id: string) => {
    if (!confirm('Are you sure you want to delete this live form listing?')) return;
    try {
      const { error } = await supabase.from('live_forms').delete().eq('id', id);
      if (error) throw error;
      showNotification('Recruitment form deleted.');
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

  const toggleFeatured = async (f: LiveForm) => {
    try {
      const { error } = await supabase
        .from('live_forms')
        .update({ featured: !f.featured, updated_at: new Date().toISOString() })
        .eq('id', f.id);
      if (error) throw error;
      setForms((prev) => prev.map((item) => (item.id === f.id ? { ...item, featured: !item.featured } : item)));
      showNotification(f.featured ? 'Removed from featured' : 'Marked as featured on homepage');
      await triggerLiveFormsRevalidation();
    } catch (err: any) {
      showNotification(err.message || 'Failed to update status', true);
    }
  };

  const filteredForms = forms.filter((f) => {
    const matchCat = filterCategory === 'all' || f.category === filterCategory;
    const matchSearch =
      searchQuery === '' ||
      f.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.organization.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const activeDataset = formCutoffDatasets[activeDatasetIndex] || null;

  return (
    <div className="space-y-6">
      
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-bold shadow-lg animate-in fade-in duration-150 ${
            notification.error ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {notification.error ? <AlertCircle className="w-4 h-4 text-rose-600" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <FileCheck className="w-6 h-6 text-brand-600" />
            <span>Live Government Forms Manager</span>
          </h1>
          <p className="text-xs text-slate-500">
            Publish and manage central & state exam recruitment alerts, official documents, cutoff trends, exam guides, and lifecycle trackers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => openCreateModal()}
            className="px-3.5 py-2.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-900 dark:text-amber-200 font-bold text-xs flex items-center space-x-1.5 transition-all shrink-0 shadow-sm"
            title="Import complete form, cutoff datasets and documents via JSON"
          >
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>Import Form JSON</span>
          </button>

          <button
            onClick={() => openCreateModal()}
            className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-1.5 transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Post Live Form</span>
          </button>
        </div>
      </div>

      {/* Search & Category Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search recruitment form or organization..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 w-full sm:w-auto"
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Forms Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading government recruitment listings...</div>
        ) : filteredForms.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase text-[10px] font-black">
                <tr>
                  <th className="py-3 px-4">Exam & Organization</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Vacancies</th>
                  <th className="py-3 px-3">📊 Cutoff Trends</th>
                  <th className="py-3 px-3">📘 Exam Guide</th>
                  <th className="py-3 px-3 text-center">Publication</th>
                  <th className="py-3 px-3">Recruitment Status</th>
                  <th className="py-3 px-3 text-center">Featured</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredForms.map((f) => {
                  const deadline = calculateFormDeadline(f.application_start_date, f.application_last_date);
                  const cutoffCount = Array.isArray(f.cutoff_datasets) 
                    ? f.cutoff_datasets.reduce((sum, ds) => sum + (ds.records?.length || 0), 0)
                    : 0;
                  const hasGuide = Boolean(f.exam_guide && f.exam_guide.is_published !== false);

                  return (
                    <tr key={f.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 line-clamp-1">{f.title}</div>
                        <div className="text-[11px] text-slate-400 flex items-center space-x-1">
                          <Building2 className="w-3 h-3" />
                          <span>{f.organization}</span>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-lg bg-brand-50 text-brand-700 font-extrabold text-[10px]">
                          {f.category}
                        </span>
                      </td>

                      <td className="py-3 px-3 font-bold text-slate-900">
                        {f.vacancies || 'N/A'}
                      </td>

                      {/* Cutoff Trends Clickable Badge */}
                      <td className="py-3 px-3">
                        {cutoffCount > 0 ? (
                          <button
                            type="button"
                            onClick={() => openEditModal(f, 'cutoffs')}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold border border-indigo-200 transition-all hover:shadow-xs group cursor-pointer"
                            title="Click to manage Previous Year Cutoffs"
                          >
                            <TrendingUp className="w-3.5 h-3.5 text-indigo-600 group-hover:scale-110 transition-transform" />
                            <span>{f.cutoff_datasets?.length} Sets ({cutoffCount} Recs)</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openEditModal(f, 'cutoffs')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/70 border border-dashed border-slate-300 hover:border-indigo-300 text-[10px] font-semibold transition-colors cursor-pointer"
                            title="Click to add Cutoff Trends"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Cutoffs</span>
                          </button>
                        )}
                      </td>

                      {/* Exam Guide Clickable Badge */}
                      <td className="py-3 px-3">
                        {hasGuide ? (
                          <button
                            type="button"
                            onClick={() => openEditModal(f, 'guide')}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold border border-emerald-200 transition-all hover:shadow-xs group cursor-pointer"
                            title="Click to manage Complete Exam Guide"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-emerald-600 group-hover:scale-110 transition-transform" />
                            <span>Guide: {f.exam_guide?.version || 'Ready'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openEditModal(f, 'guide')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-slate-400 hover:text-emerald-600 hover:bg-emerald-50/70 border border-dashed border-slate-300 hover:border-emerald-300 text-[10px] font-semibold transition-colors cursor-pointer"
                            title="Click to attach Complete Exam Guide"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Upload Guide</span>
                          </button>
                        )}
                      </td>

                      {/* Publication Status Toggle (Live / Draft) */}
                      <td className="py-3 px-3 text-center">
                        {(() => {
                          const isLive = (f.publication_status || f.status) === 'published';
                          return (
                            <button
                              type="button"
                              onClick={() => togglePublicationStatus(f)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black tracking-wide border transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95 ${
                                isLive
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                              }`}
                              title={`Click to ${isLive ? 'move to draft' : 'publish live'}`}
                            >
                              <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                              <span>{isLive ? 'LIVE' : 'DRAFT'}</span>
                            </button>
                          );
                        })()}
                      </td>

                      {/* Recruitment Status */}
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${deadline.badgeStyle.bg} ${deadline.badgeStyle.text} ${deadline.badgeStyle.border}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${deadline.badgeStyle.dot}`} />
                          <span>{deadline.status}</span>
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => toggleFeatured(f)}
                          className={`p-1 rounded-lg transition-colors ${
                            f.featured ? 'text-amber-500 hover:bg-amber-50' : 'text-slate-300 hover:text-slate-500'
                          }`}
                          title="Toggle Featured on Homepage"
                        >
                          <Star className={`w-4 h-4 ${f.featured ? 'fill-amber-500' : ''}`} />
                        </button>
                      </td>

                      <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                        <Link
                          href={`/live-forms/${f.slug}`}
                          target="_blank"
                          className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-slate-100 rounded-lg inline-flex"
                          title="View Live Listing"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => openEditModal(f, 'general')}
                          className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg inline-flex"
                          title="Edit General Info"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(f, 'cutoffs')}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg inline-flex"
                          title="Edit Cutoff Trends"
                        >
                          <TrendingUp className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(f, 'guide')}
                          className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg inline-flex"
                          title="Edit Exam Guide"
                        >
                          <BookOpen className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteForm(f.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg inline-flex"
                          title="Delete Form"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-slate-400">No recruitment forms found matching criteria.</div>
        )}
      </div>

      {/* --- CREATE / EDIT MODAL WITH TABS --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl p-5 sm:p-7 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-5">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  {editingForm ? 'Edit Recruitment Form' : 'Post New Live Government Form'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Configure recruitment overview, official documents, cutoff trends, complete exam guide, lifecycle tracker, and quiz.
                </p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* AI JSON Importer Area */}
            <LiveFormJsonImporter
              onImportConfirmed={handleImportConfirmed}
              hasExistingData={Boolean(
                formTitle ||
                formOrg ||
                formCutoffDatasets.length > 0 ||
                formDocuments.length > 0 ||
                formUpdates.length > 0 ||
                formExamGuide
              )}
            />

            {/* Tab Navigation Bar */}
            <div className="flex items-center gap-1.5 p-1.5 bg-slate-100/90 rounded-2xl text-xs font-bold overflow-x-auto border border-slate-200/60">
              <button
                type="button"
                onClick={() => setModalTab('general')}
                className={`py-2 px-3.5 rounded-xl transition-all flex items-center justify-center space-x-1.5 shrink-0 ${
                  modalTab === 'general' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Overview</span>
              </button>

              <button
                type="button"
                onClick={() => setModalTab('cutoffs')}
                className={`py-2 px-3.5 rounded-xl transition-all flex items-center justify-center space-x-1.5 shrink-0 ${
                  modalTab === 'cutoffs' ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20' : 'text-slate-700 hover:text-indigo-900 hover:bg-white/50'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Cutoff Trends</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                  modalTab === 'cutoffs' ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-800'
                }`}>
                  {formCutoffDatasets.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setModalTab('guide')}
                className={`py-2 px-3.5 rounded-xl transition-all flex items-center justify-center space-x-1.5 shrink-0 ${
                  modalTab === 'guide' ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20' : 'text-slate-700 hover:text-emerald-900 hover:bg-white/50'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Exam Guide</span>
                {formExamGuide && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                    modalTab === 'guide' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {formExamGuide.version || 'Ready'}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setModalTab('documents')}
                className={`py-2 px-3.5 rounded-xl transition-all flex items-center justify-center space-x-1.5 shrink-0 ${
                  modalTab === 'documents' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Official Docs ({formDocuments.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setModalTab('updates')}
                className={`py-2 px-3.5 rounded-xl transition-all flex items-center justify-center space-x-1.5 shrink-0 ${
                  modalTab === 'updates' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Lifecycle ({formUpdates.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setModalTab('quiz')}
                className={`py-2 px-3.5 rounded-xl transition-all flex items-center justify-center space-x-1.5 shrink-0 ${
                  modalTab === 'quiz' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Brain className="w-3.5 h-3.5" />
                <span>Quiz Config</span>
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="space-y-4 text-xs">
              
              {/* TAB 1: GENERAL DETAILS */}
              {modalTab === 'general' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Form Title *</label>
                      <input
                        type="text"
                        required
                        value={formTitle}
                        onChange={(e) => setFormTitle(e.target.value)}
                        placeholder="e.g. RRB JE Recruitment 2026"
                        className="w-full p-2.5 rounded-xl border border-slate-200 font-bold text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Organization *</label>
                      <input
                        type="text"
                        required
                        value={formOrg}
                        onChange={(e) => setFormOrg(e.target.value)}
                        placeholder="e.g. Railway Recruitment Boards"
                        className="w-full p-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Category *</label>
                      <select
                        value={formCategory}
                        onChange={(e) => setFormCategory(e.target.value as any)}
                        className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Vacancies</label>
                      <input
                        type="text"
                        value={formVacancies}
                        onChange={(e) => setFormVacancies(e.target.value)}
                        placeholder="e.g. 7,951 Posts"
                        className="w-full p-2.5 rounded-xl border border-slate-200 font-bold"
                      />
                    </div>
                  </div>

                  {/* Dates Section - EXACT ADMIN DATE ORDER */}
                  <div className="space-y-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                    <div className="text-[11px] font-black uppercase text-slate-500 tracking-wider">
                      Important Recruitment Dates
                    </div>
                    {/* Row 1: 1. Notification Date, 2. Application Start Date, 3. Application Last Date */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1 text-xs">1. Notification Date (Optional)</label>
                        <input
                          type="date"
                          value={formNotificationDate}
                          onChange={(e) => setFormNotificationDate(e.target.value)}
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1 text-xs">2. Application Start Date *</label>
                        <input
                          type="date"
                          required
                          value={formStartDate}
                          onChange={(e) => setFormStartDate(e.target.value)}
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1 text-xs">3. Application Last Date *</label>
                        <input
                          type="date"
                          required
                          value={formLastDate}
                          onChange={(e) => setFormLastDate(e.target.value)}
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white font-bold text-sm text-rose-700"
                        />
                      </div>
                    </div>

                    {/* Row 2: 4. Fee Payment Last Date, 5. Correction Start Date, 6. Correction Last Date, 7. Exam Date */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200/80">
                      <div>
                        <label className="font-medium text-slate-700 block mb-1 text-xs">4. Fee Payment Last Date</label>
                        <input
                          type="date"
                          value={formFeePaymentLastDate}
                          onChange={(e) => setFormFeePaymentLastDate(e.target.value)}
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="font-medium text-slate-700 block mb-1 text-xs">5. Correction Start Date</label>
                        <input
                          type="date"
                          value={formCorrectionStart}
                          onChange={(e) => setFormCorrectionStart(e.target.value)}
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="font-medium text-slate-700 block mb-1 text-xs">6. Correction Last Date</label>
                        <input
                          type="date"
                          value={formCorrectionLast}
                          onChange={(e) => setFormCorrectionLast(e.target.value)}
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="font-medium text-slate-700 block mb-1 text-xs">7. Exam Date</label>
                        <input
                          type="text"
                          value={formExamDate}
                          onChange={(e) => setFormExamDate(e.target.value)}
                          placeholder="e.g. Dec 2026 (CBT 1)"
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Eligibility & Fee */}
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Eligibility Summary *</label>
                    <input
                      type="text"
                      required
                      value={formEligibility}
                      onChange={(e) => setFormEligibility(e.target.value)}
                      placeholder="e.g. Diploma / Degree in Engineering"
                      className="w-full p-2.5 rounded-xl border border-slate-200"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Min Age</label>
                      <input
                        type="number"
                        value={formAgeMin}
                        onChange={(e) => setFormAgeMin(parseInt(e.target.value, 10))}
                        className="w-full p-2.5 rounded-xl border border-slate-200 font-bold"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Max Age</label>
                      <input
                        type="number"
                        value={formAgeMax}
                        onChange={(e) => setFormAgeMax(parseInt(e.target.value, 10))}
                        className="w-full p-2.5 rounded-xl border border-slate-200 font-bold"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Age As On (Cutoff Date)</label>
                      <input
                        type="date"
                        value={formAgeAsOnDate}
                        onChange={(e) => setFormAgeAsOnDate(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Age Relaxation</label>
                      <input
                        type="text"
                        value={formAgeRelaxation}
                        onChange={(e) => setFormAgeRelaxation(e.target.value)}
                        placeholder="e.g. SC/ST: 5 Years, OBC: 3 Years, PwD: 10 Years"
                        className="w-full p-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Fee Structure *</label>
                      <input
                        type="text"
                        required
                        value={formFee}
                        onChange={(e) => setFormFee(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>

                  {/* Selection Process & Exam Pattern */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Selection Process</label>
                      <textarea
                        rows={2}
                        value={formSelectionProcess}
                        onChange={(e) => setFormSelectionProcess(e.target.value)}
                        placeholder="e.g. 1st Stage CBT, 2nd Stage CBT, Document Verification & Medical"
                        className="w-full p-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Exam Pattern Scheme</label>
                      <textarea
                        rows={2}
                        value={formExamPattern}
                        onChange={(e) => setFormExamPattern(e.target.value)}
                        placeholder="e.g. CBT 1: 100 MCQs (100 Marks) in 90 Minutes"
                        className="w-full p-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>

                  {/* URLs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Official Website</label>
                      <input
                        type="url"
                        value={formWebsite}
                        onChange={(e) => setFormWebsite(e.target.value)}
                        placeholder="https://..."
                        className="w-full p-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Official Application URL *</label>
                      <input
                        type="url"
                        required
                        value={formAppUrl}
                        onChange={(e) => setFormAppUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full p-2.5 rounded-xl border border-slate-200 font-bold text-brand-700"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PREVIOUS YEAR CUTOFF TRENDS */}
              {modalTab === 'cutoffs' && (
                <div className="space-y-5">
                  {/* Top Header Card with Status & Action */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50/60 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <TrendingUp className="w-5 h-5 text-indigo-600" />
                        <h4 className="text-base font-black text-slate-900">
                          Previous Year Cutoff Trends
                        </h4>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed max-w-xl">
                        Publish recruitment cutoff benchmarks, category thresholds (UR, OBC, EWS, SC, ST), and interactive historical trend graphs for this exam.
                      </p>
                    </div>

                    {/* Section Status & Add Button */}
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <label className="flex items-center space-x-2 p-2 bg-white rounded-xl border border-indigo-200 shadow-2xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cutoffGlobalEnabled}
                          onChange={(e) => setCutoffGlobalEnabled(e.target.checked)}
                          className="rounded text-indigo-600 w-4 h-4"
                        />
                        <span className="font-bold text-xs text-slate-800">
                          {cutoffGlobalEnabled ? '✓ Enabled on Live Page' : '⊘ Section Disabled'}
                        </span>
                      </label>

                      <button
                        type="button"
                        onClick={handleAddCutoffDataset}
                        className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl flex items-center space-x-1.5 text-xs shadow-md shadow-indigo-600/20 transition-all"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Cutoff Dataset</span>
                      </button>
                    </div>
                  </div>

                  {!cutoffGlobalEnabled && (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] font-semibold text-amber-800 flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Cutoff Trends is currently disabled. All dataset information and scores remain safely saved in the database, but will not render on the public live form page until enabled.</span>
                    </div>
                  )}

                  {/* Datasets List & Management */}
                  {formCutoffDatasets.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                      <div className="space-y-1 max-w-sm mx-auto">
                        <p className="text-slate-800 font-bold text-xs">No Cutoff Datasets Created Yet</p>
                        <p className="text-slate-500 text-[11px]">
                          Create a dataset (e.g. CBT 1 or Tier 1 Cutoff) to populate category-wise historical scores and interactive charts.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddCutoffDataset}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold text-xs inline-flex items-center space-x-1.5 shadow-sm"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Create First Cutoff Dataset</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      
                      {/* Dataset Summary Cards List */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-black text-slate-800 text-xs">
                            Recruitment Cutoff Datasets ({formCutoffDatasets.length})
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Click &quot;Edit Dataset&quot; to configure year-wise category scores
                          </span>
                        </div>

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
                                    ? 'bg-indigo-50/70 border-indigo-300 shadow-sm'
                                    : 'bg-white border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-black text-slate-900 text-sm">
                                        {ds.title || `${formCategory} Cutoff Marks`}
                                      </span>
                                      <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 text-[10px] font-black uppercase">
                                        {ds.stage || 'Stage 1'}
                                      </span>
                                      {ds.is_verified ? (
                                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center gap-1">
                                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                                          <span>Verified Source</span>
                                        </span>
                                      ) : (
                                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                          Historical Archive
                                        </span>
                                      )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                                      <span>Score Type: <strong className="text-slate-700">{ds.cutoff_type || 'Normalized Marks'}</strong></span>
                                      {ds.max_marks && <span>Max Marks: <strong className="text-slate-700">{ds.max_marks}</strong></span>}
                                      <span>Recorded Data: <strong className="text-indigo-700">{totalScores} Scores across {yearsList.length} Years ({yearsList.join(', ') || 'None'})</strong></span>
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
                                          ? 'bg-indigo-600 text-white shadow-xs'
                                          : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200'
                                      }`}
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                      <span>{isEditingThis ? 'Collapse' : 'Edit Dataset & Scores'}</span>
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
                                  <div className="mt-4 pt-4 border-t border-indigo-200/80 space-y-4">
                                    
                                    {/* Dataset Metadata Fields */}
                                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                      <div className="sm:col-span-2">
                                        <label className="font-bold text-slate-700 block mb-0.5">Dataset Title *</label>
                                        <input
                                          type="text"
                                          value={ds.title}
                                          onChange={(e) => handleUpdateDataset(idx, 'title', e.target.value)}
                                          placeholder="e.g. RRB JE CBT 1 Cutoff Marks"
                                          className="w-full p-2 bg-white rounded-xl border border-slate-200 font-bold text-slate-900"
                                        />
                                      </div>

                                      <div>
                                        <label className="font-bold text-slate-700 block mb-0.5">Stage *</label>
                                        <input
                                          type="text"
                                          value={ds.stage}
                                          onChange={(e) => handleUpdateDataset(idx, 'stage', e.target.value)}
                                          placeholder="e.g. CBT 1 / Prelims / Tier 1"
                                          className="w-full p-2 bg-white rounded-xl border border-slate-200 font-semibold"
                                        />
                                      </div>

                                      <div>
                                        <label className="font-bold text-slate-700 block mb-0.5">Max Marks</label>
                                        <input
                                          type="number"
                                          value={ds.max_marks || ''}
                                          onChange={(e) => handleUpdateDataset(idx, 'max_marks', e.target.value ? parseFloat(e.target.value) : undefined)}
                                          placeholder="e.g. 100"
                                          className="w-full p-2 bg-white rounded-xl border border-slate-200"
                                        />
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                      <div>
                                        <label className="font-bold text-slate-700 block mb-0.5">Cutoff Score Type</label>
                                        <select
                                          value={ds.cutoff_type || 'Normalized Marks'}
                                          onChange={(e) => handleUpdateDataset(idx, 'cutoff_type', e.target.value)}
                                          className="w-full p-2 bg-white rounded-xl border border-slate-200 font-medium"
                                        >
                                          <option value="Normalized Marks">Normalized Marks</option>
                                          <option value="Raw Score">Raw Score</option>
                                          <option value="Percentile">Percentile</option>
                                          <option value="Closing Rank">Closing Rank</option>
                                        </select>
                                      </div>

                                      <div>
                                        <label className="font-bold text-slate-700 block mb-0.5">Source Name / Gazette</label>
                                        <input
                                          type="text"
                                          value={ds.source_name || ''}
                                          onChange={(e) => handleUpdateDataset(idx, 'source_name', e.target.value)}
                                          placeholder="e.g. Official Gazette CEN 03/2024"
                                          className="w-full p-2 bg-white rounded-xl border border-slate-200"
                                        />
                                      </div>

                                      <div>
                                        <label className="font-bold text-slate-700 block mb-0.5">Source URL</label>
                                        <input
                                          type="url"
                                          value={ds.source_url || ''}
                                          onChange={(e) => handleUpdateDataset(idx, 'source_url', e.target.value)}
                                          placeholder="https://..."
                                          className="w-full p-2 bg-white rounded-xl border border-slate-200"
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
                                          <span className="font-bold text-slate-700 text-xs">Verified Official Source</span>
                                        </label>

                                        <label className="flex items-center space-x-2 cursor-pointer">
                                          <input
                                            type="checkbox"
                                            checked={ds.is_enabled ?? true}
                                            onChange={(e) => handleUpdateDataset(idx, 'is_enabled', e.target.checked)}
                                            className="rounded text-indigo-600"
                                          />
                                          <span className="font-bold text-slate-700 text-xs">Dataset Publicly Active</span>
                                        </label>
                                      </div>

                                      <div className="flex items-center space-x-2">
                                        <span className="text-[11px] text-slate-500 font-semibold">Verification Date:</span>
                                        <input
                                          type="date"
                                          value={ds.verified_date || ''}
                                          onChange={(e) => handleUpdateDataset(idx, 'verified_date', e.target.value)}
                                          className="p-1 bg-white rounded-lg border border-slate-200 text-xs"
                                        />
                                      </div>
                                    </div>

                                    {/* 3 ENTRY METHODS SELECTOR */}
                                    <div className="p-3 bg-white rounded-xl border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                      <div className="flex items-center space-x-2">
                                        <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                                          Add Cutoff Data:
                                        </span>
                                        <span className="text-[10px] text-slate-400">Choose entry method</span>
                                      </div>

                                      <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl">
                                        <button
                                          type="button"
                                          onClick={() => setCutoffEntryMethod('manual')}
                                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                                            cutoffEntryMethod === 'manual'
                                              ? 'bg-white text-indigo-700 shadow-2xs'
                                              : 'text-slate-600 hover:text-slate-900'
                                          }`}
                                        >
                                          <Edit3 className="w-3.5 h-3.5" />
                                          <span>1. Manual Entry</span>
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => setCutoffEntryMethod('image')}
                                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                                            cutoffEntryMethod === 'image'
                                              ? 'bg-white text-indigo-700 shadow-2xs'
                                              : 'text-slate-600 hover:text-slate-900'
                                          }`}
                                        >
                                          <Camera className="w-3.5 h-3.5 text-indigo-600" />
                                          <span>2. Image Import</span>
                                          {ds.source_image_url && (
                                            <span className="w-2 h-2 rounded-full bg-emerald-500" title="Image Attached" />
                                          )}
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => setCutoffEntryMethod('csv')}
                                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                                            cutoffEntryMethod === 'csv'
                                              ? 'bg-white text-indigo-700 shadow-2xs'
                                              : 'text-slate-500 hover:text-slate-700'
                                          }`}
                                        >
                                          <FileSpreadsheet className="w-3.5 h-3.5" />
                                          <span>3. CSV/Excel</span>
                                          <span className="px-1.5 py-0.2 rounded text-[9px] bg-slate-200 text-slate-600 font-semibold">Future</span>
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
                                         <div className="p-4 rounded-2xl bg-white border border-indigo-200 space-y-4">
                                           <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                                             <div>
                                               <h5 className="text-xs sm:text-sm font-black text-slate-900 flex items-center space-x-2">
                                                 <Award className="w-4 h-4 text-indigo-600" />
                                                 <span>Dynamic Year × Category Cutoff Editor</span>
                                               </h5>
                                               <p className="text-[11px] text-slate-500">
                                                 Directly edit historical cutoff scores. Multi-year data and exact decimal values (e.g. 144.25858) are automatically preserved.
                                               </p>
                                             </div>

                                             <div className="flex flex-wrap items-center gap-2">
                                               {showAddCategoryInput ? (
                                                 <div className="flex items-center space-x-1 bg-slate-50 p-1 rounded-xl border border-indigo-200">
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
                                                     className="px-2 py-1 bg-indigo-600 text-white rounded-lg text-xs font-bold"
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
                                                   <span>+ Add Category Column</span>
                                                 </button>
                                               )}

                                               <button
                                                 type="button"
                                                 onClick={() => handleAddYearRow(idx)}
                                                 className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1 shadow-xs"
                                               >
                                                 <Plus className="w-3.5 h-3.5" />
                                                 <span>+ Add Year Row</span>
                                               </button>
                                             </div>
                                           </div>

                                           {matrixRows.length === 0 ? (
                                             <div className="p-8 text-center bg-slate-50/60 rounded-xl border border-dashed border-slate-200 space-y-3">
                                               <Award className="w-8 h-8 text-slate-300 mx-auto" />
                                               <p className="text-xs font-bold text-slate-600">No cutoff records in this dataset yet.</p>
                                               <p className="text-[11px] text-slate-400">Click &ldquo;+ Add Year Row&rdquo; to start entering multi-year cutoffs, or use Image/PDF Import to extract automatically.</p>
                                               <button
                                                 type="button"
                                                 onClick={() => handleAddYearRow(idx)}
                                                 className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs inline-flex items-center space-x-1.5"
                                               >
                                                 <Plus className="w-3.5 h-3.5" />
                                                 <span>Add First Year Row</span>
                                               </button>
                                             </div>
                                           ) : (
                                             <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                                               <table className="w-full text-left text-xs border-collapse min-w-[700px]">
                                                 <thead className="bg-slate-100 font-black text-slate-700 text-[11px] border-b border-slate-200">
                                                   <tr>
                                                     <th className="p-2.5">Year</th>
                                                     <th className="p-2.5">Discipline / Post</th>
                                                     <th className="p-2.5">Zone / Region</th>
                                                     {activeCategories.map((cat) => (
                                                       <th key={cat} className="p-2.5 text-center text-indigo-900">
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
                                                           <span className="px-2 py-1 bg-slate-100 rounded-lg text-xs font-black">
                                                             {row.year}
                                                           </span>
                                                         </td>
                                                         <td className="p-2 text-slate-600">
                                                           {row.discipline || <span className="text-slate-300 italic text-[11px]">All</span>}
                                                         </td>
                                                         <td className="p-2 text-slate-600">
                                                           {row.zone || <span className="text-slate-300 italic text-[11px]">All</span>}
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
                                                                 className="w-20 p-1 text-center bg-slate-50 hover:bg-white focus:bg-white rounded-lg border border-slate-200 focus:border-indigo-500 font-bold text-xs"
                                                               />
                                                             </td>
                                                           );
                                                         })}
                                                         <td className="p-2 text-right whitespace-nowrap space-x-1">
                                                           <button
                                                             type="button"
                                                             onClick={() => handleDuplicateYearRow(idx, row.year, row.discipline, row.zone)}
                                                             className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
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
                                             <summary className="cursor-pointer font-bold hover:text-indigo-600 select-none">
                                               + Quick Add Year with Custom Zone / Discipline
                                             </summary>
                                             <div className="pt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 mt-2">
                                               <div>
                                                 <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Year *</label>
                                                 <input
                                                   type="number"
                                                   value={matrixYear}
                                                   onChange={(e) => setMatrixYear(parseInt(e.target.value, 10))}
                                                   className="w-full p-1.5 bg-white rounded-lg border border-slate-200 font-bold text-xs"
                                                 />
                                               </div>
                                               <div>
                                                 <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Discipline (Opt)</label>
                                                 <input
                                                   type="text"
                                                   value={matrixDiscipline}
                                                   onChange={(e) => setMatrixDiscipline(e.target.value)}
                                                   placeholder="e.g. Civil"
                                                   className="w-full p-1.5 bg-white rounded-lg border border-slate-200 text-xs"
                                                 />
                                               </div>
                                               <div>
                                                 <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Zone/Region (Opt)</label>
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
                                                   className="w-full p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-xs shadow-xs"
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
                                       <div className="p-4 sm:p-5 rounded-xl bg-white border border-indigo-200 space-y-4">
                                         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                                           <div className="space-y-0.5">
                                             <div className="flex items-center space-x-2">
                                               <Camera className="w-4 h-4 text-indigo-600" />
                                               <h5 className="font-black text-slate-900 text-xs sm:text-sm">
                                                 📷 Official Cutoff Table Image / PDF Document
                                               </h5>
                                               {ds.source_image_url && (
                                                 <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md text-[10px] font-bold flex items-center gap-1">
                                                   <ShieldCheck className="w-3 h-3 text-emerald-600" />
                                                   <span>Document Attached</span>
                                                 </span>
                                               )}
                                             </div>
                                             <p className="text-[11px] text-slate-500">
                                               Upload the official cutoff table for reference and optionally extract cutoff values automatically with AI vision.
                                             </p>
                                           </div>

                                           <div className="text-[10px] text-slate-400 font-medium shrink-0">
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
                                            className="p-6 border-2 border-dashed border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50/40 rounded-2xl cursor-pointer transition-all text-center space-y-2"
                                          >
                                            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                                              <Upload className="w-5 h-5" />
                                            </div>
                                            <div className="space-y-0.5">
                                              <p className="text-xs font-bold text-slate-800">
                                                Click to Choose Official Cutoff Table Image
                                              </p>
                                              <p className="text-[11px] text-slate-400">
                                                JPG, PNG or WEBP up to 15MB. Preserves authentic official evidence.
                                              </p>
                                            </div>
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                cutoffImageFileInputRef.current?.click();
                                              }}
                                              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs inline-flex items-center space-x-1.5"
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
                                                      <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded text-[9px] font-bold">
                                                        Saved in Storage
                                                      </span>
                                                    )}
                                                    {pendingCutoffFile && (
                                                      <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 rounded text-[9px] font-bold">
                                                        Ready to Save
                                                      </span>
                                                    )}
                                                  </div>
                                                  <p className="text-[11px] text-slate-500">
                                                    Size: <strong className="text-slate-700">{pendingCutoffFile ? (pendingCutoffFile.size > 1048576 ? `${(pendingCutoffFile.size / 1048576).toFixed(2)} MB` : `${Math.round(pendingCutoffFile.size / 1024)} KB`) : (ds.source_image_size || 'Attached')}</strong>
                                                    {ds.uploaded_at && (
                                                      <span> • Uploaded: {formatIndianDate(ds.uploaded_at)}</span>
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
                                                <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Source Name / Official Gazette</label>
                                                <input
                                                  type="text"
                                                  value={ds.source_name || ''}
                                                  onChange={(e) => handleUpdateDataset(idx, 'source_name', e.target.value)}
                                                  placeholder="e.g. Official Gazette CEN 03/2024 Cutoff Table"
                                                  className="w-full p-2 bg-slate-50 rounded-xl border border-slate-200 text-xs font-semibold"
                                                />
                                              </div>

                                              <div>
                                                <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Source Verification URL</label>
                                                <input
                                                  type="url"
                                                  value={ds.source_url || ''}
                                                  onChange={(e) => handleUpdateDataset(idx, 'source_url', e.target.value)}
                                                  placeholder="https://..."
                                                  className="w-full p-2 bg-slate-50 rounded-xl border border-slate-200 text-xs"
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
                                                  <span className="font-bold text-slate-700 text-xs">Verified Official Source</span>
                                                </label>
                                              </div>

                                              <div className="flex items-center space-x-2">
                                                <button
                                                  type="button"
                                                  onClick={() => handleSaveCutoffImageOnly(idx)}
                                                  disabled={isUploadingCutoffImage}
                                                  className="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold shadow-xs flex items-center space-x-1.5 transition-all disabled:opacity-50"
                                                >
                                                  <HardDrive className="w-3.5 h-3.5 text-indigo-300" />
                                                  <span>{isUploadingCutoffImage ? 'Saving Image to Storage...' : 'Save Image Only'}</span>
                                                </button>

                                                <button
                                                  type="button"
                                                  onClick={() => handleStartExtraction(idx)}
                                                  disabled={isExtractingCutoff}
                                                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-indigo-600/20 flex items-center space-x-1.5 transition-all disabled:opacity-50"
                                                >
                                                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                                                  <span>{isExtractingCutoff ? 'Extracting...' : 'Extract Cutoff Data'}</span>
                                                </button>
                                              </div>
                                            </div>

                                            <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-100 text-[11px] text-slate-600 leading-relaxed flex items-start space-x-2">
                                              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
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
                                                  <p className="text-[11px] text-rose-700 pl-6 font-medium leading-relaxed">
                                                    Diagnostic: {cutoffExtractionError.details}
                                                  </p>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        )}

                                        {/* REVIEW EXTRACTED CUTOFF DATA UI */}
                                        {extractedReviewRows && extractedReviewRows.length > 0 && (
                                          <div className="mt-4 pt-4 border-t-2 border-indigo-200/80 space-y-3 bg-indigo-50/30 p-3.5 rounded-2xl border">
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                              <div className="space-y-0.5">
                                                <h5 className="text-xs sm:text-sm font-black text-slate-900 flex items-center space-x-2">
                                                  <Sparkles className="w-4 h-4 text-indigo-600" />
                                                  <span>Review Extracted Cutoff Data</span>
                                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                                    Admin Review Required
                                                  </span>
                                                </h5>
                                                <p className="text-[11px] text-slate-500">
                                                  Verify every score cell before confirming. Ambiguous or low-contrast values are flagged with ⚠ for your verification.
                                                </p>
                                              </div>

                                              <button
                                                type="button"
                                                onClick={handleAddExtractedRow}
                                                className="px-3 py-1 bg-white hover:bg-slate-100 border border-indigo-200 text-indigo-700 rounded-lg text-xs font-bold self-start sm:self-auto flex items-center space-x-1"
                                              >
                                                <Plus className="w-3 h-3" />
                                                <span>Add Row</span>
                                              </button>
                                            </div>

                                            {/* AI Extraction Confidence Summary */}
                                            {extractionConfidenceSummary && (
                                              <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-white border border-indigo-100 text-xs text-slate-700">
                                                <span className="font-bold text-slate-900">Extraction Confidence:</span>
                                                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[11px]">
                                                  {extractionConfidenceSummary.total_records} scores extracted
                                                </span>
                                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-[11px]">
                                                  ✓ {extractionConfidenceSummary.high_confidence} high confidence
                                                </span>
                                                {extractionConfidenceSummary.needs_review_count > 0 && (
                                                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[11px] flex items-center space-x-1">
                                                    <AlertTriangle className="w-3 h-3 text-amber-600 inline" />
                                                    <span>{extractionConfidenceSummary.needs_review_count} flagged for verification</span>
                                                  </span>
                                                )}
                                              </div>
                                            )}

                                            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                                              <table className="w-full text-left text-xs border-collapse min-w-[650px]">
                                                <thead className="bg-slate-100 font-black text-slate-700 text-[11px] border-b border-slate-200">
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
                                                                title={cellReason || (isCellFlagged ? 'Uncertain value — please verify' : undefined)}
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
                                                              className="inline-flex items-center space-x-1 px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[10px] font-bold cursor-help"
                                                              title={row.review_reason || 'Uncertain or low-contrast values detected'}
                                                            >
                                                              <AlertTriangle className="w-2.5 h-2.5 text-amber-600" />
                                                              <span>Needs Review</span>
                                                            </span>
                                                          ) : (
                                                            <span className="inline-block px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-bold">
                                                              ✓ Ready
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
                                              <p className="text-[11px] text-slate-500">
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

                                    {/* METHOD 3: CSV/EXCEL IMPORT PLACEHOLDER (FUTURE-READY) */}
                                    {cutoffEntryMethod === 'csv' && (
                                      <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                                        <div className="flex items-center space-x-2">
                                          <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
                                          <h5 className="font-bold text-slate-900 text-xs sm:text-sm">
                                            CSV / Excel Cutoff Bulk Import
                                          </h5>
                                          <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded-full text-[10px] font-bold">
                                            Pipeline Architecture Ready
                                          </span>
                                        </div>
                                        <p className="text-[11px] text-slate-600 leading-relaxed max-w-xl">
                                          The underlying validation and normalization pipeline has been designed to support bulk tabular import. Once activated, uploading .csv or .xlsx files will automatically route through the common review and confirmation interface before saving.
                                        </p>
                                        <div className="flex items-center space-x-2 text-xs text-slate-500 font-medium">
                                          <span>Supported schema: Year, Zone, Discipline, Category (UR, OBC, EWS, SC, ST), Cutoff Value</span>
                                        </div>
                                      </div>
                                    )}

                                    {/* Existing Records Table */}
                                    <div className="space-y-2">
                                      <span className="font-bold text-slate-800 text-xs block">
                                        Recorded Cutoff Values ({ds.records?.length || 0} Entries)
                                      </span>

                                      {(!ds.records || ds.records.length === 0) ? (
                                        <div className="p-4 text-center text-slate-400 bg-white rounded-xl border border-dashed border-slate-200 text-xs">
                                          No records added yet for this dataset. Use the quick entry row above to add scores.
                                        </div>
                                      ) : (
                                        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white max-h-56 overflow-y-auto">
                                          <table className="w-full text-left text-[11px] border-collapse">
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
                                                   <tr key={rIdx} className={`hover:bg-slate-50 ${isEditing ? 'bg-indigo-50/40' : ''}`}>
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
                                                     <td className="p-2 font-extrabold text-indigo-700">
                                                       {isEditing ? (
                                                         <input
                                                           type="text"
                                                           value={rec.category}
                                                           onChange={(e) => handleUpdateCutoffRecord(idx, rIdx, 'category', e.target.value)}
                                                           className="w-16 p-1 bg-white border border-slate-300 rounded font-bold text-indigo-700 text-xs"
                                                         />
                                                       ) : (
                                                         rec.category
                                                       )}
                                                     </td>
                                                     <td className="p-2 font-black text-slate-900">
                                                       {isEditing ? (
                                                         <input
                                                           type="number"
                                                           step="0.01"
                                                           value={rec.cutoff_value}
                                                           onChange={(e) => handleUpdateCutoffRecord(idx, rIdx, 'cutoff_value', e.target.value)}
                                                           className="w-16 p-1 bg-white border border-slate-300 rounded font-black text-slate-900 text-xs"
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
                                                             : 'text-slate-400 hover:text-indigo-600 hover:bg-slate-100'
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
                                        ✓ Done Editing Dataset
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

              {/* TAB 3: TAIYARIBOOK COMPLETE EXAM GUIDE */}
              {modalTab === 'guide' && (
                <div className="space-y-5">
                  {/* Header Card */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-1">
                    <div className="flex items-center space-x-2">
                      <BookOpen className="w-5 h-5 text-emerald-600" />
                      <h4 className="text-base font-black text-slate-900">
                        TaiyariBook Complete Exam Guide PDF
                      </h4>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed max-w-xl">
                      Upload and attach a dedicated TaiyariBook preparation guide covering eligibility, detailed syllabus, exam scheme, cutoff trends, and roadmap.
                    </p>
                  </div>

                  {!formExamGuide ? (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                        <Upload className="w-6 h-6" />
                      </div>
                      <div className="space-y-1 max-w-sm mx-auto">
                        <p className="text-slate-800 font-bold text-xs">Current Status: No Guide Uploaded</p>
                        <p className="text-slate-500 text-[11px]">
                          Upload a comprehensive PDF dossier (max 25MB) to provide candidates with in-app preview and download.
                        </p>
                      </div>

                      <input
                        type="file"
                        accept="application/pdf"
                        ref={guideFileInputRef}
                        onChange={handleUploadGuideFile}
                        className="hidden"
                      />

                      <button
                        type="button"
                        disabled={isUploadingGuide}
                        onClick={() => guideFileInputRef.current?.click()}
                        className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-md shadow-emerald-600/20 inline-flex items-center space-x-1.5 transition-all"
                      >
                        <Upload className="w-4 h-4" />
                        <span>{isUploadingGuide ? 'Uploading PDF to Storage...' : 'Upload Complete Exam Guide PDF'}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="p-4 sm:p-5 rounded-2xl bg-white border border-emerald-200 shadow-2xs space-y-4">
                      
                      {/* Status & Actions Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                        <div className="space-y-0.5">
                          <div className="flex items-center space-x-2">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-600 text-white">
                              {formExamGuide.is_published ? '✓ Published Guide' : 'Draft / Unpublished'}
                            </span>
                            <span className="text-xs text-slate-700 font-bold">
                              Size: {formExamGuide.file_size || 'N/A'}
                            </span>
                            <span className="text-xs text-slate-500">
                              Version: {formExamGuide.version || 'v1.0'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <input
                            type="file"
                            accept="application/pdf"
                            ref={guideFileInputRef}
                            onChange={handleUploadGuideFile}
                            className="hidden"
                          />

                          <a
                            href={formExamGuide.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs inline-flex items-center space-x-1 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Preview</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => guideFileInputRef.current?.click()}
                            disabled={isUploadingGuide}
                            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-xl border border-emerald-200 text-xs transition-colors"
                          >
                            {isUploadingGuide ? 'Replacing...' : 'Replace PDF'}
                          </button>

                          <button
                            type="button"
                            onClick={handleDeleteGuide}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl text-xs transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      {/* Guide Editable Form Fields */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="font-bold text-slate-700 block mb-0.5">Guide Title *</label>
                          <input
                            type="text"
                            value={formExamGuide.title}
                            onChange={(e) => setFormExamGuide({ ...formExamGuide, title: e.target.value })}
                            placeholder="e.g. RRB JE 2026 Complete Exam Guide & Preparation Blueprint"
                            className="w-full p-2 bg-slate-50 rounded-xl border border-slate-200 font-bold text-slate-900"
                          />
                        </div>

                        <div>
                          <label className="font-bold text-slate-700 block mb-0.5">Version</label>
                          <input
                            type="text"
                            value={formExamGuide.version || 'v1.0'}
                            onChange={(e) => setFormExamGuide({ ...formExamGuide, version: e.target.value })}
                            placeholder="e.g. v1.0 or 2026 Edition"
                            className="w-full p-2 bg-slate-50 rounded-xl border border-slate-200 font-semibold"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="font-bold text-slate-700 block mb-0.5">Guide Description & Blueprint Highlights</label>
                        <textarea
                          rows={3}
                          value={formExamGuide.description || ''}
                          onChange={(e) => setFormExamGuide({ ...formExamGuide, description: e.target.value })}
                          placeholder="Comprehensive preparation guide covering eligibility criteria, syllabus breakdown, examination pattern, historical cutoff benchmarks, and structured roadmap..."
                          className="w-full p-2 bg-slate-50 rounded-xl border border-slate-200 text-xs"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
                        <div className="flex items-center space-x-2 text-slate-500">
                          <span className="font-semibold">Storage URL:</span>
                          <span className="font-mono text-[10px] text-slate-600 truncate max-w-xs">{formExamGuide.file_url}</span>
                        </div>

                        <label className="flex items-center space-x-2 cursor-pointer p-1.5 rounded-lg hover:bg-slate-50">
                          <input
                            type="checkbox"
                            checked={formExamGuide.is_published}
                            onChange={(e) => setFormExamGuide({ ...formExamGuide, is_published: e.target.checked })}
                            className="rounded text-emerald-600 w-4 h-4"
                          />
                          <span className="font-bold text-slate-800">Publish to Live Form Page</span>
                        </label>
                      </div>

                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: OFFICIAL DOCUMENTS CENTER */}
              {modalTab === 'documents' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900">Official Documents & Downloads</h4>
                      <p className="text-[11px] text-slate-500">Add official gazettes, notifications, and syllabus PDFs for this recruitment.</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddDocument}
                      className="px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold rounded-xl flex items-center space-x-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Document</span>
                    </button>
                  </div>

                  {formDocuments.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-2">
                      <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="text-slate-600 font-medium">No official documents attached yet.</p>
                      <button
                        type="button"
                        onClick={handleAddDocument}
                        className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold text-xs"
                      >
                        + Add First Document
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {formDocuments.map((doc, idx) => (
                        <div key={doc.id || idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="font-black text-slate-800 text-xs">Official Document #{idx + 1}</span>
                            <div className="flex items-center space-x-1">
                              <button
                                type="button"
                                onClick={() => handleMoveDocument(idx, 'up')}
                                disabled={idx === 0}
                                className="p-1 rounded bg-white hover:bg-slate-100 disabled:opacity-30"
                                title="Move up"
                              >
                                <ArrowUp className="w-3.5 h-3.5 text-slate-600" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveDocument(idx, 'down')}
                                disabled={idx === formDocuments.length - 1}
                                className="p-1 rounded bg-white hover:bg-slate-100 disabled:opacity-30"
                                title="Move down"
                              >
                                <ArrowDown className="w-3.5 h-3.5 text-slate-600" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveDocument(idx)}
                                className="p-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-600"
                                title="Delete document"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Cloud Storage & Upload Actions */}
                          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                            <div className="flex items-center space-x-2">
                              <input
                                type="file"
                                ref={(el) => { docFileInputRefs.current[idx] = el; }}
                                accept="application/pdf,image/webp,image/png,image/jpeg"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleUploadOfficialDocument(file, idx);
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => docFileInputRefs.current[idx]?.click()}
                                disabled={uploadingDocIdx === idx}
                                className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg font-bold text-xs flex items-center space-x-1.5 shadow-xs transition-colors"
                              >
                                {uploadingDocIdx === idx ? (
                                  <>
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    <span>Uploading...</span>
                                  </>
                                ) : (
                                  <>
                                    <Upload className="w-3.5 h-3.5" />
                                    <span>{doc.storage_path ? 'Replace Stored File' : 'Upload PDF / Document'}</span>
                                  </>
                                )}
                              </button>

                              {(doc.url || doc.storage_path) && (
                                <button
                                  type="button"
                                  onClick={() => setAdminPreviewDoc(doc)}
                                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-xs flex items-center space-x-1.5 transition-colors"
                                  title="Test Preview in modal"
                                >
                                  <Eye className="w-3.5 h-3.5 text-slate-500" />
                                  <span>Preview</span>
                                </button>
                              )}
                            </div>

                            {doc.storage_path ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                                <span className="truncate max-w-[200px] sm:max-w-xs font-mono">
                                  {doc.storage_bucket || 'documents'}/{doc.storage_path.split('/').pop()}
                                </span>
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400">Manual link or upload file to store</span>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div className="sm:col-span-2">
                              <label className="font-bold text-slate-700 block mb-0.5">Document Title *</label>
                              <input
                                type="text"
                                value={doc.title}
                                onChange={(e) => handleUpdateDocument(idx, 'title', e.target.value)}
                                placeholder="e.g. RRB JE 2026 Official Notification"
                                className="w-full p-2 bg-white rounded-xl border border-slate-200 font-bold"
                              />
                            </div>

                            <div>
                              <label className="font-bold text-slate-700 block mb-0.5">Type</label>
                              <select
                                value={doc.type}
                                onChange={(e) => handleUpdateDocument(idx, 'type', e.target.value)}
                                className="w-full p-2 bg-white rounded-xl border border-slate-200 font-semibold"
                              >
                                {DOCUMENT_TYPES.map((t) => (
                                  <option key={t} value={t}>{t}</option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="font-bold text-slate-700 block mb-0.5">View / Preview URL *</label>
                              <input
                                type="url"
                                value={doc.url}
                                onChange={(e) => handleUpdateDocument(idx, 'url', e.target.value)}
                                placeholder="https://... (auto-filled on upload or enter external link)"
                                className="w-full p-2 bg-white rounded-xl border border-slate-200 text-xs font-mono"
                              />
                            </div>
                            <div>
                              <label className="font-bold text-slate-700 block mb-0.5">Download URL (Optional)</label>
                              <input
                                type="url"
                                value={doc.download_url || ''}
                                onChange={(e) => handleUpdateDocument(idx, 'download_url', e.target.value)}
                                placeholder="https://... (official commission download page)"
                                className="w-full p-2 bg-white rounded-xl border border-slate-200 text-xs font-mono"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div>
                              <label className="font-bold text-slate-700 block mb-0.5">File Size</label>
                              <input
                                type="text"
                                value={doc.file_size || ''}
                                onChange={(e) => handleUpdateDocument(idx, 'file_size', e.target.value)}
                                placeholder="e.g. 3.2 MB"
                                className="w-full p-2 bg-white rounded-xl border border-slate-200"
                              />
                            </div>
                            <div>
                              <label className="font-bold text-slate-700 block mb-0.5">Updated Date</label>
                              <input
                                type="date"
                                value={doc.updated_date || ''}
                                onChange={(e) => handleUpdateDocument(idx, 'updated_date', e.target.value)}
                                className="w-full p-2 bg-white rounded-xl border border-slate-200"
                              />
                            </div>
                            <div className="flex items-center pt-4">
                              <label className="flex items-center space-x-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={doc.is_verified ?? true}
                                  onChange={(e) => handleUpdateDocument(idx, 'is_verified', e.target.checked)}
                                  className="rounded text-brand-600"
                                />
                                <span className="font-bold text-slate-700 text-xs">Verified Official</span>
                              </label>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: RESULTS & LIFECYCLE UPDATES */}
              {modalTab === 'updates' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900">Recruitment Lifecycle & Exam Updates</h4>
                      <p className="text-[11px] text-slate-500">Track stages from Application form to Final Results.</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={handleLoadDefaultLifecycle}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-[11px]"
                      >
                        Load Standard 10 Stages
                      </button>
                      <button
                        type="button"
                        onClick={handleAddUpdate}
                        className="px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold rounded-xl flex items-center space-x-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Stage</span>
                      </button>
                    </div>
                  </div>

                  {formUpdates.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-2">
                      <Activity className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="text-slate-600 font-medium">No lifecycle stages configured yet.</p>
                      <button
                        type="button"
                        onClick={handleLoadDefaultLifecycle}
                        className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold text-xs"
                      >
                        Populate Standard 10 Stages
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {formUpdates.map((item, idx) => (
                        <div key={item.id || idx} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="font-black text-slate-800 text-xs">Stage #{idx + 1}</span>
                            <div className="flex items-center space-x-1">
                              <button
                                type="button"
                                onClick={() => handleMoveUpdate(idx, 'up')}
                                disabled={idx === 0}
                                className="p-1 rounded bg-white hover:bg-slate-100 disabled:opacity-30"
                              >
                                <ArrowUp className="w-3 h-3 text-slate-600" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveUpdate(idx, 'down')}
                                disabled={idx === formUpdates.length - 1}
                                className="p-1 rounded bg-white hover:bg-slate-100 disabled:opacity-30"
                              >
                                <ArrowDown className="w-3 h-3 text-slate-600" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveUpdate(idx)}
                                className="p-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-600"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div>
                              <label className="font-bold text-slate-700 block mb-0.5">Stage Name *</label>
                              <input
                                type="text"
                                value={item.stage}
                                onChange={(e) => handleUpdateLifecycleItem(idx, 'stage', e.target.value)}
                                placeholder="e.g. Admit Card"
                                className="w-full p-2 bg-white rounded-xl border border-slate-200 font-bold"
                              />
                            </div>

                            <div>
                              <label className="font-bold text-slate-700 block mb-0.5">Status *</label>
                              <select
                                value={item.status}
                                onChange={(e) => handleUpdateLifecycleItem(idx, 'status', e.target.value as any)}
                                className="w-full p-2 bg-white rounded-xl border border-slate-200 font-semibold"
                              >
                                <option value="Not Released">Not Released</option>
                                <option value="Upcoming">Upcoming</option>
                                <option value="Released">Released</option>
                                <option value="Closed">Closed</option>
                              </select>
                            </div>

                            <div>
                              <label className="font-bold text-slate-700 block mb-0.5">Date / Timeline Text</label>
                              <input
                                type="text"
                                value={item.date_text || ''}
                                onChange={(e) => handleUpdateLifecycleItem(idx, 'date_text', e.target.value)}
                                placeholder="e.g. Expected Oct 2026"
                                className="w-full p-2 bg-white rounded-xl border border-slate-200"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div>
                              <label className="font-bold text-slate-700 block mb-0.5">Action Link URL</label>
                              <input
                                type="url"
                                value={item.link_url || ''}
                                onChange={(e) => handleUpdateLifecycleItem(idx, 'link_url', e.target.value)}
                                placeholder="https://..."
                                className="w-full p-2 bg-white rounded-xl border border-slate-200"
                              />
                            </div>
                            <div>
                              <label className="font-bold text-slate-700 block mb-0.5">Action Label</label>
                              <input
                                type="text"
                                value={item.action_label || ''}
                                onChange={(e) => handleUpdateLifecycleItem(idx, 'action_label', e.target.value)}
                                placeholder="e.g. Check Result, Download"
                                className="w-full p-2 bg-white rounded-xl border border-slate-200 font-medium"
                              />
                            </div>
                            <div>
                              <label className="font-bold text-slate-700 block mb-0.5">Notes / Tooltip</label>
                              <input
                                type="text"
                                value={item.notes || ''}
                                onChange={(e) => handleUpdateLifecycleItem(idx, 'notes', e.target.value)}
                                placeholder="e.g. City intimation 10 days prior"
                                className="w-full p-2 bg-white rounded-xl border border-slate-200"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 6: PREPARATION QUIZ */}
              {modalTab === 'quiz' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900">Recruitment Readiness Quiz</h4>
                      <p className="text-[11px] text-slate-500">Connect this live form to TaiyariBook practice sets or mock tests.</p>
                    </div>
                    <label className="flex items-center space-x-2 cursor-pointer bg-slate-100 px-3 py-1.5 rounded-xl">
                      <input
                        type="checkbox"
                        checked={formQuiz.enabled}
                        onChange={(e) => setFormQuiz({ ...formQuiz, enabled: e.target.checked })}
                        className="rounded text-brand-600"
                      />
                      <span className="font-bold text-slate-700 text-xs">Enable Quiz Card</span>
                    </label>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Quiz Section Title</label>
                        <input
                          type="text"
                          value={formQuiz.title || 'Test Your Preparation'}
                          onChange={(e) => setFormQuiz({ ...formQuiz, title: e.target.value })}
                          placeholder="Test Your Preparation"
                          className="w-full p-2.5 bg-white rounded-xl border border-slate-200 font-bold"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Subtitle</label>
                        <input
                          type="text"
                          value={formQuiz.subtitle || 'How well do you know this recruitment?'}
                          onChange={(e) => setFormQuiz({ ...formQuiz, subtitle: e.target.value })}
                          placeholder="How well do you know this recruitment?"
                          className="w-full p-2.5 bg-white rounded-xl border border-slate-200"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Questions Count</label>
                        <input
                          type="number"
                          value={formQuiz.questions_count || 10}
                          onChange={(e) => setFormQuiz({ ...formQuiz, questions_count: parseInt(e.target.value, 10) || 10 })}
                          className="w-full p-2.5 bg-white rounded-xl border border-slate-200 font-bold"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Duration (Minutes)</label>
                        <input
                          type="number"
                          value={formQuiz.duration_minutes || 15}
                          onChange={(e) => setFormQuiz({ ...formQuiz, duration_minutes: parseInt(e.target.value, 10) || 15 })}
                          className="w-full p-2.5 bg-white rounded-xl border border-slate-200 font-bold"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Exam Slug Link</label>
                        <input
                          type="text"
                          value={formQuiz.exam_slug || ''}
                          onChange={(e) => setFormQuiz({ ...formQuiz, exam_slug: e.target.value })}
                          placeholder="e.g. ssc, upsc, railways"
                          className="w-full p-2.5 bg-white rounded-xl border border-slate-200 font-semibold"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Custom Target Practice / Quiz URL (Optional)</label>
                      <input
                        type="text"
                        value={formQuiz.target_url || ''}
                        onChange={(e) => setFormQuiz({ ...formQuiz, target_url: e.target.value })}
                        placeholder="/pyqs/practice?exam=ssc"
                        className="w-full p-2.5 bg-white rounded-xl border border-slate-200 text-brand-700 font-bold"
                      />
                      <p className="text-[10px] text-slate-400 mt-1">If blank, defaults to /pyqs/practice?exam={formQuiz.exam_slug || formCategory.toLowerCase()}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Status & Featured & Save Footer */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formFeatured}
                      onChange={(e) => setFormFeatured(e.target.checked)}
                      className="rounded text-brand-600"
                    />
                    <span className="font-bold text-slate-700">Feature on Homepage</span>
                  </label>

                  <select
                    value={formPublicationStatus}
                    onChange={(e) => {
                      const val = e.target.value as 'published' | 'draft';
                      setFormPublicationStatus(val);
                      setFormStatus(val);
                    }}
                    className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  >
                    <option value="published">🟢 Published (Live)</option>
                    <option value="draft">⚪ Draft</option>
                  </select>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-slate-600 font-bold text-xs hover:bg-slate-100 rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20"
                  >
                    {saving ? 'Saving...' : editingForm ? 'Save All Changes' : 'Publish Live Form'}
                  </button>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Cutoff Table Image Lightbox Modal */}
      {cutoffLightboxUrl && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setCutoffLightboxUrl(null)}
        >
          <div 
            className="relative max-w-5xl w-full max-h-[90vh] bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center space-x-2">
                <Camera className="w-5 h-5 text-indigo-600" />
                <h4 className="font-black text-slate-900 text-sm">
                  {cutoffLightboxUrl.isVerified ? '✓ Official Cutoff Table Reference' : 'Cutoff Table Reference Image'}
                </h4>
                {cutoffLightboxUrl.isVerified && (
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md text-[10px] font-bold">
                    Verified Source
                  </span>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <a
                  href={cutoffLightboxUrl.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-white rounded-xl transition-colors text-xs font-bold flex items-center space-x-1"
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
            className="relative max-w-4xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col border border-slate-200 max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-indigo-50/80">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                    <span>AI Extracted Cutoff Data — Review Before Saving</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                      Human Review Required
                    </span>
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Review and verify all extracted scores before committing them to the official database.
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
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold text-[11px]">
                  {aiReviewModalData.records.length} scores detected
                </span>
                {aiReviewModalData.detectedMaxMarks && (
                  <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 font-semibold text-[11px]">
                    Max Marks: {aiReviewModalData.detectedMaxMarks}
                  </span>
                )}
                {aiReviewModalData.confidenceSummary?.high_confidence !== undefined && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-[11px]">
                    ✓ {aiReviewModalData.confidenceSummary.high_confidence} high confidence
                  </span>
                )}
                {(aiReviewModalData.confidenceSummary?.needs_review_count || 0) > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[11px] flex items-center space-x-1">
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
                      <strong className="block font-bold">⚠ Attention: Suspicious Score Values Detected</strong>
                      <p className="text-[11px] text-amber-800 mt-0.5">
                        The following scores might have OCR errors or exceed maximum marks ({max}):
                      </p>
                      <ul className="list-disc list-inside mt-1 space-y-0.5 text-[11px] text-amber-900 font-semibold">
                        {suspicious.slice(0, 4).map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                        {suspicious.length > 4 && <li>+{suspicious.length - 4} more warnings</li>}
                      </ul>
                      <p className="text-[10px] text-amber-700 mt-1">
                        Please inspect and correct any values in the table below before clicking &ldquo;Approve & Save Cutoff Data&rdquo;.
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Inline Editable Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs border-collapse min-w-[650px]">
                  <thead className="bg-slate-100 font-black text-slate-700 text-[11px] border-b border-slate-200">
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
                          <th key={cat} className="p-2.5 text-center text-indigo-950">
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
            className="relative max-w-2xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-amber-50/80">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <h4 className="font-black text-slate-900 text-sm">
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
                <div className="bg-slate-100 p-2 font-bold text-slate-700 grid grid-cols-12 gap-2 text-[11px]">
                  <span className="col-span-3">Year / Category</span>
                  <span className="col-span-4">Zone / Discipline</span>
                  <span className="col-span-2 text-center text-slate-500">Existing</span>
                  <span className="col-span-3 text-right text-indigo-600">New Extracted</span>
                </div>
                <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                  {duplicateConflictData.detection.conflicts.map((c, cIdx) => (
                    <div key={cIdx} className="p-2 grid grid-cols-12 gap-2 text-[11px] items-center bg-white hover:bg-slate-50">
                      <div className="col-span-3 font-semibold text-slate-800 truncate">
                        {c.incoming.year} • <strong className="text-indigo-600">{c.incoming.category}</strong>
                      </div>
                      <div className="col-span-4 text-slate-600 truncate">
                        {c.incoming.zone || 'All'} • {c.incoming.discipline || 'All'}
                      </div>
                      <div className="col-span-2 text-center font-semibold text-slate-500 line-through">
                        {c.existing.cutoff_value}
                      </div>
                      <div className="col-span-3 text-right font-black text-emerald-600">
                        {c.incoming.cutoff_value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
                <p className="font-bold text-slate-800">Choose how you want to resolve these duplicates:</p>
                <ul className="list-disc list-inside space-y-0.5 text-[11px]">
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
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center space-x-1"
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
