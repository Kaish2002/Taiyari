/**
 * TaiyariBook Exam Intelligence Guide — Core Data Schema & Types
 * Strongly typed model for generating exam-agnostic intelligence reports.
 */

export type GuideStatus = 'draft' | 'generated' | 'review' | 'published' | 'archived';

export type GuideDataSourceMode = 'live_calculated' | 'demo_sample' | 'hybrid';

export type GuideSectionKey =
  | 'cover'
  | 'snapshot'
  | 'dates'
  | 'vacancies'
  | 'eligibility'
  | 'selection_process'
  | 'pattern'
  | 'syllabus_overview'
  | 'syllabus_subjects'
  | 'pyq_intelligence'
  | 'topic_frequency'
  | 'difficulty_analysis'
  | 'major_asking_areas'
  | 'subject_analysis'
  | 'cutoffs'
  | 'score_normalisation'
  | 'prep_strategy'
  | 'roadmap_30_60_90'
  | 'mock_strategy'
  | 'revision_strategy'
  | 'checklist'
  | 'taiyari_resources';

export interface GuideSectionConfig {
  key: GuideSectionKey;
  label: string;
  category: 'Foundation' | 'Exam Architecture' | 'PYQ Intelligence' | 'Cutoffs & Scoring' | 'Strategy & Execution';
  enabled: boolean;
  description: string;
}

export type GuideDataSourceId =
  | 'official_notification'
  | 'exam_pattern'
  | 'syllabus'
  | 'vacancy_data'
  | 'taiyari_pyqs'
  | 'historical_cutoffs'
  | 'preparation_roadmap';

export interface GuideDataSourceConfig {
  id: GuideDataSourceId;
  name: string;
  description: string;
  enabled: boolean;
  isVerified: boolean;
  notes?: string;
}

export interface GuideBranding {
  brandName: string;
  tagline: string;
  websiteUrl: string;
  logoPath: string;
}

export interface GuideMetadata {
  title: string;
  subtitle: string;
  examYear: number;
  version: string;
  shortDescription: string;
  conductingBody: string;
  publishedDate?: string;
  lastUpdated: string;
  pageCount?: number;
  readingTimeMinutes?: number;
}

export interface GuideExamSnapshot {
  examName: string;
  conductingBody: string;
  examLevel: string;
  stateOrNational: string;
  applicationMode: string;
  examMode: string;
  frequency: string;
  officialWebsite: string;
  keyHighlights: string[];
}

export interface GuideImportantDate {
  event: string;
  date: string;
  status?: string;
  isTentative?: boolean;
}

export interface GuideVacancyPost {
  postName: string;
  payLevel?: string;
  qualifications?: string;
  vacanciesCount: number | string;
}

export interface GuideVacancyAnalysis {
  sourceType: 'verified' | 'mock_demo';
  totalVacancies: number | string;
  yearComparison?: { year: number; count: number }[];
  posts: GuideVacancyPost[];
  categoryBreakdown?: { category: string; count: number | string }[];
  notes?: string;
}

export interface GuideEligibility {
  educationalQualification: string;
  ageMin: number;
  ageMax: number;
  ageRelaxations?: { category: string; relaxation: string }[];
  nationality: string;
  attemptLimit?: string;
}

export interface GuideSelectionStage {
  stageNumber: number;
  name: string;
  type: 'cbt' | 'written' | 'interview' | 'skill_test' | 'medical';
  marks?: number;
  isQualifying: boolean;
  description: string;
}

export interface GuideSelectionProcess {
  summary: string;
  stages: GuideSelectionStage[];
}

export interface GuideExamTierPattern {
  tierName: string;
  mode: string;
  durationMinutes: number;
  totalQuestions: number;
  totalMarks: number;
  negativeMarking: number;
  sections: {
    name: string;
    questions: number;
    marks: number;
  }[];
}

export interface GuideExamPattern {
  summary: string;
  tiers: GuideExamTierPattern[];
}

export interface GuideSyllabusSection {
  name: string;
  topics: string[];
}

export interface GuideSubjectDeepDive {
  subjectName: string;
  weightagePercent: number;
  recommendedTimeMinutes?: number;
  highPriorityTopics: string[];
  scoringTips: string[];
}

// -----------------------------------------------------------------------------
// Analytical Modules (Strictly tagged with sourceType to separate real from demo)
// -----------------------------------------------------------------------------

export interface GuidePyqIntelligence {
  sourceType: 'calculated' | 'mock_demo';
  dataSourceLabel: string;
  totalQuestionsAnalyzed: number;
  yearsCovered: string;
  shiftsAnalyzed: number;
  keyObservations: string[];
}

