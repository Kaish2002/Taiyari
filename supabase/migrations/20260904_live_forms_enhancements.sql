-- ==============================================================================
-- Migration: Live Government Forms Enhancements
-- Adds documents, lifecycle updates, and quiz configuration support
-- ==============================================================================

-- 1. ADD COLUMNS TO LIVE_FORMS TABLE
ALTER TABLE public.live_forms
    ADD COLUMN IF NOT EXISTS documents JSONB DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS updates JSONB DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS quiz JSONB DEFAULT NULL;

-- 2. UPDATE SSC CGL 2026 RECRUITMENT WITH OFFICIAL DOCUMENTS, UPDATES, AND QUIZ
UPDATE public.live_forms
SET 
    documents = '[
        {
            "id": "doc-ssc-cgl-01",
            "title": "SSC CGL 2026 Official Notification & Rules",
            "description": "Complete official gazette notification detailing post-wise eligibility, reservation norms, and service terms.",
            "type": "Official Notification",
            "url": "https://ssc.gov.in",
            "download_url": "https://ssc.gov.in",
            "file_size": "4.2 MB",
            "updated_date": "2026-06-24",
            "is_verified": true
        },
        {
            "id": "doc-ssc-cgl-02",
            "title": "SSC CGL 2026 Tier-1 & Tier-2 Detailed Syllabus",
            "description": "Official topic-wise syllabus, module weightage, and negative marking scheme for Tier-1 and Tier-2 CBT.",
            "type": "Syllabus",
            "url": "https://ssc.gov.in",
            "download_url": "https://ssc.gov.in",
            "file_size": "1.8 MB",
            "updated_date": "2026-06-24",
            "is_verified": true
        },
        {
            "id": "doc-ssc-cgl-03",
            "title": "SSC CGL 2026 Examination Scheme & Notice",
            "description": "Notice regarding exam centers, photo verification guidelines, and CBT shift timings.",
            "type": "Exam Notice",
            "url": "https://ssc.gov.in",
            "download_url": "https://ssc.gov.in",
            "file_size": "850 KB",
            "updated_date": "2026-07-02",
            "is_verified": true
        }
    ]'::jsonb,
    updates = '[
        {
            "id": "upd-ssc-01",
            "stage": "Application Form",
            "status": "Released",
            "date_text": "Active Now",
            "link_url": "https://ssc.gov.in",
            "action_label": "Apply Online",
            "notes": "Online registration active on official SSC portal"
        },
        {
            "id": "upd-ssc-02",
            "stage": "Application Correction",
            "status": "Upcoming",
            "date_text": "Expected August 2026",
            "notes": "Correction window opens after registration closes"
        },
        {
            "id": "upd-ssc-03",
            "stage": "Exam Date",
            "status": "Released",
            "date_text": "December 2026 (Tier-1 CBT)",
            "link_url": "https://ssc.gov.in",
            "action_label": "View Schedule",
            "notes": "Official annual calendar released"
        },
        {
            "id": "upd-ssc-04",
            "stage": "Admit Card",
            "status": "Not Released",
            "date_text": "Expected 7-10 days before exam",
            "notes": "Region-wise hall tickets will be uploaded on SSC zonal portals"
        },
        {
            "id": "upd-ssc-05",
            "stage": "Answer Key",
            "status": "Not Released",
            "date_text": "Post Examination",
            "notes": "Provisional answer key with response sheet"
        },
        {
            "id": "upd-ssc-06",
            "stage": "Result",
            "status": "Not Released",
            "date_text": "Expected Early 2027",
            "notes": "Tier-1 CBT normalized cutoff & merit list"
        },
        {
            "id": "upd-ssc-07",
            "stage": "Cut Off",
            "status": "Not Released",
            "date_text": "With Result",
            "notes": "Category-wise qualifying cutoffs"
        },
        {
            "id": "upd-ssc-08",
            "stage": "Document Verification",
            "status": "Not Released",
            "date_text": "Post Tier-2 CBT",
            "notes": "Departmental DV and scrutiny"
        },
        {
            "id": "upd-ssc-09",
            "stage": "Final Result",
            "status": "Not Released",
            "date_text": "To be announced",
            "notes": "State & Ministry allocation list"
        }
    ]'::jsonb,
    quiz = '{
        "enabled": true,
        "title": "Test Your Preparation",
        "subtitle": "How well do you know this recruitment?",
        "questions_count": 10,
        "duration_minutes": 15,
        "quiz_type": "practice_drill",
        "target_url": "/pyqs/practice?exam=ssc",
        "exam_slug": "ssc"
    }'::jsonb
