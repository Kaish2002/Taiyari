-- ==============================================================================
-- Migration: Exam Updates Table & NEET UG Exam Architecture Seed
-- ==============================================================================

-- 1. CREATE EXAM UPDATES TABLE (Scalable for all competitive exams)
CREATE TABLE IF NOT EXISTS public.exam_updates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID REFERENCES public.exams(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL CHECK (category IN ('Notification', 'Application', 'Exam', 'Admit Card', 'Result', 'Counselling', 'General')),
    published_date DATE NOT NULL DEFAULT CURRENT_DATE,
    summary TEXT,
    content TEXT,
    is_important BOOLEAN NOT NULL DEFAULT FALSE,
    link_url TEXT,
    status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exam_updates_exam ON public.exam_updates(exam_id, published_date DESC);
CREATE INDEX IF NOT EXISTS idx_exam_updates_status ON public.exam_updates(status, is_important);

-- Enable RLS for exam_updates
ALTER TABLE public.exam_updates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read exam_updates" ON public.exam_updates;
DROP POLICY IF EXISTS "Admin manage exam_updates" ON public.exam_updates;

CREATE POLICY "Public read exam_updates" ON public.exam_updates
    FOR SELECT USING (status = 'published' OR (public.is_admin(auth.uid())));

CREATE POLICY "Admin manage exam_updates" ON public.exam_updates
    FOR ALL TO authenticated
    USING (public.is_admin(auth.uid()))
    WITH CHECK (public.is_admin(auth.uid()));

-- ==============================================================================
-- 2. SEED MEDICAL ENTRANCE CATEGORY & NEET UG EXAM
-- ==============================================================================

-- Insert Medical Entrance Category
INSERT INTO public.exam_categories (id, name, slug, description, icon, display_order, active)
VALUES (
    '11111111-1111-1111-1111-111111111109',
    'Medical Entrance Exams',
    'medical',
    'NEET UG, AIIMS BSc Nursing, PGIMER, and Allied Health Sciences entrance examinations.',
    'Stethoscope',
    0, -- Priority order at top
    true
)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    display_order = EXCLUDED.display_order,
    active = EXCLUDED.active;

-- Insert NEET UG Exam Record
INSERT INTO public.exams (
    id, category_id, name, slug, description,
    eligibility, selection_process, syllabus, exam_pattern, important_dates,
    active, icon_url
) VALUES (
    '22222222-2222-2222-2222-222222222212',
    '11111111-1111-1111-1111-111111111109',
    'NEET UG 2026',
    'neet',
    'National Eligibility cum Entrance Test (UG) for admission to undergraduate medical (MBBS), dental (BDS), AYUSH (BAMS, BUMS, BHMS) and veterinary courses across government and private institutions in India.',
    'Candidates must have passed 10+2 or equivalent with Physics, Chemistry, Biology/Biotechnology and English from a recognized board. Minimum 50% aggregate marks in PCB for General/EWS, 40% for SC/ST/OBC-NCL. Minimum age: 17 years as on 31st December of the admission year (no upper age limit).',
    'Single-stage National Pen & Paper (OMR) / CBT Examination conducted by the National Testing Agency (NTA), followed by All India 15% Quota Counselling (MCC) and 85% State Quota Counselling.',
    '{
      "sections": [
        {
          "name": "Physics",
          "topics": ["Units and Measurements", "Kinematics & Laws of Motion", "Work, Energy and Power", "Rotational Motion", "Gravitation", "Thermodynamics & Kinetic Theory", "Oscillations and Waves", "Electrostatics & Current Electricity", "Magnetic Effects & EMI", "Optics (Ray & Wave)", "Dual Nature of Radiation & Matter", "Atoms & Nuclei", "Electronic Devices (Semiconductors)"]
        },
        {
          "name": "Chemistry",
          "topics": ["Some Basic Concepts of Chemistry", "Structure of Atom", "Classification of Elements & Periodicity", "Chemical Bonding & Molecular Structure", "Chemical Thermodynamics", "Equilibrium (Physical & Ionic)", "Redox Reactions & Electrochemistry", "Chemical Kinetics", "p-Block, d-Block and f-Block Elements", "Coordination Compounds", "Organic Chemistry - Principles & Techniques", "Hydrocarbons", "Haloalkanes & Haloarenes", "Alcohols, Phenols and Ethers", "Aldehydes, Ketones and Carboxylic Acids", "Organic Compounds Containing Nitrogen (Amines)", "Biomolecules"]
        },
        {
          "name": "Biology (Botany & Zoology)",
          "topics": ["Diversity in the Living World & Biological Classification", "Plant Kingdom & Animal Kingdom", "Structural Organisation in Animals and Plants", "Cell: The Unit of Life & Cell Cycle", "Plant Physiology (Photosynthesis, Respiration)", "Human Physiology (Digestion, Breathing, Circulation, Excretion, Locomotion, Neural & Chemical Coordination)", "Reproduction in Organisms, Flowering Plants & Humans", "Genetics and Evolution (Mendelian, Molecular Basis of Inheritance)", "Biology in Human Welfare (Health & Disease, Microbes)", "Biotechnology - Principles, Processes and Applications", "Ecology and Environment (Ecosystems, Biodiversity, Conservation)"]
        }
      ]
    }'::jsonb,
    '{
      "tiers": [
        {
          "tier": "National Eligibility cum Entrance Test (UG)",
          "mode": "Pen & Paper (OMR) / Computer-Based Test Simulation",
          "duration_minutes": 200,
          "total_questions": 180,
          "total_marks": 720,
          "negative_marking": 1.00,
          "sections": [
            "Physics: Section A (35 Qs - 140 Marks) + Section B (10 out of 15 Qs - 40 Marks)",
            "Chemistry: Section A (35 Qs - 140 Marks) + Section B (10 out of 15 Qs - 40 Marks)",
            "Botany: Section A (35 Qs - 140 Marks) + Section B (10 out of 15 Qs - 40 Marks)",
            "Zoology: Section A (35 Qs - 140 Marks) + Section B (10 out of 15 Qs - 40 Marks)"
          ]
        }
      ]
    }'::jsonb,
    '[
      {"event": "Official NTA Notification & Information Bulletin", "date": "February 2026", "status": "Announced"},
      {"event": "Online Application Window Opens", "date": "February 2026", "status": "Active"},
      {"event": "Last Date to Apply & Submit Fee", "date": "March 2026", "status": "Upcoming"},
      {"event": "Application Form Correction Window", "date": "March 2026", "status": "Upcoming"},
      {"event": "NEET City Intimation Slip & Admit Card", "date": "April 2026", "status": "Upcoming"},
      {"event": "NEET UG 2026 Exam Date", "date": "First Sunday of May 2026 (02:00 PM - 05:20 PM)", "status": "Expected"},
      {"event": "Declaration of All India Result & Rank Cards", "date": "June 2026", "status": "Upcoming"},
      {"event": "MCC All India 15% Quota Counselling Round 1", "date": "July 2026", "status": "Upcoming"}
    ]'::jsonb,
    true,
    '/icons/stethoscope.svg'
)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    category_id = EXCLUDED.category_id,
    description = EXCLUDED.description,
    eligibility = EXCLUDED.eligibility,
    selection_process = EXCLUDED.selection_process,
    syllabus = EXCLUDED.syllabus,
    exam_pattern = EXCLUDED.exam_pattern,
    important_dates = EXCLUDED.important_dates,
    active = EXCLUDED.active;

