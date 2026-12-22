'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  FileSpreadsheet,
  FileCode,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  X,
  ArrowRight,
  ArrowLeft,
  Check,
  Archive,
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
  normalizeRowObject,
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
import { UploadSetup, type PaperDetails } from './upload/UploadSetup';
import { supabase } from '@/lib/supabase/client';
import { loadExamTaxonomyNodes, type ExamTaxonomyNodes } from '@/lib/pyq/taxonomyResolver';
import { resolveMarkingScheme } from '@/lib/pyq/marking';
import { matchTaxonomy } from '@/lib/questions/matchTaxonomy';
import { summarizeCodes } from '@/lib/questions/questionCode';
import { readPdfQuestions, suggestTopics } from '@/lib/questions/aiClient';
import { postFileForm } from '@/lib/uploads/postFileForm';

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
  /** A PYQ paper that is already there. */
  targetPaper?: { id: string; title: string; year: number | null; shift: string | null };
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
  targetPaper,
  defaultExamId,
  defaultSubjectId,
  defaultTopicId,
  contextExam,
  contextSection,
  contextTopic,
  isModal = true,
}) => {
  // Wizard Navigation
  const [currentStep, setCurrentStep] = useState<WizardStep>('upload');

  // Input & Raw text
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState<'csv' | 'json' | 'pdf'>('csv');
  const [detectedHeaders, setDetectedHeaders] = useState<string[]>([]);
  const [columnMapping, setColumnMapping] = useState<ColumnMappingConfig>({});
  const [sampleRawRows, setSampleRawRows] = useState<Record<string, string>[]>([]);

  // Destination
  const [targetType, setTargetType] = useState<ImportTarget>(defaultTarget);
  const [containerName, setContainerName] = useState('');
  const [paper, setPaper] = useState<PaperDetails>({ title: targetPaper?.title || '', year: targetPaper?.year ? String(targetPaper.year) : '', shift: targetPaper?.shift || '', tier: '' });

  // Exam, and the subject and topic when the whole upload belongs to one
  const [selectedExam, setSelectedExam] = useState<Exam | null>(
    contextExam || (defaultExamId ? exams.find((e) => e.id === defaultExamId) || null : null)
  );
  const [stageId, setStageId] = useState(contextSection?.stage_id || '');
  const [sectionId, setSectionId] = useState(contextSection?.id || '');
  const [topicId, setTopicId] = useState(contextTopic?.id || '');
  const [nodes, setNodes] = useState<ExamTaxonomyNodes | null>(null);
  const [sections, setSections] = useState<ExamSection[]>([]);

  // Reading a file: what is happening now, and what went wrong
  const [progress, setProgress] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Settings & Duplicate Strategy
  const [duplicateStrategy, setDuplicateStrategy] = useState<DuplicateStrategy>(defaultTarget === 'pyq' ? 'import_anyway' : 'skip');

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
    codes: string[];
    errors: string[];
    detailedErrors?: ImportErrorDetail[];
    targetId?: string;
  } | null>(null);

  const examId = selectedExam?.id;
  const latestExamId = useRef(examId);
  latestExamId.current = examId;

  const loadTaxonomy = useCallback(async () => {
    if (!examId) return;
    const [loaded, sectionRows] = await Promise.all([
      loadExamTaxonomyNodes(supabase, examId),
      supabase.from('exam_sections').select('*').eq('exam_id', examId).eq('is_active', true).order('display_order'),
    ]);
    // Another exam was chosen while this one was loading
    if (latestExamId.current !== examId) return;
    setNodes(loaded);
    setSections((sectionRows.data as ExamSection[]) || []);
  }, [examId]);

  useEffect(() => {
    setNodes(null);
    setSections([]);
    loadTaxonomy();
  }, [loadTaxonomy]);

  if (!isOpen) return null;

  const isContainerTarget = targetType === 'practice_set' || targetType === 'mock_test';
  // Exam names can carry the coming year ("NEET UG 2026"), which is not the year of the paper
  const suggestedPaperTitle =
    selectedExam && paper.year ? [selectedExam.name.replace(/\s*\b20\d\d\b/g, ''), paper.year, paper.shift.trim() && `(${paper.shift.trim()})`].filter(Boolean).join(' ') : '';
  const stageName = nodes?.stages.find((s) => s.id === stageId)?.name || '';

  const handleExamChange = (id: string) => {
    setSelectedExam(exams.find((e) => e.id === id) || null);
    setStageId('');
    setSectionId('');
    setTopicId('');
    setUploadError(null);
  };

  const handleTargetChange = (target: ImportTarget) => {
    setTargetType(target);
    // A paper keeps all its questions, also those the bank already has from another year
    setDuplicateStrategy(target === 'pyq' ? 'import_anyway' : 'skip');
  };

  /** What has to be filled in before questions can be added. */
  const getBlocker = (): string | null => {
    if (!selectedExam) return 'Choose the exam first.';
    if (!nodes) return 'Loading the subjects of this exam...';
    if (nodes.stages.length > 0 && !stageId && !sectionId) return 'Choose the stage first.';
    if (targetType === 'pyq' && !(Number(paper.year) > 1950 && Number(paper.year) <= new Date().getFullYear())) {
      return 'Enter the year of the paper first.';
    }
    if (isContainerTarget && !targetPracticeSetId && !targetMockTestId && !containerName.trim()) {
      return `Give the new ${targetType === 'mock_test' ? 'mock test' : 'practice set'} a name first.`;
    }
    return null;
  };

  const aiScope = () => ({ examId: selectedExam!.id, stageId, sectionId });

  const readPdf = async (file: File) => {
    const found = await readPdfQuestions(file, aiScope(), setProgress);
    if (found.length === 0) throw new Error('No multiple-choice questions were found in this PDF.');
    const defaults = getActiveTaxonomyDefaults();
    const rows = found.map((q, i): ImportQuestionRow => ({
      ...normalizeRowObject({ ...q, question_number: q.question_number ?? i + 1 }, i + 1, defaults),
      has_figure: q.has_figure,
      ai_topic: Boolean(q.exam_topic_id),
      ai_difficulty: Boolean(q.difficulty),
    }));
    await runValidation(rows);
  };

  const readZip = async (file: File) => {
    setProgress('Reading the ZIP and saving its images...');
    const form = new FormData();
    form.append('file', file);
    form.append('action', 'validate-zip');
    form.append('exam_slug', selectedExam!.slug);
    const res = await postFileForm('/api/admin/questions/import', form, 'question-zip');
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.rawText) throw new Error(data.error || 'The ZIP could not be read.');
    setFileType(data.fileType === 'json' ? 'json' : 'csv');
    setRawText(data.rawText);
    await initiateParse(data.rawText, data.fileType === 'json');
  };

  const handleFile = async (file: File) => {
    const extension = file.name.toLowerCase().split('.').pop();
    setFileName(file.name);
    setUploadError(null);
    setAiNotice(null);
    resetBankDuplicateCache();
    try {
      if (extension === 'pdf') {
        setFileType('pdf');
        await readPdf(file);
      } else if (extension === 'zip') {
        await readZip(file);
      } else if (extension === 'json' || extension === 'csv') {
        const content = await file.text();
        setFileType(extension);
        setRawText(content);
        await initiateParse(content, extension === 'json');
      } else {
        throw new Error('Use a PDF, JSON, CSV or ZIP file.');
      }
    } catch (err: any) {
      setUploadError(err.message || 'The file could not be read.');
    } finally {
      setProgress(null);
    }
  };

  const computeTaxonomyDefaults = (
    exam: Exam | null,
    section: { id: string; name: string; slug: string } | null,
    topic: { id: string; name: string; slug: string } | null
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
    };
  };

  const getActiveTaxonomyDefaults = () => {
    const scheme = resolveMarkingScheme({ examSlug: selectedExam?.slug, tier: stageName, shift: paper.shift, title: paper.title });
    return {
      ...computeTaxonomyDefaults(
        selectedExam,
        nodes?.sections.find((s) => s.id === sectionId) || contextSection || null,
        nodes?.topics.find((t) => t.id === topicId) || contextTopic || null
      ),
      ...(scheme && { marks: scheme.marks, negative_marks: scheme.negative }),
    };
  };

  /** Puts each question under the chosen exam and finds its subject and topic by name. */
  const placeRows = (rows: ImportQuestionRow[]): ImportQuestionRow[] => {
    if (!selectedExam || !nodes) return rows;
    const key = (s?: string | null) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const names = [selectedExam.name, selectedExam.slug, selectedExam.short_code].map(key).filter(Boolean);
    return rows.map((row) => {
      const named = key(row.exam_slug);
      const isOther = named && !names.some((n) => n.includes(named) || named.includes(n));
      const { sectionId: section_id, topicId: exam_topic_id } = matchTaxonomy(row, nodes, { stageId, sectionId, topicId });
      return {
        ...row,
        exam_id: row.exam_id && isContainerTarget ? row.exam_id : selectedExam.id,
        section_id,
        exam_topic_id,
        warnings: isOther
          ? [...row.warnings, `The file says this question is for "${row.exam_slug}". It will be saved under ${selectedExam.name}.`]
          : row.warnings,
      };
    });
  };

  /** Asks AI for whatever the file did not say. The upload goes on without it when AI is not available. */
  const suggestMissing = async (rows: ImportQuestionRow[]): Promise<ImportQuestionRow[]> => {
    const incomplete = rows.filter((r) => r.question_text && (!r.section_id || !r.exam_topic_id || !r.difficulty));
    if (!nodes || incomplete.length === 0) return rows;
    try {
      const found = await suggestTopics(
        incomplete.map((r) => ({
          n: r.row_number,
          text: r.question_text,
          options: [r.option_a, r.option_b, r.option_c, r.option_d],
        })),
        aiScope(),
        setProgress
      );
      return rows.map((row) => {
        const s = found.get(row.row_number);
        if (!s) return row;
        // Never overrules the file: a topic only counts inside the subject the file named
        const fitsSubject = Boolean(s.section_id) && (!row.section_id || row.section_id === s.section_id);
        const takesTopic = !row.exam_topic_id && fitsSubject;
        return {
          ...row,
          section_id: takesTopic ? s.section_id : row.section_id,
          exam_topic_id: takesTopic ? s.exam_topic_id : row.exam_topic_id,
          ai_topic: takesTopic && Boolean(s.exam_topic_id),
          difficulty: row.difficulty || s.difficulty,
          ai_difficulty: !row.difficulty && Boolean(s.difficulty),
        };
      });
    } catch (err: any) {
      setAiNotice(`AI could not suggest topics and difficulty: ${err.message} You can set them yourself below.`);
      return rows;
    }
  };

  /** From parsed file to review table. */
  const checkParsedRows = async (parsed: ImportQuestionRow[]) => {
    setAiNotice(null);
    setProgress('Checking the questions...');
    try {
      return await runValidation(await suggestMissing(placeRows(parsed)));
    } finally {
      setProgress(null);
    }
  };

  // Initial Parse & Column Detection
  const initiateParse = async (content: string, isJson: boolean) => {
    try {
      setUploadError(null);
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
        await checkParsedRows(rows);
      }
    } catch (err: any) {
      setUploadError(err.message);
    }
  };

  const askTaxonomy = Boolean(nodes?.sections.length);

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
      const validated = await validateImportRows(rows, { subjects, topics, exams }, defaults, { askTaxonomy });
      setParsedRows(validated.rows);
      setValidationSummary(validated);
      setSelectedIndices(defaultSelection(validated.rows, duplicateStrategy));
      setHasUncheckedEdits(false);
      setCurrentStep('preview');
      return true;
    } catch (err: any) {
      setUploadError(err.message);
      setCurrentStep('upload');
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
      { checkBank, askTaxonomy }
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
    updated[index] = {
      ...updated[index],
      [field]: value,
      // A topic belongs to one subject
      ...(field === 'section_id' && { exam_topic_id: null }),
      ...((field === 'section_id' || field === 'exam_topic_id') && { ai_topic: false }),
      ...(field === 'difficulty' && { ai_difficulty: false }),
    };
    setParsedRows(updated);
    if (field === 'question_text' || field.startsWith('option_')) setHasUncheckedEdits(true);
    revalidateEdited(updated, selectedIndices, false);
  };

  const handleAddRow = () => {
    const row = normalizeRowObject({}, parsedRows.length + 1, getActiveTaxonomyDefaults());
    setActiveFilterTab('all');
    revalidateEdited([...parsedRows, ...placeRows([row])], selectedIndices, false);
  };

  /** Gives every question that has none the same subject or topic. */
  const fillEmpty = (field: 'section_id' | 'exam_topic_id', value: string) => {
    const topic = nodes?.topics.find((t) => t.id === value);
    const updated = parsedRows.map((row) => {
      if (row[field]) return row;
      if (field === 'exam_topic_id' && row.section_id !== topic?.section_id) return row;
      return { ...row, [field]: value };
    });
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
    const rowsToImport = parsedRows
      .filter((row, idx) => selectedIndices.has(idx) && row.is_valid)
      .map((row) => {
        // In a mock test, questions without a section of their own go under their subject
        const subject = nodes?.sections.find((s) => s.id === row.section_id)?.name;
        return subject && row.section_name === 'General Section' ? { ...row, section_name: subject } : row;
      });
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
      targetType === 'practice_set' ? targetPracticeSetId : targetType === 'mock_test' ? targetMockTestId : targetType === 'pyq' ? targetPaper?.id : undefined;
    const targetIsNew = !resolvedTargetId;
    let sentCount = 0;
    const detailedErrorList: ImportErrorDetail[] = [];
    const errorLogs: string[] = [];
    const codes: string[] = [];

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
              practice_set_title: containerName.trim(),
              mock_test_title: containerName.trim(),
              // Only a paper has these; other questions keep what their file says
              ...(targetType === 'pyq' && {
                pyq_paper_title: paper.title.trim() || suggestedPaperTitle,
                year: Number(paper.year),
                shift: paper.shift.trim(),
                tier: stageName,
              }),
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
        codes.push(...(data.codes || []));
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
      codes,
      errors: errorLogs,
      detailedErrors: detailedErrorList,
      targetId: resolvedTargetId,
    });
  };

  const filteredRows = parsedRows.filter((r) => {
    if (activeFilterTab === 'valid') return r.is_valid && !r.is_duplicate;
    if (activeFilterTab === 'errors') return !r.is_valid;
    if (activeFilterTab === 'topics') return askTaxonomy && !r.exam_topic_id;
    if (activeFilterTab === 'duplicates') return r.is_duplicate;
    return true;
  });

  const stageOf = (section: { stage_id: string | null }) => nodes?.stages.find((s) => s.id === section.stage_id)?.name;
  const subjectChoices = (nodes?.sections || [])
    .filter((s) => !stageId || !s.stage_id || s.stage_id === stageId)
    .map((s) => ({ id: s.id, label: !stageId && stageOf(s) ? `${s.name} (${stageOf(s)})` : s.name }));
  const topicChoices = (nodes?.topics || []).map((t) => {
    const parent = nodes?.topics.find((p) => p.id === t.parent_topic_id);
    return { id: t.id, section_id: t.section_id, label: parent ? `${parent.name} > ${t.name}` : t.name };
  });
  const topicMissingCount = askTaxonomy ? parsedRows.filter((r) => !r.exam_topic_id).length : 0;

  const duplicateOnlyRows = parsedRows.filter((r) => r.is_duplicate);

  return (
    <div className={isModal ? "fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" : "w-full max-w-6xl mx-auto py-6 px-3 sm:px-6 space-y-6"}>
      <div className={`bg-slate-100 rounded-3xl p-6 sm:p-8 w-full border border-slate-200 flex flex-col ${isModal ? 'max-w-6xl shadow-2xl space-y-6 my-8 max-h-[92vh]' : 'shadow-md space-y-6'}`}>
        
        {/* Wizard Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4 shrink-0">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Upload questions</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {currentStep === 'upload'
                ? targetPracticeSetId || targetMockTestId
                  ? `Into ${targetPracticeSetTitle || targetMockTestTitle || 'this test'}`
                  : 'Previous year papers and new questions, for every exam.'
                : currentStep === 'mapping'
                  ? 'Check that the columns of your file are understood.'
                  : 'Check the questions. Anything marked red still needs you.'}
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
          
          {/* --- STEP 1: EXAM, KIND AND FILE --- */}
          {currentStep === 'upload' && (
            <UploadSetup
              exams={exams}
              examId={selectedExam?.id || ''}
              onExamChange={handleExamChange}
              examLocked={Boolean(contextExam || targetPracticeSetId || targetMockTestId || targetPaper)}
              stages={nodes?.stages || []}
              sections={sections}
              topics={nodes?.topics || []}
              loadingSubjects={Boolean(selectedExam) && !nodes}
              stageId={stageId}
              onStageChange={(id) => {
                setStageId(id);
                setSectionId('');
                setTopicId('');
              }}
              sectionId={sectionId}
              onSectionChange={(id) => {
                setSectionId(id);
                setTopicId('');
              }}
              topicId={topicId}
              onTopicChange={setTopicId}
              onPrefixSaved={loadTaxonomy}
              target={targetType}
              onTargetChange={handleTargetChange}
              existingTargetTitle={
                targetPracticeSetId ? targetPracticeSetTitle || 'practice set' : targetMockTestId ? targetMockTestTitle || 'mock test' : targetPaper?.title
              }
              containerName={containerName}
              onContainerNameChange={setContainerName}
              paper={{ ...paper, title: paper.title || suggestedPaperTitle }}
              onPaperChange={(next) => setPaper({ ...next, title: next.title === suggestedPaperTitle ? '' : next.title })}
              blocker={getBlocker()}
              progress={progress}
              error={uploadError}
              onFile={handleFile}
              onPaste={(text) => {
                const isJson = /^\s*[[{]/.test(text);
                setFileName('Pasted text');
                setFileType(isJson ? 'json' : 'csv');
                setRawText(text);
                initiateParse(text, isJson);
              }}
              onType={() => {
                setFileType('json');
                resetBankDuplicateCache();
                runValidation([normalizeRowObject({}, 1, getActiveTaxonomyDefaults())]);
              }}
            />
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
                    checkParsedRows(rows);
                  }}
                  disabled={Boolean(progress)}
                  className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-1.5"
                >
                  <span>{progress || 'Continue'}</span>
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
                  <div className="text-base font-black text-slate-900">
                    {selectedExam?.name}
                    {targetType === 'pyq' ? ` · ${paper.title || suggestedPaperTitle}` : ''}
                  </div>
                  {fileName && <div className="text-slate-500">{fileName}</div>}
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

              {aiNotice && (
                <p role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">{aiNotice}</p>
              )}

              {/* Validation Summary Ribbon */}
              <ImportValidationPanel
                summary={validationSummary}
                activeFilterTab={activeFilterTab}
                onChangeFilterTab={setActiveFilterTab}
                topicMissingCount={topicMissingCount}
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

              {askTaxonomy && topicMissingCount > 0 && (
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm">
                  <span className="font-semibold text-slate-700">Set all empty ones to:</span>
                  {parsedRows.some((r) => !r.section_id) ? (
                    <select value="" onChange={(e) => fillEmpty('section_id', e.target.value)} aria-label="Subject for all questions without one" className="rounded-lg border border-slate-300 bg-white px-3 py-2">
                      <option value="">Subject...</option>
                      {subjectChoices.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                    </select>
                  ) : (
                    <select value="" onChange={(e) => fillEmpty('exam_topic_id', e.target.value)} aria-label="Topic for all questions without one" className="max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                      <option value="">Topic...</option>
                      {subjectChoices.filter((s) => parsedRows.some((r) => r.section_id === s.id && !r.exam_topic_id)).map((s) => (
                        <optgroup key={s.id} label={s.label}>
                          {topicChoices.filter((t) => t.section_id === s.id).map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                        </optgroup>
                      ))}
                    </select>
                  )}
                </div>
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
                subjectChoices={subjectChoices}
                topicChoices={topicChoices}
              />
              <button type="button" onClick={handleAddRow} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50">
                Add a question
              </button>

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
                    onClick={() => setCurrentStep(fileType === 'csv' ? 'mapping' : 'upload')}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-bold text-xs flex items-center space-x-1.5 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{fileType === 'csv' ? 'Back to columns' : 'Back'}</span>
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
                {isContainerTarget && <div>Name: {containerName || targetPracticeSetTitle || targetMockTestTitle}</div>}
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

                {completedResult && completedResult.codes.length > 0 && (
                  <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4 text-left text-sm">
                    <p className="font-bold text-slate-900">Question numbers: {summarizeCodes(completedResult.codes)}</p>
                    {publishStatus === 'draft' && (
                      <p className="mt-1 text-slate-600">
                        If you move a draft to another subject, it gets a new number. After publishing, the number never changes.
                      </p>
                    )}
                  </div>
                )}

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
