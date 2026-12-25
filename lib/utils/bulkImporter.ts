import { hasSameOptions, normalizeQuestionText } from '../questions/questionText';
import { isPictureFileName } from '../questions/zipPictures';
import type { BankMatch } from '../questions/findBankDuplicates';
import { Subject, Topic, Exam, Question, ExamSection, ExamTopic, QuestionOriginType } from '../types';

export type ImportTarget = 'bank' | 'practice_set' | 'mock_test' | 'pyq';
export type DuplicateStrategy = 'skip' | 'replace' | 'import_anyway';

export interface ImportErrorDetail {
  row_number: number;
  question_text: string;
  error_message: string;
  error_code?: string;
  error_details?: string;
  field?: string;
}

export function isValidUuid(val?: string | null): boolean {
  if (!val || typeof val !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim());
}

export function extractFieldFromDbError(err: any): string | undefined {
  if (!err) return undefined;
  const msg = `${err.message || ''} ${err.details || ''} ${err.hint || ''}`.toLowerCase();
  if (msg.includes('questions_subject_id_fkey') || msg.includes('subject_id')) return 'subject_id';
  if (msg.includes('questions_topic_id_fkey') || msg.includes('topic_id')) return 'topic_id';
  if (msg.includes('questions_exam_id_fkey') || msg.includes('exam_id')) return 'exam_id';
  if (msg.includes('questions_section_id_fkey') || msg.includes('section_id')) return 'section_id';
  if (msg.includes('questions_exam_topic_id_fkey') || msg.includes('exam_topic_id')) return 'exam_topic_id';
  if (msg.includes('correct_option')) return 'correct_option';
  if (msg.includes('option_key')) return 'option_key';
  if (msg.includes('question_text')) return 'question_text';
  if (msg.includes('explanation')) return 'explanation';
  if (msg.includes('difficulty')) return 'difficulty';
  if (msg.includes('year')) return 'year';
  if (msg.includes('shift')) return 'shift';
  return undefined;
}

export interface ImportQuestionRow {
  id?: string;
  row_number: number;
  question_text: string;
  question_text_hi?: string | null;
  option_a: string;
  option_a_hi?: string | null;
  option_a_image?: string | null;
  option_b: string;
  option_b_hi?: string | null;
  option_b_image?: string | null;
  option_c: string;
  option_c_hi?: string | null;
  option_c_image?: string | null;
  option_d: string;
  option_d_hi?: string | null;
  option_d_image?: string | null;
  option_e?: string;
  option_e_hi?: string | null;
  option_e_image?: string | null;
  options?: Array<{
    option_key?: string;
    label?: string;
    key?: string;
    option_text?: string;
    text?: string;
    value?: string;
    option_text_hi?: string | null;
    text_hi?: string | null;
    option_image?: string | null;
    image?: string | null;
    is_correct?: boolean;
  }>;
  correct_option: 'A' | 'B' | 'C' | 'D' | 'E' | string;
  explanation: string;
  explanation_hi?: string | null;
  subject_slug?: string;
  topic_slug?: string;
  exam_slug?: string;
  subject_id?: string | null;
  topic_id?: string | null;
  exam_id?: string | null;
  section_id?: string | null;
  exam_topic_id?: string | null;
  section_name?: string;
  tier?: string | null;
  stage?: string | null;
  subtopic?: string | null;
  difficulty?: 'easy' | 'medium' | 'hard' | null;
  /** Null when the file does not give one: never guessed. */
  year: number | null;
  shift: string | null;
  marks: number;
  negative_marks: number;
  is_pyq: boolean;
  origin_type?: QuestionOriginType;
  question_image?: string | null;
  explanation_image?: string | null;
  source?: string | null;
  status: 'draft' | 'published';
  pyq_paper_id?: string | null;
  question_number?: number | null;
  /** Needs a picture that a PDF import cannot bring along. */
  has_figure?: boolean;
  /** Filled in by AI: shown as a suggestion until the admin changes it. */
  ai_topic?: boolean;
  ai_difficulty?: boolean;
  // Validation flags
  is_valid: boolean;
  is_duplicate: boolean;
  duplicate_existing_id?: string;
  duplicate_matched_text?: string;
  errors: string[];
  warnings: string[];
  raw_data?: Record<string, string>;
}

export interface BulkValidationResult {
  rows: ImportQuestionRow[];
  total_count: number;
  valid_count: number;
  warning_count: number;
  error_count: number;
  duplicate_count: number;
  hindi_available_count: number;
  hindi_missing_count: number;
  question_images_count: number;
  option_images_count: number;
  explanation_images_count: number;
  difficulty_counts: {
    easy: number;
    medium: number;
    hard: number;
    unrated: number;
  };
}

export interface BulkImportProgress {
  total: number;
  processed: number;
  successful: number;
  failed: number;
  skipped: number;
  replaced: number;
  current_batch: number;
  total_batches: number;
  current_step: string;
  status: 'idle' | 'uploading' | 'validating' | 'checking_duplicates' | 'saving' | 'completed' | 'error';
  error_message?: string;
}

export interface ColumnMappingConfig {
  [sourceHeader: string]: string; // Maps source CSV header to target system field key
}

