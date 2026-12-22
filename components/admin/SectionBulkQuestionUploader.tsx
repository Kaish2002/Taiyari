'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Upload, 
  FileSpreadsheet, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle, 
  Trash2, 
  X, 
  Sparkles, 
  RotateCcw, 
  Eye, 
  Check, 
  HelpCircle,
  FileCode,
  Copy,
  Layers,
  ChevronDown,
  ChevronUp,
  Edit3
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Question, Subject, Topic, Exam } from '@/lib/types';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { 
  ImportQuestionRow, 
  BulkValidationResult, 
  parseRawInputWithMapping, 
  validateImportRows, 
  resetBankDuplicateCache,
  buildOptionsDbPayload,
  detectColumnMappings, 
  ColumnMappingConfig 
} from '@/lib/utils/bulkImporter';
import { getNextQuestionOrder, linkQuestions } from '@/lib/questions/questionContainers';
import { attachAnswers, QUESTION_BROWSER_COLUMNS } from '@/lib/admin/browserColumns';

// Typed as '*' so the (untyped) Supabase client returns rows as any.
const QUESTION_WITH_RELATIONS_SELECT = `${QUESTION_BROWSER_COLUMNS}, options:question_options(*), subject:subjects(*), topic:topics(*), exam:exams(*)` as '*';
// Typed as '*' so the (untyped) Supabase client returns rows as any.
const QUESTION_WITH_TAXONOMY_SELECT = `${QUESTION_BROWSER_COLUMNS}, subject:subjects(*), topic:topics(*), exam:exams(*)` as '*';

interface SectionBulkQuestionUploaderProps {
  isOpen: boolean;
  onClose: () => void;
  sectionName: string;
  mockTestId?: string;
  examId?: string;
  defaultSubjectId?: string;
  defaultSectionId?: string;
  defaultExamTopicId?: string;
  defaultMarks?: number;
  defaultNegativeMarks?: number;
  subjects: Subject[];
  topics: Topic[];
  exams: Exam[];
  onImportComplete: (importedQuestions: Question[], sectionName: string) => void;
}

const SECTION_CSV_TEMPLATE = `question,option_a,option_b,option_c,option_d,correct_option,explanation,difficulty,subject,topic,marks,negative_marks
"In a code language, if CAT = 24 and DOG = 26, what is ELEPHANT?","87","92","78","84","B","Positional letter sum with length offset = 92.","medium","General Intelligence","Coding-Decoding",2.0,0.5
"Find the odd one out: 64, 125, 216, 343, 512, 729, 1000, 1024","1024","729","512","64","A","All numbers except 1024 are perfect cubes of integers 4 through 10.","hard","General Intelligence","Number Series",2.0,0.5
"If A is the brother of B, how is A related to B's son?","Father","Uncle","Grandfather","Brother","B","A is the brother of B, making him uncle to B's son.","easy","General Intelligence","Blood Relations",2.0,0.5
"Select the related word: Clock : Time :: Thermometer : ?","Heat","Temperature","Energy","Radiation","B","A clock measures time; a thermometer measures temperature.","easy","General Intelligence","Analogy",2.0,0.5
"Which number comes next: 2, 6, 12, 20, 30, ?","40","42","44","46","B","Pattern is 1*2, 2*3, 3*4, 4*5, 5*6, 6*7 = 42.","medium","General Intelligence","Series",2.0,0.5`;