WHERE slug = 'ssc-cgl-2026';

-- 3. UPDATE IBPS PO XIV 2026
UPDATE public.live_forms
SET 
    documents = '[
        {
            "id": "doc-ibps-01",
            "title": "IBPS PO XIV 2026 Detailed Advertisement",
            "description": "Official detailed notification for Probationary Officers / Management Trainees in Participating Banks.",
            "type": "Official Notification",
            "url": "https://ibps.in",
            "download_url": "https://ibps.in",
            "file_size": "3.5 MB",
            "updated_date": "2026-07-01",
            "is_verified": true
        },
        {
            "id": "doc-ibps-02",
            "title": "IBPS PO XIV Prelims & Mains Syllabus & Pattern",
            "description": "Sectional timing guidelines, question distribution and negative marking rules.",
            "type": "Syllabus",
            "url": "https://ibps.in",
            "download_url": "https://ibps.in",
            "file_size": "1.2 MB",
            "updated_date": "2026-07-01",
            "is_verified": true
        }
    ]'::jsonb,
    updates = '[
        {
            "id": "upd-ibps-01",
            "stage": "Application Form",
            "status": "Released",
            "date_text": "Closing Soon",
            "link_url": "https://ibps.in",
            "action_label": "Apply Online",
            "notes": "Registration window closing shortly"
        },
        {
            "id": "upd-ibps-02",
            "stage": "Exam Date",
            "status": "Released",
            "date_text": "October 2026 (Prelims)",
            "link_url": "https://ibps.in",
            "action_label": "Check Calendar",
            "notes": "Mains scheduled in November 2026"
        },
        {
            "id": "upd-ibps-03",
            "stage": "Admit Card",
            "status": "Not Released",
            "date_text": "Expected September 2026",
            "notes": "Call letters for Online Preliminary Exam"
        },
        {
            "id": "upd-ibps-04",
            "stage": "Result",
            "status": "Not Released",
            "date_text": "November 2026",
            "notes": "Prelims scorecard & cutoff marks"
        }
    ]'::jsonb,
    quiz = '{
        "enabled": true,
        "title": "Test Your Preparation",
        "subtitle": "How well do you know this recruitment?",
        "questions_count": 10,
        "duration_minutes": 15,
        "quiz_type": "practice_drill",
        "target_url": "/mock-tests",
        "exam_slug": "banking"
    }'::jsonb
WHERE slug = 'ibps-po-xiv-2026';

-- 4. UPDATE RRB NTPC 2026
UPDATE public.live_forms
SET 
    documents = '[
        {
            "id": "doc-rrb-01",
            "title": "RRB CEN NTPC 2026 Centralized Notification",
            "description": "Official recruitment notification for graduate and undergraduate level posts across all railway zones.",
            "type": "Official Notification",
            "url": "https://rrbapply.gov.in",
            "download_url": "https://rrbapply.gov.in",
            "file_size": "5.1 MB",
            "updated_date": "2026-07-10",
            "is_verified": true
        },
        {
            "id": "doc-rrb-02",
            "title": "RRB NTPC CBT-1 & CBT-2 Examination Scheme",
            "description": "Normalized scoring criteria, negative marking, and CBAT/typing guidelines.",
            "type": "Exam Notice",
            "url": "https://rrbapply.gov.in",
            "download_url": "https://rrbapply.gov.in",
            "file_size": "1.4 MB",
            "updated_date": "2026-07-10",
            "is_verified": true
        }
    ]'::jsonb,
    updates = '[
        {
            "id": "upd-rrb-01",
            "stage": "Application Form",
            "status": "Released",
            "date_text": "Active Now",
            "link_url": "https://rrbapply.gov.in",
            "action_label": "Apply Online",
            "notes": "Apply via official RRB Apply portal"
        },
        {
            "id": "upd-rrb-02",
            "stage": "Exam Date",
            "status": "Released",
            "date_text": "January - February 2027",
            "notes": "CBT-1 multi-shift examination"
        },
        {
            "id": "upd-rrb-03",
            "stage": "Admit Card",
            "status": "Not Released",
            "date_text": "4 Days Before Exam Date",
            "notes": "City intimation slip released 10 days prior"
        }
    ]'::jsonb,
    quiz = '{
        "enabled": true,
        "title": "Test Your Preparation",
        "subtitle": "How well do you know this recruitment?",
        "questions_count": 10,
        "duration_minutes": 15,
        "quiz_type": "practice_drill",
        "target_url": "/pyqs/practice",
        "exam_slug": "railways"
    }'::jsonb
WHERE slug = 'rrb-ntpc-2026';
