'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Upload, 
  FileSpreadsheet, 
  FileCode, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle, 
  Trash2, 
  Play, 
  Sparkles, 
  RotateCcw, 
  X, 
  ArrowRight, 
  ArrowLeft,
  Layers,
  Settings2,
  Check,
  Zap,
  FolderPlus,
  Clock,
  Archive
} from 'lucide-react';
import { Subject, Topic, Exam, ExamSection, ExamTopic } from '@/lib/types';
import { 
  ImportTarget,
  DuplicateStrategy,
  ImportQuestionRow, 
  BulkValidationResult, 
  BulkImportProgress,
  ColumnMappingConfig,
  ImportErrorDetail,
  parseRawInputWithMapping,
  validateImportRows, 
  resetBankDuplicateCache,
  downloadTemplateFile,
  downloadErrorReportCsv,
  detectColumnMappings
} from '@/lib/utils/bulkImporter';
import { ColumnMapper } from './ColumnMapper';
import { ImportValidationPanel, FilterTab } from './ImportValidationPanel';
import { QuestionPreviewTable } from './QuestionPreviewTable';
import { DuplicateReview } from './DuplicateReview';
import { TaxonomyStepSelector } from '@/components/admin/taxonomy/TaxonomyStepSelector';

interface UniversalQuestionImporterProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (result: { count: number; targetId?: string }) => void;
  subjects: Subject[];
  topics: Topic[];
  exams: Exam[];
  defaultTarget?: ImportTarget;
  targetPracticeSetId?: string;
  targetPracticeSetTitle?: string;
  targetMockTestId?: string;
  targetMockTestTitle?: string;
  defaultExamId?: string;
  defaultSubjectId?: string;
  defaultTopicId?: string;
  contextExam?: Exam | null;
  contextSection?: ExamSection | null;
  contextTopic?: ExamTopic | null;
  isModal?: boolean;
}

type WizardStep = 'upload' | 'mapping' | 'preview';