export const SectionBulkQuestionUploader: React.FC<SectionBulkQuestionUploaderProps> = ({
  isOpen,
  onClose,
  sectionName,
  mockTestId,
  examId,
  defaultSubjectId,
  defaultSectionId,
  defaultExamTopicId,
  defaultMarks = 2.0,
  defaultNegativeMarks = 0.5,
  subjects,
  topics,
  exams,
  onImportComplete,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Tabs & Modes
  const [activeTab, setActiveTab] = useState<'upload' | 'paste'>('upload');
  const [showFormatExample, setShowFormatExample] = useState(false);

  // Raw Content
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState<'csv' | 'json'>('csv');

  // Parsed & Validated Rows
  const [parsedRows, setParsedRows] = useState<ImportQuestionRow[]>([]);
  const [validationSummary, setValidationSummary] = useState<BulkValidationResult | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [activeFilterTab, setActiveFilterTab] = useState<'all' | 'valid' | 'errors' | 'duplicates'>('all');

  // Duplicate Strategy
  const [duplicateStrategy, setDuplicateStrategy] = useState<'reuse' | 'replace' | 'import_anyway'>('reuse');

  // Importing State
  const [isImporting, setIsImporting] = useState(false);
  const [importProgressText, setImportProgressText] = useState('');
  const [importPercent, setImportPercent] = useState(0);

  // Math Preview Modal
  const [previewFormula, setPreviewFormula] = useState<string | null>(null);

  // Missing Topics Resolution List
  const missingTopicNames = useMemo(() => {
    return Array.from(
      new Set(
        parsedRows
          .filter((r) => r.topic_slug && !r.topic_id && !r.exam_topic_id)
          .map((r) => r.topic_slug?.trim())
          .filter(Boolean) as string[]
      )
    );
  }, [parsedRows]);

  useEffect(() => {
    if (isOpen) {
      // Reset state on open
      setRawText('');
      setFileName('');
      setParsedRows([]);
      setValidationSummary(null);
      setActiveFilterTab('all');
      setIsImporting(false);
      setImportPercent(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Download Exact CSV Template
  const handleDownloadTemplate = () => {
    const blob = new Blob([SECTION_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mock_section_${sectionName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Handle File Change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const isJson = file.name.endsWith('.json');
    setFileType(isJson ? 'json' : 'csv');

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setRawText(content);
      processAndValidate(content, isJson);
    };
    reader.readAsText(file);
  };

  // Parse and run Pre-flight Validation
  const processAndValidate = async (content: string, isJson: boolean) => {
    if (!content.trim()) return;
    setIsValidating(true);
    try {
      resetBankDuplicateCache();
      const { rows, headers } = parseRawInputWithMapping(content, isJson, undefined, {
        exam_id: examId,
        section_id: defaultSectionId,
        exam_topic_id: defaultExamTopicId,
        subject_id: defaultSubjectId,
        marks: defaultMarks,
        negative_marks: defaultNegativeMarks,
        section_name: sectionName,
      });

      const validated = await validateImportRows(rows, { subjects, topics, exams });
      setParsedRows(validated.rows);
      setValidationSummary(validated);
    } catch (err: any) {
      alert(`Parse Error: ${err.message}`);
    } finally {
      setIsValidating(false);
    }
  };

  // Missing Topics Resolution Handlers
  const handleCreateMissingTopic = async (topicName: string) => {
    try {
      const slug =
        topicName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now();
      let newTopicId: string | null = null;
      if (defaultSectionId) {
        const { data: newET } = await supabase
          .from('exam_topics')
          .insert({
            section_id: defaultSectionId,
            name: topicName,
            slug,
            is_active: true,
          })
          .select()
          .single();
        if (newET) newTopicId = newET.id;
      }
      const { data: newT } = await supabase
        .from('topics')
        .insert({
          name: topicName,
          slug,
          subject_id: defaultSubjectId || null,
        })
        .select()
        .single();
      if (!newTopicId && newT) newTopicId = newT.id;

      const updated = parsedRows.map((r) => {
        if (r.topic_slug?.trim().toLowerCase() === topicName.toLowerCase()) {
          const newErrors = r.errors.filter((e) => !e.toLowerCase().includes('topic'));
          return {
            ...r,
            exam_topic_id: newTopicId || r.exam_topic_id,
            topic_id: newT?.id || r.topic_id,
            errors: newErrors,
            is_valid: newErrors.length === 0,
          };
        }
        return r;
      });
      setParsedRows(updated);
    } catch (err: any) {
      alert(`Failed to create topic: ${err.message}`);
    }
  };

  const handleIgnoreMissingTopic = (topicName: string) => {
    const updated = parsedRows.map((r) => {
      if (r.topic_slug?.trim().toLowerCase() === topicName.toLowerCase()) {
        const newErrors = r.errors.filter((e) => !e.toLowerCase().includes('topic'));
        return {
          ...r,
          exam_topic_id: null,
          topic_id: null,
          errors: newErrors,
          is_valid: newErrors.length === 0,
        };
      }
      return r;
    });
    setParsedRows(updated);
  };

  // Edit inline row
  const handleRowChange = (index: number, field: keyof ImportQuestionRow, value: any) => {
    const updated = [...parsedRows];
    updated[index] = { ...updated[index], [field]: value };
    setParsedRows(updated);
    // Revalidate; the bank is looked up again just before importing
    validateImportRows(updated, { subjects, topics, exams }, undefined, { checkBank: false }).then((validated) => {
      setParsedRows(validated.rows);
      setValidationSummary(validated);
    });
  };

  // Delete row
  const handleDeleteRow = (index: number) => {
    const updated = parsedRows.filter((_, idx) => idx !== index).map((r, idx) => ({ ...r, row_number: idx + 1 }));
    validateImportRows(updated, { subjects, topics, exams }, undefined, { checkBank: false }).then((validated) => {
      setParsedRows(validated.rows);
      setValidationSummary(validated);
    });
  };

  // Execute Database Ingestion
  const handleExecuteImport = async () => {
    if (!parsedRows.some((r) => r.is_valid)) {
      alert('No valid questions to import.');
      return;
    }

    setIsImporting(true);
    setImportPercent(10);
    setImportProgressText('Checking the question bank for duplicates...');

    const finalizedQuestions: Question[] = [];
    try {
      const checked = await validateImportRows(parsedRows, { subjects, topics, exams });
      setParsedRows(checked.rows);
      setValidationSummary(checked);
      // A question repeated inside the file is only needed once.
      const validRows = checked.rows.filter(
        (r) => r.is_valid && (!r.is_duplicate || r.duplicate_existing_id || duplicateStrategy === 'import_anyway')
      );
      let nextOrder = mockTestId ? await getNextQuestionOrder(supabase, 'mock_test', mockTestId) : 0;
      const batchSize = 50;
      const totalBatches = Math.ceil(validRows.length / batchSize);

      for (let b = 0; b < totalBatches; b++) {
        const batch = validRows.slice(b * batchSize, (b + 1) * batchSize);
        setImportPercent(Math.round(((b + 1) / totalBatches) * 80));
        setImportProgressText(`Saving batch ${b + 1} of ${totalBatches} to Question Bank...`);

        for (const row of batch) {
          let questionRecord: any = null;

          // 1. Duplicate Handling
          if (row.is_duplicate && row.duplicate_existing_id && duplicateStrategy === 'reuse') {
            // Reuse existing question
            const { data: existingQ } = await supabase
              .from('questions')
              .select(QUESTION_WITH_RELATIONS_SELECT)
              .eq('id', row.duplicate_existing_id)
              .single();

            if (existingQ) {
              [questionRecord] = await attachAnswers([existingQ]);
            }
          } else if (row.is_duplicate && row.duplicate_existing_id && duplicateStrategy === 'replace') {
            // Update existing question. Options go first: the answer key refers to their order.
            const { error: oErr } = await supabase
              .from('question_options')
              .upsert(buildOptionsDbPayload(row.duplicate_existing_id, row), { onConflict: 'question_id,option_key' });
            if (oErr) throw oErr;
            const { data: updatedQ, error: uErr } = await supabase
              .from('questions')
              .update({
                question_text: row.question_text,
                ...(row.explanation ? { explanation: row.explanation } : {}),
                correct_option: row.correct_option,
                ...(row.difficulty ? { difficulty: row.difficulty } : {}),
                marks: row.marks ?? defaultMarks,
                negative_marks: row.negative_marks ?? defaultNegativeMarks,
                updated_at: new Date().toISOString(),
              })
              .eq('id', row.duplicate_existing_id)
              .select(QUESTION_WITH_RELATIONS_SELECT)
              .single();

            if (uErr) throw uErr;
            [questionRecord] = await attachAnswers([updatedQ]);
          }

          // 2. If not reused/replaced, Insert New Question into Question Bank
          if (!questionRecord) {
            const { data: newQ, error: qErr } = await supabase
              .from('questions')
              .insert({
                exam_id: row.exam_id || examId || null,
                section_id: row.section_id || defaultSectionId || null,
                exam_topic_id: row.exam_topic_id || defaultExamTopicId || null,
                subject_id: row.subject_id || defaultSubjectId || null,
                topic_id: row.topic_id || null,
                question_text: row.question_text,
                explanation: row.explanation || '',
                correct_option: row.correct_option,
                difficulty: row.difficulty || null,
                year: row.year ?? null,
                shift: row.shift || null,
                marks: row.marks ?? defaultMarks,
                negative_marks: row.negative_marks ?? defaultNegativeMarks,
                is_pyq: row.is_pyq || false,
                origin_type: 'mock',
                // Published together with the mock test
                status: 'draft',
                question_image: row.question_image || null,
                source: row.source || 'Mock Test Upload',
              })
              .select(QUESTION_WITH_TAXONOMY_SELECT)
              .single();

            if (qErr) throw qErr;

            // Insert options A, B, C, D (and E if present)
            const optionsToInsert = [
              { question_id: newQ.id, option_key: 'A', option_text: row.option_a },
              { question_id: newQ.id, option_key: 'B', option_text: row.option_b },
              { question_id: newQ.id, option_key: 'C', option_text: row.option_c },
              { question_id: newQ.id, option_key: 'D', option_text: row.option_d },
            ];
            if (row.option_e) {
              optionsToInsert.push({ question_id: newQ.id, option_key: 'E', option_text: row.option_e });
            }

            const { data: insertedOptions, error: optErr } = await supabase
              .from('question_options')
              .insert(optionsToInsert)
              .select();

            if (optErr) throw optErr;

            questionRecord = {
              ...newQ,
              correct_option: row.correct_option,
              explanation: row.explanation || '',
              options: insertedOptions || [],
            };
          }

          // 3. Link to Mock Test if mockTestId exists in DB
          if (mockTestId && questionRecord?.id) {
            nextOrder += await linkQuestions(
              supabase,
              'mock_test',
              mockTestId,
              [
                {
                  question_id: questionRecord.id,
                  section_name: sectionName,
                  marks: row.marks ?? defaultMarks,
                  negative_marks: row.negative_marks ?? defaultNegativeMarks,
                },
              ],
              nextOrder
            );
          }

          if (questionRecord) {
            finalizedQuestions.push(questionRecord);
          }
        }
      }

      setImportPercent(100);
      setImportProgressText(`Completed! Attached ${finalizedQuestions.length} questions to ${sectionName}.`);

      // Callback to parent component with full questions
      onImportComplete(finalizedQuestions, sectionName);

      setTimeout(() => {
        setIsImporting(false);
        onClose();
      }, 600);
    } catch (err: any) {
      // Keep what was already saved, so the editor matches the database.
      if (finalizedQuestions.length > 0) onImportComplete(finalizedQuestions, sectionName);
      alert(
        finalizedQuestions.length > 0
          ? `The upload stopped after ${finalizedQuestions.length} questions, which were added to ${sectionName}. ${err.message}`
          : `Import Failed: ${err.message}`
      );
      setIsImporting(false);
    }
  };

  const filteredRows = parsedRows.filter((r) => {
    if (activeFilterTab === 'valid') return r.is_valid && !r.is_duplicate;
    if (activeFilterTab === 'errors') return !r.is_valid;
    if (activeFilterTab === 'duplicates') return r.is_duplicate;
    return true;
  });

  const validCount = parsedRows.filter((r) => r.is_valid).length;
  const errorCount = parsedRows.filter((r) => !r.is_valid).length;
  const duplicateCount = parsedRows.filter((r) => r.is_duplicate).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-5xl w-full shadow-2xl space-y-5 my-8 max-h-[92vh] flex flex-col border border-slate-200">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4 shrink-0">
          <div>
            <div className="flex items-center space-x-2 text-xs font-black uppercase text-brand-600 mb-0.5">
              <span>Section Bulk Question Upload</span>
              <span>•</span>
              <span className="text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-md">
                Target Section: {sectionName}
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900">
              Bulk Upload Questions
            </h2>
            <p className="text-xs text-slate-500">
              Add questions directly into <strong className="text-slate-800">{sectionName}</strong>. All questions are saved to the database Question Bank and linked to this mock test section.
            </p>
          </div>

          {/* Download Template & Close */}
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-sm flex items-center space-x-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Download Template</span>
            </button>
            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Upload Mode Selector (Tabs) */}
        <div className="flex items-center space-x-2 border-b border-slate-100 pb-2 shrink-0 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center space-x-1.5 ${
              activeTab === 'upload'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Excel / CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('paste')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center space-x-1.5 ${
              activeTab === 'paste'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>Paste Questions</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto space-y-5 pr-1 min-h-[300px]">
          
          {/* TAB 1: UPLOAD EXCEL / CSV */}
          {activeTab === 'upload' && parsedRows.length === 0 && (
            <div className="space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="p-10 border-2 border-dashed border-slate-300 hover:border-brand-500 rounded-3xl bg-slate-50 hover:bg-brand-50/20 text-center cursor-pointer transition-all space-y-3"
              >
                <div className="w-12 h-12 rounded-2xl bg-white shadow-sm border border-slate-200 flex items-center justify-center mx-auto text-brand-600">
                  <Upload className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-800">
                    {fileName ? `Selected: ${fileName}` : 'Click or Drag CSV / Excel File Here'}
                  </p>
                  <p className="text-xs text-slate-400">
                    Upload 20, 50, 100 or more questions formatted with question, options A-D, answer key, and explanation.
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.json,.txt"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {/* Template Info Card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2 text-slate-600">
                <div className="font-extrabold text-slate-900 flex items-center space-x-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>Expected Columns in Spreadsheet:</span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                  {['question', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_option', 'explanation', 'difficulty', 'subject', 'topic', 'marks', 'negative_marks'].map((col) => (
                    <span key={col} className="px-2 py-0.5 bg-white border border-slate-200 rounded-md font-semibold text-slate-700">
                      {col}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PASTE QUESTIONS */}
          {activeTab === 'paste' && parsedRows.length === 0 && (
            <div className="space-y-4 text-xs">
              
              {/* Format Example Collapsible */}
              <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
                <button
                  type="button"
                  onClick={() => setShowFormatExample(!showFormatExample)}
                  className="w-full p-3 flex items-center justify-between font-bold text-slate-800 hover:bg-slate-100 transition-colors"
                >
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-brand-600" />
                    <span>View Format Example</span>
                  </div>
                  {showFormatExample ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>

                {showFormatExample && (
                  <div className="p-3.5 border-t border-slate-200 bg-white space-y-2">
                    <p className="text-[11px] text-slate-500">
                      Paste CSV text with column headers on the first line. Example:
                    </p>
                    <pre className="p-3 bg-slate-900 text-emerald-400 rounded-xl overflow-x-auto text-[11px] font-mono">
                      {SECTION_CSV_TEMPLATE}
                    </pre>
                    <button
                      type="button"
                      onClick={() => setRawText(SECTION_CSV_TEMPLATE)}
                      className="text-brand-600 font-bold hover:underline text-[11px]"
                    >
                      Load Sample into Textarea
                    </button>
                  </div>
                )}
              </div>

              {/* Textarea */}
              <div className="space-y-2">
                <label className="font-bold text-slate-700 block uppercase text-[11px]">
                  Paste Questions with Headers:
                </label>
                <textarea
                  rows={9}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="Paste CSV rows here..."
                  className="w-full p-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-xs focus:bg-white focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!rawText.trim() || isValidating}
                  onClick={() => processAndValidate(rawText, rawText.trim().startsWith('[') || rawText.trim().startsWith('{'))}
                  className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isValidating ? 'Validating...' : 'Parse & Validate Questions'}</span>
                </button>
              </div>
            </div>
          )}

          {/* --- VALIDATION SUMMARY & PREVIEW TABLE --- */}
          {parsedRows.length > 0 && (
            <div className="space-y-4 text-xs">
              
              {/* Validation Status Ribbon */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveFilterTab('all')}
                    className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                      activeFilterTab === 'all' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    All ({parsedRows.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveFilterTab('valid')}
                    className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                      activeFilterTab === 'valid' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    Valid ({validCount})
                  </button>
                  {errorCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveFilterTab('errors')}
                      className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                        activeFilterTab === 'errors' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-800 border border-rose-200'
                      }`}
                    >
                      Errors ({errorCount})
                    </button>
                  )}
                  {duplicateCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveFilterTab('duplicates')}
                      className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                        activeFilterTab === 'duplicates' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      Duplicates ({duplicateCount})
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setParsedRows([]);
                    setValidationSummary(null);
                    setRawText('');
                    setFileName('');
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 font-bold"
                >
                  Clear / Re-upload
                </button>
              </div>

              {/* Missing Topic Resolution Banner */}
              {missingTopicNames.length > 0 && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-2.5">
                  <div className="flex items-center space-x-2 text-amber-900 font-bold text-xs">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Unrecognized Topic(s) Detected in Questions:</span>
                  </div>
                  <p className="text-[11px] text-amber-800">
                    The following topic name(s) were specified in the upload but do not exist under this subject. You can create them or assign questions to the subject level:
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {missingTopicNames.map((topicName) => (
                      <div
                        key={topicName}
                        className="flex items-center space-x-2 bg-white px-3 py-1.5 rounded-xl border border-amber-300 shadow-xs text-xs font-semibold text-slate-800"
                      >
                        <span>&quot;{topicName}&quot;</span>
                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={() => handleCreateMissingTopic(topicName)}
                            className="px-2 py-0.5 rounded-md bg-brand-600 hover:bg-brand-700 text-white font-bold text-[10px]"
                          >
                            + Create Topic
                          </button>
                          <button
                            type="button"
                            onClick={() => handleIgnoreMissingTopic(topicName)}
                            className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px]"
                          >
                            Assign to Subject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Duplicate Strategy Option Banner */}
              {duplicateCount > 0 && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-2 text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="font-bold">
                      {duplicateCount} question(s) already exist in the Question Bank:
                    </span>
                  </div>
                  <select
                    value={duplicateStrategy}
                    onChange={(e) => setDuplicateStrategy(e.target.value as 'reuse' | 'replace' | 'import_anyway')}
                    className="p-1.5 rounded-xl border border-amber-300 bg-white font-bold text-amber-950 text-xs"
                  >
                    <option value="reuse">Reuse Existing Bank Question (Recommended)</option>
                    <option value="replace">Update Existing Record</option>
                    <option value="import_anyway">Import as Duplicate Copy</option>
                  </select>
                </div>
              )}

              {/* Preview Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <div className="max-h-72 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-100 text-slate-600 font-black uppercase text-[10px] sticky top-0 z-10 border-b border-slate-200">
                      <tr>
                        <th className="p-3 w-12 text-center">#</th>
                        <th className="p-3 w-24">Status</th>
                        <th className="p-3 min-w-[220px]">Question Statement</th>
                        <th className="p-3 w-28">Options</th>
                        <th className="p-3 w-20 text-center">Answer</th>
                        <th className="p-3 w-40">Explanation</th>
                        <th className="p-3 w-20 text-center">Marks</th>
                        <th className="p-3 w-12 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-800 bg-white">
                      {filteredRows.map((row, idx) => {
                        const originalIndex = parsedRows.indexOf(row);
                        return (
                          <tr key={originalIndex} className={!row.is_valid ? 'bg-rose-50/40' : row.is_duplicate ? 'bg-amber-50/40' : 'hover:bg-slate-50'}>
                            {/* Row Number */}
                            <td className="p-3 text-center font-mono font-bold text-slate-400">
                              #{row.row_number}
                            </td>

                            {/* Status */}
                            <td className="p-3">
                              {row.is_valid ? (
                                row.is_duplicate ? (
                                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold uppercase">
                                    Duplicate
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase">
                                    Valid
                                  </span>
                                )
                              ) : (
                                <div className="space-y-0.5">
                                  <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-extrabold uppercase block w-fit">
                                    Error
                                  </span>
                                  <div className="text-[10px] text-rose-600 font-semibold line-clamp-1" title={row.errors.join(', ')}>
                                    {row.errors[0]}
                                  </div>
                                </div>
                              )}
                            </td>

                            {/* Question Statement */}
                            <td className="p-3">
                              <div className="flex items-start space-x-1.5">
                                <input
                                  type="text"
                                  value={row.question_text}
                                  onChange={(e) => handleRowChange(originalIndex, 'question_text', e.target.value)}
                                  className="w-full p-1.5 rounded-lg border border-slate-200 bg-slate-50 font-medium focus:bg-white text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => setPreviewFormula(row.question_text)}
                                  className="p-1.5 text-slate-400 hover:text-brand-600 rounded-lg hover:bg-slate-100"
                                  title="KaTeX Math Preview"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>

                            {/* Options Preview */}
                            <td className="p-3 text-[11px] text-slate-600 space-y-0.5">
                              <div className="truncate max-w-[120px]"><strong>A:</strong> {row.option_a}</div>
                              <div className="truncate max-w-[120px]"><strong>B:</strong> {row.option_b}</div>
                              <div className="truncate max-w-[120px]"><strong>C:</strong> {row.option_c}</div>
                              <div className="truncate max-w-[120px]"><strong>D:</strong> {row.option_d}</div>
                            </td>

                            {/* Correct Key */}
                            <td className="p-3 text-center">
                              <select
                                value={row.correct_option}
                                onChange={(e) => handleRowChange(originalIndex, 'correct_option', e.target.value)}
                                className="p-1 rounded-lg border border-slate-200 font-black text-center text-xs bg-slate-50"
                              >
                                <option value="A">A</option>
                                <option value="B">B</option>
                                <option value="C">C</option>
                                <option value="D">D</option>
                                {row.option_e && <option value="E">E</option>}
                              </select>
                            </td>

                            {/* Explanation */}
                            <td className="p-3">
                              <input
                                type="text"
                                value={row.explanation}
                                onChange={(e) => handleRowChange(originalIndex, 'explanation', e.target.value)}
                                className="w-full p-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px]"
                              />
                            </td>

                            {/* Marks */}
                            <td className="p-3 text-center font-bold text-emerald-700">
                              +{row.marks} / -{row.negative_marks}
                            </td>

                            {/* Delete */}
                            <td className="p-3 text-center">
                              <button
                                type="button"
                                onClick={() => handleDeleteRow(originalIndex)}
                                className="p-1 text-slate-400 hover:text-rose-600 rounded"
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
              </div>
            </div>
          )}

        </div>

        {/* Footer & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-200 shrink-0">
          <div className="text-xs font-bold text-slate-600">
            {parsedRows.length > 0 ? (
              <span>
                <strong className="text-emerald-700">{validCount} Questions Ready to Import</strong> into <em>{sectionName}</em>
              </span>
            ) : (
              <span>Select or paste questions to start</span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-bold text-slate-600 text-xs"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={validCount === 0 || isImporting}
              onClick={handleExecuteImport}
              className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white font-black text-xs shadow-md shadow-brand-500/20 flex items-center space-x-2 transition-all"
            >
              <Check className="w-4 h-4" />
              <span>Import {validCount} Questions</span>
            </button>
          </div>
        </div>

      </div>

      {/* Progress Overlay */}
      {isImporting && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 text-center">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto animate-spin">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-black text-slate-900">Importing Questions into Section</h4>
              <p className="text-xs text-slate-500">{importProgressText}</p>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
              <div
                className="bg-brand-600 h-full transition-all duration-300 rounded-full"
                style={{ width: `${importPercent}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* KaTeX Live Render Modal */}
      {previewFormula && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h4 className="font-extrabold text-slate-900 text-xs uppercase">KaTeX Formula Render</h4>
              <button onClick={() => setPreviewFormula(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-900">
              <MathRenderer content={previewFormula} />
            </div>
            <button
              type="button"
              onClick={() => setPreviewFormula(null)}
              className="w-full py-2 bg-slate-900 text-white rounded-xl font-bold text-xs"
            >
              Close
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default SectionBulkQuestionUploader;
