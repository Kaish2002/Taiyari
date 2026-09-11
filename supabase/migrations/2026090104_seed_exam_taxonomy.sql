-- ==============================================================================
-- 20260901_seed_exam_taxonomy.sql
-- Phase 2B: Authoritative Exam Taxonomy Seeding & Existing Content Backfill
--
-- Target Examinations:
--   1. SSC CGL (Tier 1 & Tier 2)
--   2. UPSC Civil Services Examination (Prelims & Mains)
--   3. CUET UG 2026 (All 37 Subjects: 13 Languages, 23 Domains, 1 General Test)
--   4. NEET UG 2026 (Physics, Chemistry, Biology)
--
-- Safely Backfills:
--   - questions.section_id & questions.exam_topic_id
--   - study_materials.section_id & study_materials.exam_topic_id
--   - Leaves unlinked/ambiguous items NULL
--
-- Idempotent, non-destructive, strictly preserves legacy tables and columns.
-- ==============================================================================

DO $$
DECLARE
  -- Exam IDs (Live UUIDs)
  v_exam_ssc  UUID := '22222222-2222-2222-2222-222222222201';
  v_exam_upsc UUID := '22222222-2222-2222-2222-222222222214';
  v_exam_cuet UUID := '22222222-2222-2222-2222-222222222213';
  v_exam_neet UUID := '22222222-2222-2222-2222-222222222212';

  -- Stage variables
  v_stg_ssc_t1    UUID;
  v_stg_ssc_t2    UUID;
  v_stg_upsc_pre  UUID;
  v_stg_upsc_main UUID;
  v_stg_cuet_lang UUID;
  v_stg_cuet_dom  UUID;
  v_stg_cuet_gt   UUID;

  -- Section variables
  v_sec_ssc_qa   UUID;
  v_sec_ssc_gir  UUID;
  v_sec_ssc_eng  UUID;
  v_sec_ssc_ga   UUID;
  v_sec_ssc_comp UUID;
  v_sec_ssc_stat UUID;

  v_sec_upsc_gs1  UUID;
  v_sec_upsc_csat UUID;

  v_sec_cuet_eng  UUID;
  v_sec_cuet_hist UUID;
  v_sec_cuet_gt   UUID;

  v_sec_neet_phy  UUID;
  v_sec_neet_chem UUID;
  v_sec_neet_bio  UUID;

  -- Topic helper variables
  v_top UUID;
  v_sub UUID;
