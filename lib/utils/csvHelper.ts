/**
 * Bulk Question Import Helper (CSV & JSON Parser + Template Generator)
 */

export interface ParsedQuestionRow {
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  option_e?: string;
  correct_option: 'A' | 'B' | 'C' | 'D' | 'E';
  explanation: string;
  subject_slug?: string;
  topic_slug?: string;
  exam_slug?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  year?: number;
  shift?: string;
  marks?: number;
  negative_marks?: number;
  is_pyq?: boolean;
  question_image?: string;
  explanation_image?: string;
  isValid: boolean;
  errors: string[];
}

export const SAMPLE_CSV_TEMPLATE = `question_text,option_a,option_b,option_c,option_d,correct_option,explanation,subject_slug,topic_slug,exam_slug,difficulty,year,shift,marks,negative_marks,is_pyq
"If $x + \\frac{1}{x} = 5$, find the value of $x^2 + \\frac{1}{x^2}$.","23","25","27","21","A","Squaring both sides: $(x + 1/x)^2 = x^2 + 2 + 1/x^2 = 25 \\implies x^2 + 1/x^2 = 23$","quantitative-aptitude","algebra","ssc-cgl","medium",2024,"Shift 1",2.0,0.5,true
"Which Article of the Indian Constitution deals with the Right to Equality?","Article 14-18","Article 19-22","Article 23-24","Article 25-28","A","Articles 14 to 18 of the Indian Constitution guarantee the fundamental Right to Equality.","general-awareness","polity","ssc-cgl","easy",2023,"Shift 2",2.0,0.5,true
"Select the most appropriate synonym of the word 'BENEVOLENT'.","Kind","Cruel","Selfish","Lazy","A","Benevolent means well-meaning and kindly. Synonym: Kind, Charitable.","english-comprehension","vocabulary","ssc-cgl","easy",2024,"Shift 1",2.0,0.5,true`;

