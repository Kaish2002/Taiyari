-- ==============================================================================
-- 20260901_seed_remaining_exam_taxonomies.sql
-- Phase 6: Authoritative Taxonomy Seeding for Remaining 7 Examinations
--
-- Target Examinations:
--   1. SSC CHSL (slug: ssc-chsl)
--   2. RRB NTPC (slug: rrb-ntpc)
--   3. IBPS PO (slug: ibps-po)
--   4. SBI PO (slug: sbi-po)
--   5. CTET (slug: ctet)
--   6. BPSC (slug: state-govt)
--   7. Staff Selection Commission (SSC) Exams 2026 (slug: ssc)
--
-- Idempotent, non-destructive, strictly preserves legacy tables and columns.
-- ==============================================================================

DO $$
DECLARE
  -- Exam IDs
  v_exam_chsl UUID := '22222222-2222-2222-2222-222222222202';
  v_exam_ntpc UUID := '22222222-2222-2222-2222-222222222205';
  v_exam_ibps UUID := '22222222-2222-2222-2222-222222222203';
  v_exam_sbip UUID := '22222222-2222-2222-2222-222222222204';
  v_exam_ctet UUID := '22222222-2222-2222-2222-222222222207';
  v_exam_bpsc UUID := '89a5cbf0-c5e1-40a4-b7f6-27ca4b6a7f4b';
  v_exam_ssc  UUID := '22222222-2222-2222-2222-222222222215';

  -- Stage variables
  v_stg_chsl_t1 UUID;
  v_stg_chsl_t2 UUID;
  v_stg_ntpc_c1 UUID;
  v_stg_ntpc_c2 UUID;
  v_stg_ibps_pre UUID;
  v_stg_ibps_main UUID;
  v_stg_sbip_pre UUID;
  v_stg_sbip_main UUID;
  v_stg_ctet_p1 UUID;
  v_stg_ctet_p2 UUID;
  v_stg_bpsc_pre UUID;
  v_stg_bpsc_main UUID;

  -- Section variables
  v_sec UUID;
