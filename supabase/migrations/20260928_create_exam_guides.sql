-- ==============================================================================
-- Migration: TaiyariBook Exam Intelligence Guides System
-- Creates public.exam_guides table, RLS security policies, and storage setup.
-- ==============================================================================

-- 1. CREATE TABLE public.exam_guides
CREATE TABLE IF NOT EXISTS public.exam_guides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID REFERENCES public.exams(id) ON DELETE SET NULL,
    exam_slug TEXT NOT NULL,
    title TEXT NOT NULL,
    subtitle TEXT,
    description TEXT,
    slug TEXT NOT NULL UNIQUE,
    exam_year INTEGER NOT NULL DEFAULT 2026,
    version TEXT NOT NULL DEFAULT 'v1.0',
    is_current_published BOOLEAN NOT NULL DEFAULT false,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'generated', 'review', 'published', 'archived')),
    guide_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    pdf_path TEXT,
    pdf_size INTEGER,
    page_count INTEGER,
    download_count INTEGER NOT NULL DEFAULT 0,
    data_source_mode TEXT NOT NULL DEFAULT 'demo_sample' CHECK (data_source_mode IN ('live_calculated', 'demo_sample', 'hybrid')),
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    published_at TIMESTAMPTZ,
    last_generated_at TIMESTAMPTZ
);

-- 2. CREATE INDEXES FOR RAPID LOOKUPS
CREATE INDEX IF NOT EXISTS idx_exam_guides_exam_slug ON public.exam_guides(exam_slug);
CREATE INDEX IF NOT EXISTS idx_exam_guides_slug ON public.exam_guides(slug);
CREATE INDEX IF NOT EXISTS idx_exam_guides_status ON public.exam_guides(status);
CREATE INDEX IF NOT EXISTS idx_exam_guides_current_published ON public.exam_guides(is_current_published);
CREATE INDEX IF NOT EXISTS idx_exam_guides_guide_data ON public.exam_guides USING gin (guide_data);

-- 3. ENABLE ROW LEVEL SECURITY
ALTER TABLE public.exam_guides ENABLE ROW LEVEL SECURITY;

-- 4. RLS POLICIES FOR public.exam_guides
-- Drop existing policies if any
DROP POLICY IF EXISTS "exam_guides_public_read_published" ON public.exam_guides;
DROP POLICY IF EXISTS "exam_guides_admin_all" ON public.exam_guides;

-- 4a. Public can read ONLY published guides
CREATE POLICY "exam_guides_public_read_published" ON public.exam_guides
    FOR SELECT TO public
    USING (status = 'published');

-- 4b. Authenticated administrators have full control (SELECT, INSERT, UPDATE, DELETE)
CREATE POLICY "exam_guides_admin_all" ON public.exam_guides
    FOR ALL TO authenticated
    USING (public.is_admin(auth.uid()))
    WITH CHECK (public.is_admin(auth.uid()));

-- 5. STORAGE BUCKET CONFIGURATION FOR exam-guides
INSERT INTO storage.buckets (id, name, public)
VALUES ('exam-guides', 'exam-guides', false)
ON CONFLICT (id) DO UPDATE SET public = false;

-- 6. STORAGE RLS POLICIES
DROP POLICY IF EXISTS "exam_guides_admin_storage" ON storage.objects;
DROP POLICY IF EXISTS "exam_guides_read_published_storage" ON storage.objects;

-- 6a. Admin full storage management
CREATE POLICY "exam_guides_admin_storage" ON storage.objects
    FOR ALL TO authenticated
    USING (bucket_id = 'exam-guides' AND public.is_admin(auth.uid()))
    WITH CHECK (bucket_id = 'exam-guides' AND public.is_admin(auth.uid()));

-- 6b. Publication-gated read: PDF can only be read if attached to a published guide
CREATE POLICY "exam_guides_read_published_storage" ON storage.objects
    FOR SELECT TO public
    USING (
        bucket_id = 'exam-guides'
        AND EXISTS (
            SELECT 1 FROM public.exam_guides
            WHERE exam_guides.pdf_path = storage.objects.name
              AND exam_guides.status = 'published'
        )
    );