export interface GuideTopicFrequencyItem {
  subject: string;
  topic: string;
  weightagePercent: number;
  avgQuestionsPerPaper: number;
  trend: 'increasing' | 'stable' | 'decreasing';
  isMustDo: boolean;
}

export interface GuideTopicAnalysis {
  sourceType: 'calculated' | 'mock_demo';
  dataSourceLabel: string;
  topics: GuideTopicFrequencyItem[];
}

export interface GuideDifficultySplit {
  subject: string;
  easyPercent: number;
  moderatePercent: number;
  hardPercent: number;
}

export interface GuideDifficultyAnalysis {
  sourceType: 'calculated' | 'mock_demo';
  dataSourceLabel: string;
  overall: { easyPercent: number; moderatePercent: number; hardPercent: number };
  bySubject: GuideDifficultySplit[];
  analysisNotes: string;
}

export interface GuideMajorAskingArea {
  subject: string;
  focusTheme: string;
  frequencySummary: string;
  sampleQuestionTheme: string;
}

export interface GuideCutoffRow {
  examYearOrCycle: string;
  tier: string;
  urCutoff: number | string;
  obcCutoff?: number | string;
  scCutoff?: number | string;
  stCutoff?: number | string;
  ewsCutoff?: number | string;
}

export interface GuideCutoffAnalysis {
  sourceType: 'calculated' | 'mock_demo';
  dataSourceLabel: string;
  rows: GuideCutoffRow[];
  safeTargetScore: { tier: string; score: number | string; note: string }[];
  normalisationExplained: string;
}

export interface GuideRoadmapPhase {
  phase: string;
  timeframe: string;
  objective: string;
  actionItems: string[];
  mockFrequency: string;
}

export interface GuidePreparationStrategy {
  overview: string;
  phases: GuideRoadmapPhase[];
  dailyScheduleRecommended: { timeSlot: string; activity: string }[];
  subjectAllocation: { subject: string; dailyHours: number }[];
}

export interface GuideMockStrategy {
  whenToStart: string;
  idealTotalMocks: number;
  analysisFrameworkSteps: string[];
  targetAccuracy: string;
  benchmarkPercentile: string;
}

export interface GuideRevisionStrategy {
  spacedIntervals: string[];
  formulaNotesGuide: string;
  mistakeNotebookTechnique: string;
  lastWeekFocus: string;
}

export interface GuideChecklist {
  oneWeekBefore: string[];
  dayBeforeExam: string[];
  examHallItems: string[];
  prohibitedItems: string[];
}

export interface GuideResourceLink {
  type: 'overview' | 'pyq' | 'practice' | 'mock' | 'current_affairs' | 'live_form' | 'study_material' | 'syllabus' | 'custom';
  label: string;
  url: string;
  shortSlug?: string;
  shortUrl?: string;
  description: string;
  iconName: string;
  qrEnabled: boolean;
  trackingCampaign: string;
  isActive: boolean;
}

/**
 * The Master Strongly Typed Guide Data Object
 */
export interface ExamGuideData {
  examSlug: string;
  examName: string;
  metadata: GuideMetadata;
  branding: GuideBranding;
  dataSources: GuideDataSourceConfig[];
  enabledSections: GuideSectionKey[];
  snapshot: GuideExamSnapshot;
  importantDates: GuideImportantDate[];
  vacancies: GuideVacancyAnalysis;
  eligibility: GuideEligibility;
  selectionProcess: GuideSelectionProcess;
  examPattern: GuideExamPattern;
  syllabus: GuideSyllabusSection[];
  subjectDeepDives: GuideSubjectDeepDive[];
  pyqIntelligence: GuidePyqIntelligence;
  topicAnalysis: GuideTopicAnalysis;
  difficultyAnalysis: GuideDifficultyAnalysis;
  majorAskingAreas: GuideMajorAskingArea[];
  cutoffs: GuideCutoffAnalysis;
  prepStrategy: GuidePreparationStrategy;
  mockStrategy: GuideMockStrategy;
  revisionStrategy: GuideRevisionStrategy;
  checklist: GuideChecklist;
  links: GuideResourceLink[];
  version: string;
  lastUpdated: string;
}

/**
 * Database record matching public.exam_guides table
 */
export interface ExamGuideRecord {
  id: string;
  exam_id: string | null;
  exam_slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  slug: string;
  exam_year: number;
  version: string;
  is_current_published: boolean;
  status: GuideStatus;
  guide_data: ExamGuideData;
  pdf_path: string | null;
  pdf_size: number | null;
  page_count: number | null;
  download_count: number;
  data_source_mode: GuideDataSourceMode;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  last_generated_at: string | null;
}
