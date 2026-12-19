export interface SamplePyqQuestion {
  question_number: number;
  tier: string;
  stage: string;
  section: string;
  subject: string;
  topic: string;
  subtopic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  question_text: string;
  question_text_hi?: string | null;
  question_image?: string | null;
  options: Array<{
    label: 'A' | 'B' | 'C' | 'D';
    text: string;
    text_hi?: string | null;
    option_image?: string | null;
  }>;
  correct_answer: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  explanation_hi?: string | null;
  explanation_image?: string | null;
}

export interface SamplePyqPackage {
  paper: {
    exam: string;
    stage: string;
    tier: string;
    year: number;
    shift: string;
    exam_date: string;
  };
  questions: SamplePyqQuestion[];
}

export const SAMPLE_PYQ_PAPER_OBJECT: SamplePyqPackage = {
  paper: {
    exam: 'SSC',
    stage: 'Tier 1 Examination',
    tier: 'Tier 1',
    year: 2024,
    shift: 'Shift 1',
    exam_date: '9 September 2024',
  },
  questions: [
    {
      question_number: 1,
      tier: 'Tier 1',
      stage: 'Tier 1 Examination',
      section: 'General Awareness',
      subject: 'General Awareness',
      topic: 'Indian Polity & Governance',
      subtopic: 'Constitutional Framework & Preamble',
      difficulty: 'easy',
      question_text: 'Who is known as the Father of the Indian Constitution?',
      question_text_hi: 'भारतीय संविधान के जनक के रूप में किसे जाना जाता है?',
      question_image: 'images/q001.png',
      options: [
        {
          label: 'A',
          text: 'Mahatma Gandhi',
          text_hi: 'महात्मा गांधी',
          option_image: 'images/q001-a.png',
        },
        {
          label: 'B',
          text: 'Dr. B. R. Ambedkar',
          text_hi: 'डॉ. बी. आर. अम्बेडकर',
          option_image: null,
        },
        {
          label: 'C',
          text: 'Jawaharlal Nehru',
          text_hi: 'जवाहरलाल नेहरू',
          option_image: null,
        },
        {
          label: 'D',
          text: 'Dr. Rajendra Prasad',
          text_hi: 'डॉ. राजेंद्र प्रसाद',
          option_image: null,
        },
      ],
      correct_answer: 'B',
      explanation: 'Dr. B. R. Ambedkar chaired the Drafting Committee of the Constituent Assembly.',
      explanation_hi: 'डॉ. बी. आर. अम्बेडकर ने संविधान सभा की प्रारूप समिति की अध्यक्षता की थी।',
      explanation_image: 'images/q001-explanation.png',
    },
    {
      question_number: 2,
      tier: 'Tier 1',
      stage: 'Tier 1 Examination',
      section: 'Quantitative Aptitude',
      subject: 'Quantitative Aptitude',
      topic: 'Algebra',
      subtopic: 'Basic Algebraic Identities & Surds',
      difficulty: 'medium',
      question_text: 'If $x + \\frac{1}{x} = 5$, what is the value of $x^2 + \\frac{1}{x^2}$?',
      question_text_hi: 'यदि $x + \\frac{1}{x} = 5$, तो $x^2 + \\frac{1}{x^2}$ का मान क्या होगा?',
      question_image: null,
      options: [
        { label: 'A', text: '21', text_hi: '21', option_image: null },
        { label: 'B', text: '23', text_hi: '23', option_image: null },
        { label: 'C', text: '25', text_hi: '25', option_image: null },
        { label: 'D', text: '27', text_hi: '27', option_image: null },
      ],
      correct_answer: 'B',
      explanation: 'Squaring both sides: $(x + 1/x)^2 = x^2 + 2 + 1/x^2 = 25 \\implies x^2 + 1/x^2 = 23$.',
      explanation_hi: 'दोनों पक्षों का वर्ग करने पर: $x^2 + 2 + 1/x^2 = 25 \\implies x^2 + 1/x^2 = 23$।',
      explanation_image: null,
    },
    {
      question_number: 3,
      tier: 'Tier 1',
      stage: 'Tier 1 Examination',
      section: 'English Comprehension',
      subject: 'English Comprehension',
      topic: 'Vocabulary',
      subtopic: 'Synonyms & Antonyms',
      difficulty: 'easy',
      question_text: 'Select the most appropriate synonym of the word "ABATE".',
      question_text_hi: '"ABATE" शब्द का सबसे उपयुक्त समानार्थी चुनें।',
      question_image: null,
      options: [
        { label: 'A', text: 'Intensify', text_hi: 'Intensify', option_image: null },
        { label: 'B', text: 'Diminish', text_hi: 'Diminish', option_image: null },
        { label: 'C', text: 'Amplify', text_hi: 'Amplify', option_image: null },
        { label: 'D', text: 'Escalate', text_hi: 'Escalate', option_image: null },
      ],
      correct_answer: 'B',
      explanation: 'Abate means to become less intense or widespread; diminish is synonymous.',
      explanation_hi: 'Abate का अर्थ कम होना या घटना है; diminish इसका समानार्थी है।',
      explanation_image: null,
    },
  ],
};

/**
 * Sample JSON string without local relative ZIP image paths so admins can paste/upload
 * it cleanly as standalone JSON (or use public/HTTPS/base64 image URLs).
 */
export function buildStandaloneSampleJsonObject(): SamplePyqPackage {
  return {
    ...SAMPLE_PYQ_PAPER_OBJECT,
    questions: SAMPLE_PYQ_PAPER_OBJECT.questions.map((q) => ({
      ...q,
      question_image: q.question_image ? null : q.question_image,
      explanation_image: null,
      options: q.options.map((opt) => ({
        ...opt,
        option_image: null,
      })),
    })),
  };
}

export const SAMPLE_PYQ_PLACEHOLDER = JSON.stringify(
  {
    paper: {
      exam: 'SSC',
      stage: 'Tier 1 Examination',
      tier: 'Tier 1',
      year: 2026,
      shift: 'Shift 1',
      exam_date: '28 October 2026',
    },
    questions: [
      {
        question_number: 1,
        tier: 'Tier 1',
        section: 'Quantitative Aptitude',
        topic: 'Algebra',
        subtopic: 'Basic Algebraic Identities & Surds',
        difficulty: 'medium',
        question_text: 'Who is...',
        question_text_hi: '...',
        question_image: 'https://... or data:image/png;base64,... (or images/q001.png in ZIP)',
        options: [
          { label: 'A', text: '...', text_hi: '...', option_image: null },
          { label: 'B', text: '...', text_hi: '...', option_image: null },
          { label: 'C', text: '...', text_hi: '...', option_image: null },
          { label: 'D', text: '...', text_hi: '...', option_image: null },
        ],
        correct_answer: 'A',
        explanation: '...',
        explanation_hi: '...',
        explanation_image: null,
      },
    ],
  },
  null,
  2
);
