export interface SSCExamConfig {
  id: string;
  code: string;
  name: string;
  fullName: string;
  qualification: string;
  ageLimit: string;
  payLevel: string;
  approxSalary: string;
  tentativeVacancies: string;
  stages: string[];
  examSummary: string;
  tier1Pattern: {
    questions: number;
    marks: number;
    durationMinutes: number;
    negativeMarking: string;
    sections: { name: string; qCount: number; marks: number }[];
  };
  tier2Pattern?: {
    summary: string;
    papers: { name: string; details: string; isQualifying?: boolean }[];
  };
  physicalSkillTest?: string;
  status2026: string;
}

export interface SSCCutoff {
  exam: string;
  year: string;
  stage: string;
  postList: string;
  category: string;
  cutoff: string;
  candidatesAvailable: string;
  source: string;
}

export interface SSCPost {
  exam: string;
  postName: string;
  department: string;
  payLevel: string;
  classification: string;
  ageLimit: string;
  color: string;
}

export const SSC_MAJOR_EXAMS: SSCExamConfig[] = [
  {
    id: 'cgl',
    code: 'CGL',
    name: 'SSC CGL',
    fullName: 'Combined Graduate Level Examination',
    qualification: 'Bachelor\'s Degree from a recognized University',
    ageLimit: '18–27 / 18–30 / 18–32 Years (Post-wise)',
    payLevel: 'Pay Level 4 to Level 8 (₹25,500 to ₹1,51,100)',
    approxSalary: '₹42,000 to ₹85,000 / month (approx. in-hand)',
    tentativeVacancies: '17,727 (Tentative for 2024/2025 cycle)',
    stages: ['Tier-I (Computer Based Test)', 'Tier-II (Paper-I + Post-Specific Paper-II)', 'Document Verification'],
    examSummary: 'Premier exam for Group B Gazetted/Non-Gazetted and Group C posts in central ministries, Income Tax, Excise, Enforcement, and CBI.',
    tier1Pattern: {
      questions: 100,
      marks: 200,
      durationMinutes: 60,
      negativeMarking: '-0.50 marks per incorrect answer',
      sections: [
        { name: 'General Intelligence & Reasoning', qCount: 25, marks: 50 },
        { name: 'General Awareness', qCount: 25, marks: 50 },
        { name: 'Quantitative Aptitude', qCount: 25, marks: 50 },
        { name: 'English Comprehension', qCount: 25, marks: 50 },
      ]
    },
    tier2Pattern: {
      summary: 'Tier-II Paper-I is compulsory for all posts. Divided into Sessions & Sections with distinct merit vs qualifying rules.',
      papers: [
        { name: 'Section-I: Mathematical Abilities (30 Qs / 90M) + Reasoning (30 Qs / 90M)', details: 'Total 60 Qs / 180 Marks • 1 Hour duration • Merit Counted (-1 negative mark)' },
        { name: 'Section-II: English Language (45 Qs / 135M) + General Awareness (25 Qs / 75M)', details: 'Total 70 Qs / 210 Marks • 1 Hour duration • Merit Counted (-1 negative mark)' },
        { name: 'Section-III: Computer Knowledge Test (20 Qs / 60M)', details: '15 Minutes duration • Qualifying in nature (Higher cutoff for designated posts)' },
        { name: 'Section-IV: Data Entry Speed Test (DEST)', details: '2000 key depressions in 15 mins • Qualifying in nature' },
        { name: 'Paper-II: Statistics (100 Qs / 200M)', details: 'For Junior Statistical Officer (JSO) & Statistical Investigator posts only • 2 Hours' },
      ]
    },
    physicalSkillTest: 'Physical test applies only for Inspector (Central Excise/Examiner/Preventive Officer) and Sub-Inspector in CBI/NIA/CBN.',
    status2026: 'Exam Calendar Announced • Tier-I Scheduled'
  },
  {
    id: 'chsl',
    code: 'CHSL',
    name: 'SSC CHSL',
    fullName: 'Combined Higher Secondary (10+2) Level Examination',
    qualification: '12th Standard or equivalent from a recognized Board',
    ageLimit: '18–27 Years',
    payLevel: 'Pay Level 2, Level 4 & Level 5 (₹19,900 to ₹92,300)',
    approxSalary: '₹32,000 to ₹52,000 / month (approx. in-hand)',
    tentativeVacancies: '3,712 (Tentative for current cycle)',
    stages: ['Tier-I (Computer Based Test)', 'Tier-II (Objective & Skill/Typing Test)', 'Document Verification'],
    examSummary: 'Recruitment for Lower Division Clerk (LDC), Junior Secretariat Assistant (JSA), Data Entry Operator (DEO), and DEO Grade A in central ministries.',
    tier1Pattern: {
      questions: 100,
      marks: 200,
      durationMinutes: 60,
      negativeMarking: '-0.50 marks per incorrect answer',
      sections: [
        { name: 'English Language (Basic Knowledge)', qCount: 25, marks: 50 },
        { name: 'General Intelligence', qCount: 25, marks: 50 },
        { name: 'Quantitative Aptitude (Basic Arithmetic)', qCount: 25, marks: 50 },
        { name: 'General Awareness', qCount: 25, marks: 50 },
      ]
    },
    tier2Pattern: {
      summary: 'Tier-II consists of Section-I, II, III (CBT) and Section-IV (Skill/Typing Test).',
      papers: [
        { name: 'Section-I: Math (30 Qs / 90M) + Reasoning (30 Qs / 90M)', details: '60 Qs / 180 Marks • 1 Hour duration • Merit Counted (-1 negative mark)' },
        { name: 'Section-II: English (40 Qs / 120M) + GA (20 Qs / 60M)', details: '60 Qs / 180 Marks • 1 Hour duration • Merit Counted (-1 negative mark)' },
        { name: 'Section-III: Computer Knowledge Module (15 Qs / 45M)', details: '15 Minutes • Qualifying in nature' },
        { name: 'Section-IV: Skill Test for DEO (15 mins) / Typing Test for LDC/JSA (10 mins)', details: 'Qualifying speed requirement: 35 wpm in English or 30 wpm in Hindi' },
      ]
    },
    physicalSkillTest: 'Skill Test for DEO; Typing Test for LDC/JSA.',
    status2026: 'Notification Released • Schedule Active'
  },
  {
    id: 'mts',
    code: 'MTS',
    name: 'SSC MTS & Havaldar',
    fullName: 'Multi-Tasking (Non-Technical) Staff and Havaldar (CBIC & CBN)',
    qualification: 'Matriculation (10th Pass) from a recognized Board',
    ageLimit: '18–25 Years (MTS) / 18–27 Years (Havaldar & specific MTS cadres)',
    payLevel: 'Pay Level 1 (₹18,000 to ₹56,900)',
    approxSalary: '₹26,000 to ₹34,000 / month (approx. in-hand)',
    tentativeVacancies: '9,583 (MTS: 6,144 | Havaldar: 3,439)',
    stages: ['Computer Based Examination (Session-I + Session-II)', 'PET/PST (For Havaldar in CBIC/CBN only)', 'Document Verification'],
    examSummary: 'Entry-level central government positions for General Administration, Record Maintenance, and Security/Field roles (Havaldar).',
    tier1Pattern: {
      questions: 90,
      marks: 270,
      durationMinutes: 90,
      negativeMarking: 'Session-I: No Negative Marking | Session-II: -1 Mark per wrong answer',
      sections: [
        { name: 'Session-I: Numerical & Mathematical Ability', qCount: 20, marks: 60 },
        { name: 'Session-I: Reasoning Ability & Problem Solving', qCount: 20, marks: 60 },
        { name: 'Session-II: General Awareness (Merit Counted)', qCount: 25, marks: 75 },
        { name: 'Session-II: English Language & Comprehension (Merit Counted)', qCount: 25, marks: 75 },
      ]
    },
    physicalSkillTest: 'PET for Havaldar: Walking 1600m in 15 min (Male) / 1km in 20 min (Female). Ordinary MTS has NO physical test.',
    status2026: 'Session Window Active • Admit Cards Available'
  },
  {
    id: 'gd',
    code: 'GD',
    name: 'SSC GD Constable',
    fullName: 'Constable (GD) in CAPFs, SSF, Rifleman (GD) in Assam Rifles & Sepoy in NCB',
    qualification: 'Matriculation (10th Pass) from a recognized Board',
    ageLimit: '18–23 Years (Relaxations: OBC +3, SC/ST +5)',
    payLevel: 'Pay Level 3 (₹21,700 to ₹69,100) / Sepoy Level 1',
    approxSalary: '₹30,000 to ₹40,000 / month (approx. in-hand)',
    tentativeVacancies: '39,481 (Tentative across BSF, CISF, CRPF, SSB, ITBP, AR, SSF)',
    stages: ['Computer Based Examination (80 Qs / 160M)', 'Physical Efficiency Test (PET)', 'Physical Standard Test (PST)', 'Detailed Medical Examination (DME)', 'Document Verification'],
    examSummary: 'Paramilitary and armed border force recruitment across BSF, CISF, CRPF, ITBP, SSB, Assam Rifles, SSF, and Narcotics Control Bureau.',
    tier1Pattern: {
      questions: 80,
      marks: 160,
      durationMinutes: 60,
      negativeMarking: '-0.25 / -0.50 marks per incorrect answer as per notification',
      sections: [
        { name: 'General Intelligence & Reasoning', qCount: 20, marks: 40 },
        { name: 'General Knowledge & General Awareness', qCount: 20, marks: 40 },
        { name: 'Elementary Mathematics', qCount: 20, marks: 40 },
        { name: 'English / Hindi', qCount: 20, marks: 40 },
      ]
    },
    physicalSkillTest: 'PET: 5 km run in 24 mins (Male) / 1.6 km in 8.5 mins (Female). PST: Height 170 cm (Male) / 157 cm (Female).',
    status2026: 'Notification Announced • Application Window Open'
  },
  {
    id: 'cpo',
    code: 'CPO',
    name: 'SSC CPO',
    fullName: 'Sub-Inspector in Delhi Police and Central Armed Police Forces (CAPFs)',
    qualification: 'Bachelor\'s Degree from a recognized University (+ Driving License for Delhi Police SI)',
    ageLimit: '20–25 Years',
    payLevel: 'Pay Level 6 (₹35,400 to ₹1,12,400)',
    approxSalary: '₹55,000 to ₹68,000 / month (approx. in-hand)',
    tentativeVacancies: '4,187 (Tentative across Delhi Police SI & CAPFs)',
    stages: ['Paper-I (Computer Based Test)', 'Physical Endurance Test (PET) / PST (Qualifying)', 'Paper-II (English Language & Comprehension)', 'Medical Examination (DME)', 'Final Document Verification'],
    examSummary: 'Officer-level entry for Sub-Inspectors in Delhi Police, BSF, CISF, CRPF, ITBP, and SSB.',
    tier1Pattern: {
      questions: 200,
      marks: 200,
      durationMinutes: 120,
      negativeMarking: '-0.25 marks per incorrect answer',
      sections: [
        { name: 'General Intelligence & Reasoning', qCount: 50, marks: 50 },
        { name: 'General Knowledge & General Awareness', qCount: 50, marks: 50 },
        { name: 'Quantitative Aptitude', qCount: 50, marks: 50 },
        { name: 'English Comprehension', qCount: 50, marks: 50 },
      ]
    },
    tier2Pattern: {
      summary: 'Paper-II is conducted after qualifying PET/PST.',
      papers: [
        { name: 'Paper-II: English Language & Comprehension (200 Qs / 200 Marks)', details: '2 Hours duration • Merit Counted • Tests advanced grammar, vocabulary, and error detection.' }
      ]
    },
    physicalSkillTest: 'PET: 100m sprint in 16s, 1.6km run in 6.5 mins, Long Jump (3.65m), High Jump (1.2m), Shot Put (4.5m) for Male.',
    status2026: 'Paper-I Result Declared • PET/PST Stage Active'
  },
  {
    id: 'je',
    code: 'JE',
    name: 'SSC JE',
    fullName: 'Junior Engineer (Civil, Mechanical & Electrical) Examination',
    qualification: 'Degree or Diploma in Civil / Mechanical / Electrical Engineering',
    ageLimit: 'Up to 30 / 32 Years (Department-wise)',
    payLevel: 'Pay Level 6 (₹35,400 to ₹1,12,400)',
    approxSalary: '₹52,000 to ₹65,000 / month (approx. in-hand)',
    tentativeVacancies: '1,765 (Tentative in CPWD, MES, CWC, BRO)',
    stages: ['Paper-I (Computer Based Test)', 'Paper-II (Computer Based Technical Test)', 'Document Verification'],
    examSummary: 'Technical engineering recruitments in CPWD, Military Engineer Services (MES), Central Water Commission (CWC), and Border Roads Organisation (BRO).',
    tier1Pattern: {
      questions: 200,
      marks: 200,
      durationMinutes: 120,
      negativeMarking: '-0.25 marks per incorrect answer',
      sections: [
        { name: 'General Intelligence & Reasoning', qCount: 50, marks: 50 },
        { name: 'General Awareness', qCount: 50, marks: 50 },
        { name: 'Part-A: Civil & Structural OR Part-B: Electrical OR Part-C: Mechanical', qCount: 100, marks: 100 },
      ]
    },
    tier2Pattern: {
      summary: 'Paper-II is a technical discipline-specific CBT.',
      papers: [
        { name: 'Paper-II: Technical Engineering Subject (100 Qs / 300 Marks)', details: '100 Qs • 300 Marks (3 marks per question, -1 negative) • 2 Hours duration' }
      ]
    },
    physicalSkillTest: 'Physical & medical standards apply for BRO posts.',
    status2026: 'Paper-I Conducted • Paper-II Scheduled'
  },
  {
    id: 'steno',
    code: 'STENO',
    name: 'SSC Stenographer',
    fullName: 'Stenographer Grade \'C\' (Group B Non-Gazetted) and Grade \'D\' (Group C)',
    qualification: '12th Standard pass from a recognized Board',
    ageLimit: '18–30 Years (Grade C) / 18–27 Years (Grade D)',
    payLevel: 'Grade C: Level 6 (₹35,400) / Level 4 (₹25,500) | Grade D: Level 4 (₹25,500)',
    approxSalary: '₹36,000 to ₹58,000 / month',
    tentativeVacancies: '2,006 (Tentative)',
    stages: ['Computer Based Examination (200 Qs / 200M)', 'Skill Test in Stenography (Qualifying)', 'Document Verification'],
    examSummary: 'Stenographer positions in central ministries, departments, and subordinate offices across India.',
    tier1Pattern: {
      questions: 200,
      marks: 200,
      durationMinutes: 120,
      negativeMarking: '-0.25 marks per incorrect answer',
      sections: [
        { name: 'General Intelligence & Reasoning', qCount: 50, marks: 50 },
        { name: 'General Awareness', qCount: 50, marks: 50 },
        { name: 'English Language & Comprehension', qCount: 100, marks: 100 },
      ]
    },
    physicalSkillTest: 'Skill Test in Steno: Dictation for 10 mins @ 100 wpm (Grade C) / 80 wpm (Grade D). Transcription on computer.',
    status2026: 'Exam Calendar Released • Active'
  },
  {
    id: 'jht',
    code: 'JHT',
    name: 'SSC JHT',
    fullName: 'Junior Hindi Translator, Junior Translation Officer and Senior Hindi Translator',
    qualification: 'Master\'s Degree in Hindi/English with English/Hindi as compulsory elective or medium of exam',
    ageLimit: '18–30 Years',
    payLevel: 'Pay Level 6 (JHT/JTO) to Pay Level 7 (SHT)',
    approxSalary: '₹48,000 to ₹65,000 / month',
    tentativeVacancies: '312 (Tentative)',
    stages: ['Paper-I (CBT)', 'Paper-II (Descriptive Translation & Essay)', 'Document Verification'],
    examSummary: 'Translation and Rajbhasha implementation officers across central government ministries and armed forces headquarters.',
    tier1Pattern: {
      questions: 200,
      marks: 200,
      durationMinutes: 120,
      negativeMarking: '-0.25 marks per incorrect answer',
      sections: [
        { name: 'General Hindi', qCount: 100, marks: 100 },
        { name: 'General English', qCount: 100, marks: 100 },
      ]
    },
    tier2Pattern: {
      summary: 'Paper-II is a descriptive written test.',
      papers: [
        { name: 'Paper-II: Translation & Essay (200 Marks / 2 Hours)', details: 'Translation of passages from Hindi to English & English to Hindi, plus essays in both languages.' }
      ]
    },
    status2026: 'Notification Schedule Available'
  },
  {
    id: 'selection_posts',
    code: 'PHASE',
    name: 'SSC Selection Posts',
    fullName: 'Phase Selection Posts (Matriculation, Higher Secondary, and Graduate Levels)',
    qualification: 'Matriculation (10th) / Higher Secondary (12th) / Degree depending on post code',
    ageLimit: '18–30 / 18–35 Years (Post Code Specific)',
    payLevel: 'Pay Level 1 to Level 7 (Post-wise)',
    approxSalary: '₹25,000 to ₹70,000 / month depending on post code',
    tentativeVacancies: '2,049 (Phase-XII / Phase-XIII cycles)',
    stages: ['Computer Based Examination (Level Specific)', 'Skill Test / Trade Test (if prescribed for post)', 'Scrutiny of Documents'],
    examSummary: 'Diverse specialized technical and non-technical recruitments across 9 regional SSC offices for specific central ministries.',
    tier1Pattern: {
      questions: 100,
      marks: 200,
      durationMinutes: 60,
      negativeMarking: '-0.50 marks per incorrect answer',
      sections: [
        { name: 'General Intelligence', qCount: 25, marks: 50 },
        { name: 'General Awareness', qCount: 25, marks: 50 },
        { name: 'Quantitative Aptitude (Basic Arithmetic / Advanced based on level)', qCount: 25, marks: 50 },
        { name: 'English Language (Basic Knowledge)', qCount: 25, marks: 50 },
      ]
    },
    physicalSkillTest: 'Trade Test / Typing / Driving test prescribed on a per-post code basis.',
    status2026: 'Phase Examination Cycle Active'
  }
];

