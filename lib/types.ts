export type UserRole = 'user' | 'admin';
export type UserGender = 'male' | 'female' | 'other' | 'prefer_not_to_say';

export interface UserProfile {
  id: string;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
  role: UserRole;
  clerk_user_id?: string | null;
  date_of_birth?: string | null;
  gender?: UserGender | null;
  preferred_language: 'en' | 'hi';
  target_exams: string[];
  onboarding_completed?: boolean;
  preparation_level: 'beginner' | 'intermediate' | 'advanced';
  streak_count: number;
  longest_streak?: number;
  last_active_date: string;
  created_at: string;
  updated_at?: string;
}

export interface UserExamPreference {
  id: string;
  user_id: string;
  exam_id: string;
  created_at: string;
  exam?: Exam;
}

export interface ExamCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  display_order: number;
  active: boolean;
  exams_count?: number;
}

export type ExamStatus = 'active' | 'coming_soon' | 'inactive';

export interface Exam {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  short_code?: string;
  short_name?: string;
  description: string;
  status?: ExamStatus;
  display_order?: number;
  conducting_body?: string;
  state?: string;
  exam_level?: string;
  secondary_category_ids?: string[];
  syllabus: {
    sections?: { name: string; topics: string[] }[];
  };
  exam_pattern: {
    tiers?: {
      tier: string;
      mode?: string;
      duration_minutes?: number;
      total_questions?: number;
      total_marks?: number;
      negative_marking?: number;
      sections?: string[];
    }[];
  };
  eligibility: string;
  selection_process: string;
  important_dates?: { event: string; date: string; status?: string }[] | null;
  active: boolean;
  icon_url: string;
  created_at: string;
  updated_at?: string;
  category?: ExamCategory;
}

export interface Subject {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
  display_order?: number;
  active?: boolean;
}

export interface Topic {
  id: string;
  subject_id: string;
  name: string;
  slug: string;
  description?: string | null;
  parent_topic_id?: string | null;
  display_order?: number;
}

export interface ExamStage {
  id: string;
  exam_id: string;
  name: string;
  code?: string | null;
  description?: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
  exam?: Exam;
}

export interface ExamSection {
  id: string;
  exam_id: string;
  stage_id?: string | null;
  name: string;
  slug: string;
  short_code?: string | null;
  /** Question numbers of this subject start with it: AP -> AP1, AP2... */
  question_prefix?: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
  exam?: Exam;
  stage?: ExamStage | null;
}

export interface ExamTopic {
  id: string;
  section_id: string;
  parent_topic_id?: string | null;
  name: string;
  slug: string;
  description?: string | null;
  display_order: number;
  is_high_yield: boolean;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
  section?: ExamSection;
  parent_topic?: ExamTopic | null;
  subtopics?: ExamTopic[];
}

export interface QuestionOption {
  id?: string;
  question_id?: string;
  option_key: 'A' | 'B' | 'C' | 'D' | 'E';
  option_text: string;
  option_text_hi?: string | null;
  option_image?: string | null;
}

export type QuestionOriginType = 'manual' | 'pyq' | 'mock' | 'practice_set' | 'imported';

export interface Question {
  id: string;
  admin_code?: string;
  question_text: string;
  question_text_hi?: string | null;
  question_image?: string | null;
  explanation: string;
  explanation_hi?: string | null;
  explanation_image_path?: string | null;
  correct_option: 'A' | 'B' | 'C' | 'D' | 'E';
  difficulty?: 'easy' | 'medium' | 'hard' | null;
  question_type?: 'single_choice' | 'multiple_choice' | 'numerical';
  subject_id?: string | null;
  topic_id?: string | null;
  section_id?: string | null;
  exam_topic_id?: string | null;
  exam_id?: string | null;
  year?: number | null;
  shift?: string | null;
  marks?: number;
  negative_marks?: number;
  language?: string;
  source?: string | null;
  origin_type?: QuestionOriginType;
  is_pyq?: boolean;
  pyq_paper_id?: string | null;
  question_number?: number | null;
  status?: 'draft' | 'in_review' | 'changes_requested' | 'approved' | 'published' | 'archived';
  created_at?: string;
  options?: QuestionOption[];
  subject?: Subject | any;
  topic?: Topic | any;
  section?: ExamSection | any;
  exam_topic?: ExamTopic | any;
  exam?: Exam | any;
}