BEGIN

  -- Verify target exams exist in database before proceeding
  IF NOT EXISTS (SELECT 1 FROM public.exams WHERE id = v_exam_ssc) OR
     NOT EXISTS (SELECT 1 FROM public.exams WHERE id = v_exam_upsc) OR
     NOT EXISTS (SELECT 1 FROM public.exams WHERE id = v_exam_cuet) OR
     NOT EXISTS (SELECT 1 FROM public.exams WHERE id = v_exam_neet) THEN
    RAISE EXCEPTION 'Target exams not found in public.exams. Seeding aborted.';
  END IF;


  -- ============================================================================
  -- 1. SSC CGL TAXONOMY
  -- ============================================================================

  -- Stages
  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_ssc, 'Tier 1 Examination', 'TIER_1', 1, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_ssc_t1;

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_ssc, 'Tier 2 Examination', 'TIER_2', 2, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_ssc_t2;

  -- Tier 1 Sections
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ssc, v_stg_ssc_t1, 'Quantitative Aptitude', 'quantitative-aptitude', 'QA', 1, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec_ssc_qa;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ssc, v_stg_ssc_t1, 'General Intelligence & Reasoning', 'general-intelligence-reasoning', 'GIR', 2, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec_ssc_gir;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ssc, v_stg_ssc_t1, 'English Comprehension', 'english-comprehension', 'ENG', 3, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec_ssc_eng;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ssc, v_stg_ssc_t1, 'General Awareness', 'general-awareness', 'GA', 4, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec_ssc_ga;

  -- Tier 2 Sections
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ssc, v_stg_ssc_t2, 'Mathematical Abilities', 'mathematical-abilities', 'MATH', 1, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ssc, v_stg_ssc_t2, 'Reasoning & General Intelligence', 'reasoning-general-intelligence', 'REAS', 2, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ssc, v_stg_ssc_t2, 'English Language & Comprehension', 'english-language-comprehension', 'ENG2', 3, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ssc, v_stg_ssc_t2, 'General Awareness', 'general-awareness', 'GA2', 4, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ssc, v_stg_ssc_t2, 'Computer Knowledge', 'computer-knowledge', 'CKT', 5, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec_ssc_comp;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_ssc, v_stg_ssc_t2, 'Statistics', 'statistics', 'STAT', 6, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec_ssc_stat;

  -- SSC CGL Tier 1 Quantitative Aptitude Topics & Subtopics
  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_qa, NULL, 'Arithmetic', 'arithmetic', 1, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_qa, v_top, 'Number Systems & Simplification', 'number-systems-simplification', 1, true),
    (v_sec_ssc_qa, v_top, 'Percentage', 'percentage', 2, true),
    (v_sec_ssc_qa, v_top, 'Ratio, Proportion & Partnership', 'ratio-proportion-partnership', 3, true),
    (v_sec_ssc_qa, v_top, 'Profit, Loss & Discount', 'profit-loss-discount', 4, true),
    (v_sec_ssc_qa, v_top, 'Simple & Compound Interest', 'simple-compound-interest', 5, true),
    (v_sec_ssc_qa, v_top, 'Time, Work & Wages', 'time-work-wages', 6, true),
    (v_sec_ssc_qa, v_top, 'Speed, Time & Distance', 'speed-time-distance', 7, true),
    (v_sec_ssc_qa, v_top, 'Mixtures & Alligations', 'mixtures-alligations', 8, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_qa, NULL, 'Algebra', 'algebra', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_qa, v_top, 'Basic Algebraic Identities & Surds', 'algebraic-identities-surds', 1, true),
    (v_sec_ssc_qa, v_top, 'Linear & Quadratic Equations', 'linear-quadratic-equations', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_qa, NULL, 'Geometry', 'geometry', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_qa, v_top, 'Lines, Angles & Triangles', 'lines-angles-triangles', 1, true),
    (v_sec_ssc_qa, v_top, 'Circles, Chords & Tangents', 'circles-chords-tangents', 2, true),
    (v_sec_ssc_qa, v_top, 'Quadrilaterals & Polygons', 'quadrilaterals-polygons', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_qa, NULL, 'Mensuration', 'mensuration', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_qa, v_top, '2D Plane Figures (Area & Perimeter)', '2d-plane-figures', 1, true),
    (v_sec_ssc_qa, v_top, '3D Solid Figures (Surface Area & Volume)', '3d-solid-figures', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_qa, NULL, 'Trigonometry', 'trigonometry', 5, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_qa, v_top, 'Trigonometric Ratios & Standard Identities', 'trigonometric-ratios-identities', 1, true),
    (v_sec_ssc_qa, v_top, 'Heights & Distances', 'heights-distances', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_qa, NULL, 'Data Interpretation', 'data-interpretation', 6, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_qa, v_top, 'Bar Charts & Histograms', 'bar-charts-histograms', 1, true),
    (v_sec_ssc_qa, v_top, 'Pie Charts', 'pie-charts', 2, true),
    (v_sec_ssc_qa, v_top, 'Tables & Line Graphs', 'tables-line-graphs', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- SSC CGL Tier 1 General Intelligence & Reasoning Topics & Subtopics
  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_gir, NULL, 'Verbal Reasoning', 'verbal-reasoning', 1, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_gir, v_top, 'Analogies & Classification', 'analogies-classification', 1, true),
    (v_sec_ssc_gir, v_top, 'Series (Number, Alphabet, Alpha-Numeric)', 'series-completion', 2, true),
    (v_sec_ssc_gir, v_top, 'Coding & Decoding', 'coding-decoding', 3, true),
    (v_sec_ssc_gir, v_top, 'Blood Relations & Direction Sense', 'blood-relations-direction', 4, true),
    (v_sec_ssc_gir, v_top, 'Order, Ranking & Seating Arrangement', 'order-ranking-arrangement', 5, true),
    (v_sec_ssc_gir, v_top, 'Venn Diagrams', 'venn-diagrams', 6, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_gir, NULL, 'Non-Verbal Reasoning', 'non-verbal-reasoning', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_gir, v_top, 'Pattern Completion & Embedded Figures', 'pattern-completion-embedded-figures', 1, true),
    (v_sec_ssc_gir, v_top, 'Paper Folding & Cutting', 'paper-folding-cutting', 2, true),
    (v_sec_ssc_gir, v_top, 'Mirror & Water Images', 'mirror-water-images', 3, true),
    (v_sec_ssc_gir, v_top, 'Cubes & Dice', 'cubes-dice', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_gir, NULL, 'Critical & Analytical Reasoning', 'critical-analytical-reasoning', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_gir, v_top, 'Syllogisms', 'syllogisms', 1, true),
    (v_sec_ssc_gir, v_top, 'Statements, Conclusions & Assumptions', 'statements-conclusions-assumptions', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- SSC CGL Tier 1 English Comprehension
  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_eng, NULL, 'Grammar & Language Usage', 'grammar-language-usage', 1, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_eng, v_top, 'Spotting Errors', 'spotting-errors', 1, true),
    (v_sec_ssc_eng, v_top, 'Sentence Improvement', 'sentence-improvement', 2, true),
    (v_sec_ssc_eng, v_top, 'Fill in the Blanks', 'fill-in-blanks', 3, true),
    (v_sec_ssc_eng, v_top, 'Active & Passive Voice', 'active-passive-voice', 4, true),
    (v_sec_ssc_eng, v_top, 'Direct & Indirect Speech', 'direct-indirect-speech', 5, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_eng, NULL, 'Vocabulary', 'vocabulary', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_eng, v_top, 'Synonyms & Antonyms', 'synonyms-antonyms', 1, true),
    (v_sec_ssc_eng, v_top, 'Idioms & Phrases', 'idioms-phrases', 2, true),
    (v_sec_ssc_eng, v_top, 'One-Word Substitutions', 'one-word-substitutions', 3, true),
    (v_sec_ssc_eng, v_top, 'Spelling Corrections', 'spelling-corrections', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_eng, NULL, 'Reading Comprehension', 'reading-comprehension', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_eng, v_top, 'Reading Comprehension Passages', 'reading-comprehension-passages', 1, true),
    (v_sec_ssc_eng, v_top, 'Cloze Test', 'cloze-test', 2, true),
    (v_sec_ssc_eng, v_top, 'Para Jumbles & Sentence Rearrangement', 'para-jumbles', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- SSC CGL Tier 1 General Awareness
  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_ga, NULL, 'Indian History & Culture', 'indian-history-culture', 1, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_ga, v_top, 'Ancient Indian History', 'ancient-indian-history', 1, true),
    (v_sec_ssc_ga, v_top, 'Medieval Indian History', 'medieval-indian-history', 2, true),
    (v_sec_ssc_ga, v_top, 'Modern Indian History & National Movement', 'modern-indian-history', 3, true),
    (v_sec_ssc_ga, v_top, 'Indian Art, Dance, Music & Heritage', 'indian-art-culture', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_ga, NULL, 'Indian Polity & Governance', 'indian-polity-governance', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_ga, v_top, 'Constitutional Framework & Preamble', 'constitutional-framework-preamble', 1, true),
    (v_sec_ssc_ga, v_top, 'Fundamental Rights & DPSP', 'fundamental-rights-dpsp', 2, true),
    (v_sec_ssc_ga, v_top, 'Union & State Government', 'union-state-government', 3, true),
    (v_sec_ssc_ga, v_top, 'Judiciary & Constitutional Bodies', 'judiciary-constitutional-bodies', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_ga, NULL, 'Geography', 'geography', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_ga, v_top, 'Physical Geography', 'physical-geography', 1, true),
    (v_sec_ssc_ga, v_top, 'Indian Geography (Rivers, Climate, Agriculture)', 'indian-geography', 2, true),
    (v_sec_ssc_ga, v_top, 'World Geography & Resources', 'world-geography', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_ga, NULL, 'Indian Economy', 'indian-economy', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_ga, v_top, 'Basic Economic Concepts & Inflation', 'basic-economic-concepts', 1, true),
    (v_sec_ssc_ga, v_top, 'Five-Year Plans, Union Budget & Banking', 'five-year-plans-budget-banking', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_ga, NULL, 'General Science', 'general-science', 5, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_ga, v_top, 'Physics', 'physics', 1, true),
    (v_sec_ssc_ga, v_top, 'Chemistry', 'chemistry', 2, true),
    (v_sec_ssc_ga, v_top, 'Biology', 'biology', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_ssc_ga, NULL, 'Current Affairs & Static GK', 'current-affairs-static-gk', 6, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_ga, v_top, 'National & International Events', 'national-international-events', 1, true),
    (v_sec_ssc_ga, v_top, 'Books, Awards, Sports & Important Days', 'books-awards-sports-days', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Tier 2 Computer Knowledge Topics
  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_comp, NULL, 'Computer Basics & Hardware', 'computer-basics-hardware', 1, true),
    (v_sec_ssc_comp, NULL, 'Software & Operating Systems', 'software-operating-systems', 2, true),
    (v_sec_ssc_comp, NULL, 'Internet, Networking & Cyber Security', 'internet-networking-cyber-security', 3, true),
    (v_sec_ssc_comp, NULL, 'MS Office (Word, Excel, PowerPoint)', 'ms-office', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- Tier 2 Statistics Topics
  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_ssc_stat, NULL, 'Collection, Classification and Presentation of Data', 'data-collection-presentation', 1, true),
    (v_sec_ssc_stat, NULL, 'Measures of Central Tendency & Dispersion', 'central-tendency-dispersion', 2, true),
    (v_sec_ssc_stat, NULL, 'Correlation and Regression', 'correlation-regression', 3, true),
    (v_sec_ssc_stat, NULL, 'Probability Theory & Random Variables', 'probability-random-variables', 4, true),
    (v_sec_ssc_stat, NULL, 'Sampling Theory & Hypothesis Testing', 'sampling-theory-hypothesis-testing', 5, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;


  -- ============================================================================
  -- 2. UPSC CIVIL SERVICES (CSE) TAXONOMY
  -- ============================================================================

  -- Stages
  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_upsc, 'Preliminary Examination', 'PRELIMS', 1, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_upsc_pre;

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_upsc, 'Main Examination', 'MAINS', 2, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_upsc_main;

  -- Sections
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_upsc, v_stg_upsc_pre, 'General Studies (Paper 1)', 'general-studies-paper-1', 'GS1', 1, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec_upsc_gs1;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_upsc, v_stg_upsc_pre, 'CSAT Aptitude (Paper 2)', 'csat-paper-2', 'CSAT', 2, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec_upsc_csat;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_upsc, v_stg_upsc_main, 'Essay', 'essay', 'ESSAY', 1, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_upsc, v_stg_upsc_main, 'General Studies I', 'general-studies-1', 'GS1_MAINS', 2, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_upsc, v_stg_upsc_main, 'General Studies II', 'general-studies-2', 'GS2_MAINS', 3, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_upsc, v_stg_upsc_main, 'General Studies III', 'general-studies-3', 'GS3_MAINS', 4, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_upsc, v_stg_upsc_main, 'General Studies IV', 'general-studies-4', 'GS4_MAINS', 5, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_upsc, v_stg_upsc_main, 'Optional Subject', 'optional-subject', 'OPT', 6, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- UPSC Prelims GS 1 Topics & Subtopics
  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_upsc_gs1, NULL, 'Indian Polity & Governance', 'indian-polity-governance', 1, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_upsc_gs1, v_top, 'Constitutional Framework, Historical Evolution & Preamble', 'constitutional-framework-preamble', 1, true),
    (v_sec_upsc_gs1, v_top, 'Fundamental Rights, Directive Principles & Fundamental Duties', 'fundamental-rights-dpsp', 2, true),
    (v_sec_upsc_gs1, v_top, 'Union Executive, Parliament & State Legislature', 'union-executive-parliament-state', 3, true),
    (v_sec_upsc_gs1, v_top, 'Judiciary & Alternative Dispute Resolution', 'judiciary-dispute-resolution', 4, true),
    (v_sec_upsc_gs1, v_top, 'Local Governance (Panchayati Raj & Urban Bodies)', 'local-governance-panchayati-raj', 5, true),
    (v_sec_upsc_gs1, v_top, 'Constitutional, Statutory & Regulatory Bodies', 'constitutional-statutory-bodies', 6, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_upsc_gs1, NULL, 'History of India & Indian National Movement', 'history-india-national-movement', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_upsc_gs1, v_top, 'Ancient Indian History & Vedic Civilization', 'ancient-indian-history', 1, true),
    (v_sec_upsc_gs1, v_top, 'Medieval Indian History & Socio-Religious Movements', 'medieval-indian-history', 2, true),
    (v_sec_upsc_gs1, v_top, 'Modern India & Freedom Struggle (1757–1947)', 'modern-india-freedom-struggle', 3, true),
    (v_sec_upsc_gs1, v_top, 'Indian Art, Architecture, Literature & Philosophy', 'indian-art-architecture-philosophy', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_upsc_gs1, NULL, 'Indian & World Geography', 'indian-world-geography', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_upsc_gs1, v_top, 'Geomorphology, Climatology & Oceanography', 'geomorphology-climatology-oceanography', 1, true),
    (v_sec_upsc_gs1, v_top, 'Physical Geography of India (Drainage, Climate, Soils)', 'physical-geography-india', 2, true),
    (v_sec_upsc_gs1, v_top, 'Economic & Human Geography of India', 'economic-human-geography-india', 3, true),
    (v_sec_upsc_gs1, v_top, 'World Geography & Global Resource Distribution', 'world-geography-resources', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_upsc_gs1, NULL, 'Economic & Social Development', 'economic-social-development', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_upsc_gs1, v_top, 'National Income, Monetary Policy & Banking', 'national-income-monetary-policy', 1, true),
    (v_sec_upsc_gs1, v_top, 'Fiscal Policy, Taxation & Union Budget', 'fiscal-policy-taxation-budget', 2, true),
    (v_sec_upsc_gs1, v_top, 'Poverty, Inclusive Growth & Social Sector Initiatives', 'poverty-inclusive-growth-social', 3, true),
    (v_sec_upsc_gs1, v_top, 'External Sector, Balance of Payments & Global Institutions', 'external-sector-bop-institutions', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_upsc_gs1, NULL, 'Environment, Ecology & Climate Change', 'environment-ecology-climate-change', 5, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_upsc_gs1, v_top, 'Ecosystem Structure, Functions & Trophic Levels', 'ecosystem-structure-functions', 1, true),
    (v_sec_upsc_gs1, v_top, 'Biodiversity Conservation, Protected Areas & Red List', 'biodiversity-conservation-protected-areas', 2, true),
    (v_sec_upsc_gs1, v_top, 'Climate Change, International Treaties & COP Summits', 'climate-change-treaties-cop', 3, true),
    (v_sec_upsc_gs1, v_top, 'Environmental Legislation, Pollution Control & Impact Assessment', 'environmental-legislation-pollution', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_upsc_gs1, NULL, 'General Science & Emerging Technologies', 'general-science-emerging-technologies', 6, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_upsc_gs1, v_top, 'Basic Concepts in Biology, Chemistry & Physics', 'basic-science-biology-chemistry-physics', 1, true),
    (v_sec_upsc_gs1, v_top, 'Space Missions, Defense Systems & Nuclear Tech', 'space-defense-nuclear-technology', 2, true),
    (v_sec_upsc_gs1, v_top, 'Information Technology, AI, Biotechnology & Health', 'it-ai-biotech-health', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_upsc_gs1, NULL, 'Current Events of National & International Importance', 'current-events-national-international', 7, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_upsc_gs1, v_top, 'Government Schemes, Flagship Programs & Bills', 'government-schemes-bills-initiatives', 1, true),
    (v_sec_upsc_gs1, v_top, 'International Summits, Treaties & Geopolitics', 'international-summits-geopolitics', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- UPSC CSAT Topics & Subtopics
  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_upsc_csat, NULL, 'Reading Comprehension', 'reading-comprehension', 1, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_upsc_csat, v_top, 'Critical Inference & Logical Crux', 'critical-inference-logical-crux', 1, true),
    (v_sec_upsc_csat, v_top, 'Assumption Identification & Title Selection', 'assumption-identification-title', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_upsc_csat, NULL, 'Quantitative Aptitude & Numerical Ability', 'quantitative-aptitude-numerical', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_upsc_csat, v_top, 'Number Systems, Divisibility & Remainders', 'number-systems-divisibility', 1, true),
    (v_sec_upsc_csat, v_top, 'Percentages, Profit Loss, Averages & Ratios', 'percentages-profit-loss-averages', 2, true),
    (v_sec_upsc_csat, v_top, 'Permutations, Combinations & Probability', 'permutations-combinations-probability', 3, true),
    (v_sec_upsc_csat, v_top, 'Time, Speed, Distance & Work', 'time-speed-distance-work', 4, true),
    (v_sec_upsc_csat, v_top, 'Data Interpretation & Data Sufficiency', 'data-interpretation-sufficiency', 5, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_upsc_csat, NULL, 'Logical Reasoning & Analytical Ability', 'logical-reasoning-analytical', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_upsc_csat, v_top, 'Puzzles, Seating Arrangements & Blood Relations', 'puzzles-seating-blood-relations', 1, true),
    (v_sec_upsc_csat, v_top, 'Syllogisms & Deductive Conclusions', 'syllogisms-deductive-conclusions', 2, true),
    (v_sec_upsc_csat, v_top, 'Direction Tests, Sequences & Coding', 'direction-sequences-coding', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;


  -- ============================================================================
  -- 3. CUET UG 2026 TAXONOMY (All 37 Subjects: 13 Languages, 23 Domains, 1 GT)
  -- ============================================================================

  -- Stages
  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_cuet, 'Section 1 — Languages', 'SEC_1', 1, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_cuet_lang;

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_cuet, 'Section 2 — Domain Subjects', 'SEC_2', 2, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_cuet_dom;

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_exam_cuet, 'Section 3 — General Test', 'SEC_3', 3, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_cuet_gt;

  -- 13 Languages
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES
    (v_exam_cuet, v_stg_cuet_lang, 'English', 'english', 'LANG_ENG', 1, true),
    (v_exam_cuet, v_stg_cuet_lang, 'Hindi', 'hindi', 'LANG_HIN', 2, true),
    (v_exam_cuet, v_stg_cuet_lang, 'Assamese', 'assamese', 'LANG_ASM', 3, true),
    (v_exam_cuet, v_stg_cuet_lang, 'Bengali', 'bengali', 'LANG_BEN', 4, true),
    (v_exam_cuet, v_stg_cuet_lang, 'Gujarati', 'gujarati', 'LANG_GUJ', 5, true),
    (v_exam_cuet, v_stg_cuet_lang, 'Kannada', 'kannada', 'LANG_KAN', 6, true),
    (v_exam_cuet, v_stg_cuet_lang, 'Malayalam', 'malayalam', 'LANG_MAL', 7, true),
    (v_exam_cuet, v_stg_cuet_lang, 'Marathi', 'marathi', 'LANG_MAR', 8, true),
    (v_exam_cuet, v_stg_cuet_lang, 'Odia', 'odia', 'LANG_ODI', 9, true),
    (v_exam_cuet, v_stg_cuet_lang, 'Punjabi', 'punjabi', 'LANG_PAN', 10, true),
    (v_exam_cuet, v_stg_cuet_lang, 'Tamil', 'tamil', 'LANG_TAM', 11, true),
    (v_exam_cuet, v_stg_cuet_lang, 'Telugu', 'telugu', 'LANG_TEL', 12, true),
    (v_exam_cuet, v_stg_cuet_lang, 'Urdu', 'urdu', 'LANG_URD', 13, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;

  SELECT id INTO v_sec_cuet_eng 
  FROM public.exam_sections 
  WHERE exam_id = v_exam_cuet AND stage_id = v_stg_cuet_lang AND slug = 'english';

  -- 23 Domain Subjects
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES
    (v_exam_cuet, v_stg_cuet_dom, 'Accountancy / Book-Keeping', 'accountancy-book-keeping', 'DOM_ACC', 1, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Agriculture', 'agriculture', 'DOM_AGR', 2, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Anthropology', 'anthropology', 'DOM_ANT', 3, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Biology / Biological Science / Biotechnology / Biochemistry', 'biology-biological-studies', 'DOM_BIO', 4, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Business Studies', 'business-studies', 'DOM_BST', 5, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Chemistry', 'chemistry', 'DOM_CHE', 6, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Environmental Science', 'environmental-science', 'DOM_ENV', 7, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Computer Science / Information Practices', 'computer-science-information-practices', 'DOM_CS', 8, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Economics / Business Economics', 'economics-business-economics', 'DOM_ECO', 9, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Fine Arts / Visual Arts / Commercial Arts', 'fine-arts-visual-arts', 'DOM_FA', 10, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Geography / Geology', 'geography-geology', 'DOM_GEO', 11, true),
    (v_exam_cuet, v_stg_cuet_dom, 'History', 'history', 'DOM_HIS', 12, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Home Science', 'home-science', 'DOM_HS', 13, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Knowledge Tradition-Practices in India', 'knowledge-tradition-practices-india', 'DOM_KTPI', 14, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Mass Media / Mass Communication', 'mass-media-communication', 'DOM_MM', 15, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Mathematics / Applied Mathematics', 'mathematics-applied-mathematics', 'DOM_MAT', 16, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Performing Arts', 'performing-arts', 'DOM_PA', 17, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Physical Education', 'physical-education', 'DOM_PE', 18, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Physics', 'physics', 'DOM_PHY', 19, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Political Science', 'political-science', 'DOM_POL', 20, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Psychology', 'psychology', 'DOM_PSY', 21, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Sanskrit', 'sanskrit', 'DOM_SAN', 22, true),
    (v_exam_cuet, v_stg_cuet_dom, 'Sociology', 'sociology', 'DOM_SOC', 23, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;

  SELECT id INTO v_sec_cuet_hist 
  FROM public.exam_sections 
  WHERE exam_id = v_exam_cuet AND stage_id = v_stg_cuet_dom AND slug = 'history';

  -- 1 General Test
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_cuet, v_stg_cuet_gt, 'General Aptitude Test', 'general-aptitude-test', 'GAT', 1, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec_cuet_gt;

  -- Core Topics under English
  IF v_sec_cuet_eng IS NOT NULL THEN
    INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
    VALUES
      (v_sec_cuet_eng, NULL, 'Reading Comprehension', 'reading-comprehension', 1, true),
      (v_sec_cuet_eng, NULL, 'Vocabulary & Word Power', 'vocabulary-word-power', 2, true),
      (v_sec_cuet_eng, NULL, 'Verbal Ability', 'verbal-ability', 3, true)
    ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;
  END IF;

  -- Core Topics under History (Class 12 NCERT Themes)
  IF v_sec_cuet_hist IS NOT NULL THEN
    INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
    VALUES (v_sec_cuet_hist, NULL, 'Themes in Indian History Part I (Ancient)', 'themes-in-indian-history-1', 1, true)
    ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_top;

    INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
    VALUES
      (v_sec_cuet_hist, v_top, 'The Story of the First Cities: Harappan Archaeology', 'harappan-archaeology', 1, true),
      (v_sec_cuet_hist, v_top, 'Political and Economic History: Inscriptions (Mauryan to Gupta)', 'political-economic-history', 2, true),
      (v_sec_cuet_hist, v_top, 'Social Histories: Using the Mahabharata', 'social-histories-mahabharata', 3, true)
    ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

    INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
    VALUES (v_sec_cuet_hist, NULL, 'Themes in Indian History Part II (Medieval)', 'themes-in-indian-history-2', 2, true)
    ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_top;

    INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
    VALUES
      (v_sec_cuet_hist, v_top, 'Agrarian Relations: The Ain-i-Akbari', 'agrarian-relations-ain-i-akbari', 1, true),
      (v_sec_cuet_hist, v_top, 'The Mughal Court: Chronicles', 'mughal-court-chronicles', 2, true),
      (v_sec_cuet_hist, v_top, 'Religious Histories: The Bhakti-Sufi Tradition', 'bhakti-sufi-tradition', 3, true)
    ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

    INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
    VALUES (v_sec_cuet_hist, NULL, 'Themes in Indian History Part III (Modern)', 'themes-in-indian-history-3', 3, true)
    ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_top;

    INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
    VALUES
      (v_sec_cuet_hist, v_top, 'Colonialism and Rural Society: Official Reports', 'colonialism-rural-society', 1, true),
      (v_sec_cuet_hist, v_top, '1857 Revolt and Its Representations', '1857-revolt-representations', 2, true),
      (v_sec_cuet_hist, v_top, 'Mahatma Gandhi and Nationalist Movement', 'mahatma-gandhi-nationalist-movement', 3, true),
      (v_sec_cuet_hist, v_top, 'Making of the Indian Constitution', 'making-of-constitution', 4, true)
    ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;
  END IF;

  -- Core Topics under General Aptitude Test
  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_cuet_gt, NULL, 'General Knowledge & Current Affairs', 'gk-current-affairs', 1, true),
    (v_sec_cuet_gt, NULL, 'General Mental Ability & Logical Reasoning', 'mental-ability-reasoning', 2, true),
    (v_sec_cuet_gt, NULL, 'Numerical Ability & Quantitative Reasoning', 'numerical-ability-quantitative', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;


  -- ============================================================================
  -- 4. NEET UG TAXONOMY (Single-Tier, No Stages)
  -- ============================================================================

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_neet, NULL, 'Physics', 'physics', 'PHY', 1, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec_neet_phy;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_neet, NULL, 'Chemistry', 'chemistry', 'CHEM', 2, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec_neet_chem;

  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_exam_neet, NULL, 'Biology', 'biology', 'BIO', 3, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_sec_neet_bio;

  -- NEET UG Physics Topics & Subtopics
  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_neet_phy, NULL, 'Physics and Measurement', 'physics-measurement', 1, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_neet_phy, NULL, 'Kinematics', 'kinematics', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_neet_phy, v_top, 'Motion in a Straight Line', 'motion-straight-line', 1, true),
    (v_sec_neet_phy, v_top, 'Motion in a Plane (Vectors & Projectile)', 'motion-in-plane', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_neet_phy, NULL, 'Laws of Motion', 'laws-of-motion', 3, true),
    (v_sec_neet_phy, NULL, 'Work, Energy and Power', 'work-energy-power', 4, true),
    (v_sec_neet_phy, NULL, 'Rotational Motion', 'rotational-motion', 5, true),
    (v_sec_neet_phy, NULL, 'Gravitation', 'gravitation', 6, true),
    (v_sec_neet_phy, NULL, 'Properties of Solids and Liquids', 'properties-solids-liquids', 7, true),
    (v_sec_neet_phy, NULL, 'Thermodynamics', 'thermodynamics', 8, true),
    (v_sec_neet_phy, NULL, 'Kinetic Theory of Gases', 'kinetic-theory-gases', 9, true),
    (v_sec_neet_phy, NULL, 'Oscillations and Waves', 'oscillations-waves', 10, true),
    (v_sec_neet_phy, NULL, 'Electrostatics', 'electrostatics', 11, true),
    (v_sec_neet_phy, NULL, 'Current Electricity', 'current-electricity', 12, true),
    (v_sec_neet_phy, NULL, 'Magnetic Effects of Current and Magnetism', 'magnetic-effects-current-magnetism', 13, true),
    (v_sec_neet_phy, NULL, 'Electromagnetic Induction and Alternating Currents', 'emi-ac', 14, true),
    (v_sec_neet_phy, NULL, 'Electromagnetic Waves', 'electromagnetic-waves', 15, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_neet_phy, NULL, 'Optics', 'optics', 16, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_neet_phy, v_top, 'Ray Optics & Optical Instruments', 'ray-optics', 1, true),
    (v_sec_neet_phy, v_top, 'Wave Optics', 'wave-optics', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_neet_phy, NULL, 'Dual Nature of Matter and Radiation', 'dual-nature-matter-radiation', 17, true),
    (v_sec_neet_phy, NULL, 'Atoms and Nuclei', 'atoms-nuclei', 18, true),
    (v_sec_neet_phy, NULL, 'Electronic Devices', 'electronic-devices', 19, true),
    (v_sec_neet_phy, NULL, 'Experimental Skills', 'experimental-skills', 20, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- NEET UG Chemistry Topics & Subtopics
  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_neet_chem, NULL, 'Physical Chemistry', 'physical-chemistry', 1, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_neet_chem, v_top, 'Some Basic Concepts in Chemistry (Mole Concept)', 'basic-concepts-chemistry', 1, true),
    (v_sec_neet_chem, v_top, 'Atomic Structure', 'atomic-structure', 2, true),
    (v_sec_neet_chem, v_top, 'Chemical Bonding & Molecular Structure', 'chemical-bonding', 3, true),
    (v_sec_neet_chem, v_top, 'Chemical Thermodynamics', 'chemical-thermodynamics', 4, true),
    (v_sec_neet_chem, v_top, 'Solutions', 'solutions', 5, true),
    (v_sec_neet_chem, v_top, 'Equilibrium (Chemical & Ionic)', 'equilibrium', 6, true),
    (v_sec_neet_chem, v_top, 'Redox Reactions and Electrochemistry', 'redox-electrochemistry', 7, true),
    (v_sec_neet_chem, v_top, 'Chemical Kinetics', 'chemical-kinetics', 8, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_neet_chem, NULL, 'Inorganic Chemistry', 'inorganic-chemistry', 2, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_neet_chem, v_top, 'Classification of Elements & Periodicity', 'classification-elements-periodicity', 1, true),
    (v_sec_neet_chem, v_top, 'p-Block Elements', 'p-block-elements', 2, true),
    (v_sec_neet_chem, v_top, 'd- and f-Block Elements', 'd-f-block-elements', 3, true),
    (v_sec_neet_chem, v_top, 'Coordination Compounds', 'coordination-compounds', 4, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES (v_sec_neet_chem, NULL, 'Organic Chemistry', 'organic-chemistry', 3, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_top;

  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_neet_chem, v_top, 'General Organic Chemistry (Purification, GOC & Isomerism)', 'general-organic-chemistry', 1, true),
    (v_sec_neet_chem, v_top, 'Hydrocarbons', 'hydrocarbons', 2, true),
    (v_sec_neet_chem, v_top, 'Haloalkanes and Haloarenes', 'haloalkanes-haloarenes', 3, true),
    (v_sec_neet_chem, v_top, 'Alcohols, Phenols and Ethers', 'alcohols-phenols-ethers', 4, true),
    (v_sec_neet_chem, v_top, 'Aldehydes, Ketones and Carboxylic Acids', 'aldehydes-ketones-carboxylic-acids', 5, true),
    (v_sec_neet_chem, v_top, 'Organic Compounds Containing Nitrogen (Amines)', 'organic-compounds-nitrogen', 6, true),
    (v_sec_neet_chem, v_top, 'Biomolecules', 'biomolecules', 7, true),
    (v_sec_neet_chem, v_top, 'Principles Related to Practical Chemistry', 'practical-chemistry', 8, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;

  -- NEET UG Biology Topics
  INSERT INTO public.exam_topics (section_id, parent_topic_id, name, slug, display_order, is_active)
  VALUES
    (v_sec_neet_bio, NULL, 'Diversity in Living World', 'diversity-in-living-world', 1, true),
    (v_sec_neet_bio, NULL, 'Structural Organisation in Animals and Plants', 'structural-organisation', 2, true),
    (v_sec_neet_bio, NULL, 'Cell Structure and Function', 'cell-structure-function', 3, true),
    (v_sec_neet_bio, NULL, 'Plant Physiology', 'plant-physiology', 4, true),
    (v_sec_neet_bio, NULL, 'Human Physiology', 'human-physiology', 5, true),
    (v_sec_neet_bio, NULL, 'Reproduction', 'reproduction', 6, true),
    (v_sec_neet_bio, NULL, 'Genetics and Evolution', 'genetics-evolution', 7, true),
    (v_sec_neet_bio, NULL, 'Biology and Human Welfare', 'biology-human-welfare', 8, true),
    (v_sec_neet_bio, NULL, 'Biotechnology and Its Applications', 'biotechnology-applications', 9, true),
    (v_sec_neet_bio, NULL, 'Ecology and Environment', 'ecology-environment', 10, true)
  ON CONFLICT (section_id, parent_topic_id, slug) DO UPDATE SET name = EXCLUDED.name;


  -- ============================================================================
  -- 5. EXISTING CONTENT BACKFILL (High Confidence Only)
  -- ============================================================================

  -- Question 1: SSC CGL - Percentage sugar price question
  UPDATE public.questions
  SET 
    section_id = v_sec_ssc_qa,
    exam_topic_id = (SELECT id FROM public.exam_topics WHERE section_id = v_sec_ssc_qa AND slug = 'percentage')
  WHERE id = '88888888-8888-8888-8888-888888888801';

  -- Question 2: SSC CGL - Coding decoding ROSE/SEARCH question
  UPDATE public.questions
  SET 
    section_id = v_sec_ssc_gir,
    exam_topic_id = (SELECT id FROM public.exam_topics WHERE section_id = v_sec_ssc_gir AND slug = 'coding-decoding')
  WHERE id = '88888888-8888-8888-8888-888888888802';

  -- Question 3: SSC CGL - Constitutional Remedies Article 32 question
  UPDATE public.questions
  SET 
    section_id = v_sec_ssc_ga,
    exam_topic_id = (SELECT id FROM public.exam_topics WHERE section_id = v_sec_ssc_ga AND slug = 'fundamental-rights-dpsp')
  WHERE id = '88888888-8888-8888-8888-888888888803';

  -- Question 6: NEET UG - Pacemaker of the human heart
  UPDATE public.questions
  SET 
    section_id = v_sec_neet_bio,
    exam_topic_id = (SELECT id FROM public.exam_topics WHERE section_id = v_sec_neet_bio AND slug = 'human-physiology')
  WHERE id = '88888888-8888-8888-8888-888888888821';

  -- Question 7: NEET UG - Convex & concave lens combination power
  UPDATE public.questions
  SET 
    section_id = v_sec_neet_phy,
    exam_topic_id = (SELECT id FROM public.exam_topics WHERE section_id = v_sec_neet_phy AND slug = 'optics')
  WHERE id = '88888888-8888-8888-8888-888888888822';

  -- Question 8: NEET UG - Noble gas XeF2 XeF4 chemical reactivity
  UPDATE public.questions
  SET 
    section_id = v_sec_neet_chem,
    exam_topic_id = (SELECT id FROM public.exam_topics WHERE section_id = v_sec_neet_chem AND slug = 'p-block-elements')
  WHERE id = '88888888-8888-8888-8888-888888888823';

  -- Questions 4 & 5: ULI questions have exam_id = NULL -> Leave section_id & exam_topic_id as NULL (Unmapped)

  -- Study Material 1: SSC CGL Quant Formula Handbook
  UPDATE public.study_materials
  SET 
    section_id = v_sec_ssc_qa,
    exam_topic_id = NULL
  WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1';

  -- Study Material 2: SSC CGL Indian Polity Fast-Track Notes
  UPDATE public.study_materials
  SET 
    section_id = v_sec_ssc_ga,
    exam_topic_id = (SELECT id FROM public.exam_topics WHERE section_id = v_sec_ssc_ga AND slug = 'indian-polity-governance')
  WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2';

  -- Study Material 3: Modern Indian History (exam_id is NULL) -> Leave NULL (Unmapped)
  -- Practice Set 1: Percentage Drill (exam_id is NULL) -> Leave NULL (Unmapped)

END $$;
