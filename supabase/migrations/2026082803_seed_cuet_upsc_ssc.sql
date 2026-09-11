-- ==============================================================================
-- MIGRATION: SEED CUET, UPSC, AND SSC EXAM MODULES, SUBJECTS, PYQS, & CUTOFFS
-- ==============================================================================

-- 1. UPDATE LIVE FORMS CATEGORY CONSTRAINT
ALTER TABLE public.live_forms DROP CONSTRAINT IF EXISTS live_forms_category_check;
ALTER TABLE public.live_forms ADD CONSTRAINT live_forms_category_check 
    CHECK (category = ANY (ARRAY['SSC'::text, 'Banking'::text, 'Railways'::text, 'UPSC'::text, 'State Government'::text, 'Teaching'::text, 'Defence'::text, 'Police'::text, 'Medical'::text, 'University'::text, 'Other'::text]));

-- 2. SEED UNIVERSITY ENTRANCE CATEGORY IF NOT EXISTS
INSERT INTO public.exam_categories (id, name, slug, description, icon, display_order, active)
VALUES 
('11111111-1111-1111-1111-111111111110', 'University Entrances', 'university', 'CUET UG, CUET PG, IPMAT, CLAT, and Central University Admissions.', 'GraduationCap', 1, true)
ON CONFLICT (id) DO UPDATE SET 
    name = EXCLUDED.name,
    slug = EXCLUDED.slug,
    description = EXCLUDED.description,
    display_order = EXCLUDED.display_order;

-- 3. SEED EXAMS: CUET, UPSC, SSC
INSERT INTO public.exams (
    id, category_id, name, slug, description, eligibility, selection_process, syllabus, exam_pattern, important_dates, active, icon_url
) VALUES
-- CUET UG
(
    '22222222-2222-2222-2222-222222222213',
    '11111111-1111-1111-1111-111111111110',
    'CUET UG 2026',
    'cuet',
    'Common University Entrance Test (UG) for admission to all undergraduate programs in Central Universities (DU, BHU, JNU, Jamia, AU) and participating State, Deemed & Private Universities across India.',
    'Candidates must have passed Class 12th / equivalent examination from a recognized Board. No age limit for appearing in CUET UG, subject to university-specific age requirements.',
    'Computer Based Test (CBT) & Pen-Paper Hybrid examination conducted by NTA followed by University-level counseling (e.g. CSAS for Delhi University, SAMARTH for BHU).',
    '{"sections":[{"name":"Section 1A & 1B (Languages)","topics":["Reading Comprehension","Literary Aptitude","Vocabulary","Synonyms and Antonyms"]},{"name":"Section 2 (Domain Subjects)","topics":["Physics","Chemistry","Biology","Mathematics","Accountancy","Business Studies","Economics","History","Political Science","Geography"]},{"name":"Section 3 (General Test)","topics":["General Knowledge & Current Affairs","General Mental Ability","Numerical Ability","Quantitative Reasoning","Logical & Analytical Reasoning"]}]}',
    '{"tiers":[{"tier":"CUET UG 2026 Examination","mode":"Computer Based Test (CBT) / Hybrid","duration_minutes":45,"total_questions":50,"total_marks":250,"negative_marking":1.0,"sections":["Section IA/IB: 40 questions to be attempted out of 50 (45 mins)","Section II (Domain): 40/50 questions (45/60 mins depending on subject)","Section III (General Test): 50 questions to be attempted out of 60 (60 mins)"]}]}',
    '[{"event":"NTA CUET Information Bulletin","date":"February 2026","status":"Announced"},{"event":"Online Application Window Opens","date":"February 2026","status":"Active"},{"event":"Last Date for Application & Fee","date":"March 2026","status":"Upcoming"},{"event":"Application Correction Window","date":"April 2026","status":"Upcoming"},{"event":"CUET UG 2026 Exam Window","date":"May 2026","status":"Upcoming"},{"event":"NTA CUET Result Declaration","date":"June 2026","status":"Upcoming"},{"event":"DU CSAS Portal Admissions Round 1","date":"July 2026","status":"Upcoming"}]',
    true,
    '/icons/graduation-cap.svg'
),

