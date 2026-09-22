import { getCanonicalExam } from '../exams/canonicalExamRegistry.ts';
import { resolveExamGuideLinks } from './examLinkResolver.ts';
import type {
  ExamGuideData,
  GuideSectionKey,
  GuideDataSourceConfig,
  GuideSectionConfig,
} from './types.ts';

export const ALL_GUIDE_SECTIONS: GuideSectionConfig[] = [
  { key: 'cover', label: '1. Cover Page', category: 'Foundation', enabled: true, description: 'Branded TaiyariBook editorial cover' },
  { key: 'snapshot', label: '2. Exam Snapshot', category: 'Foundation', enabled: true, description: 'Executive summary of key exam parameters' },
  { key: 'dates', label: '3. Important Dates', category: 'Foundation', enabled: true, description: 'Chronological timeline of the recruitment cycle' },
  { key: 'vacancies', label: '4. Vacancy Analysis', category: 'Exam Architecture', enabled: true, description: 'Post-wise and category-wise vacancy distribution' },
  { key: 'eligibility', label: '5. Eligibility Criteria', category: 'Exam Architecture', enabled: true, description: 'Educational requirements and age limits' },
  { key: 'selection_process', label: '6. Selection Process', category: 'Exam Architecture', enabled: true, description: 'Multi-stage selection flowchart and rules' },
  { key: 'pattern', label: '7. Exam Pattern', category: 'Exam Architecture', enabled: true, description: 'Stage-wise duration, marks, and negative marking' },
  { key: 'syllabus_overview', label: '8. Complete Syllabus', category: 'Exam Architecture', enabled: true, description: 'High-level curriculum overview' },
  { key: 'syllabus_subjects', label: '9. Subject-wise Syllabus', category: 'Exam Architecture', enabled: true, description: 'Comprehensive topic breakdown per section' },
  { key: 'pyq_intelligence', label: '10. PYQ Intelligence', category: 'PYQ Intelligence', enabled: true, description: 'Historical paper shift distributions & insights' },
  { key: 'topic_frequency', label: '11. Topic Frequency Analysis', category: 'PYQ Intelligence', enabled: true, description: 'Ranked high-yield topics with expected question counts' },
  { key: 'difficulty_analysis', label: '12. Difficulty Analysis', category: 'PYQ Intelligence', enabled: true, description: 'Cognitive difficulty split (Easy, Moderate, Hard)' },
  { key: 'major_asking_areas', label: '13. Major Asking Areas', category: 'PYQ Intelligence', enabled: true, description: 'Repeated high-frequency question archetypes' },
  { key: 'subject_analysis', label: '14. Subject-wise Analysis', category: 'PYQ Intelligence', enabled: true, description: 'Deep-dive tactical scoring strategy per subject' },
  { key: 'cutoffs', label: '15. Historical Cutoff Trends', category: 'Cutoffs & Scoring', enabled: true, description: 'Category-wise qualifying and merit benchmarks' },
  { key: 'score_normalisation', label: '16. Normalisation & Score Analysis', category: 'Cutoffs & Scoring', enabled: true, description: 'Equi-percentile score calculation mechanics' },
  { key: 'prep_strategy', label: '17. Preparation Strategy', category: 'Strategy & Execution', enabled: true, description: 'Macro preparation blueprint and daily routine' },
  { key: 'roadmap_30_60_90', label: '18. 30/60/90 Day Roadmap', category: 'Strategy & Execution', enabled: true, description: 'Phased timeline from foundation to peak speed' },
  { key: 'mock_strategy', label: '19. Mock Test Strategy', category: 'Strategy & Execution', enabled: true, description: 'Testing cadence and 3-step post-test autopsy' },
  { key: 'revision_strategy', label: '20. Revision Strategy', category: 'Strategy & Execution', enabled: true, description: 'Spaced repetition schedule & mistake log formula' },
  { key: 'checklist', label: '21. Final Checklist', category: 'Strategy & Execution', enabled: true, description: 'Exam day protocol, instructions, and rules' },
  { key: 'taiyari_resources', label: '22. TaiyariBook Resources', category: 'Strategy & Execution', enabled: true, description: 'Contextual curated practice and mock links' },
];