export const UniversalQuestionImporter: React.FC<UniversalQuestionImporterProps> = ({
  isOpen,
  onClose,
  onSuccess,
  subjects,
  topics,
  exams,
  defaultTarget = 'bank',
  targetPracticeSetId,
  targetPracticeSetTitle,
  targetMockTestId,
  targetMockTestTitle,
  defaultExamId,
  defaultSubjectId,
  defaultTopicId,
  contextExam,
  contextSection,
  contextTopic,
  isModal = true,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Wizard Navigation
  const [currentStep, setCurrentStep] = useState<WizardStep>('upload');
  const [activeInputMode, setActiveInputMode] = useState<'upload' | 'paste'>('upload');

  // Input & Raw text
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState<'csv' | 'json' | 'zip'>('csv');
  const [fileAcceptFilter, setFileAcceptFilter] = useState<string>('.csv,.json,.zip');
  const [isExtractingZip, setIsExtractingZip] = useState(false);
  const [detectedHeaders, setDetectedHeaders] = useState<string[]>([]);
  const [columnMapping, setColumnMapping] = useState<ColumnMappingConfig>({});
  const [sampleRawRows, setSampleRawRows] = useState<Record<string, string>[]>([]);

  // Upload Package Type ('standard' = CSV/JSON, 'zip_images' = ZIP with images, 'pyq' = Previous Year Paper)
  const [uploadPackageType, setUploadPackageType] = useState<'standard' | 'zip_images' | 'pyq'>('standard');

  // Target Destination
  const [targetType, setTargetType] = useState<ImportTarget>(defaultTarget);
  const [practiceSetName, setPracticeSetName] = useState(targetPracticeSetTitle || 'New Practice Set #01');
  const [mockTestName, setMockTestName] = useState(targetMockTestTitle || 'New Full Mock Examination');
  const [pyqPaperName, setPyqPaperName] = useState('New PYQ Paper 2025');
  const [pyqYear, setPyqYear] = useState<number>(2025);
  const [pyqShift, setPyqShift] = useState('Shift 1');
  const [pyqTier, setPyqTier] = useState('Tier 1');

  // Established Taxonomy Context
  const [selectedExam, setSelectedExam] = useState<Exam | null>(
    contextExam || (defaultExamId ? exams.find((e) => e.id === defaultExamId) || null : null)
  );
  const [selectedSection, setSelectedSection] = useState<ExamSection | null>(contextSection || null);
  const [selectedTopic, setSelectedTopic] = useState<ExamTopic | null>(contextTopic || null);
  const [isChangingTaxonomy, setIsChangingTaxonomy] = useState(false);

  // Settings & Duplicate Strategy
  const [fallbackDifficulty, setFallbackDifficulty] = useState<'easy' | 'medium' | 'hard' | undefined>(undefined);
  const [duplicateStrategy, setDuplicateStrategy] = useState<DuplicateStrategy>('skip');

  // Validation Results & Filter
  const [parsedRows, setParsedRows] = useState<ImportQuestionRow[]>([]);
  const [validationSummary, setValidationSummary] = useState<BulkValidationResult | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [activeFilterTab, setActiveFilterTab] = useState<FilterTab>('all');
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());

  // Execution Progress
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [publishStatus, setPublishStatus] = useState<'draft' | 'published'>('draft');
  // Statements typed into the preview are only looked up in the bank when the admin proceeds.
  const [hasUncheckedEdits, setHasUncheckedEdits] = useState(false);
  const [importProgress, setImportProgress] = useState<BulkImportProgress | null>(null);
  const [completedResult, setCompletedResult] = useState<{
    successful: number;
    failed: number;
    skipped: number;
    replaced: number;
    errors: string[];
    detailedErrors?: ImportErrorDetail[];
    targetId?: string;
  } | null>(null);

  useEffect(() => {
    if (contextExam) setSelectedExam(contextExam);
    else if (defaultExamId) {
      const e = exams.find((ex) => ex.id === defaultExamId);
      if (e) setSelectedExam(e);
    }
    if (contextSection) setSelectedSection(contextSection);
    if (contextTopic !== undefined) setSelectedTopic(contextTopic);
    if (defaultTarget) setTargetType(defaultTarget);
  }, [contextExam, contextSection, contextTopic, defaultExamId, defaultTarget, exams]);

  if (!isOpen) return null;

  const triggerFileInput = (accept: string) => {
    setFileAcceptFilter(accept);
    setTimeout(() => {
      fileInputRef.current?.click();
    }, 20);
  };

  // Handle File Upload (CSV, JSON, ZIP)
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const lower = file.name.toLowerCase();
    const isZip = lower.endsWith('.zip');
    const isJson = lower.endsWith('.json');
    setFileType(isZip ? 'zip' : isJson ? 'json' : 'csv');

    if (isZip) {
      setIsExtractingZip(true);
      try {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('action', 'validate-zip');
        if (selectedExam?.slug) {
          fd.append('exam_slug', selectedExam.slug);
        }

        const res = await fetch('/api/admin/questions/import', {
          method: 'POST',
          body: fd,
        });

        const data = await res.json();
        if (!res.ok || data.error) {
          throw new Error(data.error || 'Failed to process ZIP archive.');
        }

        if (data.rawText) {
          setRawText(data.rawText);
          initiateParse(data.rawText, data.fileType === 'json');
        }
      } catch (err: any) {
        alert(`ZIP Extraction Error: ${err.message}`);
      } finally {
        setIsExtractingZip(false);
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setRawText(content);
      initiateParse(content, isJson);
    };
    reader.readAsText(file);
  };

  const computeTaxonomyDefaults = (
    exam: Exam | null,
    section: ExamSection | null,
    topic: ExamTopic | null
  ) => {
    const norm = (s?: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

    const matchSub = section
      ? subjects.find(
          (s) =>
            norm(s.slug) === norm(section.slug) ||
            norm(s.name) === norm(section.name) ||
            norm(s.name).includes(norm(section.name)) ||
            norm(section.name).includes(norm(s.name))
        )
      : null;

    const subId = matchSub?.id || defaultSubjectId;
    const candidateTopics = subId ? topics.filter((t) => t.subject_id === subId) : topics;

    const matchTop = topic
      ? candidateTopics.find(
          (t) =>
            norm(t.slug) === norm(topic.slug) ||
            norm(t.name) === norm(topic.name) ||
            norm(t.name).includes(norm(topic.name)) ||
            norm(topic.name).includes(norm(t.name)) ||
            t.name.toLowerCase().split(/\W+/).filter((w) => w.length > 3).some((w) => topic.name.toLowerCase().includes(w))
        ) ||
        topics.find(
          (t) =>
            norm(t.slug) === norm(topic.slug) ||
            norm(t.name) === norm(topic.name) ||
            norm(t.name).includes(norm(topic.name)) ||
            norm(topic.name).includes(norm(t.name))
        )
      : null;

    return {
      exam_id: exam?.id || defaultExamId || undefined,
      section_id: section?.id || undefined,
      exam_topic_id: topic?.id || undefined,
      subject_id: subId || undefined,
      topic_id: matchTop?.id || defaultTopicId || undefined,
      difficulty: fallbackDifficulty,
    };
  };

  const getActiveTaxonomyDefaults = () => {
    return computeTaxonomyDefaults(selectedExam, selectedSection, selectedTopic);
  };

  // Initial Parse & Column Detection
  const initiateParse = (content: string, isJson: boolean) => {
    try {
      resetBankDuplicateCache();
      const { rows, headers } = parseRawInputWithMapping(
        content,
        isJson,
        undefined,
        getActiveTaxonomyDefaults()
      );

      setDetectedHeaders(headers);
      const autoMapping = detectColumnMappings(headers);
      setColumnMapping(autoMapping);

      const samples = rows.slice(0, 3).map((r) => r.raw_data || {});
      setSampleRawRows(samples);

      if (!isJson && headers.length > 0) {
        setCurrentStep('mapping');
      } else {
        runValidation(rows);
      }
    } catch (err: any) {
      alert(`Parse Error: ${err.message}`);
    }
  };

  const isContainerTarget = targetType === 'practice_set' || targetType === 'mock_test';

  // Duplicates are skipped by default, but a set or mock still needs the copy already in the bank.
  const isSelectedByDefault = (row: ImportQuestionRow, strategy: DuplicateStrategy) => {
    if (!row.is_valid) return false;
    if (!row.is_duplicate || strategy === 'import_anyway') return true;
    return Boolean(row.duplicate_existing_id) && (strategy === 'replace' || isContainerTarget);
  };

  const defaultSelection = (rows: ImportQuestionRow[], strategy: DuplicateStrategy) =>
    new Set(rows.flatMap((r, idx) => (isSelectedByDefault(r, strategy) ? [idx] : [])));

  const handleChangeStrategy = (strategy: DuplicateStrategy) => {
    setDuplicateStrategy(strategy);
    setSelectedIndices(defaultSelection(parsedRows, strategy));
  };

  // Run Preflight Validation
  const runValidation = async (rows: ImportQuestionRow[], defaults = getActiveTaxonomyDefaults()) => {
    setIsValidating(true);
    try {
      const validated = await validateImportRows(rows, { subjects, topics, exams }, defaults);
      setParsedRows(validated.rows);
      setValidationSummary(validated);
      setSelectedIndices(defaultSelection(validated.rows, duplicateStrategy));
      setHasUncheckedEdits(false);
      setCurrentStep('preview');
      return true;
    } catch (err: any) {
      alert(`Validation error: ${err.message}`);
      return false;
    } finally {
      setIsValidating(false);
    }
  };

  // Re-validate after inline edits, keeping the admin's own ticks
  const revalidateEdited = async (rows: ImportQuestionRow[], selected: Set<number>, checkBank: boolean) => {
    const before = rows.map((r) => isSelectedByDefault(r, duplicateStrategy));
    const validated = await validateImportRows(
      rows,
      { subjects, topics, exams },
      getActiveTaxonomyDefaults(),
      { checkBank }
    );
    setParsedRows(validated.rows);
    setValidationSummary(validated);
    setSelectedIndices(
      new Set(
        validated.rows.flatMap((r, idx) =>
          isSelectedByDefault(r, duplicateStrategy) && (!before[idx] || selected.has(idx)) ? [idx] : []
        )
      )
    );
  };

  const handleRowChange = (index: number, field: keyof ImportQuestionRow, value: any) => {
    const updated = [...parsedRows];
    updated[index] = { ...updated[index], [field]: value };
    setParsedRows(updated);
    if (field === 'question_text' || field.startsWith('option_')) setHasUncheckedEdits(true);
    revalidateEdited(updated, selectedIndices, false);
  };

  const handleDeleteRow = (index: number) => {
    // The table addresses rows by number, so the rows after the deleted one move up.
    const updated = parsedRows.filter((_, idx) => idx !== index).map((r, idx) => ({ ...r, row_number: idx + 1 }));
    const selected = new Set(
      Array.from(selectedIndices).flatMap((i) => (i === index ? [] : [i > index ? i - 1 : i]))
    );
    revalidateEdited(updated, selected, false);
  };

  const handleProceed = async () => {
    if (hasUncheckedEdits) {
      setIsValidating(true);
      try {
        await revalidateEdited(parsedRows, selectedIndices, true);
        setHasUncheckedEdits(false);
      } catch (err: any) {
        alert(`Validation error: ${err.message}`);
        return;
      } finally {
        setIsValidating(false);
      }
    }
    setIsConfirmModalOpen(true);
  };

  const handleToggleSelect = (index: number) => {
    const next = new Set(selectedIndices);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setSelectedIndices(next);
  };

  const handleSelectAllValid = () => {
    setSelectedIndices(defaultSelection(parsedRows, duplicateStrategy));
  };

  const handleDeselectAll = () => {
    setSelectedIndices(new Set());
  };

  // Execute Import to DB
  const handleExecuteImport = async () => {
    const rowsToImport = parsedRows.filter((_, idx) => selectedIndices.has(idx) && parsedRows[idx].is_valid);
    if (rowsToImport.length === 0) {
      alert('No valid questions selected for import.');
      return;
    }

    setIsConfirmModalOpen(false);
    const BATCH_SIZE = 50;
    const totalRows = rowsToImport.length;
    const totalBatches = Math.ceil(totalRows / BATCH_SIZE);

    setImportProgress({
      total: totalRows,
      processed: 0,
      successful: 0,
      failed: 0,
      skipped: 0,
      replaced: 0,
      current_batch: 0,
      total_batches: totalBatches,
      current_step: `Preparing chunked import for ${totalRows} questions...`,
      status: 'saving',
    });

    let successfulCount = 0;
    let failedCount = 0;
    let skippedCount = 0;
    let replacedCount = 0;
    let resolvedTargetId =
      targetType === 'practice_set' ? targetPracticeSetId : targetType === 'mock_test' ? targetMockTestId : undefined;
    const targetIsNew = !resolvedTargetId;
    let sentCount = 0;
    const detailedErrorList: ImportErrorDetail[] = [];
    const errorLogs: string[] = [];

    const taxDefaults = getActiveTaxonomyDefaults();

    try {
      for (let b = 0; b < totalBatches; b++) {
        const chunk = rowsToImport.slice(b * BATCH_SIZE, (b + 1) * BATCH_SIZE);
        const processedBefore = b * BATCH_SIZE;
        const percent = Math.round((processedBefore / totalRows) * 100);

        setImportProgress({
          total: totalRows,
          processed: processedBefore,
          successful: successfulCount,
          failed: failedCount,
          skipped: skippedCount,
          replaced: replacedCount,
          current_batch: b + 1,
          total_batches: totalBatches,
          current_step: `Importing... ${processedBefore} / ${totalRows} (${percent}%)`,
          status: 'saving',
        });

        const res = await fetch('/api/admin/questions/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'import-chunk',
            chunk,
            chunk_index: b,
            total_chunks: totalBatches,
            target: targetType,
            target_id: resolvedTargetId,
            target_is_new: targetIsNew,
            status: publishStatus,
            target_config: {
              practice_set_title: practiceSetName,
              mock_test_title: mockTestName,
              pyq_paper_title: pyqPaperName,
              year: pyqYear,
              shift: pyqShift,
              tier: pyqTier,
              exam_id: taxDefaults.exam_id,
              section_id: taxDefaults.section_id,
              exam_topic_id: taxDefaults.exam_topic_id,
              subject_id: taxDefaults.subject_id,
              topic_id: taxDefaults.topic_id,
              total_questions: totalRows,
            },
            duplicate_strategy: duplicateStrategy,
          }),
        });

        const data = await res.json();
        if (!res.ok || data.error) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }

        sentCount += chunk.length;
        successfulCount += data.successful || 0;
        failedCount += data.failed || 0;
        skippedCount += data.skipped || 0;
        replacedCount += data.replaced || 0;
        if (data.createdTargetId && !resolvedTargetId) {
          resolvedTargetId = data.createdTargetId;
        }
        if (data.detailedErrors && data.detailedErrors.length > 0) {
          detailedErrorList.push(...data.detailedErrors);
        }
        if (data.errors && data.errors.length > 0) {
          errorLogs.push(...data.errors);
        }
      }

    } catch (err: any) {
      console.error('Import error via /api/admin/questions/import:', err);
      const reason = err.message || 'Unknown error during import';
      if (sentCount === 0) {
        alert(`Import Failed: ${reason}`);
        setImportProgress(null);
        return;
      }
      // Earlier batches are saved: report them, and say exactly where the upload stopped.
      failedCount += totalRows - sentCount;
      detailedErrorList.push({
        row_number: rowsToImport[sentCount].row_number,
        question_text: `${totalRows - sentCount} questions from this row onwards were not confirmed as saved.`,
        error_message: `The upload stopped here: ${reason}`,
      });
    }

    resetBankDuplicateCache();
    setImportProgress({
      total: totalRows,
      processed: sentCount,
      successful: successfulCount,
      failed: failedCount,
      skipped: skippedCount,
      replaced: replacedCount,
      current_batch: totalBatches,
      total_batches: totalBatches,
      current_step: 'Import Complete',
      status: 'completed',
    });
    setCompletedResult({
      successful: successfulCount,
      failed: failedCount,
      skipped: skippedCount,
      replaced: replacedCount,
      errors: errorLogs,
      detailedErrors: detailedErrorList,
      targetId: resolvedTargetId,
    });
  };

  const filteredRows = parsedRows.filter((r) => {
    if (activeFilterTab === 'valid') return r.is_valid && !r.is_duplicate;
    if (activeFilterTab === 'errors') return !r.is_valid;
    if (activeFilterTab === 'duplicates') return r.is_duplicate;
    return true;
  });

  const duplicateOnlyRows = parsedRows.filter((r) => r.is_duplicate);

  return (
    <div className={isModal ? "fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" : "w-full max-w-6xl mx-auto py-6 px-3 sm:px-6 space-y-6"}>
      <div className={`bg-slate-100 rounded-3xl p-6 sm:p-8 w-full border border-slate-200 flex flex-col ${isModal ? 'max-w-6xl shadow-2xl space-y-6 my-8 max-h-[92vh]' : 'shadow-md space-y-6'}`}>
        
        {/* Wizard Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4 shrink-0">
          <div>
            <div className="flex items-center space-x-2 text-xs font-black uppercase text-brand-600 mb-0.5">
              <span>Universal Question Importer</span>
              <span>•</span>
              <span>Step {currentStep === 'upload' ? '1: Choose Type & Source' : currentStep === 'mapping' ? '2: Map Columns' : '3: Verification & Ingest'}</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Upload Questions to TaiyariBook
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ingest questions in bulk into the Question Bank, Practice Sets, Mock Tests, or PYQ Papers with automatic section resolution.
            </p>
          </div>

          {/* Template Download Chips & Close */}
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => downloadTemplateFile(targetType === 'mock_test' ? 'mock_csv' : 'csv')}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-sm flex items-center space-x-1.5 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Sample CSV</span>
            </button>
            <button
              type="button"
              onClick={() => downloadTemplateFile('json')}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-sm flex items-center space-x-1.5 transition-colors"
            >
              <FileCode className="w-3.5 h-3.5 text-purple-600" />
              <span>Sample JSON</span>
            </button>
            <button
              type="button"
              onClick={() => downloadTemplateFile('zip')}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-sm flex items-center space-x-1.5 transition-colors"
            >
              <Archive className="w-3.5 h-3.5 text-amber-600" />
              <span>Sample ZIP</span>
            </button>
            <button 
              onClick={onClose} 
              className="p-1.5 rounded-xl hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition-colors"
              title="Close and return"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Wizard Content Body */}
        <div className="flex-1 overflow-y-auto space-y-6 pr-1">
          
          {/* --- STEP 1: UPLOAD & DESTINATION CONFIG --- */}
          {currentStep === 'upload' && (
            <div className="space-y-6">
              {/* Choice 1: High-Level Upload Package Type */}
              <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider">
                    What do you want to upload?
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select the format and structure of your incoming question package:
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                  {/* Option 1: Questions (JSON / CSV) */}
                  <div
                    onClick={() => {
                      setUploadPackageType('standard');
                      if (targetType === 'pyq') setTargetType('bank');
                      setFileAcceptFilter('.csv,.json');
                    }}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all space-y-2 relative ${
                      uploadPackageType === 'standard'
                        ? 'border-brand-600 bg-brand-50/40 shadow-sm ring-2 ring-brand-500/20'
                        : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-black">
                        <FileCode className="w-4 h-4" />
                      </div>
                      {uploadPackageType === 'standard' && (
                        <span className="px-2 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-black uppercase">
                          Selected
                        </span>
                      )}
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900">1. Questions (JSON / CSV)</h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Direct questions into Question Bank or test sets. Ideal for standard text questions or spreadsheets.
                      </p>
                    </div>
                    <div className="flex items-center space-x-1.5 pt-1 text-[11px] font-bold text-slate-600">
                      <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800">CSV</span>
                      <span className="px-1.5 py-0.5 rounded-md bg-purple-100 text-purple-800">JSON</span>
                    </div>
                  </div>

                  {/* Option 2: Questions with Images (ZIP) */}
                  <div
                    onClick={() => {
                      setUploadPackageType('zip_images');
                      setFileAcceptFilter('.zip');
                    }}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all space-y-2 relative ${
                      uploadPackageType === 'zip_images'
                        ? 'border-brand-600 bg-brand-50/40 shadow-sm ring-2 ring-brand-500/20'
                        : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-black">
                        <Archive className="w-4 h-4" />
                      </div>
                      {uploadPackageType === 'zip_images' && (
                        <span className="px-2 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-black uppercase">
                          Selected
                        </span>
                      )}
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900">2. Questions with Images (ZIP)</h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Package containing questions + diagrams/options folder. Auto-uploads images to cloud storage.
                      </p>
                    </div>
                    <div className="flex items-center space-x-1.5 pt-1 text-[11px] font-bold text-slate-600">
                      <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800">ZIP</span>
                      <span className="text-[11px] text-amber-700 font-medium">JSON + images/</span>
                    </div>
                  </div>

                  {/* Option 3: PYQ Paper (Previous Year) */}
                  <div
                    onClick={() => {
                      setUploadPackageType('pyq');
                      setTargetType('pyq');
                      setFileAcceptFilter('.json,.zip,.csv');
                    }}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all space-y-2 relative ${
                      uploadPackageType === 'pyq'
                        ? 'border-brand-600 bg-brand-50/40 shadow-sm ring-2 ring-brand-500/20'
                        : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-black">
                        <Layers className="w-4 h-4" />
                      </div>
                      {uploadPackageType === 'pyq' && (
                        <span className="px-2 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-black uppercase">
                          Selected
                        </span>
                      )}
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900">3. PYQ Paper (Previous Year)</h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Full exam paper with sections, shifts, and years. Automatically reconciles sections for student practice.
                      </p>
                    </div>
                    <div className="flex items-center space-x-1.5 pt-1 text-[11px] font-bold text-slate-600">
                      <span className="px-1.5 py-0.5 rounded-md bg-blue-100 text-blue-800">JSON/ZIP/CSV</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Destination Target Selector */}
              {!contextSection && (
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
                  <label className="font-extrabold text-slate-900 text-xs uppercase block">
                    Select Import Destination Target:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div
                      onClick={() => setTargetType('bank')}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all space-y-1 ${
                        targetType === 'bank'
                          ? 'border-brand-600 bg-brand-50/50 shadow-sm ring-2 ring-brand-500/20'
                          : 'border-slate-200 bg-slate-50 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span>General Question Bank</span>
                        <Layers className="w-4 h-4 text-brand-600" />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Import questions directly into master pool with exam/section tags.
                      </p>
                    </div>

                    <div
                      onClick={() => setTargetType('practice_set')}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all space-y-1 ${
                        targetType === 'practice_set'
                          ? 'border-brand-600 bg-brand-50/50 shadow-sm ring-2 ring-brand-500/20'
                          : 'border-slate-200 bg-slate-50 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span>Practice Set</span>
                        <FolderPlus className="w-4 h-4 text-brand-600" />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Package questions into a topic practice drill.
                      </p>
                    </div>

                    <div
                      onClick={() => setTargetType('mock_test')}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all space-y-1 ${
                        targetType === 'mock_test'
                          ? 'border-amber-500 bg-amber-50/50 shadow-sm ring-2 ring-amber-500/20'
                          : 'border-slate-200 bg-slate-50 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span>Complete Mock Test</span>
                        <Clock className="w-4 h-4 text-amber-600" />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Multi-section timed mock exam test.
                      </p>
                    </div>

                    <div
                      onClick={() => setTargetType('pyq')}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all space-y-1 ${
                        targetType === 'pyq'
                          ? 'border-blue-600 bg-blue-50/50 shadow-sm ring-2 ring-blue-500/20'
                          : 'border-slate-200 bg-slate-50 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span>PYQ Paper</span>
                        <FileSpreadsheet className="w-4 h-4 text-blue-600" />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Official previous year exam paper container.
                      </p>
                    </div>
                  </div>

                  {/* Practice Set Title Name Input */}
                  {targetType === 'practice_set' && !targetPracticeSetId && (
                    <div className="pt-2">
                      <label className="font-bold text-slate-700 text-xs block mb-1">
                        Practice Set Title:
                      </label>
                      <input
                        type="text"
                        value={practiceSetName}
                        onChange={(e) => setPracticeSetName(e.target.value)}
                        placeholder="e.g. Biology Genetics Practice Set #01"
                        className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
                      />
                    </div>
                  )}

                  {/* Mock Test Title Name Input */}
                  {targetType === 'mock_test' && !targetMockTestId && (
                    <div className="pt-2">
                      <label className="font-bold text-slate-700 text-xs block mb-1">
                        Mock Test Title:
                      </label>
                      <input
                        type="text"
                        value={mockTestName}
                        onChange={(e) => setMockTestName(e.target.value)}
                        placeholder="e.g. SSC Tier 1 All India Live Mock #01"
                        className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
                      />
                    </div>
                  )}

                  {/* PYQ Paper Metadata Inputs */}
                  {targetType === 'pyq' && (
                    <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-blue-50/40 p-4 rounded-2xl border border-blue-100">
                      <div className="md:col-span-2">
                        <label className="font-bold text-slate-700 text-xs block mb-1">
                          PYQ Paper Title:
                        </label>
                        <input
                          type="text"
                          value={pyqPaperName}
                          onChange={(e) => setPyqPaperName(e.target.value)}
                          placeholder="e.g. SSC 2024 Tier 1 Official Paper (Shift 1)"
                          className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 text-xs block mb-1">
                          Exam Year:
                        </label>
                        <input
                          type="number"
                          value={pyqYear}
                          onChange={(e) => setPyqYear(parseInt(e.target.value) || 2024)}
                          className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 text-xs block mb-1">
                          Shift / Session:
                        </label>
                        <input
                          type="text"
                          value={pyqShift}
                          onChange={(e) => setPyqShift(e.target.value)}
                          placeholder="e.g. Shift 1"
                          className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Establish Taxonomy Context if not selected or changing */}
              {(!selectedExam || !selectedSection || isChangingTaxonomy) ? (
                <div className="space-y-3">
                  {selectedExam && selectedSection && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setIsChangingTaxonomy(false)}
                        className="text-xs font-bold text-slate-500 hover:text-slate-800"
                      >
                        ✕ Keep Current Context
                      </button>
                    </div>
                  )}
                  <TaxonomyStepSelector
                    exams={exams}
                    selectedExamId={selectedExam?.id}
                    selectedSectionId={selectedSection?.id}
                    selectedTopicId={selectedTopic?.id}
                    title="Establish Content Context for Import"
                    subtitle="Select the target examination, subject, and topic for imported questions."
                    onSelect={({ exam, section, topic }) => {
                      setSelectedExam(exam);
                      setSelectedSection(section);
                      setSelectedTopic(topic);
                      setIsChangingTaxonomy(false);

                      if (parsedRows.length > 0) {
                        const newDefaults = computeTaxonomyDefaults(exam, section, topic);
                        const updated = parsedRows.map((r) => ({
                          ...r,
                          exam_id: r.exam_id || exam?.id || null,
                          section_id: r.section_id || section?.id || null,
                          exam_topic_id: r.exam_topic_id || topic?.id || null,
                          subject_id: r.subject_id || newDefaults.subject_id || null,
                          topic_id: r.topic_id || newDefaults.topic_id || null,
                        }));
                        runValidation(updated, newDefaults);
                      }
                    }}
                  />
                </div>
              ) : (
                /* Upload Dropzone & Established Context Grid */
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b pb-3 gap-2 text-xs">
                      <div className="flex items-center space-x-2 font-bold">
                        <button
                          type="button"
                          onClick={() => setActiveInputMode('upload')}
                          className={`px-3 py-1.5 rounded-xl transition-all ${
                            activeInputMode === 'upload' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          Upload File
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveInputMode('paste')}
                          className={`px-3 py-1.5 rounded-xl transition-all ${
                            activeInputMode === 'paste' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          Paste Structured Text
                        </button>
                      </div>

                      {/* Format Badges */}
                      <div className="flex items-center space-x-1.5 text-[11px] font-bold text-slate-500">
                        <span>Supported:</span>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">CSV</span>
                        <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200">JSON</span>
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">ZIP</span>
                      </div>
                    </div>

                    {activeInputMode === 'upload' ? (
                      <div className="space-y-4">
                        {/* 3 Explicit Upload Action Triggers */}
                        <div className="grid grid-cols-3 gap-3">
                          <button
                            type="button"
                            onClick={() => triggerFileInput('.csv')}
                            className="p-3.5 rounded-2xl border-2 border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-400 text-slate-800 font-extrabold text-xs flex flex-col items-center justify-center space-y-1.5 transition-all group shadow-2xs"
                          >
                            <FileSpreadsheet className="w-5 h-5 text-emerald-600 group-hover:scale-110 transition-transform" />
                            <span>Upload CSV</span>
                            <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">Spreadsheet with headers</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => triggerFileInput('.json')}
                            className="p-3.5 rounded-2xl border-2 border-slate-200 bg-slate-50 hover:bg-purple-50 hover:border-purple-400 text-slate-800 font-extrabold text-xs flex flex-col items-center justify-center space-y-1.5 transition-all group shadow-2xs"
                          >
                            <FileCode className="w-5 h-5 text-purple-600 group-hover:scale-110 transition-transform" />
                            <span>Upload JSON</span>
                            <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">Structured bilingual array</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => triggerFileInput('.zip')}
                            className="p-3.5 rounded-2xl border-2 border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-400 text-slate-800 font-extrabold text-xs flex flex-col items-center justify-center space-y-1.5 transition-all group shadow-2xs"
                          >
                            <Archive className="w-5 h-5 text-amber-600 group-hover:scale-110 transition-transform" />
                            <span>Upload ZIP</span>
                            <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">JSON + images directory</span>
                          </button>
                        </div>

                        {/* Drag and Drop Zone */}
                        <div
                          onClick={() => triggerFileInput('.csv,.json,.zip')}
                          className="p-8 border-2 border-dashed border-slate-300 hover:border-brand-500 rounded-2xl bg-slate-50 hover:bg-brand-50/30 text-center cursor-pointer transition-all space-y-2.5"
                        >
                          {isExtractingZip ? (
                            <div className="space-y-3 py-4">
                              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto animate-spin">
                                <RotateCcw className="w-5 h-5" />
                              </div>
                              <p className="text-xs font-bold text-amber-800">
                                Extracting ZIP & processing image assets...
                              </p>
                            </div>
                          ) : (
                            <>
                              <div className="w-11 h-11 rounded-2xl bg-white shadow-sm border border-slate-200 flex items-center justify-center mx-auto text-brand-600">
                                <Upload className="w-5 h-5" />
                              </div>
                              <div className="space-y-1">
                                <p className="text-xs font-bold text-slate-800">
                                  {fileName ? `Selected: ${fileName}` : 'Click or Drag CSV, JSON, or ZIP File Here'}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  Supports large files with hundreds or thousands of questions. Automatic chunking handles high volume.
                                </p>
                              </div>
                              <div className="pt-1">
                                <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                                  💡 Use ZIP format when your questions contain diagrams or images.
                                </span>
                              </div>
                            </>
                          )}
                        </div>

                        <input
                          ref={fileInputRef}
                          type="file"
                          accept={fileAcceptFilter}
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <textarea
                          rows={8}
                          value={rawText}
                          onChange={(e) => setRawText(e.target.value)}
                          placeholder="Paste CSV text with headers or JSON array of questions..."
                          className="w-full p-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-xs focus:bg-white focus:ring-2 focus:ring-brand-500"
                        />
                        <button
                          type="button"
                          onClick={() => initiateParse(rawText, rawText.trim().startsWith('[') || rawText.trim().startsWith('{'))}
                          className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-1.5 ml-auto"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>Parse & Proceed to Mapping</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Established Target Taxonomy Context Card */}
                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4 text-xs">
                    <div className="flex items-center justify-between border-b pb-3">
                      <div className="flex items-center space-x-2 text-slate-900 font-extrabold">
                        <Layers className="w-4 h-4 text-brand-600" />
                        <span>Target Taxonomy Context</span>
                      </div>
                      {!contextSection && (
                        <button
                          type="button"
                          onClick={() => setIsChangingTaxonomy(true)}
                          className="text-[11px] font-bold text-brand-600 hover:text-brand-800 underline"
                        >
                          Change
                        </button>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      <div className="p-3 rounded-2xl bg-brand-50/60 border border-brand-200/80 space-y-0.5">
                        <span className="text-[10px] font-black uppercase text-brand-700 block">Examination</span>
                        <div className="font-extrabold text-slate-900">{selectedExam.name}</div>
                      </div>

                      <div className="p-3 rounded-2xl bg-indigo-50/60 border border-indigo-200/80 space-y-0.5">
                        <span className="text-[10px] font-black uppercase text-indigo-700 block">Subject / Section</span>
                        <div className="font-extrabold text-slate-900">{selectedSection.name}</div>
                      </div>

                      <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-0.5">
                        <span className="text-[10px] font-black uppercase text-slate-600 block">Topic / Chapter</span>
                        <div className="font-extrabold text-slate-900">
                          {selectedTopic ? selectedTopic.name : 'All Topics in Subject'}
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-400 italic pt-1">
                        Imported questions will automatically inherit this taxonomy context.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* --- STEP 2: COLUMN MAPPING --- */}
          {currentStep === 'mapping' && (
            <div className="space-y-4">
              <ColumnMapper
                detectedHeaders={detectedHeaders}
                mapping={columnMapping}
                onChangeMapping={setColumnMapping}
                sampleRows={sampleRawRows}
              />

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep('upload')}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 font-bold text-xs flex items-center space-x-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Upload</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const { rows } = parseRawInputWithMapping(
                      rawText,
                      fileType === 'json',
                      columnMapping,
                      getActiveTaxonomyDefaults()
                    );
                    runValidation(rows);
                  }}
                  className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-1.5"
                >
                  <span>Verify Schema & Validate ({detectedHeaders.length} Columns Mapped)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* --- STEP 3: PREVIEW & INGESTION --- */}
          {currentStep === 'preview' && validationSummary && (
            <div className="space-y-6">
              
              {/* Contextual Smart Preview Header */}
              <div className="p-5 rounded-3xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs">
                <div>
                  <div className="text-[10px] font-extrabold uppercase text-brand-700">IMPORT PREVIEW</div>
                  <div className="text-base font-black text-slate-900">
                    {selectedExam?.name} → {selectedSection?.name}
                    {selectedTopic ? ` → ${selectedTopic.name}` : ''}
                  </div>
                  <div className="flex items-center space-x-3 mt-1 text-xs font-bold">
                    <span className="text-slate-600">Questions detected: {validationSummary.total_count}</span>
                    <span className="text-emerald-700">✓ {validationSummary.valid_count} valid</span>
                    {validationSummary.error_count > 0 && (
                      <span className="text-rose-700">⚠ {validationSummary.error_count} require attention</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  {validationSummary.error_count > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveFilterTab('errors')}
                      className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 font-extrabold text-xs"
                    >
                      Review Errors ({validationSummary.error_count})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleProceed}
                    disabled={selectedIndices.size === 0 || isValidating}
                    className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-xs shadow-md shadow-brand-500/20 disabled:opacity-50"
                  >
                    Import Questions ({selectedIndices.size})
                  </button>
                </div>
              </div>

              {/* Validation Summary Ribbon */}
              <ImportValidationPanel
                summary={validationSummary}
                activeFilterTab={activeFilterTab}
                onChangeFilterTab={setActiveFilterTab}
                selectedCount={selectedIndices.size}
                onSelectAllValid={handleSelectAllValid}
                onDeselectAll={handleDeselectAll}
                onProceedImport={handleProceed}
              />

              {/* Duplicate Review Banner if duplicates exist */}
              {duplicateOnlyRows.length > 0 && (
                <DuplicateReview
                  duplicateRows={duplicateOnlyRows}
                  strategy={duplicateStrategy}
                  onChangeStrategy={handleChangeStrategy}
                />
              )}

              {/* Editable Preview Table */}
              <QuestionPreviewTable
                rows={filteredRows}
                selectedIndices={selectedIndices}
                onToggleSelect={handleToggleSelect}
                onToggleSelectAll={(sel) => (sel ? handleSelectAllValid() : handleDeselectAll())}
                onRowChange={handleRowChange}
                onDeleteRow={handleDeleteRow}
                totalFilteredCount={parsedRows.length}
              />

              <div className="flex items-center justify-between pt-2 border-t">
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-bold text-xs flex items-center space-x-1.5 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCurrentStep('mapping')}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-bold text-xs flex items-center space-x-1.5 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Adjust Column Mapping</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={selectedIndices.size === 0 || isValidating}
                  onClick={handleProceed}
                  className="px-7 py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-black text-xs shadow-lg shadow-brand-500/25 flex items-center space-x-2 transition-all"
                >
                  <Check className="w-4 h-4" />
                  <span>Import Questions ({selectedIndices.size})</span>
                </button>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* Confirmation Modal */}
      {isConfirmModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5">
            <h3 className="text-lg font-black text-slate-900 border-b pb-3">
              Confirm Ingestion ({selectedIndices.size} Questions)
            </h3>
            <div className="space-y-3 text-xs text-slate-600">
              <p>
                You are about to insert verified questions and associated option records into:
              </p>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 font-bold space-y-1 text-slate-800">
                <div>Target: <span className="text-brand-600 uppercase">{targetType.replace('_', ' ')}</span></div>
                {targetType === 'practice_set' && <div>Set Name: {practiceSetName}</div>}
                {targetType === 'mock_test' && <div>Test Name: {mockTestName}</div>}
                <div>Duplicate Rule: <span className="text-amber-700 uppercase">{duplicateStrategy.replace('_', ' ')}</span></div>
              </div>
              <fieldset className="space-y-2">
                <legend className="font-bold text-slate-800 mb-1.5">After import</legend>
                {([
                  ['draft', 'Send to review', 'Saved as drafts. Students see nothing until you publish.'],
                  ['published', 'Publish now', 'New questions go live to students immediately.'],
                ] as const).map(([value, label, hint]) => (
                  <label
                    key={value}
                    className={`flex items-start gap-2.5 p-3 rounded-2xl border cursor-pointer ${
                      publishStatus === value ? 'border-brand-500 bg-brand-50/60' : 'border-slate-200'
                    }`}
                  >
                    <input
                      type="radio"
                      name="publish-status"
                      checked={publishStatus === value}
                      onChange={() => setPublishStatus(value)}
                      className="mt-0.5"
                    />
                    <span>
                      <span className="block font-bold text-slate-900">{label}</span>
                      <span className="block text-slate-500">{hint}</span>
                    </span>
                  </label>
                ))}
                {targetType === 'mock_test' && targetMockTestId && (
                  <p className="text-amber-800 font-semibold">
                    If this mock test is already live, added questions show in it straight away, even as drafts.
                  </p>
                )}
              </fieldset>
            </div>
            <div className="flex justify-end space-x-2 pt-3 border-t">
              <button
                type="button"
                onClick={() => setIsConfirmModalOpen(false)}
                className="px-4 py-2 font-bold text-slate-600 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteImport}
                className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20"
              >
                Start Database Import
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Ingestion Progress & Success Modal */}
      {importProgress && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 text-center">
            {importProgress.status === 'saving' ? (
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto animate-spin">
                  <RotateCcw className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-lg font-black text-slate-900">Ingesting Question Bank Data</h4>
                  <p className="text-xs text-slate-500">{importProgress.current_step}</p>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-brand-600 h-full transition-all duration-300 rounded-full"
                    style={{ width: `${Math.round((importProgress.processed / importProgress.total) * 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs font-bold text-slate-500">
                  <span>Batch {importProgress.current_batch} of {importProgress.total_batches}</span>
                  <span>{importProgress.processed} / {importProgress.total}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  {completedResult?.failed ? <AlertCircle className="w-8 h-8 text-amber-600" /> : <CheckCircle2 className="w-8 h-8" />}
                </div>
                <div className="space-y-1">
                  <h4 className="text-lg font-black text-slate-900">
                    {completedResult?.failed ? 'Import finished with problems' : 'Import complete'}
                  </h4>
                  <p className="text-xs text-slate-500">
                    {publishStatus === 'draft'
                      ? 'New questions are drafts. Publish them from the Review Queue, under the Drafts tab.'
                      : 'New questions are live for students.'}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5 font-semibold text-slate-700">
                  <div className="flex justify-between">
                    <span>Successfully Imported:</span>
                    <strong className="text-emerald-700 font-bold">{completedResult?.successful || 0}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>{isContainerTarget ? 'Already in Bank (linked):' : 'Skipped (Duplicates):'}</span>
                    <strong className="text-amber-700 font-bold">{completedResult?.skipped || 0}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Replaced In-Place:</span>
                    <strong className="text-brand-700 font-bold">{completedResult?.replaced || 0}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Failed / Errors:</span>
                    <strong className="text-rose-700 font-bold">{completedResult?.failed || 0}</strong>
                  </div>
                </div>

                {completedResult && completedResult.detailedErrors && completedResult.detailedErrors.length > 0 && (
                  <div className="text-left space-y-2 max-h-52 overflow-y-auto p-3 rounded-2xl bg-rose-50/70 border border-rose-200">
                    <div className="flex items-center space-x-1.5 text-xs font-bold text-rose-800">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>Failure Breakdown ({completedResult.detailedErrors.length} questions):</span>
                    </div>
                    <div className="space-y-2 text-[11px]">
                      {completedResult.detailedErrors.map((err, i) => (
                        <div key={i} className="bg-white p-2.5 rounded-xl border border-rose-100 shadow-2xs space-y-1">
                          <div className="flex items-center justify-between font-bold text-slate-800">
                            <span>Row #{err.row_number}</span>
                            {err.field && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-mono">
                                Field: {err.field}
                              </span>
                            )}
                          </div>
                          <p className="text-slate-600 truncate">{err.question_text}</p>
                          <p className="text-rose-600 font-semibold">
                            {err.error_message} {err.error_code ? `[DB Code: ${err.error_code}]` : ''}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const res = completedResult;
                    setImportProgress(null);
                    if (onSuccess && res) {
                      onSuccess({ count: res.successful, targetId: res.targetId });
                    }
                    onClose();
                  }}
                  className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
                >
                  Done & Return to Manager
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default UniversalQuestionImporter;