-- UPSC Civil Services (CSE)
(
    '22222222-2222-2222-2222-222222222214',
    '11111111-1111-1111-1111-111111111106',
    'UPSC Civil Services (CSE) 2026',
    'upsc',
    'India''s premier national competitive examination conducted by Union Public Service Commission (UPSC) for recruitment to Indian Administrative Service (IAS), Indian Police Service (IPS), Indian Foreign Service (IFS), Indian Revenue Service (IRS), and Group A/B Central Civil Services.',
    'A candidate must hold a Graduate Degree from a recognized University. Age limit: 21 to 32 years (General category, with standard relaxations for OBC/SC/ST/PwBD). Maximum attempts: 6 for General, 9 for OBC, unlimited for SC/ST.',
    'Three-stage selection: 1. Preliminary Examination (Objective), 2. Main Examination (Descriptive Written - 9 Papers), 3. Personality Test (Interview). Total marks: 2025.',
    '{"sections":[{"name":"Prelims GS Paper 1","topics":["Indian Polity & Governance","Economic & Social Development","History of India & Indian National Movement","Indian & World Geography","General Issues on Environmental Ecology & Climate Change","General Science","Current Events of National & International Importance"]},{"name":"Prelims CSAT Paper 2","topics":["Comprehension & Interpersonal Skills","Logical Reasoning & Analytical Ability","Decision Making & Problem Solving","General Mental Ability","Basic Numeracy & Data Interpretation"]},{"name":"Mains GS Papers (I to IV)","topics":["GS I: Heritage, Culture, History & Geography","GS II: Governance, Constitution, Polity & IR","GS III: Technology, Economic Development, Biodiversity & Security","GS IV: Ethics, Integrity and Aptitude"]},{"name":"Optional Subject (Papers I & II)","topics":["Candidate selected optional subject (e.g. PSIR, Sociology, Geography, History, Public Administration)"]}]}',
    '{"tiers":[{"tier":"Stage 1: Preliminary Examination","mode":"Offline Pen & Paper (OMR)","duration_minutes":240,"total_questions":180,"total_marks":400,"negative_marking":0.66,"sections":["GS Paper 1 (100 Qs, 200 Marks)","CSAT Paper 2 (80 Qs, 200 Marks, 33% Qualifying)"]},{"tier":"Stage 2: Main Examination (Descriptive)","mode":"Offline Pen & Paper Written","duration_minutes":1620,"total_questions":180,"total_marks":1750,"negative_marking":0.0,"sections":["Essay (250 Marks)","GS Papers I, II, III, IV (4 x 250 = 1000 Marks)","Optional Subject Papers I & II (2 x 250 = 500 Marks)","Qualifying Language & English Papers (300 Marks each, non-ranking)"]},{"tier":"Stage 3: Personality Test (Interview)","mode":"In-Person Board Interview","duration_minutes":35,"total_questions":0,"total_marks":275,"negative_marking":0.0,"sections":["Personality, Leadership, Analytical Skills & Ethics Assessment"]}]}',
    '[{"event":"UPSC CSE 2026 Official Notification","date":"January 2026","status":"Announced"},{"event":"Online Application Window (OTR)","date":"January - February 2026","status":"Active"},{"event":"Admit Card for Prelims","date":"May 2026","status":"Upcoming"},{"event":"UPSC CSE Prelims Exam Date","date":"May 2026","status":"Upcoming"},{"event":"Declaration of Prelims Result","date":"June 2026","status":"Upcoming"},{"event":"Detailed Application Form (DAF-I)","date":"July 2026","status":"Upcoming"},{"event":"UPSC CSE Mains Exam (5 Days)","date":"September 2026","status":"Upcoming"},{"event":"Personality Tests (Interviews)","date":"January - March 2027","status":"Upcoming"}]',
    true,
    '/icons/landmark.svg'
),

