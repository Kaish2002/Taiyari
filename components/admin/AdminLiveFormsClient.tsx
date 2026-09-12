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
  Award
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
import { calculateFormDeadline, formatIndianDate } from '@/lib/utils/deadlineHelper';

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
  const [formFee, setFormFee] = useState('General/OBC: ₹100 | SC/ST/Female: ₹0');
  const [formVacancies, setFormVacancies] = useState('10,000+ Posts');
  const [formStartDate, setFormStartDate] = useState('');
  const [formLastDate, setFormLastDate] = useState('');
  const [formExamDate, setFormExamDate] = useState('');
  const [formCorrectionStart, setFormCorrectionStart] = useState('');
  const [formCorrectionLast, setFormCorrectionLast] = useState('');
  const [formSelectionProcess, setFormSelectionProcess] = useState('');
  const [formExamPattern, setFormExamPattern] = useState('');
  const [formWebsite, setFormWebsite] = useState('https://ssc.gov.in');
  const [formAppUrl, setFormAppUrl] = useState('https://ssc.gov.in');
  const [formStatus, setFormStatus] = useState<'published' | 'draft' | 'archived'>('published');
  const [formFeatured, setFormFeatured] = useState(false);

  // Documents Manager State
  const [formDocuments, setFormDocuments] = useState<LiveFormDocument[]>([]);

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
    setFormFee('General/OBC: ₹100 | SC/ST/Female: ₹0');
    setFormVacancies('10,000+ Posts');
    setFormStartDate(new Date().toISOString().split('T')[0]);
    setFormLastDate(new Date(Date.now() + 20 * 86400000).toISOString().split('T')[0]);
    setFormExamDate('December 2026');
    setFormCorrectionStart('');
    setFormCorrectionLast('');
    setFormSelectionProcess('Tier-1 (CBT), Tier-2 (CBT), Document Verification');
    setFormExamPattern('Tier-1 CBT: 100 MCQs (200 Marks) in 60 Minutes');
    setFormWebsite('https://ssc.gov.in');
    setFormAppUrl('https://ssc.gov.in');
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
    setFormFee(f.application_fee);
    setFormVacancies(f.vacancies ? String(f.vacancies) : '');
    setFormStartDate(f.application_start_date ? f.application_start_date.split('T')[0] : '');
    setFormLastDate(f.application_last_date ? f.application_last_date.split('T')[0] : '');
    setFormExamDate(f.exam_date || '');
    setFormCorrectionStart(f.correction_start_date ? f.correction_start_date.split('T')[0] : '');
    setFormCorrectionLast(f.correction_last_date ? f.correction_last_date.split('T')[0] : '');
    setFormSelectionProcess(f.selection_process || '');
    setFormExamPattern(f.exam_pattern || '');
    setFormWebsite(f.official_website || '');
    setFormAppUrl(f.official_application_url);
    setFormStatus(f.status);
    setFormFeatured(f.featured);
    setFormDocuments(Array.isArray(f.documents) ? f.documents : []);
    setFormUpdates(Array.isArray(f.updates) ? f.updates : []);
    const datasets = Array.isArray(f.cutoff_datasets) ? f.cutoff_datasets : [];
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

      // Upload to Supabase 'documents' bucket
      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: true,
          contentType: 'application/pdf',
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('documents')
        .getPublicUrl(storagePath);

      const publicUrl = publicUrlData?.publicUrl || '';
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);

      // Remove old file from storage if one existed
      if (formExamGuide?.file_storage_path && formExamGuide.file_storage_path !== storagePath) {
        await supabase.storage.from('documents').remove([formExamGuide.file_storage_path]);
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
        await supabase.storage.from('documents').remove([formExamGuide.file_storage_path]);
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
        application_fee: formFee.trim(),
        vacancies: formVacancies.trim() || null,
        application_start_date: new Date(formStartDate).toISOString(),
        application_last_date: new Date(formLastDate).toISOString(),
        exam_date: formExamDate.trim() || null,
        correction_start_date: formCorrectionStart ? new Date(formCorrectionStart).toISOString() : null,
        correction_last_date: formCorrectionLast ? new Date(formCorrectionLast).toISOString() : null,
        selection_process: formSelectionProcess.trim() || null,
        exam_pattern: formExamPattern.trim() || null,
        official_website: formWebsite.trim() || null,
        official_application_url: formAppUrl.trim(),
        documents: formDocuments,
        updates: formUpdates,
        cutoff_datasets: formCutoffDatasets.map((ds) => ({
          ...ds,
          is_enabled: cutoffGlobalEnabled ? (ds.is_enabled ?? true) : false,
        })),
        exam_guide: formExamGuide,
        quiz: formQuiz,
        status: formStatus,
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

      setIsModalOpen(false);
      loadForms();
    } catch (err: any) {
      showNotification(err.message || 'Failed to save form', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteForm = async (id: string) => {
    if (!confirm('Are you sure you want to delete this live form listing?')) return;
    try {
      const { error } = await supabase.from('live_forms').delete().eq('id', id);
      if (error) throw error;
      showNotification('Recruitment form deleted.');
      setForms((prev) => prev.filter((f) => f.id !== id));
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete form', true);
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

        <button
          onClick={() => openCreateModal()}
          className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-1.5 transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Post Live Form</span>
        </button>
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
                  <th className="py-3 px-3">Status</th>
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

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Exam Date</label>
                      <input
                        type="text"
                        value={formExamDate}
                        onChange={(e) => setFormExamDate(e.target.value)}
                        placeholder="e.g. Dec 2026 (CBT 1)"
                        className="w-full p-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>

                  {/* Dates */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Application Start Date *</label>
                      <input
                        type="date"
                        required
                        value={formStartDate}
                        onChange={(e) => setFormStartDate(e.target.value)}
                        className="w-full p-2 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Application Last Date *</label>
                      <input
                        type="date"
                        required
                        value={formLastDate}
                        onChange={(e) => setFormLastDate(e.target.value)}
                        className="w-full p-2 rounded-xl border border-slate-200 bg-white font-bold"
                      />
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

                                    {/* YEAR-WISE CATEGORY MATRIX ENTRY */}
                                    <div className="p-3.5 sm:p-4 rounded-xl bg-white border border-indigo-200 space-y-3">
                                      <div className="flex items-center justify-between">
                                        <span className="font-black text-indigo-950 text-xs flex items-center space-x-1.5">
                                          <Plus className="w-3.5 h-3.5 text-indigo-600" />
                                          <span>Add Year-Wise Category Cutoff Row</span>
                                        </span>
                                        <span className="text-[10px] text-slate-400">
                                          Enter scores for UR, OBC, EWS, SC, ST for a target year
                                        </span>
                                      </div>

                                      <div className="grid grid-cols-2 sm:grid-cols-8 gap-2">
                                        <div>
                                          <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Year *</label>
                                          <input
                                            type="number"
                                            value={matrixYear}
                                            onChange={(e) => setMatrixYear(parseInt(e.target.value, 10))}
                                            className="w-full p-1.5 bg-slate-50 rounded-lg border border-slate-200 font-black text-slate-900 text-xs"
                                          />
                                        </div>

                                        <div>
                                          <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Discipline (Opt)</label>
                                          <input
                                            type="text"
                                            value={matrixDiscipline}
                                            onChange={(e) => setMatrixDiscipline(e.target.value)}
                                            placeholder="e.g. Civil"
                                            className="w-full p-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs"
                                          />
                                        </div>

                                        <div>
                                          <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Zone/Region (Opt)</label>
                                          <input
                                            type="text"
                                            value={matrixZone}
                                            onChange={(e) => setMatrixZone(e.target.value)}
                                            placeholder="e.g. Chandigarh"
                                            className="w-full p-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs"
                                          />
                                        </div>

                                        {STANDARD_CATEGORIES.map((cat) => (
                                          <div key={cat}>
                                            <label className="text-[10px] font-black text-indigo-900 block mb-0.5">{cat}</label>
                                            <input
                                              type="number"
                                              step="0.01"
                                              value={matrixScores[cat] || ''}
                                              onChange={(e) => setMatrixScores({ ...matrixScores, [cat]: e.target.value })}
                                              placeholder="Score"
                                              className="w-full p-1.5 bg-slate-50 rounded-lg border border-slate-200 font-bold text-xs"
                                            />
                                          </div>
                                        ))}
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() => handleAddMatrixRecord(idx)}
                                        className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-xs flex items-center space-x-1"
                                      >
                                        <Plus className="w-3.5 h-3.5" />
                                        <span>+ Add Year Scores Row</span>
                                      </button>
                                    </div>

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
                                              {ds.records.map((rec, rIdx) => (
                                                <tr key={rIdx} className="hover:bg-slate-50">
                                                  <td className="p-2 font-bold text-slate-900">{rec.year}</td>
                                                  <td className="p-2 text-slate-600">{rec.stage || ds.stage}</td>
                                                  <td className="p-2 text-slate-600">{rec.discipline || '—'}</td>
                                                  <td className="p-2 text-slate-600">{rec.zone || rec.region || '—'}</td>
                                                  <td className="p-2 font-extrabold text-indigo-700">{rec.category}</td>
                                                  <td className="p-2 font-black text-slate-900">{rec.cutoff_value}</td>
                                                  <td className="p-2 text-right">
                                                    <button
                                                      type="button"
                                                      onClick={() => handleRemoveCutoffRecord(idx, rIdx)}
                                                      className="p-1 text-slate-400 hover:text-rose-600"
                                                      title="Delete record"
                                                    >
                                                      <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                  </td>
                                                </tr>
                                              ))}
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
                                placeholder="https://..."
                                className="w-full p-2 bg-white rounded-xl border border-slate-200"
                              />
                            </div>
                            <div>
                              <label className="font-bold text-slate-700 block mb-0.5">Download URL (Optional)</label>
                              <input
                                type="url"
                                value={doc.download_url || ''}
                                onChange={(e) => handleUpdateDocument(idx, 'download_url', e.target.value)}
                                placeholder="https://..."
                                className="w-full p-2 bg-white rounded-xl border border-slate-200"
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
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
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

    </div>
  );
}
