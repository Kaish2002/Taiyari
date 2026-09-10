/**
 * Taiyari Book — Reusable PDF Generation Engine
 * Normalized Document Schema & Design System Types
 */

export interface PdfOptionItem {
  key: 'A' | 'B' | 'C' | 'D' | 'E' | string;
  text: string;
  textHi?: string | null;
  imageUrl?: string | null;
}

export interface PdfQuestionItem {
  questionNumber: number;
  questionText: string;
  questionTextHi?: string | null;
  imageUrl?: string | null;
  options: PdfOptionItem[];
  correctOption: 'A' | 'B' | 'C' | 'D' | 'E' | string;
  explanation: string;
  explanationHi?: string | null;
  explanationImageUrl?: string | null;
  subject?: string;
  sectionName?: string;
  topic?: string;
  subtopic?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  marks?: number;
  negativeMarks?: number;
}

export interface PdfSection {
  id: string;
  sectionNumber: number;
  name: string;
  totalQuestions: number;
  questions: PdfQuestionItem[];
}

export interface PdfExamMeta {
  examName: string;
  shortCode?: string;
  tier?: string;
  year: number;
  examDate?: string;
  shift?: string;
  paperType?: string;
  paperCode?: string;
  totalQuestions: number;
  expectedQuestions?: number;
  durationMinutes: number;
  totalMarks: number;
  marksPerQuestion: number;
  negativeMarks: number;
  unattemptedRule?: string;
  instructions?: string[];
  officialNotice?: string;
}

export interface PdfDocumentData {
  meta: PdfExamMeta;
  sections: PdfSection[];
  canonicalUrl?: string;
}

export interface PdfRenderOptions {
  includeExplanations?: boolean;
  includeAnswerKey?: boolean;
  includeWatermark?: boolean;
  watermarkText?: string;
  watermarkOpacity?: number;
  watermarkRotation?: number;
  watermarkFontSize?: number;
  includeQrCode?: boolean;
  language?: 'en' | 'hi';
}

export interface PdfThemeTokens {
  brandName: string;
  tagline: string;
  websiteUrl: string;
  logoPath: string;
  colors: {
    brandPrimary: string;
    brandDark: string;
    brandLight: string;
    navyPrimary: string;
    navyDark: string;
    slateHeader: string;
    slateBody: string;
    slateMuted: string;
    saffronAccent: string;
    saffronBg: string;
    emeraldCorrect: string;
    emeraldBg: string;
    cardBg: string;
    cardBorder: string;
    dividerColor: string;
    watermarkColor: string;
  };
  dimensions: {
    pageWidth: string;
    pageHeight: string;
    marginTop: string;
    marginBottom: string;
    marginLeft: string;
    marginRight: string;
    headerHeight: string;
    footerHeight: string;
  };
  typography: {
    fontFamily: string;
    titleSize: string;
    subtitleSize: string;
    sectionHeadingSize: string;
    questionNumberSize: string;
    questionTextSize: string;
    optionTextSize: string;
    answerTextSize: string;
    explanationTextSize: string;
    metaSize: string;
    footerSize: string;
    lineHeightTight: number;
    lineHeightNormal: number;
    lineHeightRelaxed: number;
  };
}