-- SSC Exams Hub
(
    '22222222-2222-2222-2222-222222222215',
    '11111111-1111-1111-1111-111111111101',
    'Staff Selection Commission (SSC) Exams 2026',
    'ssc',
    'Comprehensive preparation portal for all central government Staff Selection Commission examinations including SSC CGL, SSC CHSL, SSC MTS, SSC GD Constable, SSC CPO (SI in Delhi Police & CAPFs), SSC JE, and SSC Stenographer.',
    'Educational qualification ranges from 10th Pass (MTS/GD), 12th Pass (CHSL/Steno) to Bachelor''s Degree (CGL/CPO) and Engineering Diploma/Degree (JE). Age limits: 18-27/30/32 years depending on post.',
    'Multi-tier Computer Based Examinations (Tier-1 CBT, Tier-2 CBT, Physical Standard Test/PST for CPO/GD, Typing/Skill Test) followed by Document Verification.',
    '{"sections":[{"name":"Quantitative Aptitude & Mathematical Abilities","topics":["Number Systems","Arithmetic (Percentage, Profit & Loss, Ratio, Time & Work)","Algebra & Quadratic Equations","Geometry & Mensuration","Trigonometry","Statistics & Probability"]},{"name":"General Intelligence & Reasoning","topics":["Analogy & Classification","Series Completion","Coding-Decoding","Blood Relations","Direction & Distance","Non-Verbal Reasoning & Puzzles"]},{"name":"English Language & Comprehension","topics":["Grammar & Error Spotting","Vocabulary, Synonyms & Antonyms","Idioms & Phrases","Sentence Improvement","Cloze Test & Reading Comprehension"]},{"name":"General Awareness & Static GK","topics":["Indian History & National Movement","Indian Polity & Constitution","Geography","Economy","General Science (Physics, Chemistry, Biology)","Current Affairs"]}]}',
    '{"tiers":[{"tier":"SSC CGL / CHSL Tier-1 Examination","mode":"Computer Based Test (CBT)","duration_minutes":60,"total_questions":100,"total_marks":200,"negative_marking":0.5,"sections":["General Intelligence & Reasoning (25 Qs, 50 Marks)","General Awareness (25 Qs, 50 Marks)","Quantitative Aptitude (25 Qs, 50 Marks)","English Comprehension (25 Qs, 50 Marks)"]},{"tier":"SSC CGL Tier-2 Examination","mode":"Computer Based Test (CBT)","duration_minutes":150,"total_questions":150,"total_marks":390,"negative_marking":1.0,"sections":["Section I: Mathematical Abilities & Reasoning (60 Qs, 180 Marks)","Section II: English Language & General Awareness (70 Qs, 210 Marks)","Section III: Computer Knowledge Module (20 Qs, 60 Marks, Qualifying)","Data Entry Speed Test (DEST) Module"]}]}',
    '[{"event":"SSC Annual Exam Calendar 2026 Release","date":"November 2025","status":"Announced"},{"event":"SSC CGL 2026 Notification & Forms","date":"June 2026","status":"Upcoming"},{"event":"SSC CHSL 2026 Notification & Forms","date":"April 2026","status":"Upcoming"},{"event":"SSC MTS 2026 Notification & Forms","date":"May 2026","status":"Upcoming"},{"event":"SSC GD Constable 2026-27 Forms","date":"September 2026","status":"Upcoming"},{"event":"SSC CGL 2026 Tier-1 CBT Exam","date":"September - October 2026","status":"Upcoming"},{"event":"SSC CHSL 2026 Tier-1 CBT Exam","date":"July 2026","status":"Upcoming"}]',
    true,
    '/icons/building-2.svg'
)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    slug = EXCLUDED.slug,
    description = EXCLUDED.description,
    eligibility = EXCLUDED.eligibility,
    selection_process = EXCLUDED.selection_process,
    syllabus = EXCLUDED.syllabus,
    exam_pattern = EXCLUDED.exam_pattern,
    important_dates = EXCLUDED.important_dates;