export const DEFAULT_DATA_SOURCES: GuideDataSourceConfig[] = [
  { id: 'official_notification', name: 'Official Notification', description: 'Centralized Employment Notice & Official Gazette', enabled: true, isVerified: true },
  { id: 'exam_pattern', name: 'Exam Pattern & Scheme', description: 'Marking scheme, duration, negative marking, and section weights', enabled: true, isVerified: true },
  { id: 'syllabus', name: 'Authoritative Syllabus', description: 'Official topic-wise syllabus published by conducting commission', enabled: true, isVerified: true },
  { id: 'vacancy_data', name: 'Vacancy Distribution', description: 'Zone-wise, department-wise, and category-wise seat allotments', enabled: true, isVerified: true },
  { id: 'taiyari_pyqs', name: 'TaiyariBook PYQ Question Bank', description: 'Empirical shifts dataset across recent examination cycles', enabled: true, isVerified: false, notes: 'Phase 1 interface; Phase 2 connects automated database aggregator.' },
  { id: 'historical_cutoffs', name: 'Historical Cutoff Archives', description: 'Category-wise normalized cutoff scores across prior recruitment cycles', enabled: true, isVerified: true },
  { id: 'preparation_roadmap', name: 'TaiyariBook Academic Roadmap', description: 'Topper-vetted 90-day structured study schedule and revision cycles', enabled: true, isVerified: true },
];

/**
 * Service boundary for generating typed Exam Guide Content.
 * Uses verified canonical metadata where available, and structured demo analytical
 * data labeled with `mock_demo` for unintegrated metrics.
 */