// Strictly student-facing projection interface: admin_code is guaranteed absent
export type PublicQuestion = Omit<Question, 'admin_code'>;

export interface PracticeSetQuestion {
  id?: string;
  practice_set_id: string;
  question_id: string;
  question_order: number;
  marks: number;
  negative_marks: number;
  created_at?: string;
  question?: Question;
}

export interface PracticeSet {
  id: string;
  exam_id?: string | null;
  subject_id?: string | null;
  topic_id?: string | null;
  section_id?: string | null;
  exam_topic_id?: string | null;
  title: string;
  slug: string;
  set_number: number;
  difficulty: 'easy' | 'medium' | 'hard' | 'moderate';
  total_questions: number;
  duration_minutes: number;
  marks_per_question: number;
  negative_marks: number;
  total_marks: number;
  description?: string | null;
  status: 'draft' | 'published' | 'archived';
  created_at: string;
  updated_at?: string;
  exam?: Exam;
  subject?: Subject;
  topic?: Topic;
  section?: ExamSection;
  exam_topic?: ExamTopic;
  questions?: (Question & { question_order: number })[];
  practice_set_questions?: PracticeSetQuestion[];
}

export interface MockTestQuestion {
  id?: string;
  test_id?: string;
  question_id: string;
  section_name: string;
  question_order: number;
  marks: number;
  negative_marks: number;
  question?: Question;
}

export type TestType = 'full_length' | 'sectional' | 'chapter' | 'topic' | 'topic_wise' | 'pyq' | 'previous_year' | 'pyq_mock' | 'live_contest';

export interface MockTest {
  id: string;
  exam_id: string;
  title: string;
  slug: string;
  description: string;
  duration_minutes: number;
  total_marks: number;
  default_positive_marks: number;
  default_negative_marks: number;
  test_type: TestType;
  difficulty: 'easy' | 'moderate' | 'hard';
  status: 'draft' | 'published' | 'archived';
  instructions: string;
  sections_config: {
    name: string;
    marks?: number;
    questions_count?: number;
    subject_id?: string;
    topic_id?: string;
  }[];
  published_at: string;
  exam?: Exam;
  questions?: (Question & {
    section_name: string;
    question_order: number;
    test_marks: number;
    test_negative_marks: number;
  })[];
  test_questions?: MockTestQuestion[];
}

export type QuestionStatus = 
  | 'not_visited'
  | 'not_answered'
  | 'answered'
  | 'marked_for_review'
  | 'answered_and_marked';

export interface UserTestAnswer {
  questionId: string;
  selectedOption: 'A' | 'B' | 'C' | 'D' | 'E' | null;
  markedForReview: boolean;
  timeSpentSeconds: number;
  status: QuestionStatus;
}

export interface TestAttempt {
  id: string;
  user_id: string;
  test_id: string;
  started_at: string;
  submitted_at: string | null;
  score: number;
  accuracy: number;
  time_taken_seconds: number;
  status: 'in_progress' | 'submitted' | 'completed' | 'abandoned' | 'timed_out';
  section_scores: Record<string, {
    totalQuestions: number;
    attempted: number;
    correct: number;
    incorrect: number;
    score: number;
    accuracy: number;
    timeSpentSeconds: number;
  }>;
  summary: {
    totalQuestions: number;
    attempted: number;
    correct: number;
    incorrect: number;
    unattempted: number;
    markedForReview: number;
    maxMarks: number;
    percentile?: number;
  };
  mock_test?: MockTest;
  test?: MockTest;
  created_at?: string;
}

export interface Bookmark {
  id: string;
  user_id: string;
  content_type: 'question' | 'pyq' | 'current_affairs' | 'study_material';
  content_id: string;
  metadata?: Record<string, any>;
  created_at: string;
}

