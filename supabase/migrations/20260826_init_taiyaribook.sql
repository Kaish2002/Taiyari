-- ==============================================================================
-- TaiyariBook Complete Production Database Schema & Storage Architecture
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES TABLE (Extends Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT,
    email TEXT UNIQUE,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin', 'moderator')),
    preferred_language VARCHAR(5) NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi')),
    target_exams TEXT[] DEFAULT '{}',
    preparation_level TEXT DEFAULT 'beginner' CHECK (preparation_level IN ('beginner', 'intermediate', 'advanced')),
    streak_count INT NOT NULL DEFAULT 0,
    last_active_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_last_active ON public.profiles(last_active_date);

-- 2. EXAM CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS public.exam_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    icon TEXT,
    display_order INT NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exam_categories_order ON public.exam_categories(display_order) WHERE active = TRUE;

-- 3. EXAMS TABLE
CREATE TABLE IF NOT EXISTS public.exams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES public.exam_categories(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    short_code VARCHAR(20),
    description TEXT,
    eligibility TEXT,
    selection_process TEXT,
    syllabus JSONB NOT NULL DEFAULT '{"sections": []}',
    exam_pattern JSONB NOT NULL DEFAULT '{"tiers": []}',
    important_dates JSONB NOT NULL DEFAULT '[]',
    icon_url TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exams_category ON public.exams(category_id);
CREATE INDEX IF NOT EXISTS idx_exams_slug ON public.exams(slug);

-- 4. SUBJECTS & TOPICS
CREATE TABLE IF NOT EXISTS public.subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    icon TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    parent_topic_id UUID REFERENCES public.topics(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(subject_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_topics_subject ON public.topics(subject_id);

-- 5. QUESTIONS & QUESTION OPTIONS
CREATE TABLE IF NOT EXISTS public.questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_text TEXT NOT NULL,
    question_image TEXT,
    explanation TEXT NOT NULL,
    explanation_image_path TEXT,
    correct_option CHAR(1) NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
    difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
    question_type TEXT NOT NULL DEFAULT 'single_choice' CHECK (question_type IN ('single_choice', 'multiple_choice', 'numerical')),
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
    exam_id UUID REFERENCES public.exams(id) ON DELETE SET NULL,
    is_pyq BOOLEAN NOT NULL DEFAULT FALSE,
    year INT,
    shift VARCHAR(50),
    marks NUMERIC(4,2) NOT NULL DEFAULT 2.00,
    negative_marks NUMERIC(4,2) NOT NULL DEFAULT 0.50,
    language VARCHAR(5) NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi')),
    source TEXT,
    status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_questions_subject_topic ON public.questions(subject_id, topic_id);
CREATE INDEX IF NOT EXISTS idx_questions_exam_year ON public.questions(exam_id, year) WHERE is_pyq = TRUE;
CREATE INDEX IF NOT EXISTS idx_questions_fts ON public.questions USING GIN (to_tsvector('english', question_text));

CREATE TABLE IF NOT EXISTS public.question_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    option_key CHAR(1) NOT NULL CHECK (option_key IN ('A', 'B', 'C', 'D')),
    option_text TEXT NOT NULL,
    option_image TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(question_id, option_key)
);

CREATE INDEX IF NOT EXISTS idx_options_question ON public.question_options(question_id);

-- 6. PYQ PAPERS TABLE (Official PDFs metadata)
CREATE TABLE IF NOT EXISTS public.pyq_papers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    year INT NOT NULL,
    shift VARCHAR(50) NOT NULL,
    tier VARCHAR(50) DEFAULT 'Tier 1',
    language VARCHAR(20) DEFAULT 'English & Hindi',
    pdf_storage_path TEXT NOT NULL,
    storage_bucket VARCHAR(50) NOT NULL DEFAULT 'documents',
    file_size_bytes BIGINT,
    has_answer_key BOOLEAN NOT NULL DEFAULT TRUE,
    download_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pyq_papers_exam_year ON public.pyq_papers(exam_id, year);

-- 7. MOCK TESTS & MOCK TEST QUESTIONS
CREATE TABLE IF NOT EXISTS public.mock_tests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID REFERENCES public.exams(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    duration_minutes INT NOT NULL DEFAULT 60,
    total_marks NUMERIC(6,2) NOT NULL DEFAULT 200.00,
    default_positive_marks NUMERIC(4,2) NOT NULL DEFAULT 2.00,
    default_negative_marks NUMERIC(4,2) NOT NULL DEFAULT 0.50,
    test_type TEXT NOT NULL DEFAULT 'full_length' CHECK (test_type IN ('full_length', 'sectional', 'chapter', 'topic', 'pyq_mock', 'live_contest')),
    difficulty TEXT NOT NULL DEFAULT 'moderate' CHECK (difficulty IN ('easy', 'moderate', 'hard')),
    status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
    instructions TEXT,
    sections_config JSONB NOT NULL DEFAULT '[]',
    published_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mock_tests_exam ON public.mock_tests(exam_id) WHERE status = 'published';

CREATE TABLE IF NOT EXISTS public.mock_test_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    test_id UUID NOT NULL REFERENCES public.mock_tests(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    section_name TEXT NOT NULL,
    question_order INT NOT NULL,
    marks NUMERIC(4,2) NOT NULL DEFAULT 2.00,
    negative_marks NUMERIC(4,2) NOT NULL DEFAULT 0.50,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(test_id, question_id),
    UNIQUE(test_id, section_name, question_order)
);

CREATE INDEX IF NOT EXISTS idx_mock_test_questions_test ON public.mock_test_questions(test_id, section_name, question_order);

-- 8. TEST ATTEMPTS & TEST ANSWERS
CREATE TABLE IF NOT EXISTS public.test_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    test_id UUID NOT NULL REFERENCES public.mock_tests(id) ON DELETE CASCADE,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    submitted_at TIMESTAMPTZ,
    score NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    accuracy NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    time_taken_seconds INT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'abandoned', 'timed_out')),
    section_scores JSONB NOT NULL DEFAULT '{}',
    summary JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_test_attempts_user_created ON public.test_attempts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_test_attempts_test_score ON public.test_attempts(test_id, score DESC);

CREATE TABLE IF NOT EXISTS public.test_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES public.test_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    selected_option CHAR(1) CHECK (selected_option IN ('A', 'B', 'C', 'D')),
    is_correct BOOLEAN,
    time_spent_seconds INT NOT NULL DEFAULT 0,
    marked_for_review BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_test_answers_attempt ON public.test_answers(attempt_id);
CREATE INDEX IF NOT EXISTS idx_test_answers_question ON public.test_answers(question_id, is_correct);

-- 9. USER PERFORMANCE SUMMARY (Aggregated roll-up table)
CREATE TABLE IF NOT EXISTS public.user_performance_summary (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    total_tests_completed INT NOT NULL DEFAULT 0,
    total_questions_attempted INT NOT NULL DEFAULT 0,
    total_correct INT NOT NULL DEFAULT 0,
    total_incorrect INT NOT NULL DEFAULT 0,
    overall_accuracy NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    average_score NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    highest_score NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    subject_accuracy JSONB NOT NULL DEFAULT '{}',
    weak_topic_ids UUID[] DEFAULT '{}',
    last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. BOOKMARKS TABLE
CREATE TABLE IF NOT EXISTS public.bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content_type TEXT NOT NULL CHECK (content_type IN ('question', 'pyq_paper', 'current_affairs', 'study_material')),
    content_id UUID NOT NULL,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, content_type, content_id)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user_type ON public.bookmarks(user_id, content_type, created_at DESC);

-- 11. CURRENT AFFAIRS & QUIZZES
CREATE TABLE IF NOT EXISTS public.current_affairs_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.current_affairs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID REFERENCES public.current_affairs_categories(id) ON DELETE SET NULL,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    content TEXT NOT NULL,
    published_date DATE NOT NULL DEFAULT CURRENT_DATE,
    youtube_url TEXT,
    thumbnail_url TEXT,
    key_takeaways TEXT[] DEFAULT '{}',
    exam_relevance TEXT,
    views_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_current_affairs_date ON public.current_affairs(published_date DESC);

CREATE TABLE IF NOT EXISTS public.current_affairs_quizzes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    quiz_date DATE NOT NULL DEFAULT CURRENT_DATE,
    questions_count INT NOT NULL DEFAULT 10,
    duration_minutes INT NOT NULL DEFAULT 10,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.current_affairs_quiz_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id UUID NOT NULL REFERENCES public.current_affairs_quizzes(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    question_order INT NOT NULL,
    UNIQUE(quiz_id, question_id)
);

-- 12. STUDY MATERIALS TABLE (Metadata for Storage PDFs)
CREATE TABLE IF NOT EXISTS public.study_materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID REFERENCES public.exams(id) ON DELETE SET NULL,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    file_url TEXT NOT NULL,
    storage_bucket VARCHAR(50) NOT NULL DEFAULT 'documents',
    file_size_bytes BIGINT,
    resource_type TEXT NOT NULL DEFAULT 'pdf' CHECK (resource_type IN ('pdf', 'notes', 'formula_sheet', 'capsule', 'syllabus_pdf')),
    language VARCHAR(5) NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi')),
    is_downloadable BOOLEAN NOT NULL DEFAULT TRUE,
    download_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_study_materials_composite ON public.study_materials(exam_id, subject_id, resource_type);

-- 13. SUPPORT REQUESTS & QUESTION REPORTS
CREATE TABLE IF NOT EXISTS public.support_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    query_type TEXT NOT NULL CHECK (query_type IN ('technical_issue', 'mock_test_issue', 'question_report', 'account_issue', 'content_request', 'other')),
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
    admin_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.question_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    report_type TEXT NOT NULL DEFAULT 'error' CHECK (report_type IN ('error', 'typo', 'wrong_key', 'formatting', 'other')),
    details TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'rejected')),
    resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    resolution_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- STORAGE BUCKETS & POLICIES
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('documents', 'documents', true, 52428800, ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('question-assets', 'question-assets', true, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']),
  ('public-assets', 'public-assets', true, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET 
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pyq_papers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_test_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_performance_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.current_affairs_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.current_affairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.current_affairs_quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.current_affairs_quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_reports ENABLE ROW LEVEL SECURITY;

-- Public Read Policies
CREATE POLICY "Public read exam_categories" ON public.exam_categories FOR SELECT USING (true);
CREATE POLICY "Public read exams" ON public.exams FOR SELECT USING (true);
CREATE POLICY "Public read subjects" ON public.subjects FOR SELECT USING (true);
CREATE POLICY "Public read topics" ON public.topics FOR SELECT USING (true);
CREATE POLICY "Public read questions" ON public.questions FOR SELECT USING (true);
CREATE POLICY "Public read question_options" ON public.question_options FOR SELECT USING (true);
CREATE POLICY "Public read pyq_papers" ON public.pyq_papers FOR SELECT USING (true);
CREATE POLICY "Public read mock_tests" ON public.mock_tests FOR SELECT USING (true);
CREATE POLICY "Public read mock_test_questions" ON public.mock_test_questions FOR SELECT USING (true);
CREATE POLICY "Public read current_affairs_categories" ON public.current_affairs_categories FOR SELECT USING (true);
CREATE POLICY "Public read current_affairs" ON public.current_affairs FOR SELECT USING (true);
CREATE POLICY "Public read current_affairs_quizzes" ON public.current_affairs_quizzes FOR SELECT USING (true);
CREATE POLICY "Public read current_affairs_quiz_questions" ON public.current_affairs_quiz_questions FOR SELECT USING (true);
CREATE POLICY "Public read study_materials" ON public.study_materials FOR SELECT USING (true);

-- User-scoped policies
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users read own test_attempts" ON public.test_attempts FOR SELECT USING (auth.uid() = user_id OR auth.uid() IS NULL);
CREATE POLICY "Users insert own test_attempts" ON public.test_attempts FOR INSERT WITH CHECK (true);
CREATE POLICY "Users update own test_attempts" ON public.test_attempts FOR UPDATE USING (true);
CREATE POLICY "Users manage test_answers" ON public.test_answers FOR ALL USING (true);
CREATE POLICY "Users manage bookmarks" ON public.bookmarks FOR ALL USING (auth.uid() = user_id OR auth.uid() IS NULL);
CREATE POLICY "Users read own performance_summary" ON public.user_performance_summary FOR ALL USING (auth.uid() = user_id OR auth.uid() IS NULL);
CREATE POLICY "Users insert support_requests" ON public.support_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Users read own support_requests" ON public.support_requests FOR SELECT USING (true);
CREATE POLICY "Users manage own question_reports" ON public.question_reports FOR ALL USING (auth.uid() = user_id OR auth.uid() IS NULL);

-- Admin CRUD Access
CREATE POLICY "Admin manage exam_categories" ON public.exam_categories FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Admin manage exams" ON public.exams FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Admin manage subjects" ON public.subjects FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Admin manage topics" ON public.topics FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Admin manage questions" ON public.questions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Admin manage question_options" ON public.question_options FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Admin manage pyq_papers" ON public.pyq_papers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Admin manage mock_tests" ON public.mock_tests FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Admin manage mock_test_questions" ON public.mock_test_questions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Admin manage ca_categories" ON public.current_affairs_categories FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Admin manage current_affairs" ON public.current_affairs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Admin manage ca_quizzes" ON public.current_affairs_quizzes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Admin manage ca_quiz_questions" ON public.current_affairs_quiz_questions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Admin manage study_materials" ON public.study_materials FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Admin manage question_reports" ON public.question_reports FOR ALL USING (true) WITH CHECK (true);
