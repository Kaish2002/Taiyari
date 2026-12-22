export interface RawExtractedPage {
  pageNumber: number;
  text: string;
  lines: string[];
}

export interface ExtractedQuestionData {
  exam: string;
  year: number;
  tier: string;
  stage?: string;
  date: string;
  shift: string;
  subject: string;
  section: string;
  question_number: number;
  question_text: string;
  question_text_hi?: string | null;
  options: Record<string, string>; // { A: "...", B: "...", C: "...", D: "..." }
  options_hi?: Record<string, string> | null;
  /** Empty when the paper did not give an answer: an admin has to fill it in. */
  correct_option: 'A' | 'B' | 'C' | 'D' | 'E' | '';
  explanation: string;
  explanation_hi?: string | null;
  topic: string;
  subtopic?: string;
  difficulty: 'easy' | 'medium' | 'hard' | null;
  source_page: number;
  confidence: number; // 0.00 to 1.00
  requires_review?: boolean;
  question_image?: string | null;
  explanation_image?: string | null;
  explanation_image_path?: string | null;
  option_images?: Record<string, string | null> | null;
}

export interface ValidationIssue {
  questionNumber: number;
  severity: 'error' | 'warning';
  code: 
    | 'MISSING_Q_NUM' 
    | 'DUPLICATE_QUESTION' 
    | 'MISSING_OPTIONS' 
    | 'INVALID_OPTION_COUNT' 
    | 'OCR_CORRUPTION' 
    | 'INVALID_MATH' 
    | 'MISSING_ANSWER' 
    | 'GAP_IN_NUMBERING';
  message: string;
}

export interface PYQValidationReport {
  totalQuestions: number;
  validQuestions: number;
  reviewRequiredCount: number;
  issues: ValidationIssue[];
  passed: boolean;
}

export interface PYQProcessingJob {
  id: string;
  admin_id?: string | null;
  exam_id: string;
  year: number;
  tier?: string;
  exam_date?: string | null;
  shift?: string;
  pdf_filename: string;
  pdf_storage_path: string;
  storage_bucket: string;
  raw_extracted_text?: string | null;
  structured_questions: ExtractedQuestionData[];
  validation_report: PYQValidationReport;
  status: 'uploaded' | 'extracting' | 'structured' | 'validating' | 'in_review' | 'published' | 'failed' | 'ocr_required';
  error_message?: string | null;
  is_source_removed?: boolean;
  source_removed_at?: string | null;
  is_archived?: boolean;
  archived_at?: string | null;
  pyq_paper_id?: string | null;
  created_at: string;
  updated_at?: string;
}