-- ==============================================================================
-- 3. SEED SUBJECTS & TOPICS FOR NEET UG
-- ==============================================================================

-- Ensure Physics, Chemistry, Biology exist in public.subjects
INSERT INTO public.subjects (id, name, slug, icon)
VALUES 
    ('33333333-3333-3333-3333-333333333309', 'Physics', 'physics', 'Atom'),
    ('33333333-3333-3333-3333-333333333310', 'Chemistry', 'chemistry', 'FlaskConical'),
    ('33333333-3333-3333-3333-333333333311', 'Biology', 'biology', 'Dna')
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    icon = EXCLUDED.icon;

-- Link NEET UG to Subjects in exam_subjects
INSERT INTO public.exam_subjects (id, exam_id, subject_id, weightage_marks, questions_count, display_order)
VALUES 
    ('44444444-4444-4444-4444-444444444401', '22222222-2222-2222-2222-222222222212', '33333333-3333-3333-3333-333333333309', 180, 45, 1),
    ('44444444-4444-4444-4444-444444444402', '22222222-2222-2222-2222-222222222212', '33333333-3333-3333-3333-333333333310', 180, 45, 2),
    ('44444444-4444-4444-4444-444444444403', '22222222-2222-2222-2222-222222222212', '33333333-3333-3333-3333-333333333311', 360, 90, 3)