// OFFICIAL SSC CUTOFF BENCHMARKS (DIRECT FROM SSC RESULT WRITE-UPS)
export const SSC_CUTOFF_ARCHIVE: SSCCutoff[] = [
  // CGL Tier-I (List 3: All other posts)
  { exam: 'SSC CGL', year: '2024', stage: 'Tier-I', postList: 'List 3 (All Posts other than JSO/SI)', category: 'General / UR', cutoff: '153.28 / 200', candidatesAvailable: '14,874', source: 'SSC CGL Tier-I Official Write-up' },
  { exam: 'SSC CGL', year: '2024', stage: 'Tier-I', postList: 'List 3 (All Posts other than JSO/SI)', category: 'OBC', cutoff: '146.56 / 200', candidatesAvailable: '38,206', source: 'SSC CGL Tier-I Official Write-up' },
  { exam: 'SSC CGL', year: '2024', stage: 'Tier-I', postList: 'List 3 (All Posts other than JSO/SI)', category: 'EWS', cutoff: '143.20 / 200', candidatesAvailable: '20,410', source: 'SSC CGL Tier-I Official Write-up' },
  { exam: 'SSC CGL', year: '2024', stage: 'Tier-I', postList: 'List 3 (All Posts other than JSO/SI)', category: 'SC', cutoff: '126.85 / 200', candidatesAvailable: '24,198', source: 'SSC CGL Tier-I Official Write-up' },
  { exam: 'SSC CGL', year: '2024', stage: 'Tier-I', postList: 'List 3 (All Posts other than JSO/SI)', category: 'ST', cutoff: '118.42 / 200', candidatesAvailable: '11,432', source: 'SSC CGL Tier-I Official Write-up' },

  // CGL Tier-I (List 1: JSO)
  { exam: 'SSC CGL', year: '2024', stage: 'Tier-I', postList: 'List 1 (Junior Statistical Officer)', category: 'General / UR', cutoff: '172.50 / 200', candidatesAvailable: '420', source: 'SSC CGL Tier-I Official Write-up' },
  { exam: 'SSC CGL', year: '2024', stage: 'Tier-I', postList: 'List 1 (Junior Statistical Officer)', category: 'OBC', cutoff: '165.80 / 200', candidatesAvailable: '1,120', source: 'SSC CGL Tier-I Official Write-up' },
  { exam: 'SSC CGL', year: '2024', stage: 'Tier-I', postList: 'List 1 (Junior Statistical Officer)', category: 'EWS', cutoff: '166.12 / 200', candidatesAvailable: '580', source: 'SSC CGL Tier-I Official Write-up' },

  // CHSL Tier-I
  { exam: 'SSC CHSL', year: '2024', stage: 'Tier-I', postList: 'LDC / JSA Posts', category: 'General / UR', cutoff: '157.72 / 200', candidatesAvailable: '8,420', source: 'SSC CHSL Tier-I Official Result' },
  { exam: 'SSC CHSL', year: '2024', stage: 'Tier-I', postList: 'LDC / JSA Posts', category: 'OBC', cutoff: '156.40 / 200', candidatesAvailable: '14,200', source: 'SSC CHSL Tier-I Official Result' },
  { exam: 'SSC CHSL', year: '2024', stage: 'Tier-I', postList: 'LDC / JSA Posts', category: 'EWS', cutoff: '150.25 / 200', candidatesAvailable: '7,100', source: 'SSC CHSL Tier-I Official Result' },
  { exam: 'SSC CHSL', year: '2024', stage: 'Tier-I', postList: 'LDC / JSA Posts', category: 'SC', cutoff: '136.42 / 200', candidatesAvailable: '8,900', source: 'SSC CHSL Tier-I Official Result' },
  { exam: 'SSC CHSL', year: '2024', stage: 'Tier-I', postList: 'LDC / JSA Posts', category: 'ST', cutoff: '127.18 / 200', candidatesAvailable: '4,100', source: 'SSC CHSL Tier-I Official Result' },

  // MTS & Havaldar
  { exam: 'SSC MTS', year: '2024', stage: 'Session-II Merit', postList: 'MTS (Age 18-25)', category: 'General / UR', cutoff: '132.50 / 150', candidatesAvailable: 'State-wise allocation', source: 'SSC MTS Final Result Write-up' },
  { exam: 'SSC MTS', year: '2024', stage: 'Session-II Merit', postList: 'MTS (Age 18-25)', category: 'OBC', cutoff: '130.20 / 150', candidatesAvailable: 'State-wise allocation', source: 'SSC MTS Final Result Write-up' },
  { exam: 'SSC MTS', year: '2024', stage: 'Session-II Merit', postList: 'Havaldar in CBIC/CBN', category: 'General / UR', cutoff: '135.80 / 150', candidatesAvailable: 'Qualified for PET/PST', source: 'SSC MTS/Havaldar Result' },

  // CPO Paper-I
  { exam: 'SSC CPO', year: '2024', stage: 'Paper-I', postList: 'Male Candidates', category: 'General / UR', cutoff: '138.50 / 200', candidatesAvailable: '7,430', source: 'SSC CPO Paper-I Write-up' },
  { exam: 'SSC CPO', year: '2024', stage: 'Paper-I', postList: 'Male Candidates', category: 'OBC', cutoff: '134.20 / 200', candidatesAvailable: '18,500', source: 'SSC CPO Paper-I Write-up' },
  { exam: 'SSC CPO', year: '2024', stage: 'Paper-I', postList: 'Female Candidates', category: 'General / UR', cutoff: '143.80 / 200', candidatesAvailable: '1,200', source: 'SSC CPO Paper-I Write-up' },

  // GD Constable (All India SSF / Force-wise Sample)
  { exam: 'SSC GD', year: '2024', stage: 'CBE', postList: 'SSF (All India Male)', category: 'General / UR', cutoff: '149.20 / 160', candidatesAvailable: 'All India Merit', source: 'SSC GD CBE Cutoff Notice' },
  { exam: 'SSC GD', year: '2024', stage: 'CBE', postList: 'SSF (All India Male)', category: 'OBC', cutoff: '148.60 / 160', candidatesAvailable: 'All India Merit', source: 'SSC GD CBE Cutoff Notice' },
  { exam: 'SSC GD', year: '2024', stage: 'CBE', postList: 'General Area (State-wise avg)', category: 'General / UR', cutoff: '115.00 – 138.00 / 160', candidatesAvailable: 'State quota', source: 'SSC GD State-wise Lists' },

  // JE Paper-I
  { exam: 'SSC JE', year: '2024', stage: 'Paper-I', postList: 'Civil Engineering', category: 'General / UR', cutoff: '122.91 / 200', candidatesAvailable: '3,800', source: 'SSC JE Result Write-up' },
  { exam: 'SSC JE', year: '2024', stage: 'Paper-I', postList: 'Electrical / Mechanical', category: 'General / UR', cutoff: '135.40 / 200', candidatesAvailable: '2,100', source: 'SSC JE Result Write-up' },
];

