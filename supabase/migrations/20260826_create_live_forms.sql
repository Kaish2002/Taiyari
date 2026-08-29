-- ==============================================================================
-- Migration: Live Government Forms Table & RLS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.live_forms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    organization TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('SSC', 'Banking', 'Railways', 'UPSC', 'State Government', 'Teaching', 'Defence', 'Police', 'Other')),
    description TEXT,
    eligibility TEXT NOT NULL,
    educational_qualification TEXT,
    age_min INT DEFAULT 18,
    age_max INT DEFAULT 32,
    age_relaxation TEXT,
    application_fee TEXT NOT NULL,
    vacancies TEXT,
    application_start_date TIMESTAMPTZ NOT NULL,
    application_last_date TIMESTAMPTZ NOT NULL,
    exam_date TEXT,
    correction_start_date TIMESTAMPTZ,
    correction_last_date TIMESTAMPTZ,
    selection_process TEXT,
    exam_pattern TEXT,
    required_documents TEXT[] DEFAULT '{}',
    notification_file TEXT,
    official_website TEXT,
    official_application_url TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
    featured BOOLEAN NOT NULL DEFAULT FALSE,
    views_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for lightning fast queries
CREATE INDEX IF NOT EXISTS idx_live_forms_category ON public.live_forms(category);
CREATE INDEX IF NOT EXISTS idx_live_forms_dates ON public.live_forms(application_last_date, application_start_date);
CREATE INDEX IF NOT EXISTS idx_live_forms_status ON public.live_forms(status, featured);
CREATE INDEX IF NOT EXISTS idx_live_forms_slug ON public.live_forms(slug);

-- Enable RLS
ALTER TABLE public.live_forms ENABLE ROW LEVEL SECURITY;

-- Drop old policies if any
DROP POLICY IF EXISTS "Public read live_forms" ON public.live_forms;
DROP POLICY IF EXISTS "Admin manage live_forms" ON public.live_forms;

-- Public read for published forms or admin
CREATE POLICY "Public read live_forms" ON public.live_forms 
FOR SELECT USING (status = 'published' OR public.is_admin(auth.uid()));

-- Strict Admin mutations
CREATE POLICY "Admin manage live_forms" ON public.live_forms 
FOR ALL TO authenticated 
USING (public.is_admin(auth.uid())) 
WITH CHECK (public.is_admin(auth.uid()));

-- ==============================================================================
-- SEED DATA: Realistic Live Government Forms with Diverse Deadline Horizons
-- ==============================================================================