export interface CurrentAffairsDay {
  id: string;
  date: string;
  title: string;
  description?: string | null;
  video_url?: string | null;
  video_thumbnail?: string | null;
  video_duration?: string | null;
  pdf_url?: string | null;
  video_available: boolean;
  pdf_available: boolean;
  quiz_available: boolean;
  source?: string | null;
  downloads_count?: number;
  language?: string | null;
  file_size_bytes?: number | null;
  highlights?: string[];
  quick_revision_facts?: { category: string; fact: string }[];
  status?: string;
  published: boolean;
  created_at: string;
  updated_at?: string;
}

export interface CurrentAffairsQuiz {
  id: string;
  title: string;
  slug: string;
  quiz_date: string;
  questions_count: number;
  duration_minutes: number;
  created_at: string;
  questions?: (Question & { question_order?: number })[];
}

export interface CurrentAffairsItem {
  id: string;
  day_id?: string | null;
  category_id?: string | null;
  title: string;
  slug: string;
  summary?: string | null;
  content: string;
  category: string;
  published_date: string;
  youtube_url?: string | null;
  thumbnail_url?: string | null;
  key_takeaways?: string[];
  important_facts?: string[];
  exam_relevance?: string | null;
  importance?: string | null;
  source?: string | null;
  source_url?: string | null;
  exam_tags?: string[];
  tags?: string[];
  status?: 'draft' | 'published' | 'scheduled';
  created_at: string;
}

export interface StudyMaterial {
  id: string;
  exam_id?: string | null;
  subject_id?: string | null;
  topic_id?: string | null;
  section_id?: string | null;
  exam_topic_id?: string | null;
  title: string;
  slug: string;
  description: string;
  file_url: string;
  file_storage_path?: string | null;
  storage_bucket?: string | null;
  file_size_bytes?: number | null;
  download_count?: number;
  resource_type: 'pdf' | 'notes' | 'formula_sheet' | 'capsule' | 'syllabus_pdf';
  language: string;
  is_downloadable: boolean;
  created_at: string;
  exam?: Exam;
  subject?: Subject;
  topic?: Topic;
  section?: ExamSection;
  exam_topic?: ExamTopic;
}

export interface SupportRequest {
  id: string;
  user_id?: string | null;
  name: string;
  email: string;
  query_type: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  metadata?: Record<string, any>;
  created_at: string;
}

export interface PYQPaper {
  id: string;
  admin_code?: string;
  exam_id: string;
  sub_exam?: string;
  title: string;
  slug: string;
  year: number;
  shift?: string;
  tier?: string;
  paper_type?: string;
  subject?: string;
  language?: string;
  pdf_storage_path?: string;
  pdf_url?: string;
  answer_key_url?: string;
  storage_bucket?: string;
  file_size_bytes?: number;
  has_answer_key: boolean;
  is_verified?: boolean;
  question_count?: number;
  total_questions?: number;
  duration_minutes?: number;
  exam_date?: string;
  download_count: number;
  source?: string;
  status?: string;
  is_archived?: boolean;
  created_at: string;
  exam?: Exam;
}

export interface CurrentAffairsCategory {
  id: string;
  name: string;
  slug: string;
  display_order: number;
  created_at: string;
}

export interface UserPerformanceSummary {
  user_id: string;
  total_tests_completed: number;
  total_questions_attempted: number;
  total_correct: number;
  total_incorrect: number;
  overall_accuracy: number;
  average_score: number;
  highest_score: number;
  subject_accuracy: Record<string, number>;
  weak_topic_ids: string[];
  last_updated: string;
}