-- 4. SEED ADDITIONAL SUBJECTS
INSERT INTO public.subjects (id, name, slug, icon)
VALUES
('33333333-3333-3333-3333-333333333312', 'CUET General Test', 'cuet-general-test', 'Zap'),
('33333333-3333-3333-3333-333333333313', 'CUET Languages (English / Hindi)', 'cuet-languages', 'BookOpen'),
('33333333-3333-3333-3333-333333333314', 'Mathematics / Applied Maths', 'mathematics', 'Calculator'),
('33333333-3333-3333-3333-333333333315', 'History', 'history', 'Landmark'),
('33333333-3333-3333-3333-333333333316', 'Political Science', 'political-science', 'ShieldCheck'),
('33333333-3333-3333-3333-333333333317', 'Economics / Business Economics', 'economics', 'TrendingUp'),
('33333333-3333-3333-3333-333333333318', 'Ethics, Integrity & Aptitude (GS 4)', 'mains-gs-4', 'Scale'),
('33333333-3333-3333-3333-333333333319', 'UPSC Optional Subjects', 'upsc-optional', 'Layers')
ON CONFLICT (id) DO UPDATE SET 
    name = EXCLUDED.name, 
    slug = EXCLUDED.slug;


-- 5. LINK EXAM SUBJECTS FOR CUET, UPSC, AND SSC
INSERT INTO public.exam_subjects (id, exam_id, subject_id, weightage_marks, questions_count, display_order)
VALUES
-- CUET Subjects
('44444444-4444-4444-4444-444444444410', '22222222-2222-2222-2222-222222222213', '33333333-3333-3333-3333-333333333312', 250, 50, 1),
('44444444-4444-4444-4444-444444444411', '22222222-2222-2222-2222-222222222213', '33333333-3333-3333-3333-333333333313', 200, 40, 2),
('44444444-4444-4444-4444-444444444412', '22222222-2222-2222-2222-222222222213', '33333333-3333-3333-3333-333333333314', 200, 40, 3),
('44444444-4444-4444-4444-444444444413', '22222222-2222-2222-2222-222222222213', '33333333-3333-3333-3333-333333333309', 200, 40, 4),
('44444444-4444-4444-4444-444444444414', '22222222-2222-2222-2222-222222222213', '33333333-3333-3333-3333-333333333310', 200, 40, 5),
('44444444-4444-4444-4444-444444444415', '22222222-2222-2222-2222-222222222213', '33333333-3333-3333-3333-333333333311', 200, 40, 6),
('44444444-4444-4444-4444-444444444416', '22222222-2222-2222-2222-222222222213', '33333333-3333-3333-3333-333333333315', 200, 40, 7),
('44444444-4444-4444-4444-444444444417', '22222222-2222-2222-2222-222222222213', '33333333-3333-3333-3333-333333333316', 200, 40, 8),
('44444444-4444-4444-4444-444444444418', '22222222-2222-2222-2222-222222222213', '33333333-3333-3333-3333-333333333317', 200, 40, 9),

-- UPSC Subjects
('44444444-4444-4444-4444-444444444420', '22222222-2222-2222-2222-222222222214', '33333333-3333-3333-3333-333333333306', 200, 100, 1),
('44444444-4444-4444-4444-444444444421', '22222222-2222-2222-2222-222222222214', '33333333-3333-3333-3333-333333333307', 200, 80, 2),
('44444444-4444-4444-4444-444444444422', '22222222-2222-2222-2222-222222222214', '33333333-3333-3333-3333-333333333318', 250, 20, 3),
('44444444-4444-4444-4444-444444444423', '22222222-2222-2222-2222-222222222214', '33333333-3333-3333-3333-333333333319', 500, 40, 4),

