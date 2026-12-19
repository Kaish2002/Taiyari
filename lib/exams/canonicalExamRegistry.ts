import type { Exam } from '../types.ts';

/**
 * Authoritative Canonical Exam Registry
 *
 * Provides verified baseline examination metadata, patterns, syllabi, and eligibility
 * for active competitive exams on TaiyariBook (UPSC, SSC, NEET). This prevents any
 * component from falling back to arbitrary defaults or leaking another exam's domain data.
 */
export const CANONICAL_EXAMS_REGISTRY: Record<string, Partial<Exam>> = {
  upsc: {
    id: '22222222-2222-2222-2222-222222222214',
    category_id: '11111111-1111-1111-1111-111111111106',
    name: 'UPSC Civil Services (CSE) 2026',
    slug: 'upsc',
    short_code: 'UPSC CSE',
    description: 'India\'s premier national competitive examination conducted by Union Public Service Commission (UPSC) for recruitment to IAS, IPS, IFS, IRS, and Group A/B Central Civil Services.',
    conducting_body: 'UPSC (Union Public Service Commission)',
    state: 'National',
    exam_level: 'All India Civil Services',
    eligibility: 'Graduate Degree from a recognized University in any discipline. Age limit: 21 to 32 years (General category with category relaxations).',
    selection_process: 'Three-tier selection: 1. Preliminary Examination (Objective), 2. Main Examination (Descriptive Written - 9 Papers), 3. Personality Test (Interview). Total: 2025 marks.',
    status: 'active',
    active: true,
    syllabus: {
      sections: [
        { name: 'Prelims GS Paper 1', topics: ['Indian Polity & Governance', 'Economic & Social Development', 'Modern History of India', 'Indian & World Geography', 'Environment & Ecology', 'General Science', 'Current Affairs'] },
        { name: 'Prelims CSAT Paper 2', topics: ['Comprehension & Interpersonal Skills', 'Logical Reasoning & Analytical Ability', 'Decision Making', 'Basic Numeracy & Data Interpretation'] },
        { name: 'Mains GS Papers (I to IV)', topics: ['GS I: Indian Heritage, History & Geography', 'GS II: Governance, Polity & IR', 'GS III: Economy, Science & Security', 'GS IV: Ethics, Integrity & Aptitude'] },
        { name: 'Optional Subject (Papers I & II)', topics: ['Selected Optional Subject (PSIR, Sociology, Geography, History, Public Admin, etc.)'] }
      ]
    },
    exam_pattern: {
      tiers: [
        {
          tier: 'Stage 1: Preliminary Examination',
          mode: 'Offline Pen & Paper (OMR)',
          duration_minutes: 240,
          total_questions: 180,
          total_marks: 400,
          negative_marking: 0.66,
          sections: ['GS Paper 1 (100 Qs, 200 Marks)', 'CSAT Paper 2 (80 Qs, 200 Marks, 33% Qualifying)']
        },
        {
          tier: 'Stage 2: Main Examination (Descriptive)',
          mode: 'Offline Written (9 Papers)',
          duration_minutes: 1620,
          total_questions: 180,
          total_marks: 1750,
          negative_marking: 0.0,
          sections: ['Essay (250 Marks)', 'GS Papers I-IV (1000 Marks)', 'Optional Subject Papers I & II (500 Marks)', 'Qualifying Languages (Non-ranking)']
        },
        {
          tier: 'Stage 3: Personality Test (Interview)',
          mode: 'In-Person Board Interview',
          duration_minutes: 35,
          total_questions: 0,
          total_marks: 275,
          negative_marking: 0.0,
          sections: ['Personality, Leadership, Analytical Skills & Ethics Assessment']
        }
      ]
    },
    important_dates: [
      { event: 'UPSC CSE 2026 Official Notification', date: 'January 2026', status: 'Announced' },
      { event: 'Online Application Window (OTR)', date: 'January - February 2026', status: 'Active' },
      { event: 'Admit Card for Prelims', date: 'May 2026', status: 'Upcoming' },
      { event: 'UPSC CSE Prelims Exam Date', date: 'May 2026', status: 'Upcoming' },
      { event: 'Declaration of Prelims Result', date: 'June 2026', status: 'Upcoming' },
      { event: 'Detailed Application Form (DAF-I)', date: 'July 2026', status: 'Upcoming' },
      { event: 'UPSC CSE Mains Exam (5 Days)', date: 'September 2026', status: 'Upcoming' },
      { event: 'Personality Tests (Interviews)', date: 'January - March 2027', status: 'Upcoming' }
    ]
  },

  ssc: {
    id: '22222222-2222-2222-2222-222222222201',
    category_id: '11111111-1111-1111-1111-111111111101',
    name: 'SSC',
    slug: 'ssc',
    short_code: 'SSC',
    description: 'Staff Selection Commission (SSC) national competitive examinations including CGL, CHSL, MTS, CPO, and GD Constable across central ministries, departments, and offices.',
    conducting_body: 'SSC (Staff Selection Commission)',
    state: 'National',
    exam_level: 'National (10th / 12th / Graduate)',
    eligibility: '10th / 12th / Bachelor Degree from a recognized Board or University depending on specific SSC examination and post. Age: 18-32 years with category relaxations.',
    selection_process: 'Two-tier Computer Based Examination: Tier-1 (Screening CBT), Tier-2 (Paper-1 Mathematical Abilities, Reasoning, English, GA, Computer Module + Skill Test/DEST).',
    status: 'active',
    active: true,
    exam_pattern: {
      tiers: [
        {
          tier: 'Tier 1 Examination (CBT)',
          mode: 'Computer Based Test (CBT)',
          duration_minutes: 60,
          total_questions: 100,
          total_marks: 200,
          negative_marking: 0.5,
          sections: [
            'General Intelligence & Reasoning (25 Qs, 50 Marks)',
            'General Awareness (25 Qs, 50 Marks)',
            'Quantitative Aptitude (25 Qs, 50 Marks)',
            'English Comprehension (25 Qs, 50 Marks)'
          ]
        },
        {
          tier: 'Tier 2 Examination (CBT)',
          mode: 'Computer Based Test (CBT)',
          duration_minutes: 150,
          total_questions: 150,
          total_marks: 390,
          negative_marking: 1.0,
          sections: [
            'Section I: Mathematical Abilities (30 Qs) + Reasoning (30 Qs) = 180 Marks',
            'Section II: English Language (45 Qs) + General Awareness (25 Qs) = 210 Marks',
            'Section III: Computer Knowledge Module (20 Qs, 60 Marks, Qualifying)',
            'Data Entry Speed Test (DEST) Typing Module (Qualifying)'
          ]
        }
      ]
    },
    syllabus: {
      sections: [
        {
          name: 'Quantitative Aptitude',
          topics: ['Number Systems', 'Percentage, Profit & Loss, Ratio', 'Time & Work, Speed & Distance', 'Algebra & Quadratic Equations', 'Geometry & Mensuration', 'Trigonometry', 'Statistics & Probability']
        },
        {
          name: 'General Intelligence & Reasoning',
          topics: ['Analogies & Classification', 'Series Completion & Puzzles', 'Coding-Decoding', 'Blood Relations & Direction Sense', 'Syllogism & Logical Deduction', 'Non-Verbal & Pattern Recognition']
        },
        {
          name: 'English Language & Comprehension',
          topics: ['Grammar & Spotting Errors', 'Vocabulary, Synonyms & Antonyms', 'Idioms & Phrases', 'Sentence Improvement & Active-Passive', 'Cloze Test & Reading Comprehension']
        },
        {
          name: 'General Awareness',
          topics: ['Indian History & Freedom Struggle', 'Indian Polity & Constitution', 'Physical & Economic Geography', 'Economy & Budget Basics', 'General Science & Environment', 'Current Affairs (National & Global)']
        }
      ]
    },
    important_dates: [
      { event: 'SSC Annual Exam Calendar Release', date: 'November 2025', status: 'Announced' },
      { event: 'SSC 2026 Notification & Application', date: 'June 2026', status: 'Upcoming' },
      { event: 'Tier-1 Computer Based Exam', date: 'September - October 2026', status: 'Upcoming' },
      { event: 'Tier-1 Result Declaration', date: 'November 2026', status: 'Upcoming' },
      { event: 'Tier-2 CBT & DEST Examination', date: 'December 2026', status: 'Upcoming' }
    ]
  },

  neet: {
    id: '22222222-2222-2222-2222-222222222212',
    category_id: '11111111-1111-1111-1111-111111111109',
    name: 'NEET UG 2026',
    slug: 'neet',
    short_code: 'NEET',
    description: 'National Eligibility cum Entrance Test (UG) for admission to undergraduate medical (MBBS), dental (BDS), AYUSH (BAMS, BUMS, BHMS) and veterinary courses across government and private institutions in India.',
    conducting_body: 'NTA (National Testing Agency)',
    state: 'National',
    exam_level: 'National Medical Entrance',
    eligibility: 'Candidates must have passed 10+2 with Physics, Chemistry, Biology/Biotechnology and English with minimum 50% aggregate marks in PCB for General/EWS, 40% for SC/ST/OBC-NCL. Minimum age: 17 years.',
    selection_process: 'Single-stage National Pen & Paper (OMR) Examination followed by MCC 15% All India Quota and 85% State Quota counselling.',
    status: 'active',
    active: true,
    syllabus: {
      sections: [
        {
          name: 'Physics',
          topics: ['Units and Measurements', 'Kinematics & Laws of Motion', 'Work, Energy and Power', 'Rotational Motion', 'Gravitation', 'Thermodynamics & Kinetic Theory', 'Oscillations and Waves', 'Electrostatics & Current Electricity', 'Magnetic Effects & EMI', 'Optics (Ray & Wave)', 'Modern Physics & Semiconductors']
        },
        {
          name: 'Chemistry',
          topics: ['Some Basic Concepts of Chemistry', 'Structure of Atom', 'Classification of Elements', 'Chemical Bonding', 'Thermodynamics', 'Equilibrium', 'Electrochemistry', 'Chemical Kinetics', 'p, d and f-Block Elements', 'Coordination Compounds', 'Organic Reactions & Mechanisms', 'Biomolecules']
        },
        {
          name: 'Biology (Botany & Zoology)',
          topics: ['Diversity in Living World', 'Plant Kingdom & Animal Kingdom', 'Structural Organisation', 'Cell Biology & Division', 'Plant Physiology', 'Human Physiology', 'Reproduction', 'Genetics and Evolution', 'Biotechnology', 'Ecology and Environment']
        }
      ]
    },
    exam_pattern: {
      tiers: [
        {
          tier: 'NEET UG 2026',
          mode: 'Pen & Paper (OMR) / CBT Simulation',
          duration_minutes: 200,
          total_questions: 180,
          total_marks: 720,
          negative_marking: 1.0,
          sections: [
            'Physics: Section A (35 Qs) + Section B (10 of 15 Qs)',
            'Chemistry: Section A (35 Qs) + Section B (10 of 15 Qs)',
            'Botany: Section A (35 Qs) + Section B (10 of 15 Qs)',
            'Zoology: Section A (35 Qs) + Section B (10 of 15 Qs)'
          ]
        }
      ]
    },
    important_dates: [
      { event: 'NTA Official Information Bulletin', date: 'February 2026', status: 'Announced' },
      { event: 'Online Application Window Opens', date: 'February 2026', status: 'Active' },
      { event: 'Last Date to Apply & Submit Fee', date: 'March 2026', status: 'Upcoming' },
      { event: 'Application Correction Window', date: 'March 2026', status: 'Upcoming' },
      { event: 'Admit Card & City Intimation Slip', date: 'April 2026', status: 'Upcoming' },
      { event: 'NEET UG 2026 Exam Date', date: 'May 2026 (02:00 PM - 05:20 PM)', status: 'Expected' },
      { event: 'Declaration of All India Results', date: 'June 2026', status: 'Upcoming' },
      { event: 'MCC AIQ 15% Counselling Round 1', date: 'July 2026', status: 'Upcoming' }
    ]
  }
};

/**
 * Safely retrieve canonical fallback exam data by slug.
 * Returns null if no canonical definition exists for the given slug.
 */
export function getCanonicalExam(slug: string): Partial<Exam> | null {
  if (!slug) return null;
  const normalized = slug.toLowerCase().trim();
  const aliasMap: Record<string, string> = {
    'upsc-cse': 'upsc',
    'ssc-cgl': 'ssc',
    'ssc-combined': 'ssc',
    'neet-ug': 'neet',
  };
  const resolvedSlug = aliasMap[normalized] || normalized;
  return CANONICAL_EXAMS_REGISTRY[resolvedSlug] || null;
}