export interface QuestionReport {
  id: string;
  question_id: string;
  user_id?: string | null;
  report_type: 'error' | 'typo' | 'wrong_key' | 'formatting' | 'other';
  details: string;
  status: 'open' | 'in_progress' | 'resolved' | 'rejected';
  resolved_by?: string | null;
  resolution_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export type LiveFormCategory = 
  | 'SSC' 
  | 'Banking' 
  | 'Railways' 
  | 'UPSC' 
  | 'CUET' 
  | 'NEET' 
  | 'Defence' 
  | 'Teaching' 
  | 'Police' 
  | 'State Government' 
  | 'University' 
  | 'Other';

export type LiveFormCalculatedStatus = 'Applications Open' | 'Closing Soon' | 'Upcoming' | 'Closed';

export type LiveFormDocumentType =
  | 'Official Notification'
  | 'Syllabus'
  | 'Exam Notice'
  | 'Corrigendum'
  | 'Information Brochure'
  | 'Admit Card Notice'
  | 'Answer Key Notice'
  | 'Result Notice'
  | 'Cut Off Notice'
  | 'Sample Paper'
  | 'Other';

export interface LiveFormDocument {
  id?: string;
  title: string;
  description?: string | null;
  type: LiveFormDocumentType | string;
  url: string;
  download_url?: string | null;
  file_size?: string | null;
  updated_date?: string | null;
  is_verified?: boolean;
  storage_bucket?: string | null;
  storage_path?: string | null;
  mime_type?: string | null;
}

export type LiveFormStageType =
  | 'Application Form'
  | 'Application Correction'
  | 'Exam Date'
  | 'Admit Card'
  | 'Answer Key'
  | 'Result'
  | 'Cut Off'
  | 'Merit List'
  | 'Document Verification'
  | 'Final Result';

export type LiveFormUpdateStatus = 'Upcoming' | 'Not Released' | 'Released' | 'Closed';

export interface LiveFormUpdateItem {
  id?: string;
  stage: LiveFormStageType | string;
  status: LiveFormUpdateStatus;
  date_text?: string | null;
  link_url?: string | null;
  download_url?: string | null;
  action_label?: string | null;
  notes?: string | null;
}

export interface LiveFormQuizConfig {
  enabled: boolean;
  title?: string;
  subtitle?: string;
  questions_count?: number;
  duration_minutes?: number;
  quiz_type?: 'recruitment' | 'practice_drill' | 'mock_test' | 'topic_practice';
  target_url?: string;
  practice_set_id?: string;
  exam_id?: string;
  exam_slug?: string;
}

export interface LiveFormCutoffRecord {
  year: number;
  category: string;
  cutoff_value: number;
  stage?: string;
  discipline?: string;
  post?: string;
  zone?: string;
  region?: string;
  paper?: string;
  max_marks?: number;
  cutoff_type?: string;
  candidates_qualified?: number;
  notes?: string;
}

export interface LiveFormCutoffDataset {
  id: string;
  title: string;
  stage: string;
  max_marks?: number;
  cutoff_type?: 'Normalized Marks' | 'Raw Score' | 'Percentile' | 'Rank' | string;
  available_disciplines?: string[];
  available_zones?: string[];
  available_categories?: string[];
  records: LiveFormCutoffRecord[];
  source_name?: string;
  source_url?: string;
  source_document_url?: string;
  source_image_url?: string;
  source_image_path?: string;
  source_image_name?: string;
  source_image_size?: string;
  uploaded_at?: string;
  is_verified?: boolean;
  verified_date?: string;
  notes?: string;
  is_enabled: boolean;
}

export interface LiveFormExamGuide {
  title: string;
  description?: string;
  file_url: string;
  file_storage_path?: string;
  file_size?: string;
  updated_date?: string;
  version?: string;
  is_published: boolean;
}

export interface LiveForm {
  id: string;
  title: string;
  slug: string;
  organization: string;
  category: LiveFormCategory;
  subcategory?: string | null;
  description?: string | null;
  eligibility: string;
  educational_qualification?: string | null;
  qualification?: string | null;
  age_min: number;
  age_max: number;
  age_relaxation?: string | null;
  age_as_on_date?: string | null;
  application_fee: string;
  fee_details?: string | null;
  vacancies?: string | number | null;
  vacancies_count?: number | null;
  application_start_date: string;
  application_last_date: string;
  notification_date?: string | null;
  fee_payment_last_date?: string | null;
  exam_date?: string | null;
  exam_mode?: string | null;
  correction_start_date?: string | null;
  correction_last_date?: string | null;
  selection_process?: string | null;
  exam_pattern?: string | null;
  required_documents?: string[];
  documents?: LiveFormDocument[];
  updates?: LiveFormUpdateItem[];
  quiz?: LiveFormQuizConfig | null;
  cutoff_datasets?: LiveFormCutoffDataset[];
  exam_guide?: LiveFormExamGuide | null;
  notification_file?: string | null;
  notification_url?: string | null;
  official_website?: string | null;
  official_application_url: string;
  apply_url?: string | null;
  admit_card_url?: string | null;
  result_url?: string | null;
  answer_key_url?: string | null;
  source_name?: string | null;
  source_url?: string | null;
  verified_at?: string | null;
  last_verified_at?: string | null;
  is_verified?: boolean;
  publication_status?: 'published' | 'draft';
  publicationStatus?: 'published' | 'draft';
  status: 'published' | 'draft' | 'archived';
  featured: boolean;
  views_count?: number;
  created_at: string;
  updated_at: string;
}

export type ExamUpdateCategory = 'Notification' | 'Application' | 'Exam' | 'Admit Card' | 'Result' | 'Counselling' | 'General';

export interface ExamUpdate {
  id: string;
  exam_id: string;
  title: string;
  slug: string;
  category: ExamUpdateCategory;
  published_date: string;
  summary?: string | null;
  content?: string | null;
  is_important: boolean;
  link_url?: string | null;
  official_url?: string | null;
  source_name?: string | null;
  source_type?: string | null;
  last_verified_at?: string | null;
  status: 'draft' | 'published' | 'archived';
  created_at: string;
  updated_at?: string;
  exam?: Exam;
}

export interface ExamQualifyingCutoff {
  id: string;
  exam_id: string;
  year: number;
  category: string;
  qualifying_percentile: string;
  cutoff_score_range: string;
  candidates_qualified?: number | null;
  source_name: string;
  source_url: string;
  last_verified_at: string;
  created_at?: string;
}

export interface ExamAdmissionCutoff {
  id: string;
  exam_id: string;
  year: number;
  college_name: string;
  course: string;
  counselling_authority: string;
  quota: string;
  category: string;
  round: string;
  opening_rank?: number | null;
  closing_rank: number;
  closing_score?: number | null;
  source_name: string;
  source_url: string;
  last_verified_at: string;
  created_at?: string;
}

export interface QuestionAttempt {
  id: string;
  user_id: string;
  question_id: string;
  selected_option: 'A' | 'B' | 'C' | 'D' | 'E' | null;
  is_correct: boolean;
  time_spent_seconds: number;
  source: 'practice' | 'pyq' | 'mock_test' | 'quiz' | 'drill';
  subject_id?: string | null;
  topic_id?: string | null;
  exam_id?: string | null;
  attempt_id?: string | null;
  created_at: string;
  question?: Question & { subject?: Subject; topic?: Topic; exam?: Exam };
}

// ==============================================================================
// RBAC & Administrative Types
// ==============================================================================

export type AdminRoleId = 'super_admin' | 'admin' | 'moderator' | string;

export type AdminPermissionId =
  | 'manage_hero'
  | 'manage_settings'
  | 'manage_content'
  | 'manage_questions'
  | 'manage_exams'
  | 'manage_recruitments'
  | 'manage_users'
  | 'manage_admins'
  | 'manage_roles'
  | 'view_analytics'
  | 'manage_support'
  | 'submit_content'
  | 'review_content'
  | 'approve_content'
  | 'publish_content'
  | 'archive_content'
  | string;

export interface AdminRole {
  id: AdminRoleId;
  name: string;
  description: string | null;
  is_system: boolean;
  created_at: string;
  permissions?: AdminPermission[];
}

export interface AdminPermission {
  id: AdminPermissionId;
  module: string;
  name: string;
  description: string | null;
  created_at: string;
}

export interface AdminUser {
  id: string;
  user_id: string;
  email: string;
  role_id: AdminRoleId;
  status: 'active' | 'suspended' | 'invited';
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  role?: AdminRole;
  profile?: UserProfile;
}

export interface AdminActivityLog {
  id: string;
  actor_id?: string | null;
  actor_email: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  metadata?: Record<string, any>;
  created_at: string;
}

export type HeroSlideType = 'mock_test' | 'youtube' | 'live_promo' | 'custom' | 'banner';
export type HeroSlideStatus = 'draft' | 'published' | 'scheduled' | 'archived';

export interface HomeHeroSlide {
  id: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  slide_type: HeroSlideType;
  badge_text?: string | null;
  image_url?: string | null;
  mobile_image_url?: string | null;
  bg_gradient?: string | null;
  cta_primary_label?: string | null;
  cta_primary_url?: string | null;
  cta_primary_target: '_self' | '_blank';
  cta_secondary_label?: string | null;
  cta_secondary_url?: string | null;
  cta_secondary_target: '_self' | '_blank';
  video_url?: string | null;
  extra_data?: Record<string, any>;
  display_order: number;
  status: HeroSlideStatus;
  start_time?: string | null;
  end_time?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface WebsiteSettings {
  key: string;
  value: Record<string, any>;
  updated_by?: string | null;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  text: string;
  url: string;
  isExternal?: boolean;
  enabled: boolean;
  important?: boolean;
  order: number;
  startDate?: string | null; // ISO string or YYYY-MM-DDTHH:mm
  endDate?: string | null;   // ISO string or YYYY-MM-DDTHH:mm
}

export interface NotificationBadgeConfig {
  visible: boolean;
  text: string;
  icon: string; // 'zap' | 'bell' | 'flame' | 'sparkles' | 'radio' | 'shield' | 'alert' | 'none'
  bgColor: string;
  textColor: string;
  pulse: boolean;
}

export interface NotificationStripConfig {
  enabled: boolean;
  bgColor: string;
  borderColor: string;
  textColor: string;
  accentColor: string;
  borderRadius: 'none' | 'sm' | 'md' | 'lg' | 'full';
  height: 'compact' | 'normal' | 'spacious';
  animationSpeed: 'slow' | 'normal' | 'fast';
  animationDirection: 'left' | 'right';
  pauseOnHover: boolean;
  showViewAll: boolean;
  viewAllLabel: string;
  viewAllUrl: string;
}

export interface LiveNotificationSettings {
  strip: NotificationStripConfig;
  badge: NotificationBadgeConfig;
  items: NotificationItem[];
}

export type ContentStatus = 'draft' | 'in_review' | 'changes_requested' | 'approved' | 'published' | 'archived';

export interface ContentReview {
  id: string;
  content_type: 'current_affairs' | 'questions' | 'study_materials' | 'mock_tests' | 'practice_sets' | 'live_forms' | string;
  content_id: string;
  reviewer_id?: string | null;
  reviewer_email: string;
  action: 'submitted' | 'in_review' | 'changes_requested' | 'approved' | 'published' | 'archived' | string;
  comment?: string | null;
  created_at: string;
}

export interface MediaAsset {
  name: string;
  id?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
  last_accessed_at?: string | null;
  metadata?: Record<string, any> | null;
  publicUrl: string;
}

export type { ExamResultItem } from './data/resultsData';

export interface UserDashboardSummary {
  authenticated: boolean;
  user: {
    id: string;
    displayName: string;
    greeting: string;
  };
  streak: {
    count: number;
    lastActiveDate: string | null;
    isStreakActive: boolean;
  };
  stats: {
    questionsSolved: number;
    questionsSolvedToday: number;
    overallAccuracy: number | null;
    accuracyBadge?: string | null;
  };
  mockPercentile: {
    percentile: number | null;
    cohortSize: number | null;
    rank: number | null;
    statusText: string;
  };
  continuePractice: {
    type: 'mock_test' | 'drill' | 'topic';
    title: string;
    subjectName?: string;
    sectionName?: string;
    totalQuestions: number;
    completedQuestions: number;
    remainingQuestions: number;
    progressPercentage: number;
    accuracy: number | null;
    resumeUrl: string;
  } | null;
  recommendedDrill: {
    isPersonalized: boolean;
    topicName: string;
    subjectName?: string;
    accuracy: number | null;
    drillUrl: string;
    badgeText: string;
  } | null;
  liveNotification: {
    hasNotification: boolean;
    title: string;
    subtitle: string;
    organization?: string;
    vacanciesText?: string;
    notificationUrl: string;
    syllabusUrl: string;
  };
  targetExam: {
    name: string;
    slug: string;
    /** Short label for headings, e.g. "CLAT UG" instead of the full official name. */
    shortName?: string;
    hasTargetExam: boolean;
  };
}
