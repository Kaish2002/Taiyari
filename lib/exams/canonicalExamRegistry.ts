import type { Exam } from '../types.ts';

/**
 * Authoritative Canonical Exam Registry
 * 
 * Provides verified baseline examination metadata, patterns, syllabi, and eligibility
 * for all active competitive exams on TaiyariBook. This prevents any component from
 * falling back to arbitrary defaults or leaking another exam's domain data.
 */
export const CANONICAL_EXAMS_REGISTRY: Record<string, Partial<Exam>> = {
  bpsc: {
    id: '89a5cbf0-c5e1-40a4-b7f6-27ca4b6a7f4b',
    category_id: '11111111-1111-1111-1111-111111111105',
    name: 'BPSC Combined Competitive Examination (CCE)',
    slug: 'bpsc',
    short_code: 'BPSC',
    description: 'Bihar Public Service Commission Combined Competitive Examination for recruitment to prestigious state executive posts including Deputy Collector (BAS), DSP (BPS), Commercial Tax Officer, and Revenue Officers.',
    conducting_body: 'BPSC (Bihar Public Service Commission)',
    state: 'Bihar',
    exam_level: 'State Civil Services',
    eligibility: 'Graduation degree from a recognized university in any discipline. Age: 20/21/22 to 37 years (General Male) with reservation relaxations.',
    selection_process: 'Three-stage selection: 1. Preliminary Examination (Objective - 150 Marks), 2. Main Written Examination (900 Marks), 3. Personality Test / Interview (120 Marks).',
    status: 'active',
    active: true,
    exam_pattern: {
      tiers: [
        {
          tier: 'Preliminary Examination (CCE Prelims)',
          mode: 'Offline Pen & Paper (OMR)',
          duration_minutes: 120,
          total_questions: 150,
          total_marks: 150,
          negative_marking: 0.33,
          sections: [
            'General Studies (150 Objective MCQs, 150 Marks)',
            'Negative Marking: 1/3rd (0.33 marks) deducted for each incorrect answer'
          ]
        },
        {
          tier: 'Main Written Examination (Descriptive)',
          mode: 'Offline Written (Subjective)',
          duration_minutes: 900,
          total_questions: 5,
          total_marks: 900,
          negative_marking: 0.0,
          sections: [
            'General Hindi: 100 Marks (Qualifying, Min 30% required)',
            'General Studies Paper 1: 300 Marks (3 Hours)',
            'General Studies Paper 2: 300 Marks (3 Hours)',
            'Essay: 300 Marks (3 Hours)',
            'Optional Subject: 100 Marks (MCQ Qualifying, Non-ranking)'
          ]
        },
        {
          tier: 'Personality Test (Interview)',
          mode: 'In-Person Board Interview',
          duration_minutes: 25,
          total_questions: 0,
          total_marks: 120,
          negative_marking: 0.0,
          sections: ['Personality, Analytical Skills, Administrative Aptitude & Bihar Context (120 Marks)']
        }
      ]
    },
    syllabus: {
      sections: [
        {
          name: 'General Studies (Prelims)',
          topics: [
            'General Science (Physical, Life Sciences & Technological Applications)',
            'Current Events of National and International Importance',
            'History of India and Salient Features of the History of Bihar',
            'General Geography and Geographical Divisions of Bihar & River Systems',
            'Indian Polity and Economy with Major Changes in Bihar Post-Independence',
            'Indian National Movement and the Role of Bihar in 1857 & Freedom Struggle',
            'General Mental Ability & Basic Numeracy'
          ]
        },
        {
          name: 'General Studies Paper 1 (Mains)',
          topics: [
            'Modern History of India and Indian Culture (Mid-19th Century onward)',
            'Role of Bihar in Indian National Movement (Tribal Uprisings, 1857, Champaran, Quit India)',
            'Patna Kalam, Maurya Art, and Madhubani Painting Traditions',
            'Current Events of National and International Importance',
            'Statistical Analysis, Graphs, and Diagrams'
          ]
        },
        {
          name: 'General Studies Paper 2 (Mains)',
          topics: [
            'Indian Polity (Political System in India and Bihar)',
            'Indian Economy and Geography of India (Economic Planning & Bihar Growth)',
            'Role and Impact of Science and Technology in the Development of India & Bihar'
          ]
        },
        {
          name: 'Essay (Mains)',
          topics: [
            'Section I: Contemporary National Issues & Society',
            'Section II: Philosophical, Economic & Governance Themes',
            'Section III: Bihar-specific Cultural Proverbs, Dialects & Local Socio-Economic Issues'
          ]
        }
      ]
    },
    important_dates: [
      { event: 'Official CCE Notification Release', date: 'Annual Cycle', status: 'Announced' },
      { event: 'Online Application Window (BPSC Portal)', date: 'Official Notice', status: 'Active' },
      { event: 'Admit Card for Prelims', date: '10 Days before Exam', status: 'Upcoming' },
      { event: 'BPSC Prelims Examination Date', date: 'As Scheduled', status: 'Upcoming' },
      { event: 'Prelims Result & Mains Notice', date: 'Post-Exam Cycle', status: 'Upcoming' },
      { event: 'Main Written Examination (5 Days)', date: 'Scheduled', status: 'Upcoming' },
      { event: 'Interview / Personality Tests', date: 'Final Stage', status: 'Upcoming' }
    ]
  },

  'ssc-cgl': {
    id: '22222222-2222-2222-2222-222222222215',
    category_id: '11111111-1111-1111-1111-111111111101',
    name: 'SSC CGL (Combined Graduate Level)',
    slug: 'ssc-cgl',
    short_code: 'SSC CGL',
    description: 'Staff Selection Commission Combined Graduate Level examination for recruitment to Group B and Group C officers across central ministries, departments, and commissions.',
    conducting_body: 'SSC (Staff Selection Commission)',
    state: 'National',
    exam_level: 'Graduate Level',
    eligibility: 'Bachelor\'s Degree from a recognized university in any discipline. Age: 18-32 years depending on specific post.',
    selection_process: 'Two-tier Computer Based Examination: Tier-1 (Screening CBT), Tier-2 (Paper-1 Mathematical Abilities, Reasoning, English, GA, Computer Module + DEST).',
    status: 'active',
    active: true,
    exam_pattern: {
      tiers: [
        {
          tier: 'Tier 1 Examination (CBT)',
          mode: 'Computer Based Test (CBT)',
          duration_minutes: 60,
          total_questions: 100,
          total_marks: 200,
          negative_marking: 0.5,
          sections: [
            'General Intelligence & Reasoning (25 Qs, 50 Marks)',
            'General Awareness (25 Qs, 50 Marks)',
            'Quantitative Aptitude (25 Qs, 50 Marks)',
            'English Comprehension (25 Qs, 50 Marks)'
          ]
        },
        {
          tier: 'Tier 2 Examination (CBT)',
          mode: 'Computer Based Test (CBT)',
          duration_minutes: 150,
          total_questions: 150,
          total_marks: 390,
          negative_marking: 1.0,
          sections: [
            'Section I: Mathematical Abilities (30 Qs) + Reasoning (30 Qs) = 180 Marks',
            'Section II: English Language (45 Qs) + General Awareness (25 Qs) = 210 Marks',
            'Section III: Computer Knowledge Module (20 Qs, 60 Marks, Qualifying)',
            'Data Entry Speed Test (DEST) Typing Module (Qualifying)'
          ]
        }
      ]
    },
    syllabus: {
      sections: [
        {
          name: 'Quantitative Aptitude',
          topics: ['Number Systems', 'Percentage, Profit & Loss, Ratio', 'Time & Work, Speed & Distance', 'Algebra & Quadratic Equations', 'Geometry & Mensuration', 'Trigonometry', 'Statistics & Probability']
        },
        {
          name: 'General Intelligence & Reasoning',
          topics: ['Analogies & Classification', 'Series Completion & Puzzles', 'Coding-Decoding', 'Blood Relations & Direction Sense', 'Syllogism & Logical Deduction', 'Non-Verbal & Pattern Recognition']
        },
        {
          name: 'English Language & Comprehension',
          topics: ['Grammar & Spotting Errors', 'Vocabulary, Synonyms & Antonyms', 'Idioms & Phrases', 'Sentence Improvement & Active-Passive', 'Cloze Test & Reading Comprehension']
        },
        {
          name: 'General Awareness',
          topics: ['Indian History & Freedom Struggle', 'Indian Polity & Constitution', 'Physical & Economic Geography', 'Economy & Budget Basics', 'General Science & Environment', 'Current Affairs (National & Global)']
        }
      ]
    },
    important_dates: [
      { event: 'SSC Annual Exam Calendar Release', date: 'November 2025', status: 'Announced' },
      { event: 'SSC CGL 2026 Notification & Application', date: 'June 2026', status: 'Upcoming' },
      { event: 'Tier-1 Computer Based Exam', date: 'September - October 2026', status: 'Upcoming' },
      { event: 'Tier-1 Result Declaration', date: 'November 2026', status: 'Upcoming' },
      { event: 'Tier-2 CBT & DEST Examination', date: 'December 2026', status: 'Upcoming' }
    ]
  },

  'ssc-chsl': {
    category_id: '11111111-1111-1111-1111-111111111101',
    name: 'SSC CHSL (Combined Higher Secondary Level)',
    slug: 'ssc-chsl',
    short_code: 'SSC CHSL',
    description: 'Staff Selection Commission Combined Higher Secondary (10+2) Level examination for Lower Division Clerk (LDC), Junior Secretariat Assistant (JSA), and Data Entry Operator (DEO).',
    conducting_body: 'SSC (Staff Selection Commission)',
    state: 'National',
    exam_level: 'Higher Secondary (10+2)',
    eligibility: '12th Standard / Higher Secondary from a recognized Board. Age: 18-27 years with category relaxations.',
    selection_process: 'Tier 1 (Computer Based Examination) followed by Tier 2 (CBT + Typing / Skill Test).',
    status: 'active',
    active: true,
    exam_pattern: {
      tiers: [
        {
          tier: 'Tier 1 Examination (CBT)',
          mode: 'Computer Based Test (CBT)',
          duration_minutes: 60,
          total_questions: 100,
          total_marks: 200,
          negative_marking: 0.5,
          sections: [
            'General Intelligence (25 Qs, 50 Marks)',
            'General Awareness (25 Qs, 50 Marks)',
            'Quantitative Aptitude - Basic Arithmetic (25 Qs, 50 Marks)',
            'English Language - Basic Knowledge (25 Qs, 50 Marks)'
          ]
        },
        {
          tier: 'Tier 2 Examination (CBT & Skill Test)',
          mode: 'Computer Based Test & Typing Test',
          duration_minutes: 135,
          total_questions: 135,
          total_marks: 360,
          negative_marking: 1.0,
          sections: [
            'Section I: Mathematical Abilities (30 Qs) + Reasoning (30 Qs) = 180 Marks',
            'Section II: English (40 Qs) + General Awareness (20 Qs) = 180 Marks',
            'Section III: Computer Knowledge (15 Qs, Qualifying)',
            'Skill Test / Typing Test for DEO & LDC (Qualifying)'
          ]
        }
      ]
    },
    syllabus: {
      sections: [
        {
          name: 'Quantitative Aptitude',
          topics: ['Number Systems', 'Fundamental Arithmetical Operations', 'Algebra', 'Geometry & Mensuration', 'Trigonometry', 'Statistical Charts']
        },
        {
          name: 'General Intelligence',
          topics: ['Semantic & Symbolic Analogy', 'Classification & Number Series', 'Coding-Decoding', 'Problem Solving', 'Venn Diagrams']
        },
        {
          name: 'English Language',
          topics: ['Spot the Error', 'Fill in the Blanks', 'Synonyms, Antonyms, Spellings', 'Idioms & Phrases', 'Comprehension Passage']
        },
        {
          name: 'General Awareness',
          topics: ['History & Culture of India', 'Geography & Environment', 'Economic Scene & Indian Polity', 'General Science', 'Current Events']
        }
      ]
    },
    important_dates: [
      { event: 'SSC CHSL 2026 Notification Release', date: 'April 2026', status: 'Upcoming' },
      { event: 'Online Application Window', date: 'April - May 2026', status: 'Upcoming' },
      { event: 'Tier-1 Computer Based Exam', date: 'July 2026', status: 'Upcoming' },
      { event: 'Tier-1 Result Declaration', date: 'September 2026', status: 'Upcoming' },
      { event: 'Tier-2 CBT & Skill Test', date: 'November 2026', status: 'Upcoming' }
    ]
  },

  'ibps-po': {
    category_id: '11111111-1111-1111-1111-111111111102',
    name: 'IBPS PO (Probationary Officer)',
    slug: 'ibps-po',
    short_code: 'IBPS PO',
    description: 'Institute of Banking Personnel Selection Common Recruitment Process for Probationary Officers and Management Trainees in participating public sector banks.',
    conducting_body: 'IBPS (Institute of Banking Personnel Selection)',
    state: 'National',
    exam_level: 'Graduate Level',
    eligibility: 'A Degree (Graduation) in any discipline from a recognized University. Age: 20 to 30 years.',
    selection_process: 'Three-stage selection: 1. Preliminary Exam (CBT - 100 Marks), 2. Main Exam (Objective 200 Marks + Descriptive 25 Marks), 3. Common Interview (100 Marks).',
    status: 'active',
    active: true,
    exam_pattern: {
      tiers: [
        {
          tier: 'Preliminary Examination (CBT)',
          mode: 'Computer Based Test (CBT)',
          duration_minutes: 60,
          total_questions: 100,
          total_marks: 100,
          negative_marking: 0.25,
          sections: [
            'English Language (30 Qs, 30 Marks, 20 Mins)',
            'Quantitative Aptitude (35 Qs, 35 Marks, 20 Mins)',
            'Reasoning Ability (35 Qs, 35 Marks, 20 Mins)'
          ]
        },
        {
          tier: 'Main Examination (Objective & Descriptive)',
          mode: 'Computer Based Test (CBT)',
          duration_minutes: 210,
          total_questions: 157,
          total_marks: 225,
          negative_marking: 0.25,
          sections: [
            'Reasoning & Computer Aptitude (45 Qs, 60 Marks, 60 Mins)',
            'General / Economy / Banking Awareness (40 Qs, 40 Marks, 35 Mins)',
            'English Language (35 Qs, 40 Marks, 40 Mins)',
            'Data Analysis & Interpretation (35 Qs, 60 Marks, 45 Mins)',
            'English Descriptive: Letter Writing & Essay (2 Questions, 25 Marks, 30 Mins)'
          ]
        },
        {
          tier: 'Common Interview',
          mode: 'In-Person Board Interview',
          duration_minutes: 20,
          total_questions: 0,
          total_marks: 100,
          negative_marking: 0.0,
          sections: ['Banking Awareness, Personality, Communication & Financial Current Affairs (100 Marks, 80:20 Weightage)']
        }
      ]
    },
    syllabus: {
      sections: [
        {
          name: 'Quantitative Aptitude & Data Analysis',
          topics: ['Data Interpretation (Bar, Pie, Line, Radar)', 'Number Series & Quadratic Equations', 'Arithmetic (Averages, Ratios, Percentages)', 'Time, Speed, Distance & Work', 'Probability & Permutation']
        },
        {
          name: 'Reasoning Ability & Computer Aptitude',
          topics: ['Seating Arrangement & Puzzles', 'Syllogism & Coding-Decoding', 'Inequalities & Blood Relations', 'Input-Output & Machine Reasoning', 'Critical & Verbal Reasoning']
        },
        {
          name: 'Banking & Financial Awareness',
          topics: ['RBI Monetary Policy & Functions', 'Banking Terminology & Financial Instruments', 'Union Budget & Economic Schemes', 'Current Affairs (National & International)']
        },
        {
          name: 'English Language',
          topics: ['Reading Comprehension', 'Cloze Test & Error Detection', 'Sentence Rearrangement & Fillers', 'Formal Letter & Essay Writing']
        }
      ]
    },
    important_dates: [
      { event: 'IBPS PO CRP XIV Notification', date: 'August 2026', status: 'Upcoming' },
      { event: 'Online Registration & Application', date: 'August 2026', status: 'Upcoming' },
      { event: 'IBPS PO Preliminary Exam', date: 'October 2026', status: 'Upcoming' },
      { event: 'Declaration of Prelims Result', date: 'November 2026', status: 'Upcoming' },
      { event: 'IBPS PO Main Examination', date: 'November 2026', status: 'Upcoming' },
      { event: 'Interviews by Participating Banks', date: 'January - February 2027', status: 'Upcoming' },
      { event: 'Provisional Allotment Result', date: 'April 1, 2027', status: 'Upcoming' }
    ]
  },

  'sbi-po': {
    category_id: '11111111-1111-1111-1111-111111111102',
    name: 'SBI PO (State Bank of India Probationary Officer)',
    slug: 'sbi-po',
    short_code: 'SBI PO',
    description: 'Premier banking recruitment conducted by State Bank of India for Probationary Officers offering accelerated career progression and executive leadership.',
    conducting_body: 'SBI (State Bank of India)',
    state: 'National',
    exam_level: 'Graduate Level',
    eligibility: 'Graduation in any discipline from a recognized University. Final year students may apply provisionally. Age: 21 to 30 years.',
    selection_process: 'Phase 1: Prelims (100 Marks), Phase 2: Mains (200 Objective + 50 Descriptive), Phase 3: Psychometric Test, Group Discussion (20 Marks) & Interview (30 Marks).',
    status: 'active',
    active: true,
    exam_pattern: {
      tiers: [
        {
          tier: 'Phase 1: Preliminary Examination',
          mode: 'Computer Based Test (CBT)',
          duration_minutes: 60,
          total_questions: 100,
          total_marks: 100,
          negative_marking: 0.25,
          sections: [
            'English Language (30 Qs, 30 Marks, 20 Mins)',
            'Quantitative Aptitude (35 Qs, 35 Marks, 20 Mins)',
            'Reasoning Ability (35 Qs, 35 Marks, 20 Mins)'
          ]
        },
        {
          tier: 'Phase 2: Main Examination',
          mode: 'Computer Based Test (CBT)',
          duration_minutes: 210,
          total_questions: 157,
          total_marks: 250,
          negative_marking: 0.25,
          sections: [
            'Reasoning & Computer Aptitude (40 Qs, 50 Marks, 50 Mins)',
            'Data Analysis & Interpretation (30 Qs, 50 Marks, 45 Mins)',
            'General / Economy / Banking Awareness (50 Qs, 60 Marks, 45 Mins)',
            'English Language (35 Qs, 40 Marks, 40 Mins)',
            'Descriptive Test: Letter & Essay Writing (2 Questions, 50 Marks, 30 Mins)'
          ]
        },
        {
          tier: 'Phase 3: Group Exercise & Interview',
          mode: 'Psychometric Test, Group Discussion & In-Person Interview',
          duration_minutes: 40,
          total_questions: 0,
          total_marks: 50,
          negative_marking: 0.0,
          sections: ['Group Discussion (20 Marks) and Personal Interview (30 Marks)']
        }
      ]
    },
    syllabus: {
      sections: [
        {
          name: 'Data Analysis & Interpretation',
          topics: ['Tabular, Line, Bar & Pie DI', 'Caselet DI & Radar Charts', 'Data Sufficiency', 'Arithmetic DI']
        },
        {
          name: 'Reasoning & Computer Aptitude',
          topics: ['Complex Floor & Matrix Puzzles', 'Machine Input-Output', 'Logical & Analytical Reasoning', 'Coded Inequalities & Direction']
        },
        {
          name: 'General / Economy / Banking Awareness',
          topics: ['Banking System in India & SBI Milestones', 'Current Financial Events & Fiscal Policy', 'Government Schemes & Economic Indicators']
        },
        {
          name: 'English Language',
          topics: ['Editorial Comprehension', 'Paragraph Completion & Coherence', 'Vocab & Idiomatic Usage', 'Descriptive Essay & Formal Letter Writing']
        }
      ]
    },
    important_dates: [
      { event: 'SBI PO 2026 Official Notification', date: 'September 2026', status: 'Upcoming' },
      { event: 'Online Application Window', date: 'September - October 2026', status: 'Upcoming' },
      { event: 'Phase-I Preliminary Exam', date: 'November 2026', status: 'Upcoming' },
      { event: 'Phase-II Main Examination', date: 'December 2026 / January 2027', status: 'Upcoming' },
      { event: 'Phase-III Group Exercises & Interview', date: 'February 2027', status: 'Upcoming' },
      { event: 'Declaration of Final Selection List', date: 'March 2027', status: 'Upcoming' }
    ]
  },

  'rrb-ntpc': {
    category_id: '11111111-1111-1111-1111-111111111103',
    name: 'RRB NTPC (Non-Technical Popular Categories)',
    slug: 'rrb-ntpc',
    short_code: 'RRB NTPC',
    description: 'Railway Recruitment Boards recruitment for Non-Technical Popular Categories including Station Master, Goods Train Manager, Junior Accounts Assistant, and Commercial Apprentice.',
    conducting_body: 'RRB (Railway Recruitment Boards)',
    state: 'National',
    exam_level: 'Undergraduate (12th) & Graduate Posts',
    eligibility: '12th (+2 Stage) or its equivalent for Level 2 & 3 posts; University Degree for Level 4, 5, & 6 posts. Age: 18-33 / 18-36 years.',
    selection_process: '1st Stage Computer Based Test (CBT-1), 2nd Stage Computer Based Test (CBT-2), CBAT / Typing Skill Test (post-wise), followed by Document Verification & Medical Exam.',
    status: 'active',
    active: true,
    exam_pattern: {
      tiers: [
        {
          tier: '1st Stage Computer Based Test (CBT-1)',
          mode: 'Computer Based Test (CBT)',
          duration_minutes: 90,
          total_questions: 100,
          total_marks: 100,
          negative_marking: 0.33,
          sections: [
            'General Awareness (40 Qs, 40 Marks)',
            'Mathematics (30 Qs, 30 Marks)',
            'General Intelligence & Reasoning (30 Qs, 30 Marks)'
          ]
        },
        {
          tier: '2nd Stage Computer Based Test (CBT-2)',
          mode: 'Computer Based Test (CBT)',
          duration_minutes: 90,
          total_questions: 120,
          total_marks: 120,
          negative_marking: 0.33,
          sections: [
            'General Awareness (50 Qs, 50 Marks)',
            'Mathematics (35 Qs, 35 Marks)',
            'General Intelligence & Reasoning (35 Qs, 35 Marks)'
          ]
        }
      ]
    },
    syllabus: {
      sections: [
        {
          name: 'General Awareness',
          topics: ['Current Events of National & International Importance', 'Games & Sports', 'Art and Culture of India', 'Indian Literature & Monuments', 'General Science & Life Science (up to 10th CBSE)', 'History of India & Freedom Struggle', 'Physical, Social & Economic Geography of India & World', 'Indian Polity & Constitution']
        },
        {
          name: 'Mathematics',
          topics: ['Number System, Decimals & Fractions', 'LCM & HCF', 'Ratio and Proportions, Percentage', 'Mensuration, Time and Work', 'Time and Distance, Simple & Compound Interest', 'Profit and Loss, Elementary Algebra', 'Geometry & Trigonometry']
        },
        {
          name: 'General Intelligence & Reasoning',
          topics: ['Analogies & Completion of Number and Alphabetical Series', 'Coding and Decoding', 'Mathematical Operations & Relationships', 'Syllogism, Jumbling, Venn Diagrams', 'Data Interpretation & Sufficiency', 'Conclusions & Decision Making']
        }
      ]
    },
    important_dates: [
      { event: 'RRB Centralised Employment Notice (CEN)', date: 'September 2026', status: 'Upcoming' },
      { event: 'Online Registration of Application', date: 'September - October 2026', status: 'Upcoming' },
      { event: 'CBT-1 Examination Window', date: 'December 2026 - January 2027', status: 'Upcoming' },
      { event: 'CBT-1 Scorecard & Cutoff', date: 'March 2027', status: 'Upcoming' },
      { event: 'CBT-2 Level-wise Exams', date: 'May 2027', status: 'Upcoming' },
      { event: 'CBAT / Typing Skill Tests', date: 'July 2027', status: 'Upcoming' }
    ]
  },

  ctet: {
    category_id: '11111111-1111-1111-1111-111111111104',
    name: 'CTET (Central Teacher Eligibility Test)',
    slug: 'ctet',
    short_code: 'CTET',
    description: 'Central Teacher Eligibility Test conducted by CBSE to determine eligibility for appointment as teachers in Central Government Schools (KVS, NVS, Central Tibetan Schools, etc.).',
    conducting_body: 'CBSE (Central Board of Secondary Education)',
    state: 'National',
    exam_level: 'National Eligibility Benchmark',
    eligibility: 'Paper 1 (Primary Class 1-5): Senior Secondary with at least 50% marks and 2-year D.El.Ed or 4-year B.El.Ed; Paper 2 (Elementary Class 6-8): Graduation with at least 50% marks and B.Ed / 2-year D.El.Ed. No upper age limit.',
    selection_process: 'Two objective papers: Paper 1 for Classes 1 to 5; Paper 2 for Classes 6 to 8. Qualifying mark is 60% (90 out of 150 marks).',
    status: 'active',
    active: true,
    exam_pattern: {
      tiers: [
        {
          tier: 'Paper 1 (For Classes I to V - Primary Stage)',
          mode: 'Pen & Paper (OMR)',
          duration_minutes: 150,
          total_questions: 150,
          total_marks: 150,
          negative_marking: 0.0,
          sections: [
            'Child Development and Pedagogy (30 Qs, 30 Marks)',
            'Mathematics (30 Qs, 30 Marks)',
            'Environmental Studies (30 Qs, 30 Marks)',
            'Language I (Compulsory) (30 Qs, 30 Marks)',
            'Language II (Compulsory) (30 Qs, 30 Marks)'
          ]
        },
        {
          tier: 'Paper 2 (For Classes VI to VIII - Elementary Stage)',
          mode: 'Pen & Paper (OMR)',
          duration_minutes: 150,
          total_questions: 150,
          total_marks: 150,
          negative_marking: 0.0,
          sections: [
            'Child Development and Pedagogy (30 Qs, 30 Marks)',
            'Mathematics & Science OR Social Studies/Social Sciences (60 Qs, 60 Marks)',
            'Language I (Compulsory) (30 Qs, 30 Marks)',
            'Language II (Compulsory) (30 Qs, 30 Marks)'
          ]
        }
      ]
    },
    syllabus: {
      sections: [
        {
          name: 'Child Development and Pedagogy',
          topics: ['Concept of Development and Relationship with Learning', 'Principles of the Development of Children', 'Influence of Heredity & Environment', 'Piaget, Kohlberg and Vygotsky Constructs', 'Concepts of Child-Centered and Progressive Education', 'Inclusive Education & Addressing Needs of Diverse Learners']
        },
        {
          name: 'Mathematics & Environmental Studies (Paper 1)',
          topics: ['Geometry, Shapes & Spatial Understanding', 'Numbers, Addition, Subtraction, Multiplication & Division', 'Measurement, Weight, Time & Volume', 'EVS: Family and Friends, Food, Shelter, Water, Travel, Things We Make and Do', 'Pedagogical Issues of Mathematics and EVS']
        },
        {
          name: 'Science & Social Science (Paper 2)',
          topics: ['Science: Food, Materials, The World of the Living, Moving Things, People & Ideas', 'Social Studies: History (When, Where, How), Geography (Planet Earth, Globe, Environment), Social & Political Life (Democracy, State Government, Gender)']
        },
        {
          name: 'Languages (Language I & II)',
          topics: ['Reading Unseen Passages (Prose/Drama & Poem)', 'Pedagogy of Language Development: Learning and Acquisition', 'Principles of Language Teaching, Role of Listening & Speaking', 'Remedial Teaching & Evaluating Language Comprehension']
        }
      ]
    },
    important_dates: [
      { event: 'CTET Official Notification & Information Bulletin', date: 'March 2026', status: 'Upcoming' },
      { event: 'Online Application Window Opens', date: 'March 2026', status: 'Upcoming' },
      { event: 'Last Date to Apply Online', date: 'April 2026', status: 'Upcoming' },
      { event: 'Application Correction Window', date: 'April 2026', status: 'Upcoming' },
      { event: 'Admit Card Download', date: 'June 2026', status: 'Upcoming' },
      { event: 'CTET Examination Date', date: 'July 2026', status: 'Expected' },
      { event: 'CTET Result & DigiLocker Certificates', date: 'August 2026', status: 'Upcoming' }
    ]
  },

  neet: {
    id: '22222222-2222-2222-2222-222222222212',
    category_id: '11111111-1111-1111-1111-111111111109',
    name: 'NEET UG 2026',
    slug: 'neet',
    short_code: 'NEET',
    description: 'National Eligibility cum Entrance Test (UG) for admission to undergraduate medical (MBBS), dental (BDS), AYUSH (BAMS, BUMS, BHMS) and veterinary courses across government and private institutions in India.',
    conducting_body: 'NTA (National Testing Agency)',
    state: 'National',
    exam_level: 'National Medical Entrance',
    eligibility: 'Candidates must have passed 10+2 with Physics, Chemistry, Biology/Biotechnology and English with minimum 50% aggregate marks in PCB for General/EWS, 40% for SC/ST/OBC-NCL. Minimum age: 17 years.',
    selection_process: 'Single-stage National Pen & Paper (OMR) Examination followed by MCC 15% All India Quota and 85% State Quota counselling.',
    status: 'active',
    active: true,
    syllabus: {
      sections: [
        {
          name: 'Physics',
          topics: ['Units and Measurements', 'Kinematics & Laws of Motion', 'Work, Energy and Power', 'Rotational Motion', 'Gravitation', 'Thermodynamics & Kinetic Theory', 'Oscillations and Waves', 'Electrostatics & Current Electricity', 'Magnetic Effects & EMI', 'Optics (Ray & Wave)', 'Modern Physics & Semiconductors']
        },
        {
          name: 'Chemistry',
          topics: ['Some Basic Concepts of Chemistry', 'Structure of Atom', 'Classification of Elements', 'Chemical Bonding', 'Thermodynamics', 'Equilibrium', 'Electrochemistry', 'Chemical Kinetics', 'p, d and f-Block Elements', 'Coordination Compounds', 'Organic Reactions & Mechanisms', 'Biomolecules']
        },
        {
          name: 'Biology (Botany & Zoology)',
          topics: ['Diversity in Living World', 'Plant Kingdom & Animal Kingdom', 'Structural Organisation', 'Cell Biology & Division', 'Plant Physiology', 'Human Physiology', 'Reproduction', 'Genetics and Evolution', 'Biotechnology', 'Ecology and Environment']
        }
      ]
    },
    exam_pattern: {
      tiers: [
        {
          tier: 'NEET UG 2026',
          mode: 'Pen & Paper (OMR) / CBT Simulation',
          duration_minutes: 200,
          total_questions: 180,
          total_marks: 720,
          negative_marking: 1.0,
          sections: [
            'Physics: Section A (35 Qs) + Section B (10 of 15 Qs)',
            'Chemistry: Section A (35 Qs) + Section B (10 of 15 Qs)',
            'Botany: Section A (35 Qs) + Section B (10 of 15 Qs)',
            'Zoology: Section A (35 Qs) + Section B (10 of 15 Qs)'
          ]
        }
      ]
    },
    important_dates: [
      { event: 'NTA Official Information Bulletin', date: 'February 2026', status: 'Announced' },
      { event: 'Online Application Window Opens', date: 'February 2026', status: 'Active' },
      { event: 'Last Date to Apply & Submit Fee', date: 'March 2026', status: 'Upcoming' },
      { event: 'Application Correction Window', date: 'March 2026', status: 'Upcoming' },
      { event: 'Admit Card & City Intimation Slip', date: 'April 2026', status: 'Upcoming' },
      { event: 'NEET UG 2026 Exam Date', date: 'May 2026 (02:00 PM - 05:20 PM)', status: 'Expected' },
      { event: 'Declaration of All India Results', date: 'June 2026', status: 'Upcoming' },
      { event: 'MCC AIQ 15% Counselling Round 1', date: 'July 2026', status: 'Upcoming' }
    ]
  },

  cuet: {
    id: '22222222-2222-2222-2222-222222222213',
    category_id: '11111111-1111-1111-1111-111111111110',
    name: 'CUET UG 2026',
    slug: 'cuet',
    short_code: 'CUET',
    description: 'Common University Entrance Test (UG) for admission to undergraduate courses across all Central Universities (DU, BHU, JNU, Jamia, AU) and participating State, Deemed & Private Universities.',
    conducting_body: 'NTA (National Testing Agency)',
    state: 'National',
    exam_level: 'Central Universities Entrance',
    eligibility: 'Candidates must have passed 10+2 / equivalent examination from a recognized Board. No upper age limit for appearing in CUET UG.',
    selection_process: 'NTA CBT Examination followed by Centralized Admission Portals (e.g. DU CSAS, BHU SAMARTH).',
    status: 'active',
    active: true,
    syllabus: {
      sections: [
        { name: 'Section 1A & 1B (Languages)', topics: ['Reading Comprehension', 'Literary Aptitude', 'Vocabulary', 'Synonyms and Antonyms'] },
        { name: 'Section 2 (Domain Subjects)', topics: ['Physics', 'Chemistry', 'Biology', 'Mathematics', 'Accountancy', 'Economics', 'History', 'Political Science', 'Geography'] },
        { name: 'Section 3 (General Test)', topics: ['General Knowledge & Current Affairs', 'General Mental Ability', 'Numerical Ability', 'Quantitative Reasoning', 'Logical & Analytical Reasoning'] }
      ]
    },
    exam_pattern: {
      tiers: [
        {
          tier: 'CUET UG 2026 Examination',
          mode: 'Computer Based Test (CBT) / Hybrid',
          duration_minutes: 45,
          total_questions: 50,
          total_marks: 250,
          negative_marking: 1.0,
          sections: [
            'Section IA/IB: 40 questions to be attempted out of 50 (45 mins)',
            'Section II (Domain): 40/50 questions (45/60 mins depending on subject)',
            'Section III (General Test): 50 questions to be attempted out of 60 (60 mins)'
          ]
        }
      ]
    },
    important_dates: [
      { event: 'NTA CUET Information Bulletin', date: 'February 2026', status: 'Announced' },
      { event: 'Online Application Window Opens', date: 'February 2026', status: 'Active' },
      { event: 'Last Date for Application & Fee', date: 'March 2026', status: 'Upcoming' },
      { event: 'Application Correction Window', date: 'April 2026', status: 'Upcoming' },
      { event: 'CUET UG 2026 Exam Window', date: 'May 2026', status: 'Upcoming' },
      { event: 'NTA CUET Result Declaration', date: 'June 2026', status: 'Upcoming' },
      { event: 'DU CSAS Portal Admissions Round 1', date: 'July 2026', status: 'Upcoming' }
    ]
  },

  upsc: {
    id: '22222222-2222-2222-2222-222222222214',
    category_id: '11111111-1111-1111-1111-111111111106',
    name: 'UPSC Civil Services (CSE) 2026',
    slug: 'upsc',
    short_code: 'UPSC CSE',
    description: 'India\'s premier national competitive examination conducted by Union Public Service Commission (UPSC) for recruitment to IAS, IPS, IFS, IRS, and Group A/B Central Civil Services.',
    conducting_body: 'UPSC (Union Public Service Commission)',
    state: 'National',
    exam_level: 'All India Civil Services',
    eligibility: 'Graduate Degree from a recognized University in any discipline. Age limit: 21 to 32 years (General category with category relaxations).',
    selection_process: 'Three-tier selection: 1. Preliminary Examination (Objective), 2. Main Examination (Descriptive Written - 9 Papers), 3. Personality Test (Interview). Total: 2025 marks.',
    status: 'active',
    active: true,
    syllabus: {
      sections: [
        { name: 'Prelims GS Paper 1', topics: ['Indian Polity & Governance', 'Economic & Social Development', 'Modern History of India', 'Indian & World Geography', 'Environment & Ecology', 'General Science', 'Current Affairs'] },
        { name: 'Prelims CSAT Paper 2', topics: ['Comprehension & Interpersonal Skills', 'Logical Reasoning & Analytical Ability', 'Decision Making', 'Basic Numeracy & Data Interpretation'] },
        { name: 'Mains GS Papers (I to IV)', topics: ['GS I: Indian Heritage, History & Geography', 'GS II: Governance, Polity & IR', 'GS III: Economy, Science & Security', 'GS IV: Ethics, Integrity & Aptitude'] },
        { name: 'Optional Subject (Papers I & II)', topics: ['Selected Optional Subject (PSIR, Sociology, Geography, History, Public Admin, etc.)'] }
      ]
    },
    exam_pattern: {
      tiers: [
        {
          tier: 'Stage 1: Preliminary Examination',
          mode: 'Offline Pen & Paper (OMR)',
          duration_minutes: 240,
          total_questions: 180,
          total_marks: 400,
          negative_marking: 0.66,
          sections: ['GS Paper 1 (100 Qs, 200 Marks)', 'CSAT Paper 2 (80 Qs, 200 Marks, 33% Qualifying)']
        },
        {
          tier: 'Stage 2: Main Examination (Descriptive)',
          mode: 'Offline Written (9 Papers)',
          duration_minutes: 1620,
          total_questions: 180,
          total_marks: 1750,
          negative_marking: 0.0,
          sections: ['Essay (250 Marks)', 'GS Papers I-IV (1000 Marks)', 'Optional Subject Papers I & II (500 Marks)', 'Qualifying Languages (Non-ranking)']
        },
        {
          tier: 'Stage 3: Personality Test (Interview)',
          mode: 'In-Person Board Interview',
          duration_minutes: 35,
          total_questions: 0,
          total_marks: 275,
          negative_marking: 0.0,
          sections: ['Personality, Leadership, Analytical Skills & Ethics Assessment']
        }
      ]
    },
    important_dates: [
      { event: 'UPSC CSE 2026 Official Notification', date: 'January 2026', status: 'Announced' },
      { event: 'Online Application Window (OTR)', date: 'January - February 2026', status: 'Active' },
      { event: 'Admit Card for Prelims', date: 'May 2026', status: 'Upcoming' },
      { event: 'UPSC CSE Prelims Exam Date', date: 'May 2026', status: 'Upcoming' },
      { event: 'Declaration of Prelims Result', date: 'June 2026', status: 'Upcoming' },
      { event: 'Detailed Application Form (DAF-I)', date: 'July 2026', status: 'Upcoming' },
      { event: 'UPSC CSE Mains Exam (5 Days)', date: 'September 2026', status: 'Upcoming' },
      { event: 'Personality Tests (Interviews)', date: 'January - March 2027', status: 'Upcoming' }
    ]
  }
};

/**
 * Safely retrieve canonical fallback exam data by slug.
 * Returns null if no canonical definition exists for the given slug.
 */
export function getCanonicalExam(slug: string): Partial<Exam> | null {
  if (!slug) return null;
  const normalized = slug.toLowerCase().trim();
  const aliasMap: Record<string, string> = {
    'upsc-cse': 'upsc',
    'cuet-ug': 'cuet',
    'state-govt': 'bpsc',
    'ssc-combined': 'ssc-cgl',
  };
  const resolvedSlug = aliasMap[normalized] || normalized;
  return CANONICAL_EXAMS_REGISTRY[resolvedSlug] || null;
}