BEGIN

  -- Verify target exams exist
  IF NOT EXISTS (SELECT 1 FROM public.exams WHERE id = v_exam_chsl) OR
     NOT EXISTS (SELECT 1 FROM public.exams WHERE id = v_exam_ntpc) OR
     NOT EXISTS (SELECT 1 FROM public.exams WHERE id = v_exam_ibps) OR
     NOT EXISTS (SELECT 1 FROM public.exams WHERE id = v_exam_sbip) OR
     NOT EXISTS (SELECT 1 FROM public.exams WHERE id = v_exam_ctet) OR
     NOT EXISTS (SELECT 1 FROM public.exams WHERE id = v_exam_bpsc) OR
     NOT EXISTS (SELECT 1 FROM public.exams WHERE id = v_exam_ssc) THEN
    RAISE EXCEPTION 'Target exams not found in public.exams. Seeding aborted.';
  END IF;

  -- ============================================================================
  -- 1. SSC CHSL TAXONOMY
  -- ============================================================================

  -- Stages
  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_chsl, 'Tier 1 Examination', 'TIER_1', 1, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_chsl_t1;

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_chsl, 'Tier 2 Examination', 'TIER_2', 2, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_chsl_t2;

  -- Tier 1: English Language
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_chsl, v_stg_chsl_t1, 'English Language (Basic Knowledge)', 'english-language', 'ENG', 1, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES 
    (v_sec, NULL, 'Grammar & Error Spotting', 'grammar-error-spotting', 1, true),
    (v_sec, NULL, 'Vocabulary, Synonyms & Antonyms', 'vocabulary-synonyms-antonyms', 2, true),
    (v_sec, NULL, 'Idioms & Phrases', 'idioms-phrases', 3, true),
    (v_sec, NULL, 'One Word Substitution', 'one-word-substitution', 4, true),
    (v_sec, NULL, 'Sentence Improvement & Fillers', 'sentence-improvement-fillers', 5, true),
    (v_sec, NULL, 'Cloze Passage & Reading Comprehension', 'cloze-reading-comprehension', 6, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Tier 1: General Intelligence
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_chsl, v_stg_chsl_t1, 'General Intelligence', 'general-intelligence', 'GI', 2, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES 
    (v_sec, NULL, 'Analogies & Classification', 'analogies-classification', 1, true),
    (v_sec, NULL, 'Series (Number & Figural)', 'series-number-figural', 2, true),
    (v_sec, NULL, 'Coding and De-coding', 'coding-decoding', 3, true),
    (v_sec, NULL, 'Venn Diagrams & Syllogism', 'venn-diagrams-syllogism', 4, true),
    (v_sec, NULL, 'Blood Relations & Directions', 'blood-relations-directions', 5, true),
    (v_sec, NULL, 'Non-Verbal & Pattern Folding', 'non-verbal-pattern-folding', 6, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Tier 1: Quantitative Aptitude
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_chsl, v_stg_chsl_t1, 'Quantitative Aptitude (Basic Arithmetic Skills)', 'quantitative-aptitude', 'QA', 3, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES 
    (v_sec, NULL, 'Number Systems & Computation', 'number-systems-computation', 1, true),
    (v_sec, NULL, 'Percentages, Profit & Loss, Discount', 'percentages-profit-loss-discount', 2, true),
    (v_sec, NULL, 'Ratio, Proportion & Averages', 'ratio-proportion-averages', 3, true),
    (v_sec, NULL, 'Time & Work, Time & Distance', 'time-work-distance', 4, true),
    (v_sec, NULL, 'Basic Algebra & Linear Equations', 'basic-algebra-linear-equations', 5, true),
    (v_sec, NULL, 'Geometry & Mensuration', 'geometry-mensuration', 6, true),
    (v_sec, NULL, 'Trigonometry & Statistical Charts', 'trigonometry-charts', 7, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Tier 1: General Awareness
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_chsl, v_stg_chsl_t1, 'General Awareness', 'general-awareness', 'GA', 4, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES 
    (v_sec, NULL, 'Indian History & Culture', 'indian-history-culture', 1, true),
    (v_sec, NULL, 'Geography (Physical & Economic)', 'geography-physical-economic', 2, true),
    (v_sec, NULL, 'Indian Polity & Constitution', 'indian-polity-constitution', 3, true),
    (v_sec, NULL, 'Indian Economy & Financial Awareness', 'indian-economy-financial-awareness', 4, true),
    (v_sec, NULL, 'General Science & Environment', 'general-science-environment', 5, true),
    (v_sec, NULL, 'Current National & International Events', 'current-events', 6, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Tier 2 Sections
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES 
    (v_exam_chsl, v_stg_chsl_t2, 'Mathematical Abilities', 'mathematical-abilities', 'MA', 1, true),
    (v_exam_chsl, v_stg_chsl_t2, 'Reasoning and General Intelligence', 'reasoning-general-intelligence', 'RGI', 2, true),
    (v_exam_chsl, v_stg_chsl_t2, 'English Language and Comprehension', 'english-language-comprehension', 'ELC', 3, true),
    (v_exam_chsl, v_stg_chsl_t2, 'General Awareness', 'general-awareness-tier2', 'GA2', 4, true),
    (v_exam_chsl, v_stg_chsl_t2, 'Computer Knowledge Module', 'computer-knowledge', 'CKM', 5, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Seed Tier 2 Computer Knowledge Topics
  SELECT id INTO v_sec FROM public.exam_sections WHERE exam_id = v_exam_chsl AND stage_id = v_stg_chsl_t2 AND slug = 'computer-knowledge';
  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Computer Basics & Hardware', 'computer-basics-hardware', 1, true),
    (v_sec, NULL, 'Software & Operating Systems', 'software-operating-systems', 2, true),
    (v_sec, NULL, 'Internet, E-mail & Networking', 'internet-email-networking', 3, true),
    (v_sec, NULL, 'Cyber Security & Prevention', 'cyber-security-prevention', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;


  -- ============================================================================
  -- 2. RRB NTPC TAXONOMY
  -- ============================================================================

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_ntpc, 'CBT 1 (First Stage Computer Based Test)', 'CBT_1', 1, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_ntpc_c1;

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_ntpc, 'CBT 2 (Second Stage Computer Based Test)', 'CBT_2', 2, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_ntpc_c2;

  -- CBT 1: General Awareness
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ntpc, v_stg_ntpc_c1, 'General Awareness', 'general-awareness', 'GA', 1, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Current Events of National & International Importance', 'current-events', 1, true),
    (v_sec, NULL, 'General Science & Life Science (up to 10th CBSE)', 'general-life-science', 2, true),
    (v_sec, NULL, 'History of India and Freedom Struggle', 'indian-history-freedom-struggle', 3, true),
    (v_sec, NULL, 'Geography of India and World', 'geography-india-world', 4, true),
    (v_sec, NULL, 'Indian Polity & Governance', 'indian-polity-governance', 5, true),
    (v_sec, NULL, 'Indian Economy & Transportation Systems', 'indian-economy-transport', 6, true),
    (v_sec, NULL, 'Basics of Computers & Applications', 'basics-of-computers', 7, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- CBT 1: Mathematics
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ntpc, v_stg_ntpc_c1, 'Mathematics', 'mathematics', 'MATH', 2, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Number System, Decimals & Fractions', 'number-system-decimals-fractions', 1, true),
    (v_sec, NULL, 'LCM & HCF, Ratio & Proportions', 'lcm-hcf-ratio-proportions', 2, true),
    (v_sec, NULL, 'Percentage, Profit & Loss', 'percentage-profit-loss', 3, true),
    (v_sec, NULL, 'Simple & Compound Interest', 'simple-compound-interest', 4, true),
    (v_sec, NULL, 'Time & Work, Time & Distance', 'time-work-distance', 5, true),
    (v_sec, NULL, 'Elementary Algebra, Geometry & Trigonometry', 'algebra-geometry-trigonometry', 6, true),
    (v_sec, NULL, 'Mensuration & Elementary Statistics', 'mensuration-statistics', 7, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- CBT 1: General Intelligence & Reasoning
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ntpc, v_stg_ntpc_c1, 'General Intelligence & Reasoning', 'reasoning', 'GIR', 3, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Analogies & Series Completion', 'analogies-series-completion', 1, true),
    (v_sec, NULL, 'Coding & Decoding', 'coding-decoding', 2, true),
    (v_sec, NULL, 'Mathematical Operations & Venn Diagrams', 'mathematical-operations-venn', 3, true),
    (v_sec, NULL, 'Blood Relations & Direction Sense', 'blood-relations-direction', 4, true),
    (v_sec, NULL, 'Syllogisms & Analytical Reasoning', 'syllogisms-analytical-reasoning', 5, true),
    (v_sec, NULL, 'Puzzles & Data Sufficiency', 'puzzles-data-sufficiency', 6, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- CBT 2 Sections
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES 
    (v_exam_ntpc, v_stg_ntpc_c2, 'General Awareness', 'general-awareness-cbt2', 'GA2', 1, true),
    (v_exam_ntpc, v_stg_ntpc_c2, 'Mathematics', 'mathematics-cbt2', 'M2', 2, true),
    (v_exam_ntpc, v_stg_ntpc_c2, 'General Intelligence & Reasoning', 'reasoning-cbt2', 'R2', 3, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;


  -- ============================================================================
  -- 3. IBPS PO TAXONOMY
  -- ============================================================================

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_ibps, 'Preliminary Examination', 'PRELIMS', 1, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_ibps_pre;

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_ibps, 'Main Examination', 'MAINS', 2, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_ibps_main;

  -- Prelims: English Language
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ibps, v_stg_ibps_pre, 'English Language', 'english-language', 'ENG', 1, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Reading Comprehension', 'reading-comprehension', 1, true),
    (v_sec, NULL, 'Cloze Test & Fillers', 'cloze-test-fillers', 2, true),
    (v_sec, NULL, 'Error Detection & Sentence Correction', 'error-detection-correction', 3, true),
    (v_sec, NULL, 'Para Jumbles & Sentence Rearrangement', 'para-jumbles-rearrangement', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Prelims: Quantitative Aptitude
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ibps, v_stg_ibps_pre, 'Quantitative Aptitude', 'quantitative-aptitude', 'QA', 2, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Simplification & Approximation', 'simplification-approximation', 1, true),
    (v_sec, NULL, 'Number Series & Quadratic Equations', 'number-series-quadratic-equations', 2, true),
    (v_sec, NULL, 'Data Interpretation (Bar, Line, Pie, Tabular)', 'data-interpretation', 3, true),
    (v_sec, NULL, 'Arithmetic Problems (Profit/Loss, SI/CI, Ratio, Time/Work)', 'arithmetic-word-problems', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Prelims: Reasoning Ability
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ibps, v_stg_ibps_pre, 'Reasoning Ability', 'reasoning-ability', 'RA', 3, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Puzzles & Seating Arrangements', 'puzzles-seating-arrangements', 1, true),
    (v_sec, NULL, 'Syllogisms & Inequalities', 'syllogisms-inequalities', 2, true),
    (v_sec, NULL, 'Coding-Decoding & Blood Relations', 'coding-decoding-blood-relations', 3, true),
    (v_sec, NULL, 'Direction Sense & Order Ranking', 'direction-sense-order-ranking', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Mains Sections
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES 
    (v_exam_ibps, v_stg_ibps_main, 'Reasoning & Computer Aptitude', 'reasoning-computer-aptitude', 'RCA', 1, true),
    (v_exam_ibps, v_stg_ibps_main, 'General / Economy / Banking Awareness', 'banking-awareness', 'BA', 2, true),
    (v_exam_ibps, v_stg_ibps_main, 'English Language', 'english-language-mains', 'ENGM', 3, true),
    (v_exam_ibps, v_stg_ibps_main, 'Data Analysis & Interpretation', 'data-analysis-interpretation', 'DAI', 4, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;


  -- ============================================================================
  -- 4. SBI PO TAXONOMY
  -- ============================================================================

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_sbip, 'Preliminary Examination', 'PRELIMS', 1, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_sbip_pre;

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_sbip, 'Main Examination', 'MAINS', 2, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_sbip_main;

  -- Prelims: English Language
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_sbip, v_stg_sbip_pre, 'English Language', 'english-language', 'ENG', 1, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Reading Comprehension', 'reading-comprehension', 1, true),
    (v_sec, NULL, 'Cloze Test & Fillers', 'cloze-test-fillers', 2, true),
    (v_sec, NULL, 'Error Detection & Sentence Correction', 'error-detection-correction', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Prelims: Quantitative Aptitude
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_sbip, v_stg_sbip_pre, 'Quantitative Aptitude', 'quantitative-aptitude', 'QA', 2, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Data Interpretation', 'data-interpretation', 1, true),
    (v_sec, NULL, 'Number Series & Quadratic Equations', 'number-series-quadratic-equations', 2, true),
    (v_sec, NULL, 'Arithmetic Word Problems', 'arithmetic-word-problems', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Prelims: Reasoning Ability
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_sbip, v_stg_sbip_pre, 'Reasoning Ability', 'reasoning-ability', 'RA', 3, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Seating Arrangements & Puzzles', 'seating-arrangements-puzzles', 1, true),
    (v_sec, NULL, 'Syllogisms & Inequalities', 'syllogisms-inequalities', 2, true),
    (v_sec, NULL, 'Logical & Coded Reasoning', 'logical-coded-reasoning', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Mains Sections
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES 
    (v_exam_sbip, v_stg_sbip_main, 'Reasoning & Computer Aptitude', 'reasoning-computer-aptitude', 'RCA', 1, true),
    (v_exam_sbip, v_stg_sbip_main, 'Data Analysis & Interpretation', 'data-analysis-interpretation', 'DAI', 2, true),
    (v_exam_sbip, v_stg_sbip_main, 'General / Economy / Banking Awareness', 'banking-general-awareness', 'BA', 3, true),
    (v_exam_sbip, v_stg_sbip_main, 'English Language', 'english-language-mains', 'ENGM', 4, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;


  -- ============================================================================
  -- 5. CTET TAXONOMY
  -- ============================================================================

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_ctet, 'Paper 1 (Primary - Classes I to V)', 'PAPER_1', 1, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_ctet_p1;

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_ctet, 'Paper 2 (Elementary - Classes VI to VIII)', 'PAPER_2', 2, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_ctet_p2;

  -- Paper 1: Child Development and Pedagogy
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ctet, v_stg_ctet_p1, 'Child Development and Pedagogy', 'child-development-pedagogy', 'CDP', 1, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Child Development (Primary Child)', 'child-development-primary', 1, true),
    (v_sec, NULL, 'Inclusive Education & Special Needs', 'inclusive-education-special-needs', 2, true),
    (v_sec, NULL, 'Learning and Pedagogy', 'learning-and-pedagogy', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Paper 1: Language I
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ctet, v_stg_ctet_p1, 'Language I (Compulsory)', 'language-1', 'L1', 2, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Language Comprehension & Prose/Poetry', 'language-comprehension', 1, true),
    (v_sec, NULL, 'Pedagogy of Language Development', 'pedagogy-language-development', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Paper 1: Language II
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ctet, v_stg_ctet_p1, 'Language II (Compulsory)', 'language-2', 'L2', 3, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Language Comprehension & Verbal Ability', 'language-comprehension-ability', 1, true),
    (v_sec, NULL, 'Pedagogy of Language Learning', 'pedagogy-language-learning', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Paper 1: Mathematics
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ctet, v_stg_ctet_p1, 'Mathematics', 'mathematics', 'MATH', 4, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Numbers, Shapes & Spatial Understanding', 'numbers-shapes-spatial', 1, true),
    (v_sec, NULL, 'Measurement, Weight, Time & Volume', 'measurement-weight-time-volume', 2, true),
    (v_sec, NULL, 'Data Handling, Patterns & Money', 'data-handling-patterns-money', 3, true),
    (v_sec, NULL, 'Pedagogical Issues in Mathematics', 'pedagogical-issues-math', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Paper 1: Environmental Studies
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ctet, v_stg_ctet_p1, 'Environmental Studies', 'environmental-studies', 'EVS', 5, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Family and Friends, Food & Shelter', 'family-friends-food-shelter', 1, true),
    (v_sec, NULL, 'Water, Travel & Things We Make', 'water-travel-things-we-make', 2, true),
    (v_sec, NULL, 'Pedagogical Issues in EVS', 'pedagogical-issues-evs', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Paper 2 Sections
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES 
    (v_exam_ctet, v_stg_ctet_p2, 'Child Development and Pedagogy', 'child-development-pedagogy-paper2', 'CDP2', 1, true),
    (v_exam_ctet, v_stg_ctet_p2, 'Language I (Compulsory)', 'language-1-paper2', 'L1P2', 2, true),
    (v_exam_ctet, v_stg_ctet_p2, 'Language II (Compulsory)', 'language-2-paper2', 'L2P2', 3, true),
    (v_exam_ctet, v_stg_ctet_p2, 'Mathematics and Science', 'mathematics-and-science', 'MS', 4, true),
    (v_exam_ctet, v_stg_ctet_p2, 'Social Studies / Social Science', 'social-studies-social-science', 'SS', 5, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;


  -- ============================================================================
  -- 6. BPSC TAXONOMY
  -- ============================================================================

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_bpsc, 'Preliminary Examination', 'PRELIMS', 1, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_bpsc_pre;

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_bpsc, 'Main Examination', 'MAINS', 2, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_bpsc_main;

  -- Prelims: General Studies
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_bpsc, v_stg_bpsc_pre, 'General Studies', 'general-studies', 'GS', 1, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'General Science', 'general-science', 1, true),
    (v_sec, NULL, 'Current Events of National and International Importance', 'current-events', 2, true),
    (v_sec, NULL, 'History of India and History of Bihar', 'history-india-bihar', 3, true),
    (v_sec, NULL, 'Geography of India and Bihar River Systems', 'geography-india-bihar', 4, true),
    (v_sec, NULL, 'Indian Polity and Economy (with Bihar focus)', 'polity-economy-bihar', 5, true),
    (v_sec, NULL, 'Indian National Movement & Bihar Role', 'national-movement-bihar-role', 6, true),
    (v_sec, NULL, 'General Mental Ability', 'general-mental-ability', 7, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Mains Sections
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES 
    (v_exam_bpsc, v_stg_bpsc_main, 'General Hindi (Qualifying)', 'general-hindi', 'GH', 1, true),
    (v_exam_bpsc, v_stg_bpsc_main, 'General Studies Paper 1', 'general-studies-paper-1', 'GS1', 2, true),
    (v_exam_bpsc, v_stg_bpsc_main, 'General Studies Paper 2', 'general-studies-paper-2', 'GS2', 3, true),
    (v_exam_bpsc, v_stg_bpsc_main, 'Optional Subject', 'optional-subject', 'OPT', 4, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;


  -- ============================================================================
  -- 7. STAFF SELECTION COMMISSION (SSC) UMBRELLA PORTAL TAXONOMY
  -- ============================================================================
  -- Single foundational section without stages, strictly as specified in Phase 6 prompt:
  -- "create only a clearly named 'Common SSC Foundation' section with the four common areas"

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ssc, NULL, 'Common SSC Foundation', 'common-ssc-foundation', 'FOUND', 1, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec, NULL, 'Quantitative Aptitude', 'quantitative-aptitude', 1, true),
    (v_sec, NULL, 'General Intelligence & Reasoning', 'general-intelligence-reasoning', 2, true),
    (v_sec, NULL, 'English Comprehension', 'english-comprehension', 3, true),
    (v_sec, NULL, 'General Awareness', 'general-awareness', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

END $$;
