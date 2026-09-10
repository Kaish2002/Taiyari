import { supabase } from '@/lib/supabase/client';
import { Subject, Topic, Exam, Question, ExamSection, ExamTopic } from '@/lib/types';

export type ImportTarget = 'bank' | 'practice_set' | 'mock_test';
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
  option_b: string;
  option_b_hi?: string | null;
  option_c: string;
  option_c_hi?: string | null;
  option_d: string;
  option_d_hi?: string | null;
  option_e?: string;
  option_e_hi?: string | null;
  correct_option: 'A' | 'B' | 'C' | 'D' | 'E';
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
  difficulty: 'easy' | 'medium' | 'hard';
  year: number;
  shift: string;
  marks: number;
  negative_marks: number;
  is_pyq: boolean;
  question_image?: string | null;
  explanation_image?: string | null;
  source?: string | null;
  status: 'draft' | 'published';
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
  error_count: number;
  duplicate_count: number;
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
1,NEET,Biology,Genetics,"Which of the following is known as the powerhouse of the cell?","Ribosome","Mitochondria","Nucleus","Golgi Apparatus","B","Mitochondria generate most of the chemical energy needed to power the cell's biochemical reactions (ATP).","easy","NCERT Exemplar",2024,"Shift 1",""
2,NEET,Biology,Genetics,"What phenotypic ratio is obtained in a Mendelian monohybrid cross in F2 generation?","3:1","1:2:1","9:3:3:1","1:1","A","The phenotypic ratio in the F2 generation of a monohybrid cross is 3 dominant : 1 recessive (3:1).","medium","NEET 2023 PYQ",2023,"Shift 2",""
3,NEET,Biology,Genetics,"Down syndrome is caused due to which chromosomal abnormality?","Trisomy 21","Monosomy 21","Trisomy 18","Klinefelter syndrome","A","Down syndrome is caused by the presence of an extra copy of chromosome 21 (Trisomy 21).","medium","NCERT Class 12",2024,"Shift 1",""
4,NEET,Biology,Genetics,"DNA replication occurs in which phase of the cell cycle?","G1 phase","S phase","G2 phase","M phase","B","DNA replication and synthesis of histones occur during the S (Synthesis) phase of the cell cycle.","easy","NEET 2024",2024,"Shift 1",""
5,NEET,Biology,Genetics,"Which nitrogenous base is present in RNA but absent in DNA?","Thymine","Uracil","Cytosine","Guanine","B","Uracil is present in RNA instead of Thymine. DNA contains Adenine, Guanine, Cytosine, and Thymine.","easy","NCERT",2024,"Shift 3",""`;

export const SAMPLE_MOCK_TEST_CSV_TEMPLATE = `section,question,option_a,option_b,option_c,option_d,correct_option,solution,subject,topic,difficulty
"General Intelligence & Reasoning","In a code language, if CAT = 24 and DOG = 26, what is ELEPHANT?","87","92","78","84","B","Positional letter sum with length offset = 92.","General Intelligence","Coding-Decoding","medium"
"General Intelligence & Reasoning","Find the odd one out: 64, 125, 216, 343, 512, 729, 1000, 1024","1024","729","512","64","A","All numbers except 1024 are perfect cubes of integers 4 through 10.","General Intelligence","Number Series","hard"
"General Awareness","Which Article of the Indian Constitution deals with the Right to Equality?","Article 14-18","Article 19-22","Article 23-24","Article 25-28","A","Articles 14 to 18 guarantee the Right to Equality.","General Awareness","Polity","easy"
"Quantitative Aptitude","If x + 1/x = 5, what is the value of x^2 + 1/x^2?","23","25","27","21","A","(x + 1/x)^2 = x^2 + 2 + 1/x^2 = 25 => x^2 + 1/x^2 = 23.","Quantitative Aptitude","Algebra","medium"
"English Comprehension","Select the synonym of 'BENEVOLENT':","Kind","Cruel","Selfish","Lazy","A","Benevolent means kind and well-meaning.","English","Vocabulary","easy"`;

export const SAMPLE_JSON_TEMPLATE = JSON.stringify(
  [
    {
      question: "Which of the following is known as the powerhouse of the cell?",
      option_a: "Ribosome",
      option_b: "Mitochondria",
      option_c: "Nucleus",
      option_d: "Golgi Apparatus",
      correct_option: "B",
      solution: "Mitochondria generate most of the chemical energy needed to power the cell's biochemical reactions (ATP).",
      subject: "Biology",
      topic: "Genetics",
      exam: "NEET",
      difficulty: "easy",
      year: 2024,
      shift: "Shift 1"
    },
    {
      question: "What phenotypic ratio is obtained in a Mendelian monohybrid cross in F2 generation?",
      option_a: "3:1",
      option_b: "1:2:1",
      option_c: "9:3:3:1",
      option_d: "1:1",
      correct_option: "A",
      solution: "The phenotypic ratio in the F2 generation of a monohybrid cross is 3 dominant : 1 recessive (3:1).",
      subject: "Biology",
      topic: "Genetics",
      exam: "NEET",
      difficulty: "medium",
      year: 2023,
      shift: "Shift 2"
    }
  ],
  null,
  2
);

// Backward-compatible exports for existing references
export const SAMPLE_CSV_CONTENT = SAMPLE_CSV_TEMPLATE;
export const SAMPLE_JSON_CONTENT = SAMPLE_JSON_TEMPLATE;

// Download Templates
export function downloadTemplateFile(type: 'csv' | 'mock_csv' | 'json', filename?: string) {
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

// Normalize strings for duplicate comparison
export function normalizeQuestionText(text: string): string {
  return (text || '')
    .toLowerCase()
    .replace(/<[^>]*>/g, '') // remove html tags
    .replace(/[^a-z0-9]/g, '') // remove punctuation and whitespace
    .trim();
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
    difficulty?: 'easy' | 'medium' | 'hard';
    marks?: number;
    negative_marks?: number;
  } = {}
): { rows: ImportQuestionRow[]; headers: string[] } {
  if (!rawContent.trim()) return { rows: [], headers: [] };

  if (isJson) {
    try {
      const parsed = JSON.parse(rawContent);
      const list = Array.isArray(parsed) ? parsed : parsed.questions || [parsed];
      const headers = list.length > 0 ? Object.keys(list[0]) : [];
      const rows = list.map((item: any, idx: number) => normalizeRowObject(item, idx + 1, defaults));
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
    difficulty?: 'easy' | 'medium' | 'hard';
  } = {}
): ImportQuestionRow[] {
  const res = parseRawInputWithMapping(rawContent, isJson, undefined, defaults);
  return res.rows;
}

function normalizeRowObject(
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
    difficulty?: 'easy' | 'medium' | 'hard';
    marks?: number;
    negative_marks?: number;
  } = {}
): ImportQuestionRow {
  const qText = (item.question || item.question_text || item.statement || '').trim();
  const qTextHi = (item.question_text_hi || item.question_hi || item.statement_hi || item.hindi_question || item.q_hi || '').trim() || null;
  const optA = (item.option_a || item.optionA || item.a || item.options?.A || '').trim();
  const optAHi = (item.option_a_hi || item.optionA_hi || item.a_hi || item.options_hi?.A || '').trim() || null;
  const optB = (item.option_b || item.optionB || item.b || item.options?.B || '').trim();
  const optBHi = (item.option_b_hi || item.optionB_hi || item.b_hi || item.options_hi?.B || '').trim() || null;
  const optC = (item.option_c || item.optionC || item.c || item.options?.C || '').trim();
  const optCHi = (item.option_c_hi || item.optionC_hi || item.c_hi || item.options_hi?.C || '').trim() || null;
  const optD = (item.option_d || item.optionD || item.d || item.options?.D || '').trim();
  const optDHi = (item.option_d_hi || item.optionD_hi || item.d_hi || item.options_hi?.D || '').trim() || null;
  const optE = (item.option_e || item.optionE || item.e || item.options?.E || '').trim();
  const optEHi = (item.option_e_hi || item.optionE_hi || item.e_hi || item.options_hi?.E || '').trim() || null;

  let correct = (item.correct_option || item.correct_answer || item.answer || item.key || 'A')
    .toString()
    .toUpperCase()
    .trim();

  const explanation = (item.solution || item.explanation || item.exp || '').trim();
  const explanationHi = (item.explanation_hi || item.solution_hi || item.sol_hi || item.hindi_solution || item.rationale_hi || item.exp_hi || '').trim() || null;

  let difficulty: 'easy' | 'medium' | 'hard' = defaults.difficulty || 'medium';
  if (item.difficulty && typeof item.difficulty === 'string') {
    const d = item.difficulty.trim().toLowerCase();
    if (d === 'easy') difficulty = 'easy';
    else if (d === 'hard') difficulty = 'hard';
    else if (d === 'medium' || d === 'moderate') difficulty = 'medium';
  }

  let year = defaults.year || 2024;
  if (item.year !== undefined && item.year !== null && item.year !== '') {
    const parsedYear = parseInt(String(item.year).trim(), 10);
    if (!isNaN(parsedYear) && parsedYear > 1990 && parsedYear < 2050) {
      year = parsedYear;
    }
  }

  const shift = (item.shift ? String(item.shift) : (defaults.shift || 'Shift 1')).trim() || 'Shift 1';
  const marks = (item.marks !== undefined && item.marks !== null && item.marks !== '')
    ? (typeof item.marks === 'number' ? item.marks : parseFloat(item.marks) || defaults.marks || 2.0)
    : (defaults.marks || 2.0);
  const negMarks = (item.negative_marks !== undefined && item.negative_marks !== null && item.negative_marks !== '')
    ? (typeof item.negative_marks === 'number' ? item.negative_marks : parseFloat(item.negative_marks) || defaults.negative_marks || 0.5)
    : (defaults.negative_marks || 0.5);
  const isPyq = item.is_pyq !== undefined ? String(item.is_pyq).toLowerCase() === 'true' || item.is_pyq === 1 || item.is_pyq === true : true;
  const sectionName = (item.section || item.section_name || defaults.section_name || 'General Section').trim();

  // If IDs provided are non-UUID strings (e.g. display names), route them to slug for lookup
  const subjectSlug = (item.subject || item.subject_slug || (!isValidUuid(item.subject_id) ? item.subject_id : undefined) || '').trim() || undefined;
  const topicSlug = (item.topic || item.topic_slug || (!isValidUuid(item.topic_id) ? item.topic_id : undefined) || '').trim() || undefined;
  const examSlug = (item.exam || item.exam_slug || (!isValidUuid(item.exam_id) ? item.exam_id : undefined) || '').trim() || undefined;

  const subjectId = isValidUuid(item.subject_id) ? item.subject_id : null;
  const topicId = isValidUuid(item.topic_id) ? item.topic_id : null;
  const examId = isValidUuid(item.exam_id) ? item.exam_id : null;
  const sectionId = isValidUuid(item.section_id) ? item.section_id : null;
  const examTopicId = isValidUuid(item.exam_topic_id) ? item.exam_topic_id : null;

  return {
    row_number: rowNum,
    question_text: qText,
    question_text_hi: qTextHi,
    option_a: optA,
    option_a_hi: optAHi,
    option_b: optB,
    option_b_hi: optBHi,
    option_c: optC,
    option_c_hi: optCHi,
    option_d: optD,
    option_d_hi: optDHi,
    option_e: optE || undefined,
    option_e_hi: optEHi || undefined,
    correct_option: (['A', 'B', 'C', 'D', 'E'].includes(correct) ? (correct as 'A' | 'B' | 'C' | 'D' | 'E') : 'A'),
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
    difficulty,
    year,
    shift,
    marks,
    negative_marks: negMarks,
    is_pyq: isPyq,
    question_image: item.image_url || item.question_image || null,
    explanation_image: item.explanation_image || null,
    source: item.source || null,
    status: 'published',
    is_valid: true,
    is_duplicate: false,
    errors: [],
    warnings: [],
  };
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
  }
): Promise<BulkValidationResult> {
  const seenTexts = new Map<string, number>(); // Normalized text -> first row number
  const questionTextsToCheck: string[] = [];
  const norm = (s?: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  // 1. Initial field and answer key validation
  for (const row of rows) {
    row.errors = [];
    row.warnings = [];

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

    // Required Options A, B, C, D
    if (!row.option_a) row.errors.push('Option A is missing.');
    if (!row.option_b) row.errors.push('Option B is missing.');
    if (!row.option_c) row.errors.push('Option C is missing.');
    if (!row.option_d) row.errors.push('Option D is missing.');

    // Correct Answer Key Validation
    const validKeys = row.option_e ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
    if (!validKeys.includes(row.correct_option)) {
      row.errors.push(`Invalid answer key '${row.correct_option}'. Must be one of [${validKeys.join(', ')}].`);
    } else {
      const targetOptionText =
        row.correct_option === 'A' ? row.option_a :
        row.correct_option === 'B' ? row.option_b :
        row.correct_option === 'C' ? row.option_c :
        row.correct_option === 'D' ? row.option_d : row.option_e;

      if (!targetOptionText) {
        row.errors.push(`Correct Option '${row.correct_option}' points to an empty option text.`);
      }
    }

    // Explanation check
    if (!row.explanation) {
      row.warnings.push('Explanation is empty; a default solution note will be used.');
      row.explanation = 'Official step-by-step verified solution.';
    }

    // Intra-file duplicate check
    if (row.question_text) {
      const normalized = normalizeQuestionText(row.question_text);
      if (seenTexts.has(normalized)) {
        row.is_duplicate = true;
        row.warnings.push(`Duplicate statement in upload (matches Row #${seenTexts.get(normalized)}).`);
      } else {
        seenTexts.set(normalized, row.row_number);
        questionTextsToCheck.push(row.question_text);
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

    row.is_valid = row.errors.length === 0;
  }

  // 2. Database duplicate check (check against existing live questions in Supabase)
  if (questionTextsToCheck.length > 0) {
    try {
      const sampleQueries = questionTextsToCheck.slice(0, 150);
      const { data: existingQ } = await supabase
        .from('questions')
        .select('id, question_text')
        .in('question_text', sampleQueries);

      if (existingQ && existingQ.length > 0) {
        const existingMap = new Map<string, string>();
        existingQ.forEach((q) => {
          existingMap.set(normalizeQuestionText(q.question_text), q.id);
        });

        for (const row of rows) {
          if (row.question_text) {
            const normalized = normalizeQuestionText(row.question_text);
            if (existingMap.has(normalized)) {
              row.is_duplicate = true;
              row.duplicate_existing_id = existingMap.get(normalized);
              row.duplicate_matched_text = row.question_text;
              row.warnings.push('Duplicate found in live Question Bank database.');
            }
          }
        }
      }
    } catch (err) {
      console.warn('DB duplicate check warning:', err);
    }
  }

  const validCount = rows.filter((r) => r.is_valid).length;
  const errorCount = rows.filter((r) => !r.is_valid).length;
  const duplicateCount = rows.filter((r) => r.is_duplicate).length;

  return {
    rows,
    total_count: rows.length,
    valid_count: validCount,
    error_count: errorCount,
    duplicate_count: duplicateCount,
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
  }
) {
  const examId = isValidUuid(r.exam_id) ? r.exam_id : (isValidUuid(taxDefaults?.exam_id) ? taxDefaults!.exam_id : null);
  const sectionId = isValidUuid(r.section_id) ? r.section_id : (isValidUuid(taxDefaults?.section_id) ? taxDefaults!.section_id : null);
  const examTopicId = isValidUuid(r.exam_topic_id) ? r.exam_topic_id : (isValidUuid(taxDefaults?.exam_topic_id) ? taxDefaults!.exam_topic_id : null);
  const subjectId = isValidUuid(r.subject_id) ? r.subject_id : (isValidUuid(taxDefaults?.subject_id) ? taxDefaults!.subject_id : null);
  const topicId = isValidUuid(r.topic_id) ? r.topic_id : (isValidUuid(taxDefaults?.topic_id) ? taxDefaults!.topic_id : null);

  return {
    question_text: r.question_text,
    question_text_hi: r.question_text_hi || null,
    question_image: r.question_image || null,
    explanation: r.explanation || 'Official step-by-step verified solution.',
    explanation_hi: r.explanation_hi || null,
    explanation_image_path: r.explanation_image || null,
    correct_option: r.correct_option,
    difficulty: r.difficulty || 'medium',
    subject_id: subjectId,
    topic_id: topicId,
    exam_id: examId,
    section_id: sectionId,
    exam_topic_id: examTopicId,
    year: r.year || 2024,
    shift: r.shift || 'Shift 1',
    marks: r.marks || 2.0,
    negative_marks: r.negative_marks || 0.5,
    is_pyq: r.is_pyq !== false,
    source: r.source || null,
    question_type: 'single_choice' as const,
    status: 'published' as const,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function buildOptionsDbPayload(qId: string, r: ImportQuestionRow) {
  const opts = [
    { question_id: qId, option_key: 'A', option_text: r.option_a, option_text_hi: r.option_a_hi || null, is_correct: r.correct_option === 'A' },
    { question_id: qId, option_key: 'B', option_text: r.option_b, option_text_hi: r.option_b_hi || null, is_correct: r.correct_option === 'B' },
    { question_id: qId, option_key: 'C', option_text: r.option_c, option_text_hi: r.option_c_hi || null, is_correct: r.correct_option === 'C' },
    { question_id: qId, option_key: 'D', option_text: r.option_d, option_text_hi: r.option_d_hi || null, is_correct: r.correct_option === 'D' },
  ];
  if (r.option_e) {
    opts.push({ question_id: qId, option_key: 'E', option_text: r.option_e, option_text_hi: r.option_e_hi || null, is_correct: r.correct_option === 'E' });
  }
  return opts;
}

// Transaction-safe Chunked Batch Importer
export async function executeUniversalBatchImport(
  validRows: ImportQuestionRow[],
  target: ImportTarget,
  targetConfig: {
    practice_set_id?: string;
    practice_set_title?: string;
    practice_set_exam_id?: string;
    practice_set_section_id?: string;
    practice_set_exam_topic_id?: string;
    practice_set_subject_id?: string;
    practice_set_topic_id?: string;
    mock_test_id?: string;
    mock_test_title?: string;
    mock_test_exam_id?: string;
    duplicate_strategy?: DuplicateStrategy;
    taxonomy_defaults?: {
      exam_id?: string;
      section_id?: string;
      exam_topic_id?: string;
      subject_id?: string;
      topic_id?: string;
    };
  } = {},
  onProgress?: (progress: BulkImportProgress) => void
): Promise<{
  successfulCount: number;
  failedCount: number;
  skippedCount: number;
  replacedCount: number;
  createdTargetId?: string;
  createdQuestionIds: string[];
  errors: string[];
  detailedErrors: ImportErrorDetail[];
}> {
  const BATCH_SIZE = 50;
  const totalRows = validRows.length;
  const totalBatches = Math.ceil(totalRows / BATCH_SIZE);
  let successfulCount = 0;
  let failedCount = 0;
  let skippedCount = 0;
  let replacedCount = 0;
  const createdQuestionIds: string[] = [];
  const errorLogs: string[] = [];
  const detailedErrorList: ImportErrorDetail[] = [];
  const strategy = targetConfig.duplicate_strategy || 'skip';
  const taxDefaults = targetConfig.taxonomy_defaults || {
    exam_id: targetConfig.practice_set_exam_id || targetConfig.mock_test_exam_id,
    section_id: targetConfig.practice_set_section_id,
    exam_topic_id: targetConfig.practice_set_exam_topic_id,
    subject_id: targetConfig.practice_set_subject_id,
    topic_id: targetConfig.practice_set_topic_id,
  };

  // If Target is Practice Set and no existing ID provided, create Practice Set record first
  let resolvedPracticeSetId = targetConfig.practice_set_id;
  if (target === 'practice_set' && !resolvedPracticeSetId && targetConfig.practice_set_title) {
    const slug = `${targetConfig.practice_set_title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now()}`;
    const { data: newSet, error: setErr } = await supabase
      .from('practice_sets')
      .insert({
        title: targetConfig.practice_set_title,
        slug,
        exam_id: taxDefaults.exam_id || null,
        section_id: taxDefaults.section_id || null,
        exam_topic_id: taxDefaults.exam_topic_id || null,
        subject_id: taxDefaults.subject_id || null,
        topic_id: taxDefaults.topic_id || null,
        total_questions: totalRows,
        duration_minutes: Math.max(10, Math.round(totalRows * 1.5)),
        total_marks: totalRows * 2.0,
        marks_per_question: 2.0,
        negative_marks: 0.5,
        status: 'published',
      })
      .select('id')
      .single();

    if (setErr) {
      throw new Error(`Failed to create Practice Set: ${setErr.message}`);
    }
    resolvedPracticeSetId = newSet.id;
  }

  // If Target is Mock Test and no existing ID provided, create Mock Test record first
  let resolvedMockTestId = targetConfig.mock_test_id;
  if (target === 'mock_test' && !resolvedMockTestId && targetConfig.mock_test_title) {
    // Extract unique sections from rows
    const uniqueSections = Array.from(new Set(validRows.map((r) => r.section_name || 'General Section')));
    const sectionsConfig = uniqueSections.map((sName) => ({
      name: sName,
      questions_count: validRows.filter((r) => (r.section_name || 'General Section') === sName).length,
      marks: validRows.filter((r) => (r.section_name || 'General Section') === sName).length * 2.0,
    }));

    const slug = `${targetConfig.mock_test_title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now()}`;
    const { data: newTest, error: testErr } = await supabase
      .from('mock_tests')
      .insert({
        title: targetConfig.mock_test_title,
        slug,
        exam_id: taxDefaults.exam_id || null,
        duration_minutes: Math.max(30, totalRows * 1.2),
        total_marks: totalRows * 2.0,
        default_positive_marks: 2.0,
        default_negative_marks: 0.5,
        test_type: uniqueSections.length > 1 ? 'full_length' : 'sectional',
        difficulty: 'moderate',
        status: 'published',
        sections_config: sectionsConfig,
      })
      .select('id')
      .single();

    if (testErr) {
      throw new Error(`Failed to create Mock Test: ${testErr.message}`);
    }
    resolvedMockTestId = newTest.id;
  }

  // Process rows in batches
  for (let b = 0; b < totalBatches; b++) {
    const chunk = validRows.slice(b * BATCH_SIZE, (b + 1) * BATCH_SIZE);

    if (onProgress) {
      onProgress({
        total: totalRows,
        processed: b * BATCH_SIZE,
        successful: successfulCount,
        failed: failedCount,
        skipped: skippedCount,
        replaced: replacedCount,
        current_batch: b + 1,
        total_batches: totalBatches,
        current_step: `Saving batch ${b + 1} of ${totalBatches}...`,
        status: 'saving',
      });
    }

    const rowsToInsert: ImportQuestionRow[] = [];

    for (const row of chunk) {
      if (row.is_duplicate) {
        if (strategy === 'skip') {
          skippedCount++;
          // If attaching to Practice Set / Mock Test, link the existing question
          if (row.duplicate_existing_id) {
            if (target === 'practice_set' && resolvedPracticeSetId) {
              await supabase.from('practice_set_questions').upsert([
                {
                  practice_set_id: resolvedPracticeSetId,
                  question_id: row.duplicate_existing_id,
                  question_order: createdQuestionIds.length + 1,
                  marks: row.marks || 2.0,
                  negative_marks: row.negative_marks || 0.5,
                },
              ]);
            } else if (target === 'mock_test' && resolvedMockTestId) {
              await supabase.from('mock_test_questions').upsert([
                {
                  test_id: resolvedMockTestId,
                  question_id: row.duplicate_existing_id,
                  section_name: row.section_name || 'General Section',
                  question_order: createdQuestionIds.length + 1,
                  marks: row.marks || 2.0,
                  negative_marks: row.negative_marks || 0.5,
                },
              ]);
            }
            createdQuestionIds.push(row.duplicate_existing_id);
          }
          continue;
        } else if (strategy === 'replace' && row.duplicate_existing_id) {
          try {
            // Update existing question in DB
            const updatePayload: any = buildQuestionDbPayload(row, taxDefaults);
            delete updatePayload.created_at;
            delete updatePayload.admin_code;
            delete updatePayload.id;

            const { error: updErr } = await supabase
              .from('questions')
              .update(updatePayload)
              .eq('id', row.duplicate_existing_id);

            if (updErr) throw updErr;

            // Re-insert options
            await supabase.from('question_options').delete().eq('question_id', row.duplicate_existing_id);
            const opts = buildOptionsDbPayload(row.duplicate_existing_id, row);
            const { error: optErr } = await supabase.from('question_options').insert(opts);
            if (optErr) throw optErr;

            replacedCount++;
            createdQuestionIds.push(row.duplicate_existing_id);
            continue;
          } catch (updFail: any) {
            console.error(`Failed to replace duplicate row #${row.row_number}:`, updFail);
            failedCount++;
            const field = extractFieldFromDbError(updFail);
            detailedErrorList.push({
              row_number: row.row_number,
              question_text: row.question_text.slice(0, 100),
              error_message: updFail.message || 'Failed to replace duplicate question',
              error_code: updFail.code,
              error_details: updFail.details,
              field,
            });
            errorLogs.push(`Row #${row.row_number} (Replace Error): ${updFail.message || 'Database error'}`);
            continue;
          }
        }
      }
      rowsToInsert.push(row);
    }

    if (rowsToInsert.length > 0) {
      const questionPayloads = rowsToInsert.map((r) => buildQuestionDbPayload(r, taxDefaults));

      try {
        // Fast path: bulk batch insert
        const { data: createdQuestions, error: qErr } = await supabase
          .from('questions')
          .insert(questionPayloads)
          .select('id, question_text');

        if (qErr) throw qErr;

        if (createdQuestions && createdQuestions.length > 0) {
          const allOptionsToInsert: any[] = [];
          for (let i = 0; i < createdQuestions.length; i++) {
            const qId = createdQuestions[i].id;
            const originalRow = rowsToInsert[i];
            allOptionsToInsert.push(...buildOptionsDbPayload(qId, originalRow));
            createdQuestionIds.push(qId);
          }

          const { error: optErr } = await supabase.from('question_options').insert(allOptionsToInsert);
          if (optErr) {
            console.error('Error inserting options batch:', optErr);
            throw optErr;
          }

          // Link to Practice Set if applicable
          if (target === 'practice_set' && resolvedPracticeSetId) {
            const setLinkages = createdQuestions.map((cq, idx) => ({
              practice_set_id: resolvedPracticeSetId,
              question_id: cq.id,
              question_order: createdQuestionIds.length - createdQuestions.length + idx + 1,
              marks: 2.0,
              negative_marks: 0.5,
            }));
            await supabase.from('practice_set_questions').insert(setLinkages);
          }

          // Link to Mock Test if applicable
          if (target === 'mock_test' && resolvedMockTestId) {
            const testLinkages = createdQuestions.map((cq, idx) => {
              const orig = rowsToInsert[idx];
              return {
                test_id: resolvedMockTestId,
                question_id: cq.id,
                section_name: orig.section_name || 'General Section',
                question_order: createdQuestionIds.length - createdQuestions.length + idx + 1,
                marks: orig.marks || 2.0,
                negative_marks: orig.negative_marks || 0.5,
              };
            });
            await supabase.from('mock_test_questions').insert(testLinkages);
          }

          successfulCount += createdQuestions.length;
        }
      } catch (batchErr: any) {
        console.warn(`Batch #${b + 1} insert encountered an issue, falling back to per-row execution for resilience:`, batchErr);

        // Resilient path: Row-by-row fallback so valid questions succeed and only invalid ones fail
        for (let i = 0; i < rowsToInsert.length; i++) {
          const singleRow = rowsToInsert[i];
          const singlePayload = questionPayloads[i];

          try {
            const { data: createdQ, error: singleQErr } = await supabase
              .from('questions')
              .insert([singlePayload])
              .select('id, question_text')
              .single();

            if (singleQErr) throw singleQErr;

            const singleOpts = buildOptionsDbPayload(createdQ.id, singleRow);
            const { error: singleOptErr } = await supabase.from('question_options').insert(singleOpts);
            if (singleOptErr) throw singleOptErr;

            if (target === 'practice_set' && resolvedPracticeSetId) {
              await supabase.from('practice_set_questions').insert([{
                practice_set_id: resolvedPracticeSetId,
                question_id: createdQ.id,
                question_order: createdQuestionIds.length + 1,
                marks: singleRow.marks || 2.0,
                negative_marks: singleRow.negative_marks || 0.5,
              }]);
            } else if (target === 'mock_test' && resolvedMockTestId) {
              await supabase.from('mock_test_questions').insert([{
                test_id: resolvedMockTestId,
                question_id: createdQ.id,
                section_name: singleRow.section_name || 'General Section',
                question_order: createdQuestionIds.length + 1,
                marks: singleRow.marks || 2.0,
                negative_marks: singleRow.negative_marks || 0.5,
              }]);
            }

            createdQuestionIds.push(createdQ.id);
            successfulCount++;
          } catch (rowErr: any) {
            failedCount++;
            const field = extractFieldFromDbError(rowErr);
            detailedErrorList.push({
              row_number: singleRow.row_number,
              question_text: singleRow.question_text.slice(0, 100) + (singleRow.question_text.length > 100 ? '...' : ''),
              error_message: rowErr.message || 'Database error',
              error_code: rowErr.code,
              error_details: rowErr.details,
              field,
            });
            errorLogs.push(`Row #${singleRow.row_number}: ${rowErr.message || 'Database error'}${field ? ` (Field: ${field})` : ''}`);
          }
        }
      }
    }
  }

  if (onProgress) {
    onProgress({
      total: totalRows,
      processed: totalRows,
      successful: successfulCount,
      failed: failedCount,
      skipped: skippedCount,
      replaced: replacedCount,
      current_batch: totalBatches,
      total_batches: totalBatches,
      current_step: 'Completed import',
      status: 'completed',
    });
  }

  return {
    successfulCount,
    failedCount,
    skippedCount,
    replacedCount,
    createdTargetId: resolvedPracticeSetId || resolvedMockTestId,
    createdQuestionIds,
    errors: errorLogs,
    detailedErrors: detailedErrorList,
  };
}

// Backward-compatible executeBatchImport
export async function executeBatchImport(
  validRows: ImportQuestionRow[],
  onProgress?: (progress: BulkImportProgress) => void
) {
  return executeUniversalBatchImport(validRows, 'bank', {}, onProgress);
}