export const CANONICAL_FIELDS = [
  { key: 'question', label: 'Question Statement *', required: true, aliases: ['question_text', 'question', 'statement', 'q', 'questionstatement', 'question_title', 'problem'] },
  { key: 'question_text_hi', label: 'Question Statement (Hindi)', required: false, aliases: ['question_text_hi', 'question_hi', 'statement_hi', 'hindi_question', 'q_hi'] },
  { key: 'option_a', label: 'Option A *', required: true, aliases: ['option_a', 'optiona', 'a', 'opta', 'opt_a', 'choice_a'] },
  { key: 'option_a_hi', label: 'Option A (Hindi)', required: false, aliases: ['option_a_hi', 'optiona_hi', 'a_hi', 'opta_hi', 'opt_a_hi', 'choice_a_hi'] },
  { key: 'option_b', label: 'Option B *', required: true, aliases: ['option_b', 'optionb', 'b', 'optb', 'opt_b', 'choice_b'] },
  { key: 'option_b_hi', label: 'Option B (Hindi)', required: false, aliases: ['option_b_hi', 'optionb_hi', 'b_hi', 'optb_hi', 'opt_b_hi', 'choice_b_hi'] },
  { key: 'option_c', label: 'Option C *', required: true, aliases: ['option_c', 'optionc', 'c', 'optc', 'opt_c', 'choice_c'] },
  { key: 'option_c_hi', label: 'Option C (Hindi)', required: false, aliases: ['option_c_hi', 'optionc_hi', 'c_hi', 'optc_hi', 'opt_c_hi', 'choice_c_hi'] },
  { key: 'option_d', label: 'Option D *', required: true, aliases: ['option_d', 'optiond', 'd', 'optd', 'opt_d', 'choice_d'] },
  { key: 'option_d_hi', label: 'Option D (Hindi)', required: false, aliases: ['option_d_hi', 'optiond_hi', 'd_hi', 'optd_hi', 'opt_d_hi', 'choice_d_hi'] },
  { key: 'option_e', label: 'Option E (Optional)', required: false, aliases: ['option_e', 'optione', 'e', 'opte', 'opt_e', 'choice_e'] },
  { key: 'option_e_hi', label: 'Option E (Hindi)', required: false, aliases: ['option_e_hi', 'optione_hi', 'e_hi', 'opte_hi', 'opt_e_hi', 'choice_e_hi'] },
  { key: 'correct_option', label: 'Correct Option (A/B/C/D) *', required: true, aliases: ['correct_option', 'correct_answer', 'correctoption', 'answer', 'correct', 'key', 'ans', 'right_answer'] },
  { key: 'solution', label: 'Solution / Explanation *', required: false, aliases: ['solution', 'explanation', 'exp', 'rationale', 'detailed_solution', 'answer_explanation', 'steps'] },
  { key: 'explanation_hi', label: 'Solution / Explanation (Hindi)', required: false, aliases: ['explanation_hi', 'solution_hi', 'sol_hi', 'hindi_solution', 'rationale_hi', 'exp_hi'] },
  { key: 'difficulty', label: 'Difficulty (easy/medium/hard)', required: false, aliases: ['difficulty', 'level', 'diff', 'difficulty_level'] },
  { key: 'subject', label: 'Subject / Category', required: false, aliases: ['subject', 'subject_slug', 'subject_name', 'sub', 'discipline'] },
  { key: 'topic', label: 'Topic / Chapter', required: false, aliases: ['topic', 'topic_slug', 'topic_name', 'chapter', 'unit'] },
  { key: 'exam', label: 'Target Exam', required: false, aliases: ['exam', 'exam_slug', 'exam_name', 'target_exam', 'test_name'] },
  { key: 'section', label: 'Section (For Mock Tests)', required: false, aliases: ['section', 'section_name', 'tier', 'part'] },
  { key: 'year', label: 'Year (PYQ)', required: false, aliases: ['year', 'pyq_year', 'exam_year'] },
  { key: 'shift', label: 'Shift / Session', required: false, aliases: ['shift', 'exam_shift', 'session', 'slot'] },
  { key: 'marks', label: 'Marks per Question', required: false, aliases: ['marks', 'mark', 'positive_marks', 'score'] },
  { key: 'negative_marks', label: 'Negative Marks', required: false, aliases: ['negative_marks', 'neg_marks', 'negative', 'penalty'] },
  { key: 'image_url', label: 'Question Image URL', required: false, aliases: ['image_url', 'question_image', 'image', 'diagram_url', 'q_image'] },
  { key: 'explanation_image', label: 'Explanation Image URL', required: false, aliases: ['explanation_image', 'solution_image', 'exp_image', 'explanation_image_path'] },
  { key: 'source', label: 'Source / Attribution', required: false, aliases: ['source', 'reference', 'book', 'author'] },
];

// Sample Templates
export const SAMPLE_CSV_TEMPLATE = `question_id,exam,subject,topic,question,option_a,option_b,option_c,option_d,correct_option,solution,difficulty,source,year,shift,image_url
1,NEET,Biology,Genetics,"Which of the following is known as the powerhouse of the cell?","Ribosome","Mitochondria","Nucleus","Golgi Apparatus","B","Mitochondria generate most of the chemical energy needed to power the cell's biochemical reactions (ATP).","easy","NCERT Exemplar",,,""
2,NEET,Biology,Genetics,"What phenotypic ratio is obtained in a Mendelian monohybrid cross in F2 generation?","3:1","1:2:1","9:3:3:1","1:1","A","The phenotypic ratio in the F2 generation of a monohybrid cross is 3 dominant : 1 recessive (3:1).","medium","NEET 2023 PYQ",2023,"Shift 2",""
3,NEET,Biology,Genetics,"Down syndrome is caused due to which chromosomal abnormality?","Trisomy 21","Monosomy 21","Trisomy 18","Klinefelter syndrome","A","Down syndrome is caused by the presence of an extra copy of chromosome 21 (Trisomy 21).","medium","NCERT Class 12",,,""
4,NEET,Biology,Genetics,"DNA replication occurs in which phase of the cell cycle?","G1 phase","S phase","G2 phase","M phase","B","DNA replication and synthesis of histones occur during the S (Synthesis) phase of the cell cycle.","easy","NEET 2024",2024,"Shift 1",""
5,NEET,Biology,Genetics,"Which nitrogenous base is present in RNA but absent in DNA?","Thymine","Uracil","Cytosine","Guanine","B","Uracil is present in RNA instead of Thymine. DNA contains Adenine, Guanine, Cytosine, and Thymine.","easy","NCERT",,,""`;

export const SAMPLE_MOCK_TEST_CSV_TEMPLATE = `section,question,option_a,option_b,option_c,option_d,correct_option,solution,subject,topic,difficulty
"General Intelligence & Reasoning","In a code language, if CAT = 24 and DOG = 26, what is ELEPHANT?","87","92","78","84","B","Positional letter sum with length offset = 92.","General Intelligence","Coding-Decoding","medium"
"General Intelligence & Reasoning","Find the odd one out: 64, 125, 216, 343, 512, 729, 1000, 1024","1024","729","512","64","A","All numbers except 1024 are perfect cubes of integers 4 through 10.","General Intelligence","Number Series","hard"
"General Awareness","Which Article of the Indian Constitution deals with the Right to Equality?","Article 14-18","Article 19-22","Article 23-24","Article 25-28","A","Articles 14 to 18 guarantee the Right to Equality.","General Awareness","Polity","easy"
"Quantitative Aptitude","If x + 1/x = 5, what is the value of x^2 + 1/x^2?","23","25","27","21","A","(x + 1/x)^2 = x^2 + 2 + 1/x^2 = 25 => x^2 + 1/x^2 = 23.","Quantitative Aptitude","Algebra","medium"
"English Comprehension","Select the synonym of 'BENEVOLENT':","Kind","Cruel","Selfish","Lazy","A","Benevolent means kind and well-meaning.","English","Vocabulary","easy"`;

import { buildStandaloneSampleJsonObject } from '../pyq/sampleSchema';

