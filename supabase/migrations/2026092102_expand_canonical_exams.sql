-- ==============================================================================
-- 2026092102_expand_canonical_exams.sql
-- Seed BPSC canonical exam and taxonomy, and expand missing exams (status='coming_soon')
-- ==============================================================================

DO $$
DECLARE
  v_cat_ssc        UUID := '11111111-1111-1111-1111-111111111101';
  v_cat_banking    UUID := '11111111-1111-1111-1111-111111111102';
  v_cat_railway    UUID := '11111111-1111-1111-1111-111111111103';
  v_cat_teaching   UUID := '11111111-1111-1111-1111-111111111104';
  v_cat_stategovt  UUID := '11111111-1111-1111-1111-111111111105';
  v_cat_civilserv  UUID := '11111111-1111-1111-1111-111111111106';
  v_cat_defence    UUID := '11111111-1111-1111-1111-111111111107';
  v_cat_engg       UUID := '11111111-1111-1111-1111-111111111108';
  v_cat_medical    UUID := '11111111-1111-1111-1111-111111111109';
  v_cat_university UUID := '11111111-1111-1111-1111-111111111110';

  v_bpsc_id UUID := '89a5cbf0-c5e1-40a4-b7f6-27ca4b6a7f4b';
  v_stg_bpsc_pre UUID;
  v_stg_bpsc_main UUID;
  v_sec UUID;