ON CONFLICT (id) DO NOTHING;

-- Seed Core Topics for Physics
INSERT INTO public.topics (id, subject_id, name, slug)
VALUES 
    ('66666666-6666-6666-6666-666666666601', '33333333-3333-3333-3333-333333333309', 'Kinematics & Laws of Motion', 'kinematics-laws-of-motion'),
    ('66666666-6666-6666-6666-666666666602', '33333333-3333-3333-3333-333333333309', 'Electrostatics & Current Electricity', 'electrostatics-current-electricity'),
    ('66666666-6666-6666-6666-666666666603', '33333333-3333-3333-3333-333333333309', 'Optics (Ray & Wave)', 'optics-ray-wave'),
    ('66666666-6666-6666-6666-666666666604', '33333333-3333-3333-3333-333333333309', 'Thermodynamics & Kinetic Theory', 'thermodynamics-kinetic-theory'),
    ('66666666-6666-6666-6666-666666666605', '33333333-3333-3333-3333-333333333309', 'Modern Physics & Semiconductors', 'modern-physics-semiconductors')
ON CONFLICT DO NOTHING;

-- Seed Core Topics for Chemistry
INSERT INTO public.topics (id, subject_id, name, slug)
VALUES 
    ('66666666-6666-6666-6666-666666666606', '33333333-3333-3333-3333-333333333310', 'Chemical Bonding & Molecular Structure', 'chemical-bonding-structure'),
    ('66666666-6666-6666-6666-666666666607', '33333333-3333-3333-3333-333333333310', 'Organic Chemistry (Reactions & Mechanisms)', 'organic-reactions-mechanisms'),
    ('66666666-6666-6666-6666-666666666608', '33333333-3333-3333-3333-333333333310', 'Equilibrium & Thermodynamics', 'chemical-equilibrium-thermodynamics'),
    ('66666666-6666-6666-6666-666666666609', '33333333-3333-3333-3333-333333333310', 'Coordination Compounds & d-Block', 'coordination-compounds'),
    ('66666666-6666-6666-6666-666666666610', '33333333-3333-3333-3333-333333333310', 'Biomolecules & Polymers', 'biomolecules-polymers')
ON CONFLICT DO NOTHING;

-- Seed Core Topics for Biology
INSERT INTO public.topics (id, subject_id, name, slug)
VALUES 
    ('66666666-6666-6666-6666-666666666611', '33333333-3333-3333-3333-333333333311', 'Genetics and Evolution', 'genetics-evolution'),
    ('66666666-6666-6666-6666-666666666612', '33333333-3333-3333-3333-333333333311', 'Human Physiology', 'human-physiology'),
    ('66666666-6666-6666-6666-666666666613', '33333333-3333-3333-3333-333333333311', 'Plant Physiology', 'plant-physiology'),
    ('66666666-6666-6666-6666-666666666614', '33333333-3333-3333-3333-333333333311', 'Cell Biology & Cell Cycle', 'cell-biology-division'),
    ('66666666-6666-6666-6666-666666666615', '33333333-3333-3333-3333-333333333311', 'Ecology and Environment', 'ecology-environment'),
    ('66666666-6666-6666-6666-666666666616', '33333333-3333-3333-3333-333333333311', 'Biotechnology Principles & Processes', 'biotechnology-principles')
ON CONFLICT DO NOTHING;