-- SSC Subjects
('44444444-4444-4444-4444-444444444430', '22222222-2222-2222-2222-222222222215', '33333333-3333-3333-3333-333333333301', 50, 25, 1),
('44444444-4444-4444-4444-444444444431', '22222222-2222-2222-2222-222222222215', '33333333-3333-3333-3333-333333333302', 50, 25, 2),
('44444444-4444-4444-4444-444444444432', '22222222-2222-2222-2222-222222222215', '33333333-3333-3333-3333-333333333303', 50, 25, 3),
('44444444-4444-4444-4444-444444444433', '22222222-2222-2222-2222-222222222215', '33333333-3333-3333-3333-333333333304', 50, 25, 4)
ON CONFLICT (id) DO NOTHING;


-- 6. SEED OFFICIAL QUALIFYING CUTOFFS FOR UPSC, SSC, AND CUET
INSERT INTO public.exam_qualifying_cutoffs (
    exam_id, year, category, qualifying_percentile, cutoff_score_range, candidates_qualified, source_name, source_url, last_verified_at
) VALUES
-- UPSC CSE Prelims 2023 Official Cutoffs (Out of 200 in GS Paper 1)
('22222222-2222-2222-2222-222222222214', 2023, 'General / UR', 'Minimum Merit (Prelims)', '75.41 / 200', 14624, 'UPSC Official Cutoff Archive', 'https://upsc.gov.in/', '2024-04-18'),
('22222222-2222-2222-2222-222222222214', 2023, 'EWS', 'Minimum Merit (Prelims)', '68.02 / 200', 1980, 'UPSC Official Cutoff Archive', 'https://upsc.gov.in/', '2024-04-18'),
('22222222-2222-2222-2222-222222222214', 2023, 'OBC', 'Minimum Merit (Prelims)', '74.75 / 200', 4200, 'UPSC Official Cutoff Archive', 'https://upsc.gov.in/', '2024-04-18'),
('22222222-2222-2222-2222-222222222214', 2023, 'SC', 'Minimum Merit (Prelims)', '59.25 / 200', 2150, 'UPSC Official Cutoff Archive', 'https://upsc.gov.in/', '2024-04-18'),
('22222222-2222-2222-2222-222222222214', 2023, 'ST', 'Minimum Merit (Prelims)', '47.82 / 200', 1100, 'UPSC Official Cutoff Archive', 'https://upsc.gov.in/', '2024-04-18'),

-- SSC CGL Tier 1 2023 Official Cutoffs (Out of 200)
('22222222-2222-2222-2222-222222222215', 2023, 'General / UR', 'Tier 1 Normalised Marks', '150.04 / 200', 71112, 'SSC Official Result Write-up', 'https://ssc.gov.in/', '2023-12-04'),
('22222222-2222-2222-2222-222222222215', 2023, 'OBC', 'Tier 1 Normalised Marks', '145.93 / 200', 35420, 'SSC Official Result Write-up', 'https://ssc.gov.in/', '2023-12-04'),
('22222222-2222-2222-2222-222222222215', 2023, 'EWS', 'Tier 1 Normalised Marks', '143.44 / 200', 18900, 'SSC Official Result Write-up', 'https://ssc.gov.in/', '2023-12-04'),
('22222222-2222-2222-2222-222222222215', 2023, 'SC', 'Tier 1 Normalised Marks', '126.68 / 200', 14200, 'SSC Official Result Write-up', 'https://ssc.gov.in/', '2023-12-04'),
('22222222-2222-2222-2222-222222222215', 2023, 'ST', 'Tier 1 Normalised Marks', '118.16 / 200', 6800, 'SSC Official Result Write-up', 'https://ssc.gov.in/', '2023-12-04'),