BEGIN

  -- 1. INSERT / UPSERT CANONICAL BPSC
  INSERT INTO public.exams (
    id, category_id, name, slug, short_code, description, eligibility, selection_process,
    conducting_body, state, exam_level, secondary_category_ids, display_order, status, active
  ) VALUES (
    v_bpsc_id,
    v_cat_stategovt,
    'BPSC Combined Competitive Examination (CCE)',
    'bpsc',
    'BPSC',
    'Bihar Public Service Commission Combined Competitive Examination for recruitment to prestigious state executive posts including Deputy Collector (BAS), DSP (BPS), Commercial Tax Officer, and Revenue Officers.',
    'Graduation degree from a recognized university in any discipline. Age: 20/21/22 to 37 years (General Male) with reservation relaxations.',
    'Three-stage selection: 1. Preliminary Examination (Objective - 150 Marks), 2. Main Written Examination (900 Marks), 3. Personality Test / Interview (120 Marks).',
    'BPSC (Bihar Public Service Commission)',
    'Bihar',
    'State Civil Services',
    ARRAY[v_cat_civilserv],
    1,
    'active',
    true
  )
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    short_code = EXCLUDED.short_code,
    description = EXCLUDED.description,
    eligibility = EXCLUDED.eligibility,
    selection_process = EXCLUDED.selection_process,
    conducting_body = EXCLUDED.conducting_body,
    state = EXCLUDED.state,
    exam_level = EXCLUDED.exam_level,
    secondary_category_ids = EXCLUDED.secondary_category_ids,
    display_order = EXCLUDED.display_order,
    status = EXCLUDED.status,
    active = EXCLUDED.active,
    updated_at = NOW();

  -- BPSC Taxonomy Stages
  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_bpsc_id, 'Preliminary Examination', 'PRELIMS', 1, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_bpsc_pre;

  INSERT INTO public.exam_stages (exam_id, name, code, display_order, is_active)
  VALUES (v_bpsc_id, 'Main Examination', 'MAINS', 2, true)
  ON CONFLICT (exam_id, name) DO UPDATE SET code = EXCLUDED.code, display_order = EXCLUDED.display_order
  RETURNING id INTO v_stg_bpsc_main;

  -- Prelims: General Studies
  INSERT INTO public.exam_sections (exam_id, stage_id, name, slug, short_code, display_order, is_active)
  VALUES (v_bpsc_id, v_stg_bpsc_pre, 'General Studies', 'general-studies', 'GS', 1, true)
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
    (v_bpsc_id, v_stg_bpsc_main, 'General Hindi (Qualifying)', 'general-hindi', 'GH', 1, true),
    (v_bpsc_id, v_stg_bpsc_main, 'General Studies Paper 1', 'general-studies-paper-1', 'GS1', 2, true),
    (v_bpsc_id, v_stg_bpsc_main, 'General Studies Paper 2', 'general-studies-paper-2', 'GS2', 3, true),
    (v_bpsc_id, v_stg_bpsc_main, 'Essay & Optional Subject', 'essay-optional-subject', 'OPT', 4, true)
  ON CONFLICT (exam_id, stage_id, slug) DO UPDATE SET name = EXCLUDED.name;


  -- ============================================================================
  -- 2. CANONICAL MISSING EXAMS (STATUS = 'coming_soon', ACTIVE = true)
  -- ============================================================================

  -- Category 1: SSC Exams
  INSERT INTO public.exams (category_id, name, slug, short_code, description, eligibility, selection_process, conducting_body, state, exam_level, secondary_category_ids, display_order, status, active)
  VALUES
    (v_cat_ssc, 'SSC MTS (Multi-Tasking Staff)', 'ssc-mts', 'SSC MTS',
     'Staff Selection Commission Non-Technical Multi-Tasking Staff and Havaldar Examination across central government departments.',
     'Matriculation (10th Class) pass from a recognized board. Age: 18-25 or 18-27 years depending on post.',
     'Computer Based Examination (Session I: Numerical Ability & Reasoning; Session II: General Awareness & English) followed by Physical Test (PET/PST for Havaldar).',
     'SSC (Staff Selection Commission)', 'National', 'Matriculation (10th)', '{}', 3, 'coming_soon', true),

    (v_cat_ssc, 'SSC GD Constable', 'ssc-gd', 'SSC GD',
     'Recruitment of General Duty Constables in Central Armed Police Forces (BSF, CISF, CRPF, SSB, ITBP, AR, SSF).',
     '10th standard pass from a recognized board. Age limit: 18-23 years.',
     'Computer Based Test (CBT), Physical Efficiency Test (PET), Physical Standard Test (PST), and Detailed Medical Examination (DME).',
     'SSC (Staff Selection Commission)', 'National', 'Matriculation (10th)', ARRAY[v_cat_defence], 4, 'coming_soon', true),

    (v_cat_ssc, 'SSC CPO (Central Police Organisation)', 'ssc-cpo', 'SSC CPO',
     'Recruitment of Sub-Inspectors (SI) in Delhi Police and Central Armed Police Forces (CAPFs).',
     'Bachelor''s Degree from a recognized university. Age limit: 20-25 years. Valid driving license for Delhi Police SI.',
     'Paper 1 (CBT), Physical Standard Test (PST) & Physical Endurance Test (PET), Paper 2 (English), Detailed Medical Examination.',
     'SSC (Staff Selection Commission)', 'National', 'Graduate', ARRAY[v_cat_defence], 5, 'coming_soon', true),

    (v_cat_ssc, 'SSC JE (Junior Engineer)', 'ssc-je', 'SSC JE',
     'Recruitment of Junior Engineers in Civil, Mechanical, and Electrical disciplines in CPWD, MES, CWC, and other central bodies.',
     'Degree or Diploma in Civil, Electrical, or Mechanical Engineering from a recognized University or Institute.',
     'Paper 1 (CBT objective), Paper 2 (CBT computer-based technical test).',
     'SSC (Staff Selection Commission)', 'National', 'Diploma / Degree in Engg', ARRAY[v_cat_engg], 6, 'coming_soon', true),

    (v_cat_ssc, 'SSC Stenographer (Grade C & D)', 'ssc-stenographer', 'SSC Steno',
     'Recruitment of Stenographers Grade C and Grade D across Union Ministries, Departments, and Subordinate Offices.',
     '12th standard (10+2) pass or equivalent. Age: 18-30 years (Grade C), 18-27 years (Grade D).',
     'Computer Based Test (General Intelligence, General Awareness, English Language) followed by Skill Test in Stenography.',
     'SSC (Staff Selection Commission)', 'National', 'Higher Secondary (10+2)', '{}', 7, 'coming_soon', true),

    (v_cat_ssc, 'SSC JHT (Junior Hindi Translator)', 'ssc-jht', 'SSC JHT',
     'Recruitment of Junior Hindi Translators, Junior Translation Officers, and Senior Hindi Translators in Central Government offices.',
     'Master''s Degree in Hindi or English with the other as a compulsory or elective subject at degree level.',
     'Paper 1 (Computer Based Test: General Hindi & General English), Paper 2 (Descriptive: Translation and Essay).',
     'SSC (Staff Selection Commission)', 'National', 'Postgraduate', '{}', 8, 'coming_soon', true),

    (v_cat_ssc, 'SSC Selection Post', 'ssc-selection-post', 'SSC Phase',
     'Specialized recruitment for diverse technical and administrative posts across Central Ministries and Departments.',
     'Matriculation, Higher Secondary (10+2), or Graduation depending on the specific post code.',
     'Computer Based Examination followed by Scrutiny of Documents and Skill Test if required.',
     'SSC (Staff Selection Commission)', 'National', '10th / 12th / Graduate', '{}', 9, 'coming_soon', true)
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    conducting_body = EXCLUDED.conducting_body,
    state = EXCLUDED.state,
    exam_level = EXCLUDED.exam_level,
    secondary_category_ids = EXCLUDED.secondary_category_ids,
    display_order = EXCLUDED.display_order,
    status = EXCLUDED.status,
    active = EXCLUDED.active;

  -- Category 2: Banking & Insurance
  INSERT INTO public.exams (category_id, name, slug, short_code, description, eligibility, selection_process, conducting_body, state, exam_level, secondary_category_ids, display_order, status, active)
  VALUES
    (v_cat_banking, 'SBI Clerk (Junior Associates)', 'sbi-clerk', 'SBI Clerk',
     'Recruitment of Junior Associates (Customer Support & Sales) in State Bank of India branches across the country.',
     'Graduation in any discipline from a recognized University. Age: 20-28 years.',
     'Phase 1: Preliminary Exam (100 Marks), Phase 2: Main Exam (200 Marks), plus Test of Specified Opted Local Language.',
     'SBI (State Bank of India)', 'National', 'Graduate', '{}', 3, 'coming_soon', true),

    (v_cat_banking, 'IBPS Clerk', 'ibps-clerk', 'IBPS Clerk',
     'Common Recruitment Process for selection of Clerical Cadre personnel in 11 participating public sector banks.',
     'A Degree (Graduation) in any discipline from a University recognized by the Govt. of India. Age: 20-28 years.',
     'Two stages: Preliminary Examination (Objective) and Main Examination (Objective).',
     'IBPS (Institute of Banking Personnel Selection)', 'National', 'Graduate', '{}', 4, 'coming_soon', true),

    (v_cat_banking, 'IBPS RRB Officer Scale I (PO)', 'ibps-rrb-po', 'RRB PO',
     'Recruitment of Officers Scale I (Assistant Managers) in Regional Rural Banks (Gramin Banks) across India.',
     'Bachelor''s degree in any discipline. Proficiency in the local language of the participating RRB. Age: 18-30 years.',
     'Preliminary Exam, Main Exam, and Interview.',
     'IBPS (Institute of Banking Personnel Selection)', 'National', 'Graduate', '{}', 5, 'coming_soon', true),

    (v_cat_banking, 'IBPS RRB Office Assistant (Clerk)', 'ibps-rrb-clerk', 'RRB Clerk',
     'Recruitment of Office Assistants (Multipurpose) in participating Regional Rural Banks.',
     'Bachelor''s degree in any discipline. Proficiency in local language. Age: 18-28 years.',
     'Preliminary Exam and Main Exam (No interview).',
     'IBPS (Institute of Banking Personnel Selection)', 'National', 'Graduate', '{}', 6, 'coming_soon', true),

    (v_cat_banking, 'RBI Grade B Officer', 'rbi-grade-b', 'RBI Grade B',
     'Premier recruitment examination for Direct Recruit Officers in Grade ''B'' (General / DEPR / DSIM) in the Reserve Bank of India.',
     'Graduation with minimum 60% marks (50% for SC/ST/PwBD) or equivalent. Age: 21-30 years.',
     'Phase I (Online Objective), Phase II (Paper I, II, III Objective + Descriptive), Phase III (Interview).',
     'RBI (Reserve Bank of India)', 'National', 'Graduate / PG', '{}', 7, 'coming_soon', true),

    (v_cat_banking, 'RBI Assistant', 'rbi-assistant', 'RBI Assistant',
     'Recruitment of Assistants in various regional offices of the Reserve Bank of India.',
     'Bachelor''s Degree in any discipline with a minimum of 50% marks. Age: 20-28 years.',
     'Preliminary Examination, Main Examination, and Language Proficiency Test (LPT).',
     'RBI (Reserve Bank of India)', 'National', 'Graduate', '{}', 8, 'coming_soon', true),

    (v_cat_banking, 'NABARD Grade A Officer', 'nabard-grade-a', 'NABARD Grade A',
     'Recruitment of Assistant Managers in Grade ''A'' (Rural Development Banking Service - RDBS / Rajbhasha / Legal).',
     'Bachelor''s Degree in specified subject with minimum 60% marks. Age: 21-30 years.',
     'Phase I (Online Preliminary), Phase II (Main Exam - Descriptive & Objective), Phase III (Interview).',
     'NABARD (National Bank for Agriculture and Rural Development)', 'National', 'Graduate / PG', '{}', 9, 'coming_soon', true),

    (v_cat_banking, 'SEBI Grade A Officer', 'sebi-grade-a', 'SEBI Grade A',
     'Recruitment of Assistant Managers in General, Legal, Information Technology, Engineering, Research, and Official Language Streams.',
     'Master''s Degree in any discipline or Bachelor''s Degree in Law / Engineering / CA / CFA / CS. Age limit: 30 years.',
     'Phase I (Online screening test), Phase II (Online test with subject paper), Phase III (Interview).',
     'SEBI (Securities and Exchange Board of India)', 'National', 'Professional / PG', '{}', 10, 'coming_soon', true),

    (v_cat_banking, 'LIC AAO (Assistant Administrative Officer)', 'lic-aao', 'LIC AAO',
     'Recruitment of Assistant Administrative Officers (Generalist / IT / Chartered Accountant / Actuarial) in LIC of India.',
     'Bachelor''s Degree in any discipline from a recognized Indian University. Age: 21-30 years.',
     'Phase I (Preliminary Exam), Phase II (Main Exam - Objective & Descriptive), Phase III (Interview).',
     'LIC (Life Insurance Corporation of India)', 'National', 'Graduate', '{}', 11, 'coming_soon', true)
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    conducting_body = EXCLUDED.conducting_body,
    state = EXCLUDED.state,
    exam_level = EXCLUDED.exam_level,
    secondary_category_ids = EXCLUDED.secondary_category_ids,
    display_order = EXCLUDED.display_order,
    status = EXCLUDED.status,
    active = EXCLUDED.active;

  -- Category 3: Railways (RRB)
  INSERT INTO public.exams (category_id, name, slug, short_code, description, eligibility, selection_process, conducting_body, state, exam_level, secondary_category_ids, display_order, status, active)
  VALUES
    (v_cat_railway, 'RRB Group D (Level 1)', 'rrb-group-d', 'RRB Group D',
     'Recruitment for Track Maintainer Grade IV, Helper/Assistant in Electrical/Mechanical/S&T, and Pointsman in Indian Railways.',
     '10th pass from recognized Board or ITI from institutions recognized by NCVT/SCVT. Age: 18-33 years.',
     'Computer Based Test (CBT), Physical Efficiency Test (PET), Document Verification & Medical Examination.',
     'RRB (Railway Recruitment Boards)', 'National', '10th / ITI', '{}', 2, 'coming_soon', true),

    (v_cat_railway, 'RRB ALP (Assistant Loco Pilot)', 'rrb-alp', 'RRB ALP',
     'Recruitment of Assistant Loco Pilots operating diesel and electric locomotives across Indian Railways zones.',
     'Matriculation / 10th pass PLUS ITI / Act Apprenticeship in designated trade OR 3-year Diploma in Mechanical / Electrical / Electronics / Automobile Engineering.',
     'First Stage CBT (CBT 1), Second Stage CBT (CBT 2: Part A & B), Computer Based Aptitude Test (CBAT), Document Verification & Medical.',
     'RRB (Railway Recruitment Boards)', 'National', '10th + ITI / Diploma', '{}', 3, 'coming_soon', true),

    (v_cat_railway, 'RRB Technician (Grade I & III)', 'rrb-technician', 'RRB Tech',
     'Recruitment of Technicians Grade I Signal and Grade III across workshops and loco sheds in Indian Railways.',
     'Grade I: B.Sc / Diploma / Degree in Physics/Electronics/CS/IT; Grade III: Matriculation + ITI or 10+2 with Physics & Maths.',
     'Computer Based Test (CBT), Document Verification, and Medical Examination.',
     'RRB (Railway Recruitment Boards)', 'National', '10+2 PCM / ITI / Diploma', '{}', 4, 'coming_soon', true),

    (v_cat_railway, 'RRB JE (Junior Engineer)', 'rrb-je', 'RRB JE',
     'Recruitment of Junior Engineers, Depot Material Superintendents (DMS), and Chemical & Metallurgical Assistants (CMA).',
     'Three years Diploma in Civil / Mechanical / Electrical / Electronics / IT Engineering OR equivalent degree.',
     '1st Stage CBT, 2nd Stage CBT (Technical Abilities), Document Verification, Medical Examination.',
     'RRB (Railway Recruitment Boards)', 'National', 'Diploma / Degree in Engg', ARRAY[v_cat_engg], 5, 'coming_soon', true),

    (v_cat_railway, 'RRB Paramedical Categories', 'rrb-paramedical', 'RRB Paramed',
     'Recruitment of Staff Nurses, Pharmacists, Lab Superintendents, and Radiographers across Railway Hospitals.',
     'Relevant professional degree / diploma (e.g. B.Sc Nursing / GNM / D.Pharm / B.Pharm) with statutory council registration.',
     'Computer Based Test (CBT) covering Professional Ability, General Awareness, Arithmetic, General Intelligence & General Science.',
     'RRB (Railway Recruitment Boards)', 'National', 'Paramedical Degree / Diploma', ARRAY[v_cat_medical], 6, 'coming_soon', true)
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    conducting_body = EXCLUDED.conducting_body,
    state = EXCLUDED.state,
    exam_level = EXCLUDED.exam_level,
    secondary_category_ids = EXCLUDED.secondary_category_ids,
    display_order = EXCLUDED.display_order,
    status = EXCLUDED.status,
    active = EXCLUDED.active;

  -- Category 4: Teaching Exams
  INSERT INTO public.exams (category_id, name, slug, short_code, description, eligibility, selection_process, conducting_body, state, exam_level, secondary_category_ids, display_order, status, active)
  VALUES
    (v_cat_teaching, 'KVS Teaching Recruitment (PRT, TGT, PGT)', 'kvs-prt-tgt-pgt', 'KVS',
     'Recruitment of Primary Teachers (PRT), Trained Graduate Teachers (TGT), and Post Graduate Teachers (PGT) in Kendriya Vidyalayas.',
     'PRT: Senior Secondary + D.El.Ed / B.El.Ed + CTET Paper 1; TGT: Bachelor''s Degree + B.Ed + CTET Paper 2; PGT: Master''s Degree + B.Ed.',
     'Computer Based Test (CBT) followed by Interview and Demo Teaching (Class demo).',
     'KVS (Kendriya Vidyalaya Sangathan)', 'National', 'Teaching Certification', '{}', 2, 'coming_soon', true),

    (v_cat_teaching, 'NVS Recruitment (TGT & PGT)', 'nvs-tgt-pgt', 'NVS',
     'Recruitment of TGTs, PGTs, and Miscellaneous Teachers in Jawahar Navodaya Vidyalayas across residential centers.',
     'TGT: 4-yr Integrated degree or Bachelor''s degree in subject + B.Ed + CTET; PGT: Master''s degree with 50% + B.Ed.',
     'Computer Based Test (CBT) followed by Interview.',
     'NVS (Navodaya Vidyalaya Samiti)', 'National', 'Teaching Certification', '{}', 3, 'coming_soon', true),

    (v_cat_teaching, 'UGC NET (Assistant Professor & JRF)', 'ugc-net', 'UGC NET',
     'National Eligibility Test for determining eligibility for Assistant Professor and award of Junior Research Fellowship (JRF) in Indian universities.',
     'Master''s Degree with at least 55% marks (50% for reserved categories) in Humanities, Social Sciences, Computer Applications, etc.',
     'Paper 1 (General Paper on Teaching & Research Aptitude - 50 questions) and Paper 2 (Subject chosen - 100 questions).',
     'NTA (National Testing Agency)', 'National', 'Master''s Degree', ARRAY[v_cat_university], 4, 'coming_soon', true),

    (v_cat_teaching, 'CSIR UGC NET', 'csir-net', 'CSIR NET',
     'National Eligibility Test for Science disciplines: Chemical Sciences, Earth Sciences, Life Sciences, Mathematical Sciences, Physical Sciences.',
     'M.Sc. or equivalent degree / Integrated BS-MS / BS 4-year / B.E. / B.Tech / B.Pharma / MBBS with 55% marks.',
     'Single paper with three parts (Part A: General Aptitude, Part B & C: Specialized Subject Knowledge).',
     'NTA (National Testing Agency)', 'National', 'Master''s in Science', ARRAY[v_cat_university], 5, 'coming_soon', true),

    (v_cat_teaching, 'UPTET (UP Teacher Eligibility Test)', 'uptet', 'UPTET',
     'State teacher eligibility test for candidates aspiring to teach in primary (Classes 1-5) and upper primary (Classes 6-8) schools in Uttar Pradesh.',
     'Graduation with D.El.Ed / B.Ed or equivalent as per NCTE norms.',
     'Paper 1 (Primary level) and Paper 2 (Upper Primary level) pen-and-paper OMR tests.',
     'UP DELEd (Uttar Pradesh Basic Education Board)', 'Uttar Pradesh', 'State Teacher Eligibility', ARRAY[v_cat_stategovt], 6, 'coming_soon', true),

    (v_cat_teaching, 'REET (Rajasthan Teacher Eligibility)', 'reet', 'REET',
     'Rajasthan Eligibility Examination for Teachers conducted for Grade 3 teacher recruitment in government schools across Rajasthan.',
     'Level 1: 10+2 with D.El.Ed; Level 2: Graduation with B.Ed / D.El.Ed.',
     'Level 1 (Classes I to V) and Level 2 (Classes VI to VIII) objective written exams.',
     'BSER (Board of Secondary Education, Rajasthan)', 'Rajasthan', 'State Teacher Eligibility', ARRAY[v_cat_stategovt], 7, 'coming_soon', true)
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    conducting_body = EXCLUDED.conducting_body,
    state = EXCLUDED.state,
    exam_level = EXCLUDED.exam_level,
    secondary_category_ids = EXCLUDED.secondary_category_ids,
    display_order = EXCLUDED.display_order,
    status = EXCLUDED.status,
    active = EXCLUDED.active;

  -- Category 5: State Govt Exams (flagship state exams across India)
  INSERT INTO public.exams (category_id, name, slug, short_code, description, eligibility, selection_process, conducting_body, state, exam_level, secondary_category_ids, display_order, status, active)
  VALUES
    (v_cat_stategovt, 'BSSC CGL (Bihar Graduate Level)', 'bssc-cgl', 'BSSC CGL',
     'Recruitment to clerical, assistant, and inspector level posts in Bihar Secretariat and field departments.',
     'Graduation degree from recognized university. Age: 21-37 years.',
     'Preliminary Exam (Objective 150 marks) and Main Written Exam.',
     'BSSC (Bihar Staff Selection Commission)', 'Bihar', 'Graduate', '{}', 2, 'coming_soon', true),

    (v_cat_stategovt, 'Bihar Police SI & Constable', 'bihar-police-si-constable', 'Bihar Police',
     'Recruitment of Police Sub-Inspectors and Constables in Bihar Police and Special Armed Police.',
     'SI: Graduate; Constable: 12th (Intermediate). Age: 18/20 to 25/37 years with physical requirements.',
     'Written Exam (Prelims & Mains for SI; Single for Constable), Physical Efficiency Test (PET), Medical Exam.',
     'BPSSC / CSBC', 'Bihar', '12th / Graduate', ARRAY[v_cat_defence], 3, 'coming_soon', true),

    (v_cat_stategovt, 'UPPSC PCS (Combined State / Upper Subordinate)', 'uppsc-pcs', 'UPPSC PCS',
     'Uttar Pradesh flagship provincial civil services exam for SDM, DSP, BDO, ARTO, and District Administrative Officers.',
     'Bachelor''s Degree from any recognized university. Age: 21-40 years.',
     'Preliminary Examination (Paper 1 GS, Paper 2 CSAT), Mains (8 descriptive papers including UP Special GS), Personality Test (Interview).',
     'UPPSC (Uttar Pradesh Public Service Commission)', 'Uttar Pradesh', 'State Civil Services', ARRAY[v_cat_civilserv], 4, 'coming_soon', true),

    (v_cat_stategovt, 'UPSSSC PET (Preliminary Eligibility Test)', 'upsssc-pet', 'UPSSSC PET',
     'Standard qualifying examination for all Group ''C'' recruitment exams in Uttar Pradesh government departments.',
     'High School (10th) or above. Age: 18-40 years.',
     'Single objective written examination (100 marks covering GS, Hindi, English, Maths, Reasoning, Graphs). Valid for 1 year.',
     'UPSSSC (UP Subordinate Services Selection Commission)', 'Uttar Pradesh', '10th / 12th / Graduate', '{}', 5, 'coming_soon', true),

    (v_cat_stategovt, 'UP Police Constable & SI', 'up-police-constable-si', 'UP Police',
     'Massive recruitment examination for Police Constables, PAC, Firemen, and Sub-Inspectors in Uttar Pradesh Police.',
     'Constable: 12th pass; SI: Graduate. Age: 18/21 to 22/28 years with physical standard compliance.',
     'Written Examination (Objective OMR/CBT), Document Verification & PST, Physical Endurance Test (Race).',
     'UPPRPB (UP Police Recruitment & Promotion Board)', 'Uttar Pradesh', '12th / Graduate', ARRAY[v_cat_defence], 6, 'coming_soon', true),

    (v_cat_stategovt, 'UPPSC RO / ARO (Review Officer)', 'uppsc-ro-aro', 'UP RO/ARO',
     'Recruitment of Review Officers and Assistant Review Officers in UP Secretariat, UPPSC, and Board of Revenue.',
     'Bachelor''s degree + O Level diploma / typing qualification for ARO. Age: 21-40 years.',
     'Preliminary Exam (GS & General Hindi) and Main Written Examination.',
     'UPPSC (Uttar Pradesh Public Service Commission)', 'Uttar Pradesh', 'Graduate', '{}', 7, 'coming_soon', true),

    (v_cat_stategovt, 'RPSC RAS / RTS (Rajasthan Administrative Services)', 'rpsc-ras', 'RPSC RAS',
     'Premier civil service examination for Rajasthan Administrative Service, Police Service, and Accounts Service.',
     'Degree of any recognized university. Age: 21-40 years.',
     'Preliminary Examination (Single paper - 200 marks), Main Examination (4 descriptive papers - 800 marks), Personality and Viva-Voce (100 marks).',
     'RPSC (Rajasthan Public Service Commission)', 'Rajasthan', 'State Civil Services', ARRAY[v_cat_civilserv], 8, 'coming_soon', true),

    (v_cat_stategovt, 'RSMSSB CET & Patwari / VDO', 'rsmssb-patwari-cet', 'RSMSSB CET',
     'Rajasthan Common Eligibility Test for Graduate & Senior Secondary level recruitments including Patwari, VDO, and Junior Accountant.',
     '12th pass (Senior Secondary CET) or Graduate (Graduation CET) from recognized boards/universities.',
     'Objective examination assessing General Knowledge, Rajasthan Geography & Culture, Everyday Science, Reasoning, and Hindi.',
     'RSMSSB (Rajasthan Staff Selection Board)', 'Rajasthan', '12th / Graduate', '{}', 9, 'coming_soon', true),

    (v_cat_stategovt, 'MPPSC State Service Examination (SSE)', 'mppsc-state-service', 'MPPSC SSE',
     'Recruitment to Madhya Pradesh Deputy Collector, DSP, Commercial Tax Officer, and District Registrar posts.',
     'Graduate in any discipline. Age: 21-40 years.',
     'Prelims (General Studies & CSAT), Mains (6 descriptive papers including MP Culture and Hindi Essay), Interview.',
     'MPPSC (Madhya Pradesh Public Service Commission)', 'Madhya Pradesh', 'State Civil Services', ARRAY[v_cat_civilserv], 10, 'coming_soon', true),

    (v_cat_stategovt, 'MP ESB (Vyapam - Patwari & Sub Engineer)', 'mpesb-vyapam', 'MP ESB',
     'Group 2, Group 4, Patwari, and Sub Engineer recruitments conducted by Madhya Pradesh Employees Selection Board.',
     '12th / Graduate / Diploma in Engineering depending on post profile. Age: 18-40 years.',
     'Computer Based Test (CBT) covering General Science, Hindi, English, Mathematics, General Knowledge & Computer Knowledge.',
     'MPESB (Madhya Pradesh Employees Selection Board)', 'Madhya Pradesh', '12th / Graduate', '{}', 11, 'coming_soon', true),

    (v_cat_stategovt, 'MPSC State Services (Rajyaseva)', 'mpsc-rajyaseva', 'MPSC Rajyaseva',
     'Flagship Maharashtra state civil services for Deputy Collector, DySP, Tehsildar, and Assistant Commissioner of Sales Tax.',
     'Degree from a recognized university. Knowledge of Marathi is mandatory. Age: 19-38 years.',
     'Preliminary Exam (GS + CSAT), Main Examination (Descriptive pattern matching UPSC), and Personality Test.',
     'MPSC (Maharashtra Public Service Commission)', 'Maharashtra', 'State Civil Services', ARRAY[v_cat_civilserv], 12, 'coming_soon', true),

    (v_cat_stategovt, 'MPSC Subordinate Services (Non-Gazetted Group B & C)', 'mpsc-combine', 'MPSC Combine',
     'Combined recruitment for Police Sub-Inspector (PSI), Sales Tax Inspector (STI), and Assistant Section Officer (ASO) in Maharashtra.',
     'Bachelor''s degree. Age: 19-31/38 years depending on post and category.',
     'Combined Preliminary Exam followed by Separate Main Examination for each post cadre and Physical Test for PSI.',
     'MPSC (Maharashtra Public Service Commission)', 'Maharashtra', 'Graduate', '{}', 13, 'coming_soon', true),

    (v_cat_stategovt, 'WBCS (West Bengal Civil Service)', 'wbcs', 'WBCS',
     'Premier West Bengal state recruitment for Group A (Executive), Group B (Police Service), Group C, and Group D posts.',
     'Degree of a recognized University. Ability to read, write and speak in Bengali (not mandatory for candidates whose mother tongue is Nepali).',
     'Preliminary Examination (200 marks), Main Examination (6 compulsory + 2 optional papers), Personality Test.',
     'WBPSC (West Bengal Public Service Commission)', 'West Bengal', 'State Civil Services', ARRAY[v_cat_civilserv], 14, 'coming_soon', true),

    (v_cat_stategovt, 'HPSC HCS (Haryana Civil Services)', 'hpsc-hcs', 'HPSC HCS',
     'Haryana Civil Services (Executive Branch) and Allied Services Examination for SDM, DSP, ETO, and Tehsildar.',
     'Bachelor''s degree in Arts/Science/Commerce or equivalent. Age: 18-42 years (21-27 for DSP).',
     'Preliminary Exam (General Studies & CSAT), Main Written Examination (English, Hindi, General Studies, Optional), Personality Test.',
     'HPSC (Haryana Public Service Commission)', 'Haryana', 'State Civil Services', ARRAY[v_cat_civilserv], 15, 'coming_soon', true),

    (v_cat_stategovt, 'PPSC CCE (Punjab Civil Services)', 'ppsc-cce', 'PPSC CCE',
     'Recruitment to Punjab Civil Service (Executive Branch), DSP, Tehsildar, and Food Supplies Officer.',
     'Bachelor''s degree. Matriculation with Punjabi as one of the subjects. Age: 21-37 years.',
     'Preliminary Competitive Examination, Main Competitive Examination (7 descriptive papers), Interview.',
     'PPSC (Punjab Public Service Commission)', 'Punjab', 'State Civil Services', ARRAY[v_cat_civilserv], 16, 'coming_soon', true),

    (v_cat_stategovt, 'JPSC Combined Civil Services', 'jpsc-cce', 'JPSC CCE',
     'Flagship state civil services examination for Jharkhand Administrative Service, Police Service, and Finance Service.',
     'Degree of a recognized University. Age: 21-35 years with state domicile relaxations.',
     'Preliminary Examination (GS Paper I & II - Jharkhand Specific), Main Examination (6 descriptive papers), Personality Test.',
     'JPSC (Jharkhand Public Service Commission)', 'Jharkhand', 'State Civil Services', ARRAY[v_cat_civilserv], 17, 'coming_soon', true),

    (v_cat_stategovt, 'UKPSC Combined Upper PCS', 'ukpsc-upper-pcs', 'UKPSC PCS',
     'Uttarakhand Public Service Commission civil services examination for Deputy Collector, DSP, and Finance Officers.',
     'Graduation in any stream from recognized university. Age: 21-42 years.',
     'Preliminary Exam (GS & CSAT), Main Written Exam (7 papers including Uttarakhand special), Interview.',
     'UKPSC (Uttarakhand Public Service Commission)', 'Uttarakhand', 'State Civil Services', ARRAY[v_cat_civilserv], 18, 'coming_soon', true),

    (v_cat_stategovt, 'OPSC OCS (Odisha Civil Services)', 'opsc-ocs', 'OPSC OCS',
     'Recruitment for Odisha Administrative Service (OAS Group A), Odisha Police Service (OPS), and Odisha Finance Service.',
     'Bachelor''s Degree. Ability to read, write, and speak Odia. Age: 21-38 years.',
     'Preliminary Examination (Paper I & II), Main Written Examination (Odisha Civil Services pattern aligned with UPSC), Interview.',
     'OPSC (Odisha Public Service Commission)', 'Odisha', 'State Civil Services', ARRAY[v_cat_civilserv], 19, 'coming_soon', true),

    (v_cat_stategovt, 'CGPSC State Service Exam', 'cgpsc-state-service', 'CGPSC SSE',
     'Chhattisgarh state administration recruitment for Deputy Collector, DSP, Commercial Tax Officer, and Nayab Tehsildar.',
     'Graduation degree from recognized university. Age: 21-30 years (up to 40 for CG domiciles).',
     'Preliminary Exam (Paper 1 GS & CG GK, Paper 2 Aptitude), Mains (7 descriptive papers), Interview.',
     'CGPSC (Chhattisgarh Public Service Commission)', 'Chhattisgarh', 'State Civil Services', ARRAY[v_cat_civilserv], 20, 'coming_soon', true),

    (v_cat_stategovt, 'GPSC Class 1 & 2 (Gujarat Administrative Service)', 'gpsc-class-1-2', 'GPSC GAS',
     'Recruitment to Gujarat Administrative Service Class 1 (Junior Scale), Gujarat Police Service Class 1, and Class 2 officers.',
     'Bachelor''s degree in any discipline. Adequate knowledge of Gujarati. Age: 20-35 years.',
     'Preliminary Examination (GS 1 & GS 2), Main Examination (Gujarati, English, Essay, GS 1, GS 2, GS 3), Personality Test.',
     'GPSC (Gujarat Public Service Commission)', 'Gujarat', 'State Civil Services', ARRAY[v_cat_civilserv], 21, 'coming_soon', true),

    (v_cat_stategovt, 'TGPSC Group 1 & 2 Services', 'tgpsc-group-1-2', 'TGPSC Group 1',
     'Recruitment to Deputy Collector, DSP, Commercial Tax Officer, and Municipal Commissioner posts in Telangana.',
     'Bachelor''s degree in any discipline. Age: 18-46 years.',
     'Preliminary Test (Objective 150 marks), Written Examination (Main - 6 descriptive papers), Verification.',
     'TGPSC (Telangana Public Service Commission)', 'Telangana', 'State Civil Services', ARRAY[v_cat_civilserv], 22, 'coming_soon', true),

    (v_cat_stategovt, 'APPSC Group 1 & 2 Services', 'appsc-group-1-2', 'APPSC Group 1',
     'Recruitment to Deputy Collectors, DSPs, Commercial Tax Officers, and Sub-Registrars in Andhra Pradesh.',
     'Degree of any recognized University in India. Age: 18-42 years.',
     'Screening Test (Objective), Main Examination (Descriptive papers including Telugu & English qualifying), Interview.',
     'APPSC (Andhra Pradesh Public Service Commission)', 'Andhra Pradesh', 'State Civil Services', ARRAY[v_cat_civilserv], 23, 'coming_soon', true),

    (v_cat_stategovt, 'KPSC KAS (Karnataka Administrative Services)', 'kpsc-kas', 'KPSC KAS',
     'Recruitment of Assistant Commissioners (Group A), DSP, and Tehsildars in Karnataka state administration.',
     'Bachelor''s degree or equivalent. Kannada language proficiency. Age: 21-38 years.',
     'Preliminary Examination (Paper 1 & Paper 2), Main Written Examination (Qualifying Kannada & English + 4 GS papers), Personality Test.',
     'KPSC (Karnataka Public Service Commission)', 'Karnataka', 'State Civil Services', ARRAY[v_cat_civilserv], 24, 'coming_soon', true),

    (v_cat_stategovt, 'TNPSC Combined Civil Services (Group 1 & 2)', 'tnpsc-group-1-2', 'TNPSC Group 1',
     'Recruitment to Deputy Collector, DSP, Assistant Commissioner (Commercial Taxes), and Sub-Registrars in Tamil Nadu.',
     'Degree from recognized University. Adequate knowledge of Tamil. Age: 21-39 years.',
     'Preliminary Examination (Single paper - 200 questions), Main Written Examination (4 descriptive papers including Tamil Eligibility), Oral Test (Interview).',
     'TNPSC (Tamil Nadu Public Service Commission)', 'Tamil Nadu', 'State Civil Services', ARRAY[v_cat_civilserv], 25, 'coming_soon', true),

    (v_cat_stategovt, 'Kerala PSC KAS (Kerala Administrative Service)', 'kerala-psc-kas', 'Kerala PSC KAS',
     'Premier executive cadre exam for Kerala state civil services under Junior Time Scale (Direct Recruitment / Ministerial).',
     'Bachelor''s Degree in any discipline. Malayalam language proficiency. Age: 21-32 years with relaxation.',
     'Preliminary Examination (Paper 1 & 2), Main Examination (Descriptive papers including Malayalam / Minority language), Interview.',
     'Kerala PSC (Kerala Public Service Commission)', 'Kerala', 'State Civil Services', ARRAY[v_cat_civilserv], 26, 'coming_soon', true),

    (v_cat_stategovt, 'APSC CCE (Assam Civil Services)', 'apsc-cce', 'APSC CCE',
     'Recruitment for Assam Civil Service (Junior Grade), Assam Police Service (Junior Grade), and Superintendent of Taxes.',
     'Degree from recognized University. Fluent in Assamese or other state official language. Age: 21-38 years.',
     'Preliminary Examination (GS 1 & GS 2), Main Written Examination (6 descriptive papers), Interview.',
     'APSC (Assam Public Service Commission)', 'Assam', 'State Civil Services', ARRAY[v_cat_civilserv], 27, 'coming_soon', true)
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    conducting_body = EXCLUDED.conducting_body,
    state = EXCLUDED.state,
    exam_level = EXCLUDED.exam_level,
    secondary_category_ids = EXCLUDED.secondary_category_ids,
    display_order = EXCLUDED.display_order,
    status = EXCLUDED.status,
    active = EXCLUDED.active;

  -- Category 6: Civil Services (UPSC Central Allied)
  INSERT INTO public.exams (category_id, name, slug, short_code, description, eligibility, selection_process, conducting_body, state, exam_level, secondary_category_ids, display_order, status, active)
  VALUES
    (v_cat_civilserv, 'UPSC EPFO (EO/AO & APFC)', 'upsc-epfo', 'UPSC EPFO',
     'Recruitment of Enforcement Officers / Accounts Officers and Assistant Public Provident Fund Commissioners in Employees'' Provident Fund Organisation.',
     'Bachelor''s Degree in any subject from a recognized university. Age: up to 30 years (EO/AO) and 35 years (APFC).',
     'Recruitment Test (Objective RT - 75% weightage) followed by Interview (25% weightage).',
     'UPSC (Union Public Service Commission)', 'National', 'Graduate', '{}', 2, 'coming_soon', true),

    (v_cat_civilserv, 'UPSC CAPF (Assistant Commandants)', 'upsc-capf', 'UPSC CAPF',
     'Recruitment of Assistant Commandants (Group A) in Central Armed Police Forces: BSF, CRPF, CISF, ITBP, and SSB.',
     'Bachelor''s degree from recognized university. Age: 20-25 years. Physical and Medical standards compliance.',
     'Written Examination (Paper 1 General Ability & Intelligence; Paper 2 General Studies, Essay & Comprehension), Physical Standards/Efficiency Test & Medical, Interview.',
     'UPSC (Union Public Service Commission)', 'National', 'Graduate', ARRAY[v_cat_defence], 3, 'coming_soon', true),

    (v_cat_civilserv, 'UPSC CDS (Combined Defence Services)', 'upsc-cds', 'UPSC CDS',
     'Examination for admission to Indian Military Academy (IMA), Indian Naval Academy (INA), Air Force Academy (AFA), and Officers Training Academy (OTA).',
     'Graduation degree (with Physics & Maths for INA/AFA; Engg degree for INA). Age: 19-24 years (Unmarried).',
     'Written Examination (English, General Knowledge, Elementary Mathematics) followed by SSB Interview (Intelligence and Personality Test).',
     'UPSC (Union Public Service Commission)', 'National', 'Graduate', ARRAY[v_cat_defence], 4, 'coming_soon', true),

    (v_cat_civilserv, 'UPSC NDA & NA (National Defence Academy)', 'upsc-nda', 'UPSC NDA',
     'Admission into the Army, Navy and Air Force wings of the NDA, and for the 10+2 Cadet Entry Scheme at Indian Naval Academy.',
     '12th Class pass of 10+2 pattern (with Physics, Chemistry & Mathematics for Navy/Air Force). Age: 16.5 to 19.5 years.',
     'Written Examination (Mathematics - 300 marks, General Ability Test - 600 marks) followed by SSB Interview (900 marks).',
     'UPSC (Union Public Service Commission)', 'National', 'Higher Secondary (10+2)', ARRAY[v_cat_defence], 5, 'coming_soon', true),

    (v_cat_civilserv, 'UPSC ESE / IES (Engineering Services Exam)', 'upsc-ese', 'UPSC ESE',
     'Premier technical service examination for Group A officers in Indian Railway, CPWD, MES, and Central Water Engineering Services.',
     'Degree in Engineering (Civil, Mechanical, Electrical, Electronics & Telecommunication) from recognized university.',
     'Stage I: Preliminary Exam (Objective - 500 marks), Stage II: Main Exam (Conventional - 600 marks), Stage III: Personality Test (200 marks).',
     'UPSC (Union Public Service Commission)', 'National', 'Engineering Degree', ARRAY[v_cat_engg], 6, 'coming_soon', true),

    (v_cat_civilserv, 'UPSC CMS (Combined Medical Services)', 'upsc-cms', 'UPSC CMS',
     'Recruitment of Medical Officers in Central Health Service, Indian Railways, and New Delhi Municipal Council.',
     'Written and practical parts of final M.B.B.S. examination passed. Age limit: 32 years.',
     'Part I: Computer Based Written Examination (Two papers - 250 marks each), Part II: Personality Test (100 marks).',
     'UPSC (Union Public Service Commission)', 'National', 'MBBS Degree', ARRAY[v_cat_medical], 7, 'coming_soon', true)
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    conducting_body = EXCLUDED.conducting_body,
    state = EXCLUDED.state,
    exam_level = EXCLUDED.exam_level,
    secondary_category_ids = EXCLUDED.secondary_category_ids,
    display_order = EXCLUDED.display_order,
    status = EXCLUDED.status,
    active = EXCLUDED.active;

  -- Category 7: Defence & Police
  INSERT INTO public.exams (category_id, name, slug, short_code, description, eligibility, selection_process, conducting_body, state, exam_level, secondary_category_ids, display_order, status, active)
  VALUES
    (v_cat_defence, 'AFCAT (Air Force Common Admission Test)', 'afcat', 'AFCAT',
     'Induction of Class-I Gazetted Officers in Flying and Ground Duty (Technical and Non-Technical) branches of Indian Air Force.',
     'Graduation with minimum 60% marks and 10+2 with 50% marks each in Maths & Physics (for Flying branch). Age: 20-24/26 years.',
     'AFCAT Online Written Examination followed by Air Force Selection Board (AFSB) Testing (Stages I & II) and Medical Examination.',
     'Indian Air Force (IAF)', 'National', 'Graduate', '{}', 1, 'coming_soon', true),

    (v_cat_defence, 'Indian Army Agniveer', 'agniveer-army', 'Army Agni',
     'Recruitment under the Agnipath scheme for Agniveer General Duty (GD), Technical, Clerk/Store Keeper, and Tradesmen.',
     'Class 10th / 12th pass depending on the trade stream. Age: 17.5 to 21 years.',
     'Common Entrance Examination (CEE Online), Physical Fitness Test (1.6 km run, pull-ups), Physical Measurement, and Medical Exam.',
     'Indian Army', 'National', '10th / 12th Pass', '{}', 2, 'coming_soon', true),

    (v_cat_defence, 'Indian Navy Agniveer (SSR & MR)', 'agniveer-navy', 'Navy Agni',
     'Recruitment of Agniveer Senior Secondary Recruit (SSR) and Matric Recruit (MR) sailors in Indian Navy.',
     'SSR: 10+2 with Maths & Physics; MR: 10th pass. Age: 17.5 to 21 years (Unmarried male/female).',
     'Shortlisting via Computer Based Online Exam (INET), Physical Fitness Test (PFT), and Recruitment Medical Examination.',
     'Indian Navy', 'National', '10th / 12th Pass', '{}', 3, 'coming_soon', true),

    (v_cat_defence, 'Indian Air Force Agniveervayu', 'agniveer-vayu', 'IAF Agni',
     'Recruitment of Agniveervayu in Science and Other Than Science subjects across Indian Air Force.',
     '10+2 with Mathematics, Physics and English with min 50% marks OR 3-year Diploma in Engineering. Age: 17.5 to 21 years.',
     'Phase 1: Online Examination, Phase 2: Physical Fitness Test (PFT) & Adaptability Tests I & II, Phase 3: Medical Examination.',
     'Indian Air Force (IAF)', 'National', '10+2 PCM / Diploma', '{}', 4, 'coming_soon', true),

    (v_cat_defence, 'Indian Coast Guard Navik & Yantrik', 'coast-guard-navik', 'ICG Navik',
     'Recruitment of Navik (General Duty), Navik (Domestic Branch), and Yantrik (Mechanical / Electrical / Electronics).',
     'Navik GD: 10+2 with Maths & Physics; Navik DB: 10th pass; Yantrik: 10th + Engineering Diploma. Age: 18-22 years.',
     'Stage I: Computer Based Written Examination, Stage II: Physical Fitness Test, Stage III & IV: Document verification & Training at INS Chilka.',
     'Indian Coast Guard (ICG)', 'National', '10th / 12th / Diploma', '{}', 5, 'coming_soon', true)
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    conducting_body = EXCLUDED.conducting_body,
    state = EXCLUDED.state,
    exam_level = EXCLUDED.exam_level,
    secondary_category_ids = EXCLUDED.secondary_category_ids,
    display_order = EXCLUDED.display_order,
    status = EXCLUDED.status,
    active = EXCLUDED.active;

  -- Category 8: Engineering Exams
  INSERT INTO public.exams (category_id, name, slug, short_code, description, eligibility, selection_process, conducting_body, state, exam_level, secondary_category_ids, display_order, status, active)
  VALUES
    (v_cat_engg, 'JEE Main', 'jee-main', 'JEE Main',
     'National engineering entrance examination for admission to NITs, IIITs, CFTIs, and qualifier for JEE Advanced.',
     'Passed 10+2 or appearing with Physics and Mathematics as compulsory subjects along with Chemistry/Biotech/Biology/Technical Vocational.',
     'Computer Based Test (Paper 1 for B.E./B.Tech; Paper 2A for B.Arch; Paper 2B for B.Planning). Two sessions annually.',
     'NTA (National Testing Agency)', 'National', 'Undergraduate Engineering', '{}', 1, 'coming_soon', true),

    (v_cat_engg, 'JEE Advanced', 'jee-advanced', 'JEE Adv',
     'Premier entrance examination for admissions into bachelor''s, integrated master''s, and dual degree programs across all 23 IITs.',
     'Must be among top 2,50,000 successful candidates in JEE Main (Paper 1) and meet specific age and attempt criteria.',
     'Two compulsory papers (Paper 1 & Paper 2) conducted on the same day in Computer Based Test mode.',
     'IITs (Joint Admission Board - JAB)', 'National', 'Undergraduate Engineering', '{}', 2, 'coming_soon', true),

    (v_cat_engg, 'GATE (Graduate Aptitude Test in Engineering)', 'gate', 'GATE',
     'National level examination testing comprehensive understanding in undergraduate engineering and technology for M.Tech admissions and PSU recruitments.',
     'Bachelor''s degree in Engineering / Technology / Architecture or Master''s degree in relevant science subjects.',
     'Single 3-hour Computer Based Test (65 questions, 100 marks) testing General Aptitude and Engineering Subject knowledge.',
     'IISc Bengaluru & 7 IITs', 'National', 'Postgraduate / PSU Entry', '{}', 3, 'coming_soon', true),

    (v_cat_engg, 'BITSAT', 'bitsat', 'BITSAT',
     'Online entrance test for admission to Integrated First Degree programmes of BITS Pilani at Pilani, Goa, and Hyderabad campuses.',
     'Passed 12th examination with Physics, Chemistry, and Mathematics with a minimum of 75% aggregate marks and 60% in each subject.',
     'Computer Based Online Test of 130 questions covering Physics, Chemistry, English Proficiency, Logical Reasoning, and Mathematics.',
     'BITS Pilani', 'National', 'Undergraduate Engineering', '{}', 4, 'coming_soon', true),

    (v_cat_engg, 'VITEEE', 'viteee', 'VITEEE',
     'Vellore Institute of Technology Engineering Entrance Examination for B.Tech admissions across VIT Vellore, Chennai, AP, and Bhopal.',
     'Minimum 60% aggregate in Physics, Chemistry, and Mathematics/Biology in 10+2 Higher Secondary Examination.',
     'Computer Based Test consisting of Maths/Biology (40 qns), Physics (35 qns), Chemistry (35 qns), Aptitude (10 qns), English (5 qns).',
     'VIT (Vellore Institute of Technology)', 'National', 'Undergraduate Engineering', '{}', 5, 'coming_soon', true),

    (v_cat_engg, 'MHT CET Engineering', 'mht-cet-engg', 'MHT CET',
     'Maharashtra Common Entrance Test for admissions to first year engineering and technology degree courses across Maharashtra colleges.',
     'Passed HSC (10+2) with Physics and Mathematics with at least 45% marks (40% for backward classes).',
     'Computer Based Test (PCM group: Physics & Chemistry 100 marks, Mathematics 100 marks).',
     'State CET Cell, Maharashtra', 'Maharashtra', 'State Engineering Entrance', '{}', 6, 'coming_soon', true),

    (v_cat_engg, 'WBJEE', 'wbjee', 'WBJEE',
     'West Bengal Joint Entrance Examination for admission into undergraduate courses in Engineering & Technology in universities and colleges of West Bengal.',
     'Passed 10+2 examination with Physics and Mathematics along with one optional subject with min 45% marks.',
     'OMR-based offline examination: Paper 1 (Mathematics - 100 marks) and Paper 2 (Physics & Chemistry - 100 marks).',
     'WBJEEB (West Bengal Joint Entrance Examinations Board)', 'West Bengal', 'State Engineering Entrance', '{}', 7, 'coming_soon', true),

    (v_cat_engg, 'KCET Engineering', 'kcet-engg', 'KCET',
     'Karnataka Common Entrance Test for admission into B.Tech and Engineering courses in government and private colleges of Karnataka.',
     'Passed 2nd PUC / 12th standard with English as language and Physics and Mathematics with Chemistry/Biotech/Electronics with min 45% marks.',
     'Pen-and-paper OMR test in Physics (60 marks), Chemistry (60 marks), and Mathematics (60 marks).',
     'KEA (Karnataka Examinations Authority)', 'Karnataka', 'State Engineering Entrance', '{}', 8, 'coming_soon', true),

    (v_cat_engg, 'COMEDK UGET', 'comedk-uget', 'COMEDK',
     'Undergraduate Entrance Test conducted by Consortium of Medical, Engineering and Dental Colleges of Karnataka for member engineering colleges.',
     'Passed 10+2 Higher Secondary with Physics, Chemistry and Mathematics with at least 45% aggregate marks.',
     'Computer Based Test with 180 questions (60 each in Physics, Chemistry, and Mathematics) with no negative marking.',
     'COMEDK', 'National', 'Undergraduate Engineering', '{}', 9, 'coming_soon', true),

    (v_cat_engg, 'AP EAPCET Engineering', 'ap-eapcet-engg', 'AP EAPCET',
     'Andhra Pradesh Engineering, Agriculture and Pharmacy Common Entrance Test for admission into professional courses.',
     'Passed Intermediate Examination (10+2) with Mathematics, Physics and Chemistry as optional subjects.',
     'Computer Based Test of 160 marks (Mathematics 80, Physics 40, Chemistry 40).',
     'APSCHE (JNTU Kakinada)', 'Andhra Pradesh', 'State Engineering Entrance', '{}', 10, 'coming_soon', true),

    (v_cat_engg, 'TG EAPCET Engineering', 'tg-eapcet-engg', 'TG EAPCET',
     'Telangana Engineering, Agriculture and Pharmacy Common Entrance Test for admissions across engineering institutes of Telangana.',
     'Passed Intermediate (10+2) with Physics, Chemistry and Mathematics. Age: 16 years completed.',
     'Computer Based Test of 160 questions (Mathematics 80, Physics 40, Chemistry 40).',
     'TGCHE (JNTU Hyderabad)', 'Telangana', 'State Engineering Entrance', '{}', 11, 'coming_soon', true)
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    conducting_body = EXCLUDED.conducting_body,
    state = EXCLUDED.state,
    exam_level = EXCLUDED.exam_level,
    secondary_category_ids = EXCLUDED.secondary_category_ids,
    display_order = EXCLUDED.display_order,
    status = EXCLUDED.status,
    active = EXCLUDED.active;

  -- Category 9: Medical Entrance Exams
  INSERT INTO public.exams (category_id, name, slug, short_code, description, eligibility, selection_process, conducting_body, state, exam_level, secondary_category_ids, display_order, status, active)
  VALUES
    (v_cat_medical, 'NEET PG', 'neet-pg', 'NEET PG',
     'National eligibility cum entrance examination for admission to MD/MS and PG Diploma medical courses across India.',
     'MBBS degree or recognized provisional pass certificate with completion of 1-year mandatory rotatory internship.',
     'Computer Based Test of 200 multiple-choice questions covering clinical, pre-clinical, and para-clinical medical subjects.',
     'NBEMS (National Board of Examinations in Medical Sciences)', 'National', 'Postgraduate Medical', '{}', 2, 'coming_soon', true),

    (v_cat_medical, 'INI-CET (AIIMS, JIPMER, PGIMER, NIMHANS)', 'ini-cet', 'INI CET',
     'Combined entrance test for admission into postgraduate medical courses (MD, MS, M.Ch 6-yr, DM 6-yr, MDS) in Institutes of National Importance.',
     'MBBS degree with 55% marks and completed 12-month compulsory rotating internship.',
     'Single 3-hour Computer Based Test with 200 objective questions covering entire MBBS curriculum.',
     'AIIMS New Delhi', 'National', 'Postgraduate Medical', '{}', 3, 'coming_soon', true),

    (v_cat_medical, 'NEET MDS', 'neet-mds', 'NEET MDS',
     'Single entrance examination for admission into Master of Dental Surgery (MDS) courses in dental colleges across India.',
     'BDS degree recognized by Dental Council of India (DCI) and provisional or permanent registration with state dental council.',
     'Computer Based Test with 240 multiple-choice questions covering all dental disciplines.',
     'NBEMS (National Board of Examinations in Medical Sciences)', 'National', 'Postgraduate Dental', '{}', 4, 'coming_soon', true),

    (v_cat_medical, 'FMGE (Foreign Medical Graduate Examination)', 'fmge', 'FMGE',
     'Licensing examination conducted by NBEMS for Indian citizens and OCIs with medical degrees obtained from outside India.',
     'Primary medical qualification (MBBS equivalent) awarded by foreign medical institution confirmed by Indian Embassy.',
     'Computer Based Examination of 300 multiple choice questions divided into two parts of 150 questions each.',
     'NBEMS (National Board of Examinations in Medical Sciences)', 'National', 'Medical Licensure', '{}', 5, 'coming_soon', true)
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    conducting_body = EXCLUDED.conducting_body,
    state = EXCLUDED.state,
    exam_level = EXCLUDED.exam_level,
    secondary_category_ids = EXCLUDED.secondary_category_ids,
    display_order = EXCLUDED.display_order,
    status = EXCLUDED.status,
    active = EXCLUDED.active;

  -- Category 10: University Entrances, Management & Law
  INSERT INTO public.exams (category_id, name, slug, short_code, description, eligibility, selection_process, conducting_body, state, exam_level, secondary_category_ids, display_order, status, active)
  VALUES
    (v_cat_university, 'CUET PG', 'cuet-pg', 'CUET PG',
     'Central University Entrance Test for admissions into postgraduate programs across Central and participating universities.',
     'Bachelor''s degree from a recognized university in the relevant discipline.',
     'Computer Based Test consisting of 75 domain-specific multiple choice questions.',
     'NTA (National Testing Agency)', 'National', 'Postgraduate University', '{}', 2, 'coming_soon', true),

    (v_cat_university, 'CAT (Common Admission Test)', 'cat', 'CAT',
     'Premier management aptitude test for admissions to Indian Institutes of Management (IIMs) and top business schools.',
     'Bachelor''s Degree with at least 50% marks or equivalent CGPA (45% for SC/ST/PwD).',
     'Computer Based Test with 3 sections: Verbal Ability & Reading Comprehension (VARC), Data Interpretation & Logical Reasoning (DILR), Quantitative Ability (QA).',
     'IIMs (Indian Institutes of Management)', 'National', 'Postgraduate Management', '{}', 3, 'coming_soon', true),

    (v_cat_university, 'XAT (Xavier Aptitude Test)', 'xat', 'XAT',
     'National level management entrance test conducted by XLRI Jamshedpur for admission into XLRI and over 160 associate institutes.',
     'Recognized Bachelor''s degree of minimum three years duration in any discipline.',
     'Online Test covering Decision Making, Verbal & Logical Ability, Quantitative Ability & Data Interpretation, and General Knowledge.',
     'XLRI Jamshedpur', 'National', 'Postgraduate Management', '{}', 4, 'coming_soon', true),

    (v_cat_university, 'CMAT (Common Management Admission Test)', 'cmat', 'CMAT',
     'National level entrance examination facilitating AICTE affiliated institutions to select suitable graduate candidates for management courses.',
     'Graduate in any discipline from a recognized University.',
     'Computer Based Test covering Quantitative Techniques, Logical Reasoning, Language Comprehension, General Awareness, and Innovation & Entrepreneurship.',
     'NTA (National Testing Agency)', 'National', 'Postgraduate Management', '{}', 5, 'coming_soon', true),

    (v_cat_university, 'CLAT UG (Common Law Admission Test)', 'clat-ug', 'CLAT UG',
     'National level law entrance exam for admission into undergraduate five-year integrated LL.B. programmes across 24 NLUs.',
     'Passed 10+2 or equivalent examination with minimum 45% marks (40% for SC/ST).',
     'Pen-and-paper test of 120 marks with passage-based questions in English, Current Affairs & GK, Legal Reasoning, Logical Reasoning, and Quantitative Techniques.',
     'Consortium of National Law Universities', 'National', 'Undergraduate Law', '{}', 6, 'coming_soon', true),

    (v_cat_university, 'CLAT PG', 'clat-pg', 'CLAT PG',
     'National level entrance test for admission to one-year LL.M. degree programs across National Law Universities.',
     'LL.B. Degree or an equivalent examination with a minimum of 50% marks (45% for SC/ST).',
     'Pen-and-paper test comprising 120 objective questions based on Constitutional Law, Jurisprudence, Administrative Law, Law of Contract, Torts, etc.',
     'Consortium of National Law Universities', 'National', 'Postgraduate Law', '{}', 7, 'coming_soon', true),

    (v_cat_university, 'AILET (All India Law Entrance Test)', 'ailet', 'AILET',
     'Exclusive entrance exam conducted by National Law University, Delhi for admission to BA LL.B. (Hons.) and LL.M. programs.',
     'Passed 10+2 examination with at least 45% marks (40% for SC/ST/PwD).',
     'Offline pen-and-paper test of 150 questions covering English Language, Current Affairs & General Knowledge, and Logical Reasoning.',
     'NLU Delhi', 'National', 'Undergraduate Law', '{}', 8, 'coming_soon', true),

    (v_cat_university, 'UCEED (Design Entrance for IITs)', 'uceed', 'UCEED',
     'Undergraduate Common Entrance Examination for Design for admissions to B.Des programs at IIT Bombay, IIT Delhi, IIT Guwahati, IIT Hyderabad, and IIITDM Jabalpur.',
     'Passed all subjects in 10+2 or equivalent in any stream (Science, Commerce, or Arts & Humanities).',
     'Part A (Computer-based testing visualization, analytical, spatial and environmental awareness) and Part B (Paper-based drawing test).',
     'IIT Bombay', 'National', 'Undergraduate Design', '{}', 9, 'coming_soon', true),

    (v_cat_university, 'NIFT Entrance Examination', 'nift-entrance', 'NIFT',
     'National level design entrance examination for admissions into Bachelor of Design (B.Des) and Bachelor of Fashion Technology (B.FTech).',
     'Passed 10+2 examination from recognized board (with Physics, Chemistry & Maths for B.FTech).',
     'General Ability Test (GAT) and Creative Ability Test (CAT) followed by Situation Test.',
     'NTA / NIFT', 'National', 'Undergraduate Design & Tech', '{}', 10, 'coming_soon', true)
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    conducting_body = EXCLUDED.conducting_body,
    state = EXCLUDED.state,
    exam_level = EXCLUDED.exam_level,
    secondary_category_ids = EXCLUDED.secondary_category_ids,
    display_order = EXCLUDED.display_order,
    status = EXCLUDED.status,
    active = EXCLUDED.active;

END $$;