export function downloadSampleCsvTemplate(filename: string = 'taiyaribook_question_bank_template.csv') {
  const blob = new Blob([SAMPLE_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Simple RFC 4180 CSV parser supporting multiline quotes
export function parseCSV(text: string): string[][] {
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

  return rows.filter((r) => r.length > 0 && r.some((field) => field !== ''));
}

export function parseBulkQuestionData(content: string, isJson: boolean = false): ParsedQuestionRow[] {
  if (isJson) {
    try {
      const data = JSON.parse(content);
      const list = Array.isArray(data) ? data : [data];
      return list.map((item, idx) => validateQuestionRow(item, idx + 1));
    } catch (e: any) {
      return [{
        question_text: '',
        option_a: '',
        option_b: '',
        option_c: '',
        option_d: '',
        correct_option: 'A',
        explanation: '',
        isValid: false,
        errors: [`JSON parse error: ${e.message}`],
      }];
    }
  }

  // Parse CSV
  const table = parseCSV(content);
  if (table.length < 2) {
    return [{
      question_text: '',
      option_a: '',
      option_b: '',
      option_c: '',
      option_d: '',
      correct_option: 'A',
      explanation: '',
      isValid: false,
      errors: ['CSV file must contain a header row and at least one data row.'],
    }];
  }

  const headers = table[0].map((h) => h.toLowerCase().trim().replace(/[\s_-]+/g, ''));
  
  const getIndex = (keys: string[]) => {
    return headers.findIndex((h) => keys.includes(h));
  };

  const idxQ = getIndex(['questiontext', 'question', 'q', 'statement']);
  const idxA = getIndex(['optiona', 'a', 'optione1']);
  const idxB = getIndex(['optionb', 'b', 'optione2']);
  const idxC = getIndex(['optionc', 'c', 'optione3']);
  const idxD = getIndex(['optiond', 'd', 'optione4']);
  const idxE = getIndex(['optione', 'e', 'optione5']);
  const idxAns = getIndex(['correctoption', 'answer', 'correct', 'correctanswer', 'key']);
  const idxExp = getIndex(['explanation', 'solution', 'exp', 'rationale']);
  const idxSub = getIndex(['subjectslug', 'subject', 'subjectid']);
  const idxTop = getIndex(['topicslug', 'topic', 'topicid']);
  const idxExam = getIndex(['examslug', 'exam', 'examid']);
  const idxDiff = getIndex(['difficulty', 'level']);
  const idxYear = getIndex(['year', 'pyqyear']);
  const idxShift = getIndex(['shift']);
  const idxMarks = getIndex(['marks', 'mark', 'positivemarks']);
  const idxNegMarks = getIndex(['negativemarks', 'negmarks', 'negative']);
  const idxPyq = getIndex(['ispyq', 'pyq']);
  const idxQImg = getIndex(['questionimage', 'qimage', 'image']);
  const idxExpImg = getIndex(['explanationimage', 'expimage']);

  const rows: ParsedQuestionRow[] = [];

  for (let i = 1; i < table.length; i++) {
    const r = table[i];
    const item = {
      question_text: idxQ >= 0 ? r[idxQ] : r[0] || '',
      option_a: idxA >= 0 ? r[idxA] : r[1] || '',
      option_b: idxB >= 0 ? r[idxB] : r[2] || '',
      option_c: idxC >= 0 ? r[idxC] : r[3] || '',
      option_d: idxD >= 0 ? r[idxD] : r[4] || '',
      option_e: idxE >= 0 ? r[idxE] : undefined,
      correct_option: (idxAns >= 0 ? r[idxAns] : r[5] || 'A').toUpperCase().trim(),
      explanation: idxExp >= 0 ? r[idxExp] : r[6] || '',
      subject_slug: idxSub >= 0 ? r[idxSub] : undefined,
      topic_slug: idxTop >= 0 ? r[idxTop] : undefined,
      exam_slug: idxExam >= 0 ? r[idxExam] : undefined,
      difficulty: idxDiff >= 0 ? r[idxDiff]?.toLowerCase() : 'medium',
      year: idxYear >= 0 && r[idxYear] ? parseInt(r[idxYear], 10) : undefined,
      shift: idxShift >= 0 ? r[idxShift] : undefined,
      marks: idxMarks >= 0 && r[idxMarks] ? parseFloat(r[idxMarks]) : 2.0,
      negative_marks: idxNegMarks >= 0 && r[idxNegMarks] ? parseFloat(r[idxNegMarks]) : 0.5,
      is_pyq: idxPyq >= 0 ? r[idxPyq]?.toLowerCase() === 'true' || r[idxPyq] === '1' : true,
      question_image: idxQImg >= 0 ? r[idxQImg] : undefined,
      explanation_image: idxExpImg >= 0 ? r[idxExpImg] : undefined,
    };

    rows.push(validateQuestionRow(item, i));
  }

  return rows;
}

function validateQuestionRow(item: any, rowNum: number): ParsedQuestionRow {
  const errors: string[] = [];

  const qText = (item.question_text || item.question || '').trim();
  const optA = (item.option_a || item.options?.A || item.optionA || '').trim();
  const optB = (item.option_b || item.options?.B || item.optionB || '').trim();
  const optC = (item.option_c || item.options?.C || item.optionC || '').trim();
  const optD = (item.option_d || item.options?.D || item.optionD || '').trim();
  const optE = (item.option_e || item.options?.E || item.optionE || '').trim();
  let correct = (item.correct_option || item.answer || item.correct || 'A').toString().toUpperCase().trim();
  const exp = (item.explanation || item.solution || '').trim();

  if (!qText) errors.push(`Row ${rowNum}: Missing question text`);
  if (!optA) errors.push(`Row ${rowNum}: Missing Option A`);
  if (!optB) errors.push(`Row ${rowNum}: Missing Option B`);
  if (!optC) errors.push(`Row ${rowNum}: Missing Option C`);
  if (!optD) errors.push(`Row ${rowNum}: Missing Option D`);
  
  if (!['A', 'B', 'C', 'D', 'E'].includes(correct)) {
    errors.push(`Row ${rowNum}: Correct option must be A, B, C, D, or E (got '${correct}')`);
    correct = 'A';
  }

  let difficulty: 'easy' | 'medium' | 'hard' = 'medium';
  if (['easy', 'medium', 'hard'].includes(item.difficulty?.toLowerCase())) {
    difficulty = item.difficulty.toLowerCase();
  }

  return {
    question_text: qText,
    option_a: optA,
    option_b: optB,
    option_c: optC,
    option_d: optD,
    option_e: optE || undefined,
    correct_option: (['A', 'B', 'C', 'D', 'E'].includes(correct) ? (correct as 'A' | 'B' | 'C' | 'D' | 'E') : 'A'),
    explanation: exp || 'Detailed step-by-step solution provided.',
    subject_slug: item.subject_slug || item.subject,
    topic_slug: item.topic_slug || item.topic,
    exam_slug: item.exam_slug || item.exam,
    difficulty,
    year: typeof item.year === 'number' ? item.year : parseInt(item.year, 10) || 2024,
    shift: item.shift || 'Shift 1',
    marks: typeof item.marks === 'number' ? item.marks : parseFloat(item.marks) || 2.0,
    negative_marks: typeof item.negative_marks === 'number' ? item.negative_marks : parseFloat(item.negative_marks) || 0.5,
    is_pyq: item.is_pyq === undefined ? true : Boolean(item.is_pyq),
    question_image: item.question_image || null,
    explanation_image: item.explanation_image || null,
    isValid: errors.length === 0,
    errors,
  };
}