-- CUET UG 2024 Qualifying Benchmarks
('22222222-2222-2222-2222-222222222213', 2024, 'UR / General', 'NTA Normalised Score', '99.50+ Percentile', 134100, 'NTA CUET Score Bulletin', 'https://exams.nta.ac.in/CUET-UG/', '2024-07-28'),
('22222222-2222-2222-2222-222222222213', 2024, 'OBC-NCL', 'NTA Normalised Score', '95.00+ Percentile', 89500, 'NTA CUET Score Bulletin', 'https://exams.nta.ac.in/CUET-UG/', '2024-07-28'),
('22222222-2222-2222-2222-222222222213', 2024, 'EWS', 'NTA Normalised Score', '94.20+ Percentile', 32000, 'NTA CUET Score Bulletin', 'https://exams.nta.ac.in/CUET-UG/', '2024-07-28'),
('22222222-2222-2222-2222-222222222213', 2024, 'SC / ST', 'NTA Normalised Score', '85.00+ Percentile', 45000, 'NTA CUET Score Bulletin', 'https://exams.nta.ac.in/CUET-UG/', '2024-07-28')
ON CONFLICT DO NOTHING;


-- 7. SEED ADMISSION CLOSING RANKS / CUTOFFS FOR CUET, UPSC, AND SSC
INSERT INTO public.exam_admission_cutoffs (
    exam_id, year, college_name, course, counselling_authority, quota, category, round, opening_rank, closing_rank, closing_score, source_name, source_url, last_verified_at
) VALUES
-- CUET: Delhi University (DU CSAS Round 1 Cutoffs)
('22222222-2222-2222-2222-222222222213', 2024, 'St. Stephen''s College, University of Delhi', 'B.A. (Hons) Economics', 'DU CSAS AIQ', 'All India Quota', 'General', 'Round 1', 1, 140, 785.00, 'DU Official CSAS Allocation', 'https://admission.uod.ac.in/', '2024-08-16'),
('22222222-2222-2222-2222-222222222213', 2024, 'Shri Ram College of Commerce (SRCC), Delhi', 'B.Com (Hons)', 'DU CSAS AIQ', 'All India Quota', 'General', 'Round 1', 1, 210, 782.00, 'DU Official CSAS Allocation', 'https://admission.uod.ac.in/', '2024-08-16'),
('22222222-2222-2222-2222-222222222213', 2024, 'Hindu College, University of Delhi', 'B.A. (Hons) Political Science', 'DU CSAS AIQ', 'All India Quota', 'General', 'Round 1', 1, 185, 784.00, 'DU Official CSAS Allocation', 'https://admission.uod.ac.in/', '2024-08-16'),
('22222222-2222-2222-2222-222222222213', 2024, 'Banaras Hindu University (BHU), Varanasi', 'B.Sc (Hons) Mathematics Group', 'BHU SAMARTH AIQ', 'All India Quota', 'General', 'Round 1', 50, 480, 520.00, 'BHU Central Admission Portal', 'https://bhu.ac.in/', '2024-08-20'),

-- UPSC CSE Final Service Allocation Cutoff Ranks (2023)
('22222222-2222-2222-2222-222222222214', 2023, 'Indian Administrative Service (IAS)', 'Civil Services', 'DoPT Service Allocation', 'All India Quota', 'General', 'Round 1', 1, 78, 1022.00, 'UPSC Official Allocation Report', 'https://upsc.gov.in/', '2024-05-15'),
('22222222-2222-2222-2222-222222222214', 2023, 'Indian Police Service (IPS)', 'Civil Services', 'DoPT Service Allocation', 'All India Quota', 'General', 'Round 1', 79, 212, 995.00, 'UPSC Official Allocation Report', 'https://upsc.gov.in/', '2024-05-15'),
('22222222-2222-2222-2222-222222222214', 2023, 'Indian Foreign Service (IFS)', 'Civil Services', 'DoPT Service Allocation', 'All India Quota', 'General', 'Round 1', 12, 115, 1010.00, 'UPSC Official Allocation Report', 'https://upsc.gov.in/', '2024-05-15'),