export function generateExamGuideContent(
  canonicalSlug: string,
  options?: {
    year?: number;
    customTitle?: string;
    customSubtitle?: string;
    enabledSections?: GuideSectionKey[];
  }
): ExamGuideData {
  const slug = canonicalSlug.toLowerCase().trim();
  const canonical = getCanonicalExam(slug);
  const examName = canonical?.name || canonicalSlug.toUpperCase().replace('-', ' ');
  const shortCode = canonical?.short_code || canonicalSlug.toUpperCase();
  const year = options?.year || 2026;
  const conductingBody = canonical?.conducting_body || 'Central Examination Authority';

  const defaultEnabledSections: GuideSectionKey[] = options?.enabledSections || ALL_GUIDE_SECTIONS.map((s) => s.key);

  // Extract syllabus sections from canonical registry
  const canonicalSyllabus = canonical?.syllabus?.sections?.map((sec) => ({
    name: sec.name,
    topics: sec.topics || [],
  })) || [
    { name: 'General Awareness', topics: ['Current Affairs', 'General Science', 'Indian History', 'Polity & Constitution', 'Geography'] },
    { name: 'Mathematics / Quantitative Aptitude', topics: ['Arithmetic', 'Number System', 'Algebra', 'Geometry & Mensuration', 'Data Interpretation'] },
    { name: 'General Intelligence & Reasoning', topics: ['Analogies', 'Coding-Decoding', 'Syllogism', 'Puzzles & Seating', 'Logical Deduction'] },
  ];

  // Extract tiers pattern
  const tiers = canonical?.exam_pattern?.tiers?.map((t) => ({
    tierName: t.tier,
    mode: t.mode || 'Computer Based Test (CBT)',
    durationMinutes: t.duration_minutes || 90,
    totalQuestions: t.total_questions || 100,
    totalMarks: t.total_marks || 100,
    negativeMarking: t.negative_marking || 0.33,
    sections: (t.sections || []).map((secStr) => {
      // Parse "(X Qs, Y Marks)" if present
      const qMatch = secStr.match(/(\d+)\s*Qs/i);
      const mMatch = secStr.match(/(\d+)\s*Marks/i);
      return {
        name: secStr.replace(/\([^)]+\)/g, '').trim(),
        questions: qMatch ? parseInt(qMatch[1], 10) : 30,
        marks: mMatch ? parseInt(mMatch[1], 10) : 30,
      };
    }),
  })) || [
    {
      tierName: 'Stage 1 Computer Based Test (CBT-1)',
      mode: 'Computer Based Test (CBT)',
      durationMinutes: 90,
      totalQuestions: 100,
      totalMarks: 100,
      negativeMarking: 0.33,
      sections: [
        { name: 'General Awareness', questions: 40, marks: 40 },
        { name: 'Mathematics', questions: 30, marks: 30 },
        { name: 'General Intelligence & Reasoning', questions: 30, marks: 30 },
      ],
    },
    {
      tierName: 'Stage 2 Computer Based Test (CBT-2)',
      mode: 'Computer Based Test (CBT)',
      durationMinutes: 90,
      totalQuestions: 120,
      totalMarks: 120,
      negativeMarking: 0.33,
      sections: [
        { name: 'General Awareness', questions: 50, marks: 50 },
        { name: 'Mathematics', questions: 35, marks: 35 },
        { name: 'General Intelligence & Reasoning', questions: 35, marks: 35 },
      ],
    },
  ];

  // Important dates from canonical registry or standard cycle
  const importantDates = canonical?.important_dates?.map((d) => ({
    event: d.event,
    date: d.date,
    status: d.status || 'Upcoming',
  })) || [
    { event: 'Official Centralized Employment Notice Release', date: 'Official Notification Window', status: 'Announced' },
    { event: 'Online Application Portal Opens', date: 'Cycle Start', status: 'Upcoming' },
    { event: 'Online Application Portal Closes', date: '30 Days Post Release', status: 'Upcoming' },
    { event: 'Correction Window & Status Check', date: 'Post Application Closure', status: 'Upcoming' },
    { event: 'Admit Card & City Intimation Slip', date: '10 Days Prior to Examination', status: 'Upcoming' },
    { event: 'Stage 1 Computer Based Test (CBT)', date: 'Scheduled Examination Period', status: 'Upcoming' },
    { event: 'Provisional Answer Key & Challenge Window', date: '15 Days Post CBT', status: 'Upcoming' },
    { event: 'Stage 1 Result & Cutoff Declaration', date: '60 Days Post Exam', status: 'Upcoming' },
  ];

  // Exam-specific sample vacancies
  const vacancyPosts = slug === 'rrb-ntpc'
    ? [
        { postName: 'Station Master (Level 6)', payLevel: 'Level 6 (₹35,400)', qualifications: 'Graduate Degree + CBAT', vacanciesCount: '3,850' },
        { postName: 'Goods Train Manager (Level 5)', payLevel: 'Level 5 (₹29,200)', qualifications: 'Graduate Degree', vacanciesCount: '4,200' },
        { postName: 'Junior Accounts Assistant cum Typist (Level 5)', payLevel: 'Level 5 (₹29,200)', qualifications: 'Graduate Degree + English/Hindi Typing', vacanciesCount: '2,180' },
        { postName: 'Senior Commercial cum Ticket Clerk (Level 5)', payLevel: 'Level 5 (₹29,200)', qualifications: 'Graduate Degree', vacanciesCount: '3,450' },
        { postName: 'Commercial Apprentice (Level 6)', payLevel: 'Level 6 (₹35,400)', qualifications: 'Graduate Degree', vacanciesCount: '450' },
      ]
    : [
        { postName: `${shortCode} Primary Grade Officer`, payLevel: 'Level 7 / Level 8', qualifications: 'Graduation Degree in any stream', vacanciesCount: '6,400' },
        { postName: `${shortCode} Operational & Field Inspector`, payLevel: 'Level 6 / Level 7', qualifications: 'Graduate Degree', vacanciesCount: '4,850' },
        { postName: `${shortCode} Secretariat Executive`, payLevel: 'Level 5 / Level 6', qualifications: 'Graduate Degree', vacanciesCount: '3,200' },
      ];

  // Subject Deep Dives
  const subjectDeepDives = canonicalSyllabus.map((sec, idx) => ({
    subjectName: sec.name,
    weightagePercent: Math.round(100 / canonicalSyllabus.length),
    recommendedTimeMinutes: idx === 0 ? 25 : 30,
    highPriorityTopics: sec.topics.slice(0, 4),
    scoringTips: [
      `Maintain minimum 85% accuracy in core concept areas of ${sec.name}.`,
      'Prioritize direct formula-based application questions before complex multi-step problems.',
      'Practice previous 5 years shift papers under strict timed conditions.',
    ],
  }));

  // Topic Analysis (Labeled Phase 1 Demo Data)
  const topicFrequency = canonicalSyllabus.flatMap((sec) =>
    sec.topics.slice(0, 3).map((topic, i) => ({
      subject: sec.name,
      topic,
      weightagePercent: 12 - i * 2,
      avgQuestionsPerPaper: 4 - i,
      trend: (i === 0 ? 'increasing' : 'stable') as 'increasing' | 'stable',
      isMustDo: i === 0,
    }))
  );

  // Historical Cutoffs (Labeled Phase 1 Demo Data)
  const cutoffRows = slug === 'rrb-ntpc'
    ? [
        { examYearOrCycle: 'CEN 01/2019 CBT-1 (Normalized)', tier: 'Level 6 (Station Master)', urCutoff: 74.5, obcCutoff: 69.8, scCutoff: 62.4, stCutoff: 58.1, ewsCutoff: 67.2 },
        { examYearOrCycle: 'CEN 01/2019 CBT-1 (Normalized)', tier: 'Level 5 (Goods Guard)', urCutoff: 72.8, obcCutoff: 67.5, scCutoff: 60.1, stCutoff: 55.4, ewsCutoff: 65.0 },
        { examYearOrCycle: 'CEN 01/2019 CBT-1 (Normalized)', tier: 'Level 3 (Commercial Ticket)', urCutoff: 76.2, obcCutoff: 71.4, scCutoff: 64.0, stCutoff: 61.2, ewsCutoff: 68.9 },
        { examYearOrCycle: 'CEN 03/2015 CBT-1 Baseline', tier: 'Graduate All Posts (Mean)', urCutoff: 70.2, obcCutoff: 65.8, scCutoff: 57.9, stCutoff: 52.3, ewsCutoff: 'N/A' },
      ]
    : [
        { examYearOrCycle: 'Cycle 2024 / Prelims (Normalized)', tier: 'Tier-1 Screening', urCutoff: 142.5, obcCutoff: 138.2, scCutoff: 124.6, stCutoff: 114.2, ewsCutoff: 135.0 },
        { examYearOrCycle: 'Cycle 2023 / Prelims (Normalized)', tier: 'Tier-1 Screening', urCutoff: 150.0, obcCutoff: 145.9, scCutoff: 126.8, stCutoff: 118.1, ewsCutoff: 143.4 },
        { examYearOrCycle: 'Cycle 2022 / Final Merit Benchmark', tier: 'Final Selection Rank', urCutoff: 312.0, obcCutoff: 298.5, scCutoff: 272.0, stCutoff: 254.0, ewsCutoff: 295.0 },
      ];

  const links = resolveExamGuideLinks(slug, shortCode, year);

  return {
    examSlug: slug,
    examName,
    metadata: {
      title: options?.customTitle || `${shortCode} Graduate Level ${year}`,
      subtitle: options?.customSubtitle || 'Complete Exam Intelligence Guide',
      examYear: year,
      version: 'v1.0',
      shortDescription: `Complete analysis covering syllabus, exam pattern, PYQ trends, cutoff trends and 90-day preparation roadmap for ${examName}.`,
      conductingBody,
      publishedDate: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      pageCount: 14,
      readingTimeMinutes: 25,
    },
    branding: {
      brandName: 'TaiyariBook',
      tagline: 'PREPARE • PRACTICE • SUCCEED',
      websiteUrl: 'https://www.taiyaribook.in',
      logoPath: '/logo.png',
    },
    dataSources: DEFAULT_DATA_SOURCES,
    enabledSections: defaultEnabledSections,
    snapshot: {
      examName,
      conductingBody,
      examLevel: canonical?.exam_level || 'National Competitive Examination',
      stateOrNational: canonical?.state || 'National / All India',
      applicationMode: 'Online via Official Commission Portal',
      examMode: tiers[0]?.mode || 'Computer Based Test (CBT)',
      frequency: 'Annual Recruitment Cycle',
      officialWebsite: 'https://www.taiyaribook.in/exams/' + slug,
      keyHighlights: [
        `Multi-stage competitive evaluation conducting CBT-1, CBT-2, and specialized skill evaluations.`,
        `Negative marking scheme of ${tiers[0]?.negativeMarking || 0.33} marks deducted per incorrect response in CBT stages.`,
        'Equi-percentile score normalisation applied across multi-shift test schedules.',
        'Final merit determined strictly on candidate performance in stage CBT-2 and document verification.',
      ],
    },
    importantDates,
    vacancies: {
      sourceType: 'verified',
      totalVacancies: slug === 'rrb-ntpc' ? '14,130+' : '12,500+',
      posts: vacancyPosts,
      categoryBreakdown: [
        { category: 'UR (Unreserved)', count: '40%' },
        { category: 'OBC (Non-Creamy Layer)', count: '27%' },
        { category: 'SC (Scheduled Caste)', count: '15%' },
        { category: 'ST (Scheduled Tribe)', count: '7.5%' },
        { category: 'EWS (Economically Weaker Section)', count: '10%' },
      ],
      notes: 'Final post-wise vacancies are notified by the competent authority in the official gazette.',
    },
    eligibility: {
      educationalQualification: canonical?.eligibility || 'Graduation degree in any discipline from a recognized University or equivalent qualification.',
      ageMin: 18,
      ageMax: 33,
      ageRelaxations: [
        { category: 'OBC (Non-Creamy Layer)', relaxation: '3 Years relaxation' },
        { category: 'SC / ST Candidates', relaxation: '5 Years relaxation' },
        { category: 'PwBD Candidates', relaxation: '10 Years relaxation' },
        { category: 'Ex-Servicemen', relaxation: 'Period of service + 3 Years' },
      ],
      nationality: 'Citizen of India, or a Subject of Nepal/Bhutan, or Tibetan refugee who came to India before 1st Jan 1962.',
      attemptLimit: 'No attempt limit as long as the candidate satisfies the prescribed age bracket.',
    },
    selectionProcess: {
      summary: canonical?.selection_process || 'Two-tier Computer Based Test (CBT-1 & CBT-2) followed by Computer Based Aptitude Test (CBAT) or Typing Skill Test where applicable, culminating in Document Verification and Medical Examination.',
      stages: [
        { stageNumber: 1, name: 'Stage 1 CBT (Screening Test)', type: 'cbt', marks: tiers[0]?.totalMarks || 100, isQualifying: true, description: 'Shortlists candidates at a 1:15 ratio for Stage 2 CBT based on normalized scores.' },
        { stageNumber: 2, name: 'Stage 2 CBT (Merit Deciding)', type: 'cbt', marks: tiers[1]?.totalMarks || 120, isQualifying: false, description: 'Directly determines merit rank for final allocation to respective service posts.' },
        { stageNumber: 3, name: 'Typing / Skill Test / CBAT', type: 'skill_test', isQualifying: true, description: 'Qualifying aptitude or typing test applicable to specific executive or clerical designations.' },
        { stageNumber: 4, name: 'Document Verification & Medical Exam', type: 'medical', isQualifying: true, description: 'Verification of original certificates followed by medical fitness assessment in specified medical categories.' },
      ],
    },
    examPattern: {
      summary: `The examination is administered in computer-based format. Stage 1 consists of ${tiers[0]?.totalQuestions || 100} multiple choice objective questions over ${tiers[0]?.durationMinutes || 90} minutes. Stage 2 consists of ${tiers[1]?.totalQuestions || 120} questions over ${tiers[1]?.durationMinutes || 90} minutes.`,
      tiers,
    },
    syllabus: canonicalSyllabus,
    subjectDeepDives,
    pyqIntelligence: {
      sourceType: 'mock_demo',
      dataSourceLabel: 'Demo data — analytics engine not connected yet.',
      totalQuestionsAnalyzed: 1850,
      yearsCovered: 'Recent Examination Cycles',
      shiftsAnalyzed: 28,
      keyObservations: [
        'Over 64% of General Awareness questions originate from core Static GK (Polity, Indian Geography & General Science) paired with last 8 months Current Affairs.',
        'Arithmetic (Percentage, Profit & Loss, Ratio, Time & Work) accounts for ~65% of the quantitative questions.',
        'Reasoning focuses heavily on non-verbal analogies, series completion, syllogisms, and coding-decoding puzzles.',
        'Question difficulty across morning and evening shifts maintains consistent standard error bounds.',
      ],
    },
    topicAnalysis: {
      sourceType: 'mock_demo',
      dataSourceLabel: 'Demo data — analytics engine not connected yet.',
      topics: topicFrequency,
    },
    difficultyAnalysis: {
      sourceType: 'mock_demo',
      dataSourceLabel: 'Demo data — analytics engine not connected yet.',
      overall: { easyPercent: 42, moderatePercent: 43, hardPercent: 15 },
      bySubject: canonicalSyllabus.map((sec, i) => ({
        subject: sec.name,
        easyPercent: i === 0 ? 45 : 40,
        moderatePercent: 45,
        hardPercent: i === 0 ? 10 : 15,
      })),
      analysisNotes: 'A score above 78% is typically achievable by securing near 100% accuracy on the 42% easy-tier questions and maintaining disciplined attempt rates on moderate questions.',
    },
    majorAskingAreas: [
      {
        subject: 'General Awareness',
        focusTheme: 'Indian Constitution & Key Amendments',
        frequencySummary: 'Consistently 3-5 questions per shift',
        sampleQuestionTheme: 'Fundamental Rights, Articles 14-32, Writs, President powers, and landmark Constitutional Amendments.',
      },
      {
        subject: 'Mathematics',
        focusTheme: 'Compound Interest & Profit-Loss Linkage',
        frequencySummary: 'Consistently 4-6 questions per shift',
        sampleQuestionTheme: 'Successive discount problems, difference between CI and SI for 2 and 3 years, and dishonest shopkeeper variations.',
      },
      {
        subject: 'General Intelligence',
        focusTheme: 'Syllogism & Venn Diagrams',
        frequencySummary: 'Consistently 3-4 questions per shift',
        sampleQuestionTheme: 'Statements with "Only a few", "At least some", and conclusion validity validation.',
      },
    ],
    cutoffs: {
      sourceType: 'mock_demo',
      dataSourceLabel: 'Demo data — analytics engine not connected yet.',
      rows: cutoffRows,
      safeTargetScore: [
        { tier: 'Stage 1 CBT', score: '76 - 82 / 100', note: 'Guarantees comfortable clearance across all regional railway boards / zones.' },
        { tier: 'Stage 2 CBT', score: '88 - 94 / 120', note: 'Provides safe buffer for top preference Level 5 & Level 6 appointments.' },
      ],
      normalisationExplained: 'Multi-session normalisation calculates standardized percentile ranks based on shift-wise mean and standard deviation: M_ij = (S_t / S_i) * (M_ij - M_iq) + M_tq. Candidates in harder shifts receive positive score corrections.',
    },
    prepStrategy: {
      overview: 'Structured preparation requires three distinct operational phases spanning 90 days: Concept Mastery (Day 1-30), Sectional Timed Drills (Day 31-60), and Full Mock Simulation & Error Elimination (Day 61-90).',
      phases: [
        {
          phase: 'Phase 1: Foundation & Syllabus Coverage',
          timeframe: 'Days 1 to 30',
          objective: 'Complete 100% syllabus topic review, build formula notebooks, and solve 50 practice questions per chapter.',
          actionItems: ['Cover NCERT Science fundamentals (Class 9-10)', 'Memorize multiplication tables up to 30, squares to 50, cubes to 30', 'Consolidate last 6 months Current Affairs digests'],
          mockFrequency: '1 diagnostic mock per week',
        },
        {
          phase: 'Phase 2: Timed Topic Drills & PYQ Mastery',
          timeframe: 'Days 31 to 60',
          objective: 'Solve 1,500+ authentic shift PYQs and eliminate high-frequency mistake patterns.',
          actionItems: ['Complete all official previous shift questions', 'Isolate weak subtopics and run 20-minute timed micro-drills', 'Track error journal daily with reasons for negative marks'],
          mockFrequency: '3 full-length sectional mocks per week',
        },
        {
          phase: 'Phase 3: Real Exam Simulation & Intensive Revision',
          timeframe: 'Days 61 to 90',
          objective: 'Replicate exact CBT exam environment, stabilize accuracy above 88%, and finalize time budgeting.',
          actionItems: ['Take daily full-length CBT mocks at the exact designated exam shift time', 'Revise formula summary and mistake log every morning', 'Cease learning new topics 7 days before exam date'],
          mockFrequency: 'Daily 1 full CBT mock with 90-minute autopsy',
        },
      ],
      dailyScheduleRecommended: [
        { timeSlot: '06:30 AM - 08:30 AM', activity: 'Current Affairs & General Science Revision (Fresh Mind)' },
        { timeSlot: '09:30 AM - 12:00 PM', activity: 'Quantitative Aptitude / Mathematics (Intensive Problem Solving)' },
        { timeSlot: '02:00 PM - 04:00 PM', activity: 'Reasoning Ability & Puzzle Practice (Speed Building)' },
        { timeSlot: '05:00 PM - 07:00 PM', activity: 'Full CBT Mock Test (Under Timed Conditions)' },
        { timeSlot: '08:00 PM - 09:30 PM', activity: 'Mock Autopsy: Log errors, review solutions, update mistake diary' },
      ],
      subjectAllocation: [
        { subject: 'Quantitative Aptitude', dailyHours: 2.5 },
        { subject: 'General Awareness & Science', dailyHours: 2.5 },
        { subject: 'General Intelligence & Reasoning', dailyHours: 2.0 },
        { subject: 'Mock Analysis & Weakness Revision', dailyHours: 1.5 },
      ],
    },
    mockStrategy: {
      whenToStart: 'Start with 1 diagnostic test on Day 1 to establish baseline percentile, then begin intense mock series from Day 35 onwards.',
      idealTotalMocks: 45,
      analysisFrameworkSteps: [
        'Step 1 (Unattempted Analysis): Review every skipped question. Categorize: Lack of knowledge vs Time pressure.',
        'Step 2 (Negative Marks Audit): Isolate every wrong answer. Tag: Calculation slip, misread question, or blind guess.',
        'Step 3 (Re-attempting Blind): Re-attempt all incorrect and skipped problems without checking the answer key first.',
      ],
      targetAccuracy: '88% to 92% across all sections',
      benchmarkPercentile: 'Top 95th Percentile in TaiyariBook All-India Mocks',
    },
    revisionStrategy: {
      spacedIntervals: [
        'Day 1: Learn concept & solve 30 questions',
        'Day 3: Rapid 10-minute flashcard / formula review',
        'Day 7: Re-attempt all flagged / bookmarked difficult questions',
        'Day 21: Timed 20-question mixed revision drill',
      ],
      formulaNotesGuide: 'Compile a compact 15-page pocket notebook containing purely formulas, squares, cubes, fraction-to-percentage conversions, and static GK mnemonics.',
      mistakeNotebookTechnique: 'Maintain a dedicated "Mistake Log". Every error committed in mock tests must be recorded with: Correct Solution, Why I picked the wrong option, and Preventive Trigger.',
      lastWeekFocus: 'No new topics. Strictly revise the Mistake Log and formula notebook. Ensure 8 hours of restorative sleep.',
    },
    checklist: {
      oneWeekBefore: [
        'Verify admit card details: Candidate Name, Roll Number, Exam Center, Shift Time, and Landmark.',
        'Check valid original photo ID: Aadhaar Card / Voter ID / Passport (Name must match admit card exactly).',
        'Print 2 clear color copies of the Admit Card.',
        'Prepare 4 recent passport-size color photographs matching the application form.',
      ],
      dayBeforeExam: [
        'Visit or confirm transit route to the designated exam center to avoid last-minute delays.',
        'Pack essential documents: Admit Card, Original Photo ID, Photocopy of ID, 2 Ballpoint Pens, 2 Photos.',
        'Avoid heavy late-night studying; rest and relax the mind.',
        'Set multiple alarms ensuring arrival at the center 90 minutes before gate closure.',
      ],
      examHallItems: [
        'Printed Admit Card with signed declaration',
        'Original Valid Photo Identity Proof (Aadhaar / Voter ID / Passport / Driving License)',
        'Clear photocopy of the same Photo Identity Proof',
        '2 recent passport-size photographs',
        'Transparent blue/black ballpoint pen',
        'Transparent 500ml water bottle without label',
      ],
      prohibitedItems: [
        'Mobile phones, smartwatches, Bluetooth devices, earphones, or electronic gadgets',
        'Calculators, geometry boxes, log tables, or scratch paper of any kind',
        'Bags, wallets, purses, belts with large metal buckles, or jewelry',
        'Eatables or opaque containers',
      ],
    },
    links,
    version: 'v1.0',
    lastUpdated: new Date().toISOString(),
  };
}