export const SAMPLE_JSON_TEMPLATE = JSON.stringify(buildStandaloneSampleJsonObject(), null, 2);

// Backward-compatible exports for existing references
export const SAMPLE_CSV_CONTENT = SAMPLE_CSV_TEMPLATE;
export const SAMPLE_JSON_CONTENT = SAMPLE_JSON_TEMPLATE;

// Download Templates
export function downloadTemplateFile(type: 'csv' | 'mock_csv' | 'json' | 'zip', filename?: string) {
  if (type === 'zip') {
    if (typeof window !== 'undefined') {
      const link = document.createElement('a');
      link.href = '/api/admin/pyq/sample-zip';
      link.download = filename || 'taiyarii-questions-sample.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    return;
  }

  let content = SAMPLE_CSV_TEMPLATE;
  let mimeType = 'text/csv;charset=utf-8;';
  let defaultName = 'taiyaribook_practice_questions_template.csv';

  if (type === 'mock_csv') {
    content = SAMPLE_MOCK_TEST_CSV_TEMPLATE;
    defaultName = 'taiyaribook_complete_mock_test_template.csv';
  } else if (type === 'json') {
    content = SAMPLE_JSON_TEMPLATE;
    mimeType = 'application/json;charset=utf-8;';
    defaultName = 'taiyaribook_questions_template.json';
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename || defaultName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Download Preflight Error Report CSV
export function downloadErrorReportCsv(rows: ImportQuestionRow[], filename = 'taiyaribook_import_errors.csv') {
  const errorRows = rows.filter((r) => !r.is_valid || r.is_duplicate);
  if (errorRows.length === 0) return;

  const header = ['Row Number', 'Status', 'Errors', 'Warnings', 'Question Statement', 'Option A', 'Option B', 'Option C', 'Option D', 'Correct Key', 'Solution'];
  const lines = [header.map((h) => `"${h}"`).join(',')];

  for (const r of errorRows) {
    const status = !r.is_valid ? 'INVALID' : r.is_duplicate ? 'DUPLICATE' : 'WARNING';
    const errText = r.errors.join(' | ');
    const warnText = r.warnings.join(' | ');
    const escape = (val: string) => `"${(val || '').replace(/"/g, '""')}"`;

    lines.push([
      r.row_number,
      status,
      escape(errText),
      escape(warnText),
      escape(r.question_text),
      escape(r.option_a),
      escape(r.option_b),
      escape(r.option_c),
      escape(r.option_d),
      r.correct_option,
      escape(r.explanation),
    ].join(','));
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// RFC 4180 CSV parser supporting multiline text and quotes
export function parseRawCSV(text: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++; // skip escaped quote
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentField.trim());
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++; // skip \n
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentField.trim());
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    rows.push(currentRow);
  }

  return rows.filter((r) => r.length > 0 && r.some((field) => field.trim() !== ''));
}

// Auto-detect column mappings from raw headers
export function detectColumnMappings(rawHeaders: string[]): ColumnMappingConfig {
  const mapping: ColumnMappingConfig = {};
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

  for (const rawHeader of rawHeaders) {
    const norm = normalize(rawHeader);
    let matchedKey: string | null = null;

    for (const field of CANONICAL_FIELDS) {
      if (field.aliases.some((a) => normalize(a) === norm)) {
        matchedKey = field.key;
        break;
      }
    }

    if (matchedKey) {
      mapping[rawHeader] = matchedKey;
    }
  }

  return mapping;
}

// Parse Raw Input (CSV or JSON) with custom or auto-detected column mappings
export function parseRawInputWithMapping(
  rawContent: string,
  isJson: boolean,
  columnMapping?: ColumnMappingConfig,
  defaults: {
    exam_id?: string;
    section_id?: string;
    exam_topic_id?: string;
    subject_id?: string;
    topic_id?: string;
    section_name?: string;
    year?: number;
    shift?: string;
    difficulty?: 'easy' | 'medium' | 'hard' | null;
    marks?: number;
    negative_marks?: number;
  } = {}
): { rows: ImportQuestionRow[]; headers: string[] } {
  if (!rawContent.trim()) return { rows: [], headers: [] };

  if (isJson) {
    try {
      const parsed = JSON.parse(rawContent);
      let list = Array.isArray(parsed)
        ? parsed
        : (parsed.questions || parsed.items || parsed.data || parsed.results || [parsed]);
      if (!Array.isArray(list)) list = [list];

      // Extract paper-level defaults if provided in structured format
      const paperMeta = (!Array.isArray(parsed) && parsed.paper && typeof parsed.paper === 'object') ? parsed.paper : {};
      const mergedDefaults = {
        ...defaults,
        year: paperMeta.year ? (parseInt(String(paperMeta.year), 10) || defaults.year) : defaults.year,
        shift: paperMeta.shift ? String(paperMeta.shift).trim() : defaults.shift,
      };

      const headers = list.length > 0 && typeof list[0] === 'object' && list[0] !== null ? Object.keys(list[0]) : [];
      const rows = list.map((item: any, idx: number) => {
        if (paperMeta.exam && !item.exam && !item.exam_slug) item.exam = paperMeta.exam;
        if ((paperMeta.stage || paperMeta.tier) && !item.stage && !item.tier) {
          item.stage = paperMeta.stage || paperMeta.tier;
          item.tier = paperMeta.tier || paperMeta.stage;
        }
        if (paperMeta.year && item.year === undefined) item.year = paperMeta.year;
        if (paperMeta.shift && !item.shift) item.shift = paperMeta.shift;
        return normalizeRowObject(item, idx + 1, mergedDefaults);
      });
      return { rows, headers };
    } catch (e: any) {
      throw new Error(`JSON Syntax Error: ${e.message}`);
    }
  }

  // Parse CSV
  const table = parseRawCSV(rawContent);
  if (table.length < 2) {
    throw new Error('CSV must contain a header row and at least one data row.');
  }

  const rawHeaders = table[0];
  const mapping = columnMapping || detectColumnMappings(rawHeaders);

  const rows: ImportQuestionRow[] = [];

  for (let i = 1; i < table.length; i++) {
    const rawRow = table[i];
    const rowObj: Record<string, any> = {};
    const rawDataMap: Record<string, string> = {};

    for (let c = 0; c < rawHeaders.length; c++) {
      const headerName = rawHeaders[c];
      const cellVal = rawRow[c] || '';
      rawDataMap[headerName] = cellVal;

      const targetField = mapping[headerName];
      if (targetField) {
        rowObj[targetField] = cellVal;
      }
    }

    const normalized = normalizeRowObject(rowObj, i, defaults);
    normalized.raw_data = rawDataMap;
    rows.push(normalized);
  }

  return { rows, headers: rawHeaders };
}

// Backward-compatible parseRawInput
export function parseRawInput(
  rawContent: string,
  isJson: boolean,
  defaults: {
    exam_id?: string;
    subject_id?: string;
    topic_id?: string;
    year?: number;
    shift?: string;
    difficulty?: 'easy' | 'medium' | 'hard' | null;
  } = {}
): ImportQuestionRow[] {
  const res = parseRawInputWithMapping(rawContent, isJson, undefined, defaults);
  return res.rows;
}

export function normalizeRowObject(
  item: any,
  rowNum: number,
  defaults: {
    exam_id?: string;
    section_id?: string;
    exam_topic_id?: string;
    subject_id?: string;
    topic_id?: string;
    section_name?: string;
    year?: number;
    shift?: string;
    difficulty?: 'easy' | 'medium' | 'hard' | null;
    marks?: number;
    negative_marks?: number;
  } = {}
): ImportQuestionRow {
  // Question statements (including Format A: question_text_en, question_en, etc.)
  const qText = (
    item.question ||
    item.question_text ||
    item.question_text_en ||
    item.question_en ||
    item.statement ||
    item.statement_en ||
    item.text ||
    item.text_en ||
    item.questionstatement ||
    item.problem ||
    ''
  ).toString().trim();
  const qTextHi = (
    item.question_text_hi ||
    item.question_hi ||
    item.statement_hi ||
    item.text_hi ||
    item.hindi_question ||
    item.q_hi ||
    ''
  ).toString().trim() || null;

  // Options: support structured array [{ label, text/text_en, text_hi, option_image }], object, or flat fields
  let optA = (item.option_a || item.optionA || item.option_a_en || item.optionA_en || item.a || '').toString().trim();
  let optAHi = (item.option_a_hi || item.optionA_hi || item.a_hi || '').toString().trim() || null;
  let optAImg: string | null = item.option_a_image || item.option_a_img || item.option_a_image_url || null;

  let optB = (item.option_b || item.optionB || item.option_b_en || item.optionB_en || item.b || '').toString().trim();
  let optBHi = (item.option_b_hi || item.optionB_hi || item.b_hi || '').toString().trim() || null;
  let optBImg: string | null = item.option_b_image || item.option_b_img || item.option_b_image_url || null;

  let optC = (item.option_c || item.optionC || item.option_c_en || item.optionC_en || item.c || '').toString().trim();
  let optCHi = (item.option_c_hi || item.optionC_hi || item.c_hi || '').toString().trim() || null;
  let optCImg: string | null = item.option_c_image || item.option_c_img || item.option_c_image_url || null;

  let optD = (item.option_d || item.optionD || item.option_d_en || item.optionD_en || item.d || '').toString().trim();
  let optDHi = (item.option_d_hi || item.optionD_hi || item.d_hi || '').toString().trim() || null;
  let optDImg: string | null = item.option_d_image || item.option_d_img || item.option_d_image_url || null;

  let optE = (item.option_e || item.optionE || item.option_e_en || item.optionE_en || item.e || '').toString().trim();
  let optEHi = (item.option_e_hi || item.optionE_hi || item.e_hi || '').toString().trim() || null;
  let optEImg: string | null = item.option_e_image || item.option_e_img || item.option_e_image_url || null;

  if (Array.isArray(item.options)) {
    for (let optIndex = 0; optIndex < item.options.length; optIndex++) {
      const opt = item.options[optIndex];
      if (opt === undefined || opt === null) continue;

      let lbl = '';
      let txt = '';
      let txtHi: string | null = null;
      let img: string | null = null;

      if (typeof opt === 'string') {
        lbl = String.fromCharCode(65 + optIndex);
        txt = opt.trim();
      } else if (typeof opt === 'object') {
        lbl = String(opt.label || opt.key || opt.option || opt.id || '').toUpperCase().trim();
        if (!lbl) {
          lbl = String.fromCharCode(65 + optIndex);
        }
        txt = String(opt.text || opt.option_text || opt.text_en || opt.option_text_en || opt.value || '').trim();
        txtHi = (opt.text_hi || opt.option_text_hi || '').toString().trim() || null;
        img = opt.option_image || opt.image || opt.option_image_url || null;
      }

      if (lbl === 'A' || lbl === '1') { optA = txt; if (txtHi) optAHi = txtHi; if (img) optAImg = img; }
      else if (lbl === 'B' || lbl === '2') { optB = txt; if (txtHi) optBHi = txtHi; if (img) optBImg = img; }
      else if (lbl === 'C' || lbl === '3') { optC = txt; if (txtHi) optCHi = txtHi; if (img) optCImg = img; }
      else if (lbl === 'D' || lbl === '4') { optD = txt; if (txtHi) optDHi = txtHi; if (img) optDImg = img; }
      else if (lbl === 'E' || lbl === '5') { optE = txt; if (txtHi) optEHi = txtHi; if (img) optEImg = img; }
    }
  } else if (item.options && typeof item.options === 'object') {
    const extractOpt = (v: any) => {
      if (typeof v === 'object' && v !== null) {
        return {
          text: String(v.text || v.text_en || v.option_text || v.value || '').trim(),
          textHi: (v.text_hi || v.option_text_hi || '').toString().trim() || null,
          img: v.image || v.option_image || v.option_image_url || null,
        };
      }
      return { text: String(v || '').trim(), textHi: null, img: null };
    };

    if (item.options.A !== undefined || item.options.a !== undefined) {
      const parsed = extractOpt(item.options.A ?? item.options.a);
      optA = parsed.text;
      if (parsed.textHi) optAHi = parsed.textHi;
      if (parsed.img) optAImg = parsed.img;
    }
    if (item.options.B !== undefined || item.options.b !== undefined) {
      const parsed = extractOpt(item.options.B ?? item.options.b);
      optB = parsed.text;
      if (parsed.textHi) optBHi = parsed.textHi;
      if (parsed.img) optBImg = parsed.img;
    }
    if (item.options.C !== undefined || item.options.c !== undefined) {
      const parsed = extractOpt(item.options.C ?? item.options.c);
      optC = parsed.text;
      if (parsed.textHi) optCHi = parsed.textHi;
      if (parsed.img) optCImg = parsed.img;
    }
    if (item.options.D !== undefined || item.options.d !== undefined) {
      const parsed = extractOpt(item.options.D ?? item.options.d);
      optD = parsed.text;
      if (parsed.textHi) optDHi = parsed.textHi;
      if (parsed.img) optDImg = parsed.img;
    }
    if (item.options.E !== undefined || item.options.e !== undefined) {
      const parsed = extractOpt(item.options.E ?? item.options.e);
      optE = parsed.text;
      if (parsed.textHi) optEHi = parsed.textHi;
      if (parsed.img) optEImg = parsed.img;
    }

    if (item.options_hi && typeof item.options_hi === 'object') {
      if (item.options_hi.A !== undefined) optAHi = String(item.options_hi.A).trim() || null;
      if (item.options_hi.B !== undefined) optBHi = String(item.options_hi.B).trim() || null;
      if (item.options_hi.C !== undefined) optCHi = String(item.options_hi.C).trim() || null;
      if (item.options_hi.D !== undefined) optDHi = String(item.options_hi.D).trim() || null;
      if (item.options_hi.E !== undefined) optEHi = String(item.options_hi.E).trim() || null;
    }
    if (item.option_images && typeof item.option_images === 'object') {
      if (item.option_images.A) optAImg = item.option_images.A;
      if (item.option_images.B) optBImg = item.option_images.B;
      if (item.option_images.C) optCImg = item.option_images.C;
      if (item.option_images.D) optDImg = item.option_images.D;
      if (item.option_images.E) optEImg = item.option_images.E;
    }
  }

  // Correct answer
  let correct = (item.correct_option ?? item.correct_answer ?? item.answer ?? item.key ?? '')
    .toString()
    .toUpperCase()
    .trim();

  // Normalize numeric or "Option X" / "(X)" formats
  if (['1', '2', '3', '4', '5'].includes(correct)) {
    correct = String.fromCharCode(64 + parseInt(correct, 10)); // '1'->'A', '2'->'B', etc.
  } else {
    const optMatch = correct.match(/^(?:OPTION\s+)?\(?([A-E])\)?$/i);
    if (optMatch) {
      correct = optMatch[1].toUpperCase();
    }
  }

  // Explanations (including Format A: explanation_en, explanation_hi)
  const explanation = (
    item.solution ||
    item.explanation ||
    item.explanation_en ||
    item.solution_en ||
    item.exp ||
    item.rationale ||
    item.detailed_solution ||
    ''
  ).toString().trim();
  const explanationHi = (
    item.explanation_hi ||
    item.solution_hi ||
    item.sol_hi ||
    item.hindi_solution ||
    item.rationale_hi ||
    item.exp_hi ||
    ''
  ).toString().trim() || null;

  // Difficulty: strictly optional (easy, medium, hard, or null for unrated)
  let difficulty: 'easy' | 'medium' | 'hard' | null = defaults.difficulty ?? null;
  const rawDiff = (item.difficulty || item.difficulty_level || item.level || '').toString().trim().toLowerCase();
  let invalidDifficultyWarning: string | null = null;
  if (rawDiff) {
    if (rawDiff === 'easy') difficulty = 'easy';
    else if (rawDiff === 'hard') difficulty = 'hard';
    else if (rawDiff === 'medium' || rawDiff === 'moderate') difficulty = 'medium';
    else {
      invalidDifficultyWarning = `Invalid difficulty "${rawDiff}"; treated as unrated.`;
      difficulty = null;
    }
  }

  // Year & Shift
  let year: number | null = defaults.year ?? null;
  if (item.year !== undefined && item.year !== null && item.year !== '') {
    const parsedYear = parseInt(String(item.year).trim(), 10);
    if (!isNaN(parsedYear) && parsedYear > 1950 && parsedYear < 2050) {
      year = parsedYear;
    }
  }

  const shift = (item.shift ? String(item.shift) : (defaults.shift || '')).trim() || null;
  // 0 is a real value here (many exams have no negative marking), so only blanks fall back.
  const toMarks = (value: any, fallback: number) => {
    const parsed = value === undefined || value === null || value === '' ? NaN : parseFloat(String(value));
    return Number.isNaN(parsed) ? fallback : parsed;
  };
  const marks = toMarks(item.marks, defaults.marks ?? 2.0);
  const negMarks = Math.abs(toMarks(item.negative_marks, defaults.negative_marks ?? 0.5));
  // Without an explicit flag, only a question that names both its year and shift is a PYQ.
  const isPyq = item.is_pyq !== undefined && item.is_pyq !== null && item.is_pyq !== ''
    ? ['true', '1', 'yes'].includes(String(item.is_pyq).trim().toLowerCase())
    : Boolean(isValidUuid(item.pyq_paper_id) || (year && shift));
  const sectionName = (item.section || item.section_name || defaults.section_name || 'General Section').trim();
  const stageName = (item.stage || item.tier || '').toString().trim() || null;
  const tierName = (item.tier || item.stage || '').toString().trim() || null;
  const subtopicName = (item.subtopic || item.sub_topic || item.subtopic_name || '').toString().trim() || null;

  // Taxonomy slugs and UUIDs
  const subjectSlug = (item.subject || item.subject_slug || item.subject_name || (!isValidUuid(item.subject_id) ? item.subject_id : undefined) || '').trim() || undefined;
  const topicSlug = (item.topic || item.topic_slug || item.topic_name || item.chapter || (!isValidUuid(item.topic_id) ? item.topic_id : undefined) || '').trim() || undefined;
  const examSlug = (item.exam || item.exam_slug || (!isValidUuid(item.exam_id) ? item.exam_id : undefined) || '').trim() || undefined;

  const subjectId = isValidUuid(item.subject_id) ? item.subject_id : null;
  const topicId = isValidUuid(item.topic_id) ? item.topic_id : null;
  const examId = isValidUuid(item.exam_id) ? item.exam_id : null;
  const sectionId = isValidUuid(item.section_id) ? item.section_id : null;
  const examTopicId = isValidUuid(item.exam_topic_id) ? item.exam_topic_id : null;

  // PYQ Reconciliation
  const qNum = item.question_number !== undefined && item.question_number !== null && !isNaN(parseInt(String(item.question_number), 10))
    ? parseInt(String(item.question_number), 10)
    : (rowNum || null);
  const pyqPaperId = isValidUuid(item.pyq_paper_id) ? item.pyq_paper_id : null;

  const warnings: string[] = [];
  if (invalidDifficultyWarning) {
    warnings.push(invalidDifficultyWarning);
  }

  return {
    row_number: rowNum,
    question_text: qText,
    question_text_hi: qTextHi,
    option_a: optA,
    option_a_hi: optAHi,
    option_a_image: optAImg || null,
    option_b: optB,
    option_b_hi: optBHi,
    option_b_image: optBImg || null,
    option_c: optC,
    option_c_hi: optCHi,
    option_c_image: optCImg || null,
    option_d: optD,
    option_d_hi: optDHi,
    option_d_image: optDImg || null,
    option_e: optE || undefined,
    option_e_hi: optEHi || undefined,
    option_e_image: optEImg || null,
    correct_option: correct,
    explanation,
    explanation_hi: explanationHi,
    subject_slug: subjectSlug,
    topic_slug: topicSlug,
    exam_slug: examSlug,
    subject_id: subjectId,
    topic_id: topicId,
    exam_id: examId,
    section_id: sectionId,
    exam_topic_id: examTopicId,
    section_name: sectionName,
    tier: tierName,
    stage: stageName,
    subtopic: subtopicName,
    difficulty,
    year,
    shift,
    marks,
    negative_marks: negMarks,
    is_pyq: isPyq,
    question_image: item.image_url || item.question_image || null,
    explanation_image: item.explanation_image || item.explanation_image_path || item.solution_image || null,
    source: item.source || null,
    status: 'published',
    pyq_paper_id: pyqPaperId,
    question_number: qNum,
    is_valid: true,
    is_duplicate: false,
    errors: [],
    warnings,
  };
}

const rowOptions = (r: ImportQuestionRow) => [r.option_a, r.option_b, r.option_c, r.option_d, r.option_e];

// Bank lookups already made for the current upload, keyed by normalized statement.
const bankMatchCache = new Map<string, BankMatch[]>();

/** Forget earlier bank lookups. Call when a new file is read and after an import. */
export function resetBankDuplicateCache() {
  bankMatchCache.clear();
}

async function loadBankMatches(texts: string[]) {
  const missing = texts.filter((t) => t && !bankMatchCache.has(t));
  for (let i = 0; i < missing.length; i += 500) {
    const batch = missing.slice(i, i + 500);
    const res = await fetch('/api/admin/questions/duplicates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: batch }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Could not check the question bank for duplicates.');
    }
    batch.forEach((t) => bankMatchCache.set(t, data.matches?.[t] || []));
  }
}

// Perform preflight verification, duplicate checks, and taxonomy resolution
export async function validateImportRows(
  rows: ImportQuestionRow[],
  taxonomy: {
    subjects: Subject[];
    topics: Topic[];
    exams: Exam[];
    exam_sections?: ExamSection[];
    exam_topics?: ExamTopic[];
  },
  contextDefaults?: {
    exam_id?: string;
    section_id?: string;
    exam_topic_id?: string;
    subject_id?: string;
    topic_id?: string;
  },
  /** Pass false while a row is being typed in: only statements already looked up are compared. */
  { checkBank = true, askTaxonomy = false }: { checkBank?: boolean; /** The exam has subjects: every question needs one. */ askTaxonomy?: boolean } = {}
): Promise<BulkValidationResult> {
  const seenTexts = new Map<string, ImportQuestionRow[]>(); // Normalized text -> distinct rows so far
  const seenQNumbers = new Map<number, number>(); // question_number -> first row number
  const norm = (s?: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  // 1. Initial field and answer key validation
  for (const row of rows) {
    row.errors = [];
    // Rows are validated again after every edit: keep only what parsing reported.
    row.warnings = (row.warnings || []).filter((w) => /^(Invalid difficulty|The file says)/.test(w));
    row.is_duplicate = false;
    row.duplicate_existing_id = undefined;
    row.duplicate_matched_text = undefined;

    // Sanitize any non-UUID values in ID fields
    if (row.subject_id && !isValidUuid(row.subject_id)) {
      if (!row.subject_slug) row.subject_slug = row.subject_id;
      row.subject_id = null;
    }
    if (row.exam_id && !isValidUuid(row.exam_id)) {
      if (!row.exam_slug) row.exam_slug = row.exam_id;
      row.exam_id = null;
    }
    if (row.topic_id && !isValidUuid(row.topic_id)) {
      if (!row.topic_slug) row.topic_slug = row.topic_id;
      row.topic_id = null;
    }
    if (row.section_id && !isValidUuid(row.section_id)) {
      row.section_id = null;
    }
    if (row.exam_topic_id && !isValidUuid(row.exam_topic_id)) {
      row.exam_topic_id = null;
    }

    // Required question text
    if (!row.question_text) {
      row.errors.push('Question statement is missing.');
    }

    // Required Options A, B, C, D: each as text or as a picture
    if (!row.option_a && !row.option_a_image) row.errors.push('Option A is missing.');
    if (!row.option_b && !row.option_b_image) row.errors.push('Option B is missing.');
    if (!row.option_c && !row.option_c_image) row.errors.push('Option C is missing.');
    if (!row.option_d && !row.option_d_image) row.errors.push('Option D is missing.');

    // Correct Answer Key Validation
    const validKeys = row.option_e || row.option_e_image ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
    if (!row.correct_option) {
      row.errors.push('The correct answer is missing.');
    } else if (!validKeys.includes(row.correct_option)) {
      row.errors.push(`Invalid answer key '${row.correct_option}'. Must be one of [${validKeys.join(', ')}].`);
    } else {
      const key = row.correct_option.toLowerCase() as 'a' | 'b' | 'c' | 'd' | 'e';

      if (!row[`option_${key}`] && !row[`option_${key}_image`]) {
        row.errors.push(`Correct Option '${row.correct_option}' points to an empty option text.`);
      }
    }

    // Explanation check
    const trimmedExp = (row.explanation || '').trim();
    const trimmedExpHi = (row.explanation_hi || '').trim();
    if (!trimmedExp && !trimmedExpHi) {
      row.warnings.push('Explanation is empty; students will see that the solution is coming soon.');
      row.explanation = '';
    } else if (!trimmedExp && trimmedExpHi) {
      row.explanation = trimmedExpHi;
      row.explanation_hi = trimmedExpHi;
    } else {
      row.explanation = trimmedExp;
      row.explanation_hi = trimmedExpHi || null;
    }

    // Intra-file duplicate check
    if (row.question_text) {
      const normalized = normalizeQuestionText(row.question_text);
      const earlierRows = seenTexts.get(normalized) || [];
      const twin = earlierRows.find((other) => hasSameOptions(rowOptions(other), rowOptions(row)));
      if (twin) {
        row.is_duplicate = true;
        row.warnings.push(`Duplicate question in upload (matches Row #${twin.row_number}).`);
      } else {
        seenTexts.set(normalized, [...earlierRows, row]);
      }
    }

    if (row.question_number !== undefined && row.question_number !== null) {
      if (seenQNumbers.has(row.question_number)) {
        row.warnings.push(`Duplicate question number #${row.question_number} in upload (matches Row #${seenQNumbers.get(row.question_number)}).`);
      } else {
        seenQNumbers.set(row.question_number, row.row_number);
      }
    }

    // 1. Resolve Exam
    if (!row.exam_id && row.exam_slug) {
      const target = norm(row.exam_slug);
      const e =
        taxonomy.exams.find((ex) => norm(ex.slug) === target || norm(ex.name) === target || norm(ex.short_code) === target) ||
        taxonomy.exams.find((ex) => norm(ex.name).includes(target) || target.includes(norm(ex.name)));
      if (e) row.exam_id = e.id;
    }
    if (!row.exam_id && contextDefaults?.exam_id) {
      row.exam_id = contextDefaults.exam_id;
    }

    // 2. Resolve Subject
    if (!row.subject_id && row.subject_slug) {
      const target = norm(row.subject_slug);
      const s =
        taxonomy.subjects.find((sub) => norm(sub.slug) === target || norm(sub.name) === target) ||
        taxonomy.subjects.find((sub) => norm(sub.name).includes(target) || target.includes(norm(sub.name)));
      if (s) row.subject_id = s.id;
    }
    if (!row.subject_id && contextDefaults?.subject_id) {
      row.subject_id = contextDefaults.subject_id;
    }

    // 3. Resolve Topic
    if (!row.topic_id && row.topic_slug) {
      const target = norm(row.topic_slug);
      const candidateTopics = row.subject_id
        ? taxonomy.topics.filter((t) => t.subject_id === row.subject_id)
        : taxonomy.topics;

      const t =
        // 1. Exact match in subject's topics
        candidateTopics.find((top) => norm(top.slug) === target || norm(top.name) === target) ||
        // 2. Exact match in all topics
        taxonomy.topics.find((top) => norm(top.slug) === target || norm(top.name) === target) ||
        // 3. Substring match in subject's topics
        candidateTopics.find((top) => norm(top.name).includes(target) || target.includes(norm(top.name))) ||
        // 4. Word overlap in subject's topics
        candidateTopics.find((top) => top.name.toLowerCase().split(/\W+/).filter((w) => w.length > 3).some((w) => row.topic_slug!.toLowerCase().includes(w))) ||
        // 5. Substring match in all topics
        taxonomy.topics.find((top) => norm(top.name).includes(target) || target.includes(norm(top.name)));

      if (t) row.topic_id = t.id;
    }
    if (!row.topic_id && contextDefaults?.topic_id) {
      row.topic_id = contextDefaults.topic_id;
    }

    // 4. Inherit / Resolve Section & Exam Topic
    if (!row.section_id && row.subject_slug && taxonomy.exam_sections) {
      const target = norm(row.subject_slug);
      const sec =
        taxonomy.exam_sections.find((s) => (!row.exam_id || s.exam_id === row.exam_id) && (norm(s.slug) === target || norm(s.name) === target)) ||
        taxonomy.exam_sections.find((s) => (!row.exam_id || s.exam_id === row.exam_id) && (norm(s.name).includes(target) || target.includes(norm(s.name))));
      if (sec) row.section_id = sec.id;
    }
    if (!row.section_id && contextDefaults?.section_id) {
      row.section_id = contextDefaults.section_id;
    }

    if (!row.exam_topic_id && row.topic_slug && taxonomy.exam_topics) {
      const target = norm(row.topic_slug);
      const candidateExamTopics = row.section_id
        ? taxonomy.exam_topics.filter((t) => t.section_id === row.section_id)
        : taxonomy.exam_topics;

      const et =
        // 1. Exact match in section's exam topics
        candidateExamTopics.find((t) => norm(t.slug) === target || norm(t.name) === target) ||
        // 2. Exact match in all exam topics
        taxonomy.exam_topics.find((t) => norm(t.slug) === target || norm(t.name) === target) ||
        // 3. Substring match in section's exam topics
        candidateExamTopics.find((t) => norm(t.name).includes(target) || target.includes(norm(t.name))) ||
        // 4. Word overlap in section's exam topics
        candidateExamTopics.find((t) => t.name.toLowerCase().split(/\W+/).filter((w) => w.length > 3).some((w) => row.topic_slug!.toLowerCase().includes(w))) ||
        // 5. Substring match in all exam topics
        taxonomy.exam_topics.find((t) => norm(t.name).includes(target) || target.includes(norm(t.name)));

      if (et) row.exam_topic_id = et.id;
    }
    if (!row.exam_topic_id && contextDefaults?.exam_topic_id) {
      row.exam_topic_id = contextDefaults.exam_topic_id;
    }

    if (askTaxonomy && !row.section_id) row.errors.push('Choose the subject.');
    if (askTaxonomy && row.section_id && !row.exam_topic_id) row.warnings.push('Topic is not set.');
    if (row.has_figure && !row.question_image) {
      row.warnings.push('Has a diagram: add the picture in the question editor before publishing.');
    }

    const pictures = [
      row.question_image, row.explanation_image,
      row.option_a_image, row.option_b_image, row.option_c_image, row.option_d_image, row.option_e_image,
    ].filter(isPictureFileName);
    if (pictures.length > 0) {
      row.errors.push(`Picture not uploaded: ${pictures.join(', ')}. Upload the questions as a ZIP with the pictures inside.`);
    }

    row.is_valid = row.errors.length === 0;
  }

  // 2. Bank duplicate check: every row, against the whole bank. A failed check stops the
  // upload instead of letting duplicates through unnoticed.
  if (checkBank) await loadBankMatches(Array.from(seenTexts.keys()));
  for (const row of rows) {
    const matches = bankMatchCache.get(normalizeQuestionText(row.question_text)) || [];
    if (matches.length === 0) continue;
    const sameQuestion = matches.filter((m) => m.options.length === 0 || hasSameOptions(m.options, rowOptions(row)));
    // Each exam keeps its own copy: sets, mocks and drills only use questions of their exam.
    const match =
      sameQuestion.find((m) => m.exam_id === (row.exam_id || null)) ||
      sameQuestion.find((m) => !m.exam_id || !row.exam_id);
    if (match) {
      row.is_duplicate = true;
      row.duplicate_existing_id = match.id;
      row.duplicate_matched_text = row.question_text;
      row.warnings.push('Duplicate found in live Question Bank database.');
    } else if (sameQuestion.length > 0) {
      row.warnings.push('Another exam already has this question; a separate copy will be made for this one.');
    } else {
      row.warnings.push('The bank has a question with the same statement but different options.');
    }
  }

  const validCount = rows.filter((r) => r.is_valid).length;
  const errorCount = rows.filter((r) => !r.is_valid).length;
  const duplicateCount = rows.filter((r) => r.is_duplicate).length;

  let hindiAvailableCount = 0;
  let hindiMissingCount = 0;
  let qImagesCount = 0;
  let optImagesCount = 0;
  let expImagesCount = 0;
  const diffCounts = { easy: 0, medium: 0, hard: 0, unrated: 0 };
  let warningCount = 0;

  for (const row of rows) {
    // Non-blocking Hindi check
    if (row.question_text_hi && row.question_text_hi.trim().length > 0) {
      hindiAvailableCount++;
    } else {
      hindiMissingCount++;
      row.warnings.push('Hindi translation is missing (optional, non-blocking).');
    }

    // Images check
    if (row.question_image) qImagesCount++;
    if (row.option_a_image) optImagesCount++;
    if (row.option_b_image) optImagesCount++;
    if (row.option_c_image) optImagesCount++;
    if (row.option_d_image) optImagesCount++;
    if (row.option_e_image) optImagesCount++;
    if (row.explanation_image) expImagesCount++;

    // Difficulty check
    if (row.difficulty === 'easy') diffCounts.easy++;
    else if (row.difficulty === 'hard') diffCounts.hard++;
    else if (row.difficulty === 'medium') diffCounts.medium++;
    else {
      diffCounts.unrated++;
      row.warnings.push('Missing difficulty rating (unrated).');
    }

    if (row.warnings.length > 0) {
      warningCount++;
    }
  }

  return {
    rows,
    total_count: rows.length,
    valid_count: validCount,
    warning_count: warningCount,
    error_count: errorCount,
    duplicate_count: duplicateCount,
    hindi_available_count: hindiAvailableCount,
    hindi_missing_count: hindiMissingCount,
    question_images_count: qImagesCount,
    option_images_count: optImagesCount,
    explanation_images_count: expImagesCount,
    difficulty_counts: diffCounts,
  };
}

export function buildQuestionDbPayload(
  r: ImportQuestionRow,
  taxDefaults?: {
    exam_id?: string;
    section_id?: string;
    exam_topic_id?: string;
    subject_id?: string;
    topic_id?: string;
    origin_type?: 'manual' | 'pyq' | 'mock' | 'practice_set' | 'imported';
    status?: 'draft' | 'published';
    section_resolver?: (nameOrSlug?: string) => string | null;
  }
) {
  const examId = isValidUuid(r.exam_id) ? r.exam_id : (isValidUuid(taxDefaults?.exam_id) ? taxDefaults!.exam_id : null);
  
  let sectionId = isValidUuid(r.section_id) ? r.section_id : null;
  if (!sectionId && r.section_name && taxDefaults?.section_resolver) {
    sectionId = taxDefaults.section_resolver(r.section_name);
  }
  if (!sectionId && isValidUuid(taxDefaults?.section_id)) {
    sectionId = taxDefaults!.section_id!;
  }

  const examTopicId = isValidUuid(r.exam_topic_id) ? r.exam_topic_id : (isValidUuid(taxDefaults?.exam_topic_id) ? taxDefaults!.exam_topic_id : null);
  const subjectId = isValidUuid(r.subject_id) ? r.subject_id : (isValidUuid(taxDefaults?.subject_id) ? taxDefaults!.subject_id : null);
  const topicId = isValidUuid(r.topic_id) ? r.topic_id : (isValidUuid(taxDefaults?.topic_id) ? taxDefaults!.topic_id : null);

  const originType = r.origin_type || (r.is_pyq || r.pyq_paper_id ? 'pyq' : (taxDefaults?.origin_type || 'imported'));

  return {
    question_text: r.question_text,
    question_text_hi: r.question_text_hi || null,
    question_image: r.question_image || null,
    explanation: (r.explanation || '').trim() || (r.explanation_hi || '').trim(),
    explanation_hi: (r.explanation_hi || '').trim() || null,
    explanation_image_path: r.explanation_image || null,
    correct_option: r.correct_option,
    difficulty: r.difficulty ?? null,
    subject_id: subjectId,
    topic_id: topicId,
    exam_id: examId,
    section_id: sectionId,
    exam_topic_id: examTopicId,
    origin_type: originType,
    year: r.year ?? null,
    shift: r.shift || null,
    marks: r.marks ?? 2.0,
    negative_marks: r.negative_marks ?? 0.5,
    is_pyq: r.is_pyq === true || Boolean(r.pyq_paper_id),
    source: r.source || null,
    pyq_paper_id: r.pyq_paper_id || null,
    question_number: r.question_number || null,
    question_type: 'single_choice' as const,
    status: taxDefaults?.status || ('draft' as const),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

/**
 * Update for a question that already exists. Text fields the file leaves blank keep their
 * current value, and the question keeps its status, origin and place in its paper.
 */
export function buildQuestionUpdatePayload(
  r: ImportQuestionRow,
  taxDefaults?: Parameters<typeof buildQuestionDbPayload>[1]
): Record<string, unknown> {
  const { created_at, status, origin_type, question_number, pyq_paper_id, is_pyq, ...fields } =
    buildQuestionDbPayload(r, taxDefaults);
  return Object.fromEntries(
    Object.entries({ ...fields, is_pyq: is_pyq || null }).filter(([, v]) => v !== null && v !== '')
  );
}

export function buildOptionsDbPayload(qId: string, r: ImportQuestionRow) {
  if (Array.isArray(r.options) && r.options.length > 0) {
    return r.options.map((opt: any, idx: number) => {
      const defaultKey = String.fromCharCode(65 + idx); // 'A', 'B', 'C', 'D'
      const key = (opt.option_key || opt.label || opt.key || defaultKey).toUpperCase();
      const text = opt.option_text || opt.text || opt.value || '';
      const textHi = opt.option_text_hi || opt.text_hi || null;
      const img = opt.option_image || opt.image || null;
      return {
        question_id: qId,
        option_key: key,
        option_text: text,
        option_text_hi: textHi,
        option_image: img,
      };
    });
  }

  const opts = [
    { question_id: qId, option_key: 'A', option_text: r.option_a, option_text_hi: r.option_a_hi || null, option_image: r.option_a_image || null },
    { question_id: qId, option_key: 'B', option_text: r.option_b, option_text_hi: r.option_b_hi || null, option_image: r.option_b_image || null },
    { question_id: qId, option_key: 'C', option_text: r.option_c, option_text_hi: r.option_c_hi || null, option_image: r.option_c_image || null },
    { question_id: qId, option_key: 'D', option_text: r.option_d, option_text_hi: r.option_d_hi || null, option_image: r.option_d_image || null },
  ];
  if (r.option_e || r.option_e_image) {
    opts.push({ question_id: qId, option_key: 'E', option_text: r.option_e || '', option_text_hi: r.option_e_hi || null, option_image: r.option_e_image || null });
  }
  return opts;
}