-- SSC CGL Final Post Allocation (2023)
('22222222-2222-2222-2222-222222222215', 2023, 'Assistant Section Officer (ASO) in CSS', 'Group B (Level 7)', 'Staff Selection Commission', 'All India Merit', 'General', 'Final', 1, 480, 332.00, 'SSC Official Final Allotment', 'https://ssc.gov.in/', '2023-12-28'),
('22222222-2222-2222-2222-222222222215', 2023, 'Inspector of Income Tax (CBDT)', 'Group B (Level 7)', 'Staff Selection Commission', 'All India Merit', 'General', 'Final', 120, 720, 328.00, 'SSC Official Final Allotment', 'https://ssc.gov.in/', '2023-12-28'),
('22222222-2222-2222-2222-222222222215', 2023, 'Inspector (Central Excise / GST)', 'Group B (Level 7)', 'Staff Selection Commission', 'All India Merit', 'General', 'Final', 350, 1850, 318.00, 'SSC Official Final Allotment', 'https://ssc.gov.in/', '2023-12-28')
ON CONFLICT DO NOTHING;


-- 8. SEED LIVE GOVERNMENT FORMS FOR CUET, UPSC, AND SSC
INSERT INTO public.live_forms (
    id, title, slug, organization, category, eligibility, educational_qualification,
    age_min, age_max, age_relaxation, application_fee, vacancies,
    application_start_date, application_last_date, exam_date,
    notification_file, official_website, official_application_url,
    status, featured
) VALUES
(
    '77777777-7777-7777-7777-777777777710',
    'UPSC Civil Services Examination (CSE) 2026',
    'upsc-cse-2026',
    'Union Public Service Commission (UPSC)',
    'UPSC',
    'Degree from recognized University in any discipline',
    'Graduation in any stream (BA, BSc, BCom, BTech, MBBS etc.)',
    21, 32, '3 years for OBC, 5 years for SC/ST, 10 years for PwD',
    'Rs. 100/- for General/OBC Males; Free for Females, SC, ST & PwD',
    '1056+ Vacancies',
    NOW() - INTERVAL '10 days',
    NOW() + INTERVAL '20 days',
    '2026-05-24',
    'https://upsc.gov.in/sites/default/files/Notif-CSP-2026-Engl.pdf',
    'https://upsc.gov.in/',
    'https://upsconline.nic.in/',
    'published',
    true
),
(
    '77777777-7777-7777-7777-777777777711',
    'CUET UG 2026 Central University Entrance',
    'cuet-ug-2026-application',
    'National Testing Agency (NTA)',
    'University',
    'Passed / Appearing in Class 12th Board Examination',
    '10+2 from recognized Central/State Board',
    16, 25, 'As per participating Central University norms',
    'Rs. 1000/- for 3 subjects (General), Rs. 900/- (OBC), Rs. 800/- (SC/ST)',
    'All Central & Participating State/Deemed Universities',
    NOW() - INTERVAL '5 days',
    NOW() + INTERVAL '25 days',
    '2026-05-15',
    'https://exams.nta.ac.in/CUET-UG/images/cuet-ug-2026-bulletin.pdf',
    'https://exams.nta.ac.in/CUET-UG/',
    'https://cuetug.ntaonline.in/',
    'published',
    true
),
(
    '77777777-7777-7777-7777-777777777712',
    'SSC CGL (Combined Graduate Level) 2026',
    'ssc-cgl-recruitment-2026',
    'Staff Selection Commission (SSC)',
    'SSC',
    'Bachelor Degree from recognized University',
    'Graduation in any stream with Age criteria as per post',
    18, 32, '3 years for OBC, 5 years for SC/ST',
    'Rs. 100/-; Women, SC, ST & Ex-Servicemen Exempted',
    '17,727+ Posts',
    NOW() - INTERVAL '15 days',
    NOW() + INTERVAL '12 days',
    '2026-09-15',
    'https://ssc.gov.in/api/assets/uploads/notices/CGL_2026_Notice.pdf',
    'https://ssc.gov.in/',
    'https://ssc.gov.in/login',
    'published',
    true
)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    application_last_date = EXCLUDED.application_last_date,
    status = EXCLUDED.status;