INSERT INTO public.live_forms (
    id, title, slug, organization, category, description, eligibility, 
    educational_qualification, age_min, age_max, age_relaxation, application_fee, 
    vacancies, application_start_date, application_last_date, exam_date, 
    selection_process, exam_pattern, required_documents, official_website, 
    official_application_url, status, featured
) VALUES 
(
    '77777777-7777-7777-7777-777777777701',
    'SSC CGL 2026 Recruitment',
    'ssc-cgl-2026',
    'Staff Selection Commission',
    'SSC',
    'Combined Graduate Level Examination 2026 for recruitment to Group B and Group C posts in Ministries and Departments of Government of India.',
    'Graduation in any discipline from a recognized University.',
    'Bachelor Degree in any stream from any recognized University in India. For Junior Statistical Officer: Bachelor Degree in any subject with Statistics as a subject in all 3 years or Mathematics in 10+2 with 60% marks.',
    18, 32,
    'SC/ST: 5 Years, OBC: 3 Years, PwD: 10 Years, Ex-Servicemen: 3 Years after deduction of military service.',
    'General / OBC / EWS: ₹100 | SC / ST / PwD / All Category Female: Exempted (₹0)',
    '14,582 Posts',
    NOW() - INTERVAL '15 days',
    NOW() + INTERVAL '18 days',
    'December 2026 (Tier-1 CBT)',
    'Tier 1 (Computer Based Test), Tier 2 (Computer Based Test & Data Entry Skill Test), Document Verification & Medical Examination.',
    'Tier-1 CBT: 100 Objective MCQs (200 Marks) in 60 Minutes. Sections: General Intelligence & Reasoning (25Q), General Awareness (25Q), Quantitative Aptitude (25Q), English Comprehension (25Q). Negative Marking: 0.50 marks per wrong answer.',
    ARRAY['Recent Passport Size Photograph (20KB - 50KB JPEG)', 'Signature in Black Ink (10KB - 20KB JPEG)', 'Class 10th Certificate for DOB Verification', 'Graduation Final Degree / Marksheets', 'Category / Caste Certificate (if applicable)'],
    'https://ssc.gov.in',
    'https://ssc.gov.in',
    'published',
    true
),
(
    '77777777-7777-7777-7777-777777777702',
    'IBPS PO XIV Recruitment 2026',
    'ibps-po-xiv-2026',
    'Institute of Banking Personnel Selection',
    'Banking',
    'Recruitment of Probationary Officers / Management Trainees in Participating Public Sector Banks.',
    'Degree (Graduation) in any discipline with valid mark-sheet / degree certificate.',
    'A Degree (Graduation) in any discipline from a University recognized by the Govt. Of India or any equivalent qualification recognized as such by the Central Government.',
    20, 30,
    'SC/ST: 5 Years, OBC (Non-Creamy Layer): 3 Years, PwBD: 10 Years.',
    'General / EWS / OBC: ₹850 | SC / ST / PwBD: ₹175',
    '4,455 Posts',
    NOW() - INTERVAL '20 days',
    NOW() + INTERVAL '3 days', -- Closing Soon (3 days left!)
    'October 2026 (Prelims) & November 2026 (Mains)',
    'Preliminary Examination (Online CBT), Main Examination (Online CBT + Descriptive English), Common Interview.',
    'Prelims Exam: 100 Questions (100 Marks) in 60 Minutes with 20 minutes sectional timing. English (30Q), Quantitative Aptitude (35Q), Reasoning Ability (35Q). Negative marking: 0.25 marks.',
    ARRAY['Scanned Photograph (4.5cm × 3.5cm)', 'Scanned Signature', 'Left Thumb Impression', 'Handwritten Declaration as prescribed in IBPS notification', 'Graduation Certificate'],
    'https://ibps.in',
    'https://ibps.in',
    'published',
    true
),
(
    '77777777-7777-7777-7777-777777777703',
    'RRB NTPC (Graduate & Under-Graduate) 2026',
    'rrb-ntpc-2026',
    'Railway Recruitment Boards (Indian Railways)',
    'Railways',
    'Centralized Employment Notice for Non-Technical Popular Categories (Station Master, Goods Train Manager, Junior Clerk, Senior Clerk).',
    '12th Pass for Under-Graduate Posts; Bachelor Degree for Graduate Posts.',
    'Graduate Level Posts: Degree from a recognized university. Under-Graduate Level Posts: 12th (+2 Stage) or equivalent with not less than 50% marks in aggregate.',
    18, 36,
    'SC/ST: 5 Years, OBC: 3 Years, Ex-Servicemen: As per Railway rules.',
    'General / OBC: ₹500 (₹400 refundable upon attending CBT-1) | SC / ST / Female / Minorities / EBC: ₹250 (Fully refundable)',
    '11,558 Posts',
    NOW() - INTERVAL '5 days',
    NOW() + INTERVAL '25 days',
    'January - February 2027',
    '1st Stage CBT (Screening), 2nd Stage CBT, Typing Skill Test / Computer Based Aptitude Test (as applicable), Document Verification & Medical Examination.',
    'CBT 1: 100 Questions (General Awareness 40, Mathematics 30, General Intelligence & Reasoning 30). Duration: 90 Minutes. Negative Marking: 1/3rd marks.',
    ARRAY['Color Passport Photograph with white background', 'Signature on white paper', 'SC/ST Certificate (for free train travel pass)', 'Class 10th / 12th / Degree certificates'],
    'https://indianrailways.gov.in',
    'https://rrbapply.gov.in',
    'published',
    true
),
(
    '77777777-7777-7777-7777-777777777704',
    'UPSC Civil Services (Prelims) Examination 2026',
    'upsc-cse-prelims-2026',
    'Union Public Service Commission',
    'UPSC',
    'Recruitment to Indian Administrative Service (IAS), Indian Foreign Service (IFS), Indian Police Service (IPS) and other Central Services.',
    'Graduate in any stream from recognized university / College.',
    'A candidate must hold a degree of any of Universities incorporated by an Act of the Central or State Legislature in India or other educational institutions established by an Act of Parliament.',
    21, 32,
    'SC/ST: 5 Years (Unlimited attempts), OBC: 3 Years (9 attempts), PwBD: 10 Years.',
    'General / OBC / EWS Male: ₹100 | Female / SC / ST / Persons with Benchmark Disability: Nil (Exempted)',
    '1,056 Posts',
    NOW() - INTERVAL '10 days',
    NOW() + INTERVAL '2 days', -- Closing Soon (2 days left!)
    'May 2026 (Prelims)',
    'Civil Services (Preliminary) Examination (Objective), Civil Services (Main) Examination (Written), Personality Test (Interview).',
    'Prelims: Paper I (General Studies - 200 Marks) & Paper II (CSAT - 200 Marks, Qualifying at 33%). Duration: 2 Hours each. Negative marking: 1/3rd.',
    ARRAY['Scanned Photo ID Card (Aadhaar / Voter / PAN / Passport)', 'Scanned Photograph', 'Scanned Signature', 'Degree Certificate'],
    'https://upsc.gov.in',
    'https://upsconline.nic.in',
    'published',
    true
),
(
    '77777777-7777-7777-7777-777777777705',
    'SBI Junior Associates (Clerk) 2026',
    'sbi-clerk-2026',
    'State Bank of India',
    'Banking',
    'Recruitment of Junior Associates (Customer Support & Sales) across SBI branches in India.',
    'Graduation in any discipline with proficiency in the local language of the State/UT applied for.',
    'Graduation in any discipline from a recognized University or any equivalent qualification recognized as such by Central Government.',
    20, 28,
    'SC/ST: 5 Years, OBC: 3 Years, PwD (Gen/EWS): 10 Years, PwD (SC/ST): 15 Years, PwD (OBC): 13 Years.',
    'General / OBC / EWS: ₹750 | SC / ST / PwBD / ESM: Nil (₹0)',
    '8,773 Posts',
    NOW() + INTERVAL '5 days', -- Upcoming (starts in 5 days!)
    NOW() + INTERVAL '35 days',
    'November 2026 (Prelims)',
    'Phase-I: Preliminary Examination (Online CBT), Phase-II: Main Examination (Online CBT), Test of specified opted local language.',
    'Prelims Exam: 100 Marks (English Language 30, Numerical Ability 35, Reasoning Ability 35) in 60 Minutes with 20 mins sectional timing. Negative marking: 1/4th.',
    ARRAY['Passport Photograph', 'Signature', 'Left Hand Thumb Impression', 'Handwritten Declaration', 'Degree Certificate'],
    'https://sbi.co.in',
    'https://sbi.co.in/careers',
    'published',
    false
),
(
    '77777777-7777-7777-7777-777777777706',
    'UP Police Sub Inspector (SI) Civil Police 2026',
    'up-police-si-2026',
    'Uttar Pradesh Police Recruitment & Promotion Board',
    'Police',
    'Direct recruitment for Sub Inspector (Civil Police), Platoon Commander (PAC) and Fire Station Second Officer.',
    'Graduation degree from recognized university + Physical standard requirements.',
    'Bachelor Degree in any stream from any recognized University in India. For Fire Officer: Bachelor Degree in Science (B.Sc).',
    21, 28,
    'SC/ST/OBC of Uttar Pradesh: 5 Years.',
    'All Categories: ₹400',
    '4,152 Posts',
    NOW() - INTERVAL '12 days',
    NOW() + INTERVAL '16 days',
    'January 2027',
    'Online Written Examination (CBT), Document Verification & Physical Standard Test (PST), Physical Efficiency Test (PET - 4.8 km in 28 mins for male).',
    'Online Written Exam: 400 Marks (160 Questions) in 120 Minutes. General Hindi (40Q, 100M), Law/Constitution/GK (40Q, 100M), Numerical & Mental Ability (40Q, 100M), Mental Aptitude/Reasoning (40Q, 100M). Qualifying: 35% in each subject, 50% overall.',
    ARRAY['Recent Passport Photo', 'Signature', '10th & 12th Marksheets', 'Graduation Degree / Final Marksheet', 'UP Domicile Certificate', 'Category Certificate (OBC/SC/ST/EWS)'],
    'https://uppbpb.gov.in',
    'https://uppbpb.gov.in',
    'published',
    false
);