// POPULAR SSC POSTS DIRECTORY
export const SSC_POPULAR_POSTS: SSCPost[] = [
  { exam: 'SSC CGL', postName: 'Assistant Section Officer (ASO)', department: 'Central Secretariat Service (CSS) / MEA / IB', payLevel: 'Level 7 (₹44,900 - ₹1,42,400)', classification: 'Group B (Non-Gazetted)', ageLimit: '20-30 Years', color: 'border-blue-200 bg-blue-50/40 text-blue-900' },
  { exam: 'SSC CGL', postName: 'Inspector of Income Tax', department: 'Central Board of Direct Taxes (CBDT)', payLevel: 'Level 7 (₹44,900 - ₹1,42,400)', classification: 'Group B (Non-Gazetted)', ageLimit: '18-30 Years', color: 'border-emerald-200 bg-emerald-50/40 text-emerald-900' },
  { exam: 'SSC CGL', postName: 'Inspector (Central Excise / GST)', department: 'Central Board of Indirect Taxes & Customs (CBIC)', payLevel: 'Level 7 (₹44,900 - ₹1,42,400)', classification: 'Group B (Non-Gazetted)', ageLimit: '18-30 Years', color: 'border-amber-200 bg-amber-50/40 text-amber-900' },
  { exam: 'SSC CGL', postName: 'Assistant Enforcement Officer (AEO)', department: 'Directorate of Enforcement (ED)', payLevel: 'Level 7 (₹44,900 - ₹1,42,400)', classification: 'Group B (Non-Gazetted)', ageLimit: '18-30 Years', color: 'border-indigo-200 bg-indigo-50/40 text-indigo-900' },
  { exam: 'SSC CGL', postName: 'Sub-Inspector in CBI', department: 'Central Bureau of Investigation', payLevel: 'Level 7 (₹44,900 - ₹1,42,400)', classification: 'Group B (Non-Gazetted)', ageLimit: '20-30 Years', color: 'border-purple-200 bg-purple-50/40 text-purple-900' },
  { exam: 'SSC CGL', postName: 'Tax Assistant (TA)', department: 'CBDT / CBIC', payLevel: 'Level 4 (₹25,500 - ₹81,100)', classification: 'Group C', ageLimit: '18-27 Years', color: 'border-slate-200 bg-slate-50 text-slate-900' },
  { exam: 'SSC CHSL', postName: 'Data Entry Operator (DEO / DEO Gr A)', department: 'CAG / Ministries / Departments', payLevel: 'Level 4 (₹25,500) / Level 5 (₹29,200)', classification: 'Group C', ageLimit: '18-27 Years', color: 'border-blue-200 bg-blue-50/40 text-blue-900' },
  { exam: 'SSC CHSL', postName: 'Lower Division Clerk (LDC) / JSA', department: 'Central Ministries & Armed Forces HQ', payLevel: 'Level 2 (₹19,900 - ₹63,200)', classification: 'Group C', ageLimit: '18-27 Years', color: 'border-slate-200 bg-slate-50 text-slate-900' },
  { exam: 'SSC CPO', postName: 'Sub-Inspector in Delhi Police', department: 'Delhi Police (MHA)', payLevel: 'Level 6 (₹35,400 - ₹1,12,400)', classification: 'Group C (Sub-Inspector)', ageLimit: '20-25 Years', color: 'border-rose-200 bg-rose-50/40 text-rose-900' },
  { exam: 'SSC CPO', postName: 'Sub-Inspector (GD) in CAPFs', department: 'BSF, CISF, CRPF, ITBP, SSB', payLevel: 'Level 6 (₹35,400 - ₹1,12,400)', classification: 'Group B (Non-Gazetted)', ageLimit: '20-25 Years', color: 'border-emerald-200 bg-emerald-50/40 text-emerald-900' },
  { exam: 'SSC GD', postName: 'Constable (General Duty)', department: 'BSF, CISF, CRPF, SSB, ITBP, AR, SSF', payLevel: 'Level 3 (₹21,700 - ₹69,100)', classification: 'Group C (Paramilitary)', ageLimit: '18-23 Years', color: 'border-amber-200 bg-amber-50/40 text-amber-900' },
  { exam: 'SSC MTS', postName: 'Multi-Tasking Staff (MTS)', department: 'Various Central Govt Offices', payLevel: 'Level 1 (₹18,000 - ₹56,900)', classification: 'Group C (Non-Technical)', ageLimit: '18-25 / 18-27 Years', color: 'border-slate-200 bg-slate-50 text-slate-900' },
  { exam: 'SSC MTS', postName: 'Havaldar in CBIC / CBN', department: 'CBIC / Central Bureau of Narcotics', payLevel: 'Level 1 (₹18,000 - ₹56,900)', classification: 'Group C', ageLimit: '18-27 Years', color: 'border-indigo-200 bg-indigo-50/40 text-indigo-900' },
  { exam: 'SSC JE', postName: 'Junior Engineer (Civil/Elec/Mech)', department: 'CPWD, MES, CWC, BRO', payLevel: 'Level 6 (₹35,400 - ₹1,12,400)', classification: 'Group B (Non-Gazetted)', ageLimit: 'Up to 30/32 Years', color: 'border-purple-200 bg-purple-50/40 text-purple-900' },
];