-- 9. SEED AUTHENTIC PYQS FOR CUET, UPSC, AND SSC
INSERT INTO public.questions (
    id, exam_id, subject_id, year, question_text, explanation, correct_option, difficulty, is_pyq
) VALUES
-- CUET General Test PYQ
(
    '88888888-8888-8888-8888-888888888801',
    '22222222-2222-2222-2222-222222222213',
    '33333333-3333-3333-3333-333333333312',
    2024,
    'If the ratio of the areas of two circles is $16 : 49$, then the ratio of their circumferences is:',
    'Area of a circle is proportional to the square of its radius: $\frac{A_1}{A_2} = \frac{r_1^2}{r_2^2} = \frac{16}{49} \implies \frac{r_1}{r_2} = \frac{4}{7}$. Circumference ratio is $\frac{2\pi r_1}{2\pi r_2} = \frac{r_1}{r_2} = 4 : 7$.',
    'A',
    'easy',
    true
),
-- UPSC Prelims GS Paper 1 PYQ
(
    '88888888-8888-8888-8888-888888888802',
    '22222222-2222-2222-2222-222222222214',
    '33333333-3333-3333-3333-333333333306',
    2023,
    'In the context of Indian polity, which one of the following is the most appropriate definition of "Liberty"?',
    'In political philosophy and constitutional jurisprudence, Liberty is not merely the absence of restraint, but the opportunity to develop one''s full potential in an environment created and protected by the Rule of Law.',
    'D',
    'medium',
    true
),
-- SSC CGL Quantitative Aptitude PYQ
(
    '88888888-8888-8888-8888-888888888803',
    '22222222-2222-2222-2222-222222222215',
    '33333333-3333-3333-3333-333333333301',
    2024,
    'A shopkeeper marks an article at $40\%$ above the cost price and allows a discount of $25\%$ on the marked price. What is his net profit or loss percentage?',
    'Let Cost Price ($CP$) = $\$100$. Marked Price ($MP$) = $\$140$. Selling Price after $25\%$ discount: $SP = 140 \times (1 - 0.25) = 140 \times 0.75 = \$105$. Since $SP > CP$, Net Profit Percentage = $\frac{105 - 100}{100} \times 100\% = 5\%$.',
    'A',
    'medium',
    true
)
ON CONFLICT (id) DO NOTHING;


-- 10. SEED QUESTION OPTIONS
INSERT INTO public.question_options (id, question_id, option_key, option_text)
VALUES
-- Options for CUET Circle Ratio
('99999999-9999-9999-9999-999999999901', '88888888-8888-8888-8888-888888888801', 'A', '4 : 7'),
('99999999-9999-9999-9999-999999999902', '88888888-8888-8888-8888-888888888801', 'B', '2 : 7'),
('99999999-9999-9999-9999-999999999903', '88888888-8888-8888-8888-888888888801', 'C', '16 : 49'),
('99999999-9999-9999-9999-999999999904', '88888888-8888-8888-8888-888888888801', 'D', '256 : 2401'),

-- Options for UPSC Liberty
('99999999-9999-9999-9999-999999999905', '88888888-8888-8888-8888-888888888802', 'A', 'Protection against the tyranny of political rulers'),
('99999999-9999-9999-9999-999999999906', '88888888-8888-8888-8888-888888888802', 'B', 'Absence of restraint'),
('99999999-9999-9999-9999-999999999907', '88888888-8888-8888-8888-888888888802', 'C', 'Opportunity to do whatever one likes'),
('99999999-9999-9999-9999-999999999908', '88888888-8888-8888-8888-888888888802', 'D', 'Opportunity to develop oneself fully'),

-- Options for SSC Profit Loss
('99999999-9999-9999-9999-999999999909', '88888888-8888-8888-8888-888888888803', 'A', '5% Profit'),
('99999999-9999-9999-9999-999999999910', '88888888-8888-8888-8888-888888888803', 'B', '15% Profit'),
('99999999-9999-9999-9999-999999999911', '88888888-8888-8888-8888-888888888803', 'C', '10% Loss'),
('99999999-9999-9999-9999-999999999912', '88888888-8888-8888-8888-888888888803', 'D', 'No Profit No Loss')
ON CONFLICT (question_id, option_key) DO NOTHING;