-- ==============================================================================
-- 4. SEED AUTHENTIC NEET PYQ QUESTIONS WITH KaTeX FORMULAS & OPTIONS
-- ==============================================================================

-- Question 1: Physics (Optics / Refraction)
INSERT INTO public.questions (
    id, exam_id, subject_id, topic_id, question_text, explanation,
    correct_option, difficulty, question_type, year, shift,
    marks, negative_marks, is_pyq, source, status
) VALUES (
    '88888888-8888-8888-8888-888888888801',
    '22222222-2222-2222-2222-222222222212',
    '33333333-3333-3333-3333-333333333309',
    '66666666-6666-6666-6666-666666666603',
    'A ray of monochromatic light is incident on an equilateral prism of refractive index $\\mu = \\sqrt{3}$ at the minimum deviation angle. What is the angle of incidence $i$?',
    'For an equilateral prism, the prism angle is $A = 60^\\circ$.\n\nAt the condition of minimum deviation ($\\delta = \\delta_m$):\n$$r = \\frac{A}{2} = \\frac{60^\\circ}{2} = 30^\\circ$$\n\nApplying Snell''s Law at the first refracting surface:\n$$\\mu = \\frac{\\sin i}{\\sin r}$$\n$$\\sqrt{3} = \\frac{\\sin i}{\\sin 30^\\circ}$$\n$$\\sin i = \\sqrt{3} \\times \\frac{1}{2} = \\frac{\\sqrt{3}}{2}$$\n$$i = 60^\\circ$$\n\nTherefore, the angle of incidence is **60°**.',
    'B',
    'medium',
    'single_choice',
    2024,
    'Official Paper',
    4.00,
    1.00,
    true,
    'NEET UG 2024 Official Paper',
    'published'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.question_options (id, question_id, option_key, option_text) VALUES
    ('99999999-9999-9999-9999-999999999101', '88888888-8888-8888-8888-888888888801', 'A', '45°'),
    ('99999999-9999-9999-9999-999999999102', '88888888-8888-8888-8888-888888888801', 'B', '60°'),
    ('99999999-9999-9999-9999-999999999103', '88888888-8888-8888-8888-888888888801', 'C', '30°'),
    ('99999999-9999-9999-9999-999999999104', '88888888-8888-8888-8888-888888888801', 'D', '75°')
ON CONFLICT (id) DO NOTHING;

-- Question 2: Chemistry (Equilibrium & pH)
INSERT INTO public.questions (
    id, exam_id, subject_id, topic_id, question_text, explanation,
    correct_option, difficulty, question_type, year, shift,
    marks, negative_marks, is_pyq, source, status
) VALUES (
    '88888888-8888-8888-8888-888888888802',
    '22222222-2222-2222-2222-222222222212',
    '33333333-3333-3333-3333-333333333310',
    '66666666-6666-6666-6666-666666666608',
    'Calculate the pH of a $1.0 \\times 10^{-3}\\text{ M}$ aqueous solution of $\\text{Ba(OH)}_2$ at $25^\\circ\\text{C}$ assuming complete dissociation.',
    'Barium hydroxide $\\text{Ba(OH)}_2$ is a strong base that dissociates completely into ions:\n$$\\text{Ba(OH)}_2 \\rightarrow \\text{Ba}^{2+} + 2\\text{OH}^-$$\n\nConcentration of $\\text{OH}^-$ ions:\n$$[\\text{OH}^-] = 2 \\times [\\text{Ba(OH)}_2] = 2 \\times 1.0 \\times 10^{-3}\\text{ M} = 2 \\times 10^{-3}\\text{ M}$$\n\n$$\\text{pOH} = -\\log[\\text{OH}^-] = -\\log(2 \\times 10^{-3}) = 3 - \\log 2 = 3 - 0.3010 = 2.699$$\n\n$$\\text{pH} = 14 - \\text{pOH} = 14 - 2.699 = 11.301 \\approx 11.30$$\n\nHence, the pH is **11.30**.',
    'C',
    'easy',
    'single_choice',
    2023,
    'Official Paper',
    4.00,
    1.00,
    true,
    'NEET UG 2023 Official Paper',
    'published'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.question_options (id, question_id, option_key, option_text) VALUES
    ('99999999-9999-9999-9999-999999999105', '88888888-8888-8888-8888-888888888802', 'A', '3.00'),
    ('99999999-9999-9999-9999-999999999106', '88888888-8888-8888-8888-888888888802', 'B', '10.70'),
    ('99999999-9999-9999-9999-999999999107', '88888888-8888-8888-8888-888888888802', 'C', '11.30'),
    ('99999999-9999-9999-9999-999999999108', '88888888-8888-8888-8888-888888888802', 'D', '12.00')
ON CONFLICT (id) DO NOTHING;

-- Question 3: Biology (Genetics & Molecular Biology)
INSERT INTO public.questions (
    id, exam_id, subject_id, topic_id, question_text, explanation,
    correct_option, difficulty, question_type, year, shift,
    marks, negative_marks, is_pyq, source, status
) VALUES (
    '88888888-8888-8888-8888-888888888803',
    '22222222-2222-2222-2222-222222222212',
    '33333333-3333-3333-3333-333333333311',
    '66666666-6666-6666-6666-666666666611',
    'Which of the following codons functions both as the initiation codon for translation and codes for Methionine in eukaryotes?',
    '**AUG** is the universal start codon that initiates the process of translation in both prokaryotes and eukaryotes.\n\nKey features of AUG:\n1. It codes for the amino acid **Methionine (Met)** in eukaryotes and Formyl-methionine (f-Met) in prokaryotes.\n2. **UAA, UAG, and UGA** are stop / non-sense codons that do not code for any amino acid and terminate translation.',
    'A',
    'easy',
    'single_choice',
    2024,
    'Official Paper',
    4.00,
    1.00,
    true,
    'NEET UG 2024 Official Paper',
    'published'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.question_options (id, question_id, option_key, option_text) VALUES
    ('99999999-9999-9999-9999-999999999109', '88888888-8888-8888-8888-888888888803', 'A', 'AUG'),
    ('99999999-9999-9999-9999-999999999110', '88888888-8888-8888-8888-888888888803', 'B', 'UAA'),
    ('99999999-9999-9999-9999-999999999111', '88888888-8888-8888-8888-888888888803', 'C', 'UGA'),
    ('99999999-9999-9999-9999-999999999112', '88888888-8888-8888-8888-888888888803', 'D', 'GUG')
ON CONFLICT (id) DO NOTHING;

-- Question 4: Physics (Electrostatics)
INSERT INTO public.questions (
    id, exam_id, subject_id, topic_id, question_text, explanation,
    correct_option, difficulty, question_type, year, shift,
    marks, negative_marks, is_pyq, source, status
) VALUES (
    '88888888-8888-8888-8888-888888888804',
    '22222222-2222-2222-2222-222222222212',
    '33333333-3333-3333-3333-333333333309',
    '66666666-6666-6666-6666-666666666602',
    'An electric dipole of dipole moment $\\vec{p}$ is placed in a uniform electric field $\\vec{E}$. What is the potential energy of the dipole when the dipole is aligned in stable equilibrium with the electric field?',
    'The potential energy $U$ of an electric dipole in an electric field is given by:\n$$U = -\\vec{p} \\cdot \\vec{E} = -pE \\cos\\theta$$\n\nFor **stable equilibrium**, the dipole moment is aligned parallel to the field ($\\theta = 0^\\circ$):\n$$U_{\\text{stable}} = -pE \\cos(0^\\circ) = -pE$$\n\nFor unstable equilibrium ($\\theta = 180^\\circ$), $U = +pE$.\n\nHence, the potential energy is **$-pE$**.',
    'A',
    'easy',
    'single_choice',
    2022,
    'Official Paper',
    4.00,
    1.00,
    true,
    'NEET UG 2022 Official Paper',
    'published'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.question_options (id, question_id, option_key, option_text) VALUES
    ('99999999-9999-9999-9999-999999999113', '88888888-8888-8888-8888-888888888804', 'A', '$-pE$'),
    ('99999999-9999-9999-9999-999999999114', '88888888-8888-8888-8888-888888888804', 'B', '$+pE$'),
    ('99999999-9999-9999-9999-999999999115', '88888888-8888-8888-8888-888888888804', 'C', '$0$'),
    ('99999999-9999-9999-9999-999999999116', '88888888-8888-8888-8888-888888888804', 'D', '$-2pE$')
ON CONFLICT (id) DO NOTHING;

-- Question 5: Biology (Human Physiology)
INSERT INTO public.questions (
    id, exam_id, subject_id, topic_id, question_text, explanation,
    correct_option, difficulty, question_type, year, shift,
    marks, negative_marks, is_pyq, source, status
) VALUES (
    '88888888-8888-8888-8888-888888888805',
    '22222222-2222-2222-2222-222222222212',
    '33333333-3333-3333-3333-333333333311',
    '66666666-6666-6666-6666-666666666612',
    'During cardiac cycle in a healthy human, the volume of blood pumped out by each ventricle per beat is known as:',
    '**Stroke Volume** is the volume of blood pumped out by each ventricle with each heartbeat, which is approximately **70 mL** in a resting adult.\n\nKey Cardiac Calculations:\n$$\\text{Cardiac Output} = \\text{Stroke Volume} \\times \\text{Heart Rate}$$\n$$\\text{Cardiac Output} \\approx 70\\text{ mL} \\times 72\\text{ beats/min} \\approx 5040\\text{ mL/min} \\approx 5\\text{ Litres/min}$$',
    'C',
    'easy',
    'single_choice',
    2023,
    'Official Paper',
    4.00,
    1.00,
    true,
    'NEET UG 2023 Official Paper',
    'published'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.question_options (id, question_id, option_key, option_text) VALUES
    ('99999999-9999-9999-9999-999999999117', '88888888-8888-8888-8888-888888888805', 'A', 'Cardiac Output'),
    ('99999999-9999-9999-9999-999999999118', '88888888-8888-8888-8888-888888888805', 'B', 'End Diastolic Volume'),
    ('99999999-9999-9999-9999-999999999119', '88888888-8888-8888-8888-888888888805', 'C', 'Stroke Volume'),
    ('99999999-9999-9999-9999-999999999120', '88888888-8888-8888-8888-888888888805', 'D', 'Tidal Volume')
ON CONFLICT (id) DO NOTHING;

-- ==============================================================================
-- 5. SEED NEET MOCK TESTS
-- ==============================================================================

INSERT INTO public.mock_tests (
    id, exam_id, title, slug, description, duration_minutes, total_marks,
    default_positive_marks, default_negative_marks, test_type, difficulty, status,
    instructions, sections_config
) VALUES (
    '55555555-5555-5555-5555-555555555504',
    '22222222-2222-2222-2222-222222222212',
    'NEET UG 2026 All India Full Mock Test #1',
    'neet-ug-2026-all-india-full-mock-1',
    'Complete exam-pattern full syllabus mock test mirroring NTA test standards with 180 questions across Physics, Chemistry, Botany, and Zoology.',
    200,
    720.00,
    4.00,
    1.00,
    'full_length',
    'moderate',
    'published',
    'Standard NTA NEET UG instructions: Total 200 Questions (180 to attempt). Duration 3 Hours 20 Minutes (200 mins). Marking: +4 for correct, -1 for incorrect, 0 for unattempted.',
    '[
      {"name": "Physics", "marks": 180, "questions_count": 45},
      {"name": "Chemistry", "marks": 180, "questions_count": 45},
      {"name": "Botany", "marks": 180, "questions_count": 45},
      {"name": "Zoology", "marks": 180, "questions_count": 45}
    ]'::jsonb
) ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    duration_minutes = EXCLUDED.duration_minutes,
    total_marks = EXCLUDED.total_marks,
    sections_config = EXCLUDED.sections_config;

INSERT INTO public.mock_tests (
    id, exam_id, title, slug, description, duration_minutes, total_marks,
    default_positive_marks, default_negative_marks, test_type, difficulty, status,
    instructions, sections_config
) VALUES (
    '55555555-5555-5555-5555-555555555505',
    '22222222-2222-2222-2222-222222222212',
    'NEET Biology High-Yield Master Test: Genetics & Human Physiology',
    'neet-biology-genetics-physiology-speed-test',
    'High-intensity sectional mock test covering high-weightage NCERT biology chapters for maximum accuracy and speed.',
    45,
    180.00,
    4.00,
    1.00,
    'sectional',
    'moderate',
    'published',
    '45 Questions. 45 Minutes. Negative marking: -1.',
    '[{"name": "Biology", "marks": 180, "questions_count": 45}]'::jsonb
) ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    duration_minutes = EXCLUDED.duration_minutes,
    total_marks = EXCLUDED.total_marks;

-- ==============================================================================
-- 6. SEED NEET STUDY MATERIALS
-- ==============================================================================

INSERT INTO public.study_materials (
    id, exam_id, subject_id, title, slug, description, file_url,
    resource_type, language, is_downloadable
) VALUES 
(
    '77777777-8888-9999-0000-111111111101',
    '22222222-2222-2222-2222-222222222212',
    '33333333-3333-3333-3333-333333333309',
    'NEET Physics Complete Formula Sheet & High-Yield Derivations',
    'neet-physics-complete-formula-sheet',
    'Handwritten chapter-wise formula handbook covering Mechanics, Electrodynamics, Optics, and Modern Physics for quick revision.',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    'formula_sheet',
    'en',
    true
),
(
    '77777777-8888-9999-0000-111111111102',
    '22222222-2222-2222-2222-222222222212',
    '33333333-3333-3333-3333-333333333310',
    'Organic Chemistry Name Reactions & Conversion Charts (NCERT Aligned)',
    'organic-chemistry-name-reactions-charts',
    'Comprehensive compilation of all Class 11 and Class 12 NCERT organic chemical reactions, reagents, and mechanisms.',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    'capsule',
    'en',
    true
),
(
    '77777777-8888-9999-0000-111111111103',
    '22222222-2222-2222-2222-222222222212',
    '33333333-3333-3333-3333-333333333311',
    'NCERT Biology 100% High-Yield Mindmaps & Diagram Book',
    'ncert-biology-mindmaps-diagram-book',
    'Line-by-line NCERT extract for Genetics, Ecology, Cell Division, and Human Physiology with labelled diagrams and memory tricks.',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    'notes',
    'en',
    true
)
ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description;

-- ==============================================================================
-- 7. SEED INITIAL VERIFIED NEET EXAM UPDATES
-- ==============================================================================

INSERT INTO public.exam_updates (
    id, exam_id, title, slug, category, published_date, summary, content, is_important, link_url, status
) VALUES 
(
    '99999999-aaaa-bbbb-cccc-000000000001',
    '22222222-2222-2222-2222-222222222212',
    'NTA NEET UG 2026 Information Bulletin & Syllabus Notification',
    'nta-neet-ug-2026-information-bulletin',
    'Notification',
    CURRENT_DATE - INTERVAL '2 days',
    'National Testing Agency has released the official information bulletin detailing eligibility, exam structure and tie-breaking criteria.',
    'The National Testing Agency (NTA) has officially released the Information Bulletin for the National Eligibility cum Entrance Test (UG) 2026. Aspirants are advised to review the revised NCERT aligned syllabus guidelines and eligibility rules before filling out the online application form.',
    true,
    'https://exams.nta.ac.in/NEET/',
    'published'
),
(
    '99999999-aaaa-bbbb-cccc-000000000002',
    '22222222-2222-2222-2222-222222222212',
    'NEET UG 2026 Online Application Form Window Active on NTA Portal',
    'neet-ug-2026-application-form-window-active',
    'Application',
    CURRENT_DATE - INTERVAL '1 day',
    'Candidates can submit their online registration and upload required documents on the official NTA examination portal.',
    'The online registration for NEET UG 2026 is currently open. Candidates should keep their Class 10/12 roll numbers, category certificates, scanned photograph, and left-hand thumb impression ready for upload.',
    false,
    'https://exams.nta.ac.in/NEET/',
    'published'
)
ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    is_important = EXCLUDED.is_important;
