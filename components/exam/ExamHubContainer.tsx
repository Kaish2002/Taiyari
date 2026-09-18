'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  AlertCircle, 
  RotateCcw
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { 
  Exam, 
  MockTest, 
  StudyMaterial, 
  Question, 
  Subject, 
  Topic, 
  ExamUpdate,
  ExamQualifyingCutoff,
  ExamAdmissionCutoff,
  LiveForm
} from '@/lib/types';
import { ExamHero } from './ExamHero';
import { PreparationCards } from './PreparationCards';
import { SubjectCards } from './SubjectCards';
import { getPublicExamTaxonomy, PublicExamTaxonomy } from '@/lib/taxonomy';
import { QuickActions } from './QuickActions';
import { ExamOverview } from './ExamOverview';
import { LatestUpdates } from './LatestUpdates';
import { ImportantDates } from './ImportantDates';
import { ExamCutoffSection } from './ExamCutoffSection';
import { ExamLiveForms } from './ExamLiveForms';
import { MockTestSection } from './MockTestSection';
import { PYQSection } from './PYQSection';
import { StudyMaterialSection } from './StudyMaterialSection';
import { ExamComingSoon } from './ExamComingSoon';
import { getCanonicalExam } from '@/lib/exams/canonicalExamRegistry';

const DEFAULT_NEET_EXAM: Exam = {
  id: '22222222-2222-2222-2222-222222222212',
  category_id: '11111111-1111-1111-1111-111111111109',
  name: 'NEET UG 2026',
  slug: 'neet',
  description: 'National Eligibility cum Entrance Test (UG) for admission to undergraduate medical (MBBS), dental (BDS), AYUSH (BAMS, BUMS, BHMS) and veterinary courses across government and private institutions in India.',
  eligibility: 'Candidates must have passed 10+2 with Physics, Chemistry, Biology/Biotechnology and English with minimum 50% aggregate marks in PCB for General/EWS, 40% for SC/ST/OBC-NCL. Minimum age: 17 years.',
  selection_process: 'Single-stage National Pen & Paper (OMR) Examination followed by MCC 15% All India Quota and 85% State Quota counselling.',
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
  ],
  active: true,
  icon_url: '/icons/stethoscope.svg',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  category: {
    id: '11111111-1111-1111-1111-111111111109',
    name: 'Medical Entrance Exams',
    slug: 'medical',
    description: 'NEET UG, AIIMS BSc Nursing, PGIMER, and Allied Health Sciences entrance examinations.',
    icon: 'Stethoscope',
    display_order: 0,
    active: true
  }
};

const DEFAULT_CUET_EXAM: Exam = {
  id: '22222222-2222-2222-2222-222222222213',
  category_id: '11111111-1111-1111-1111-111111111110',
  name: 'CUET UG 2026',
  slug: 'cuet',
  description: 'Common University Entrance Test (UG) for admission to undergraduate courses across all Central Universities (DU, BHU, JNU, Jamia, AU) and participating State, Deemed & Private Universities.',
  eligibility: 'Candidates must have passed 10+2 / equivalent examination from a recognized Board. No upper age limit for appearing in CUET UG.',
  selection_process: 'NTA CBT Examination followed by Centralized Admission Portals (e.g. DU CSAS, BHU SAMARTH).',
  syllabus: {
    sections: [
      { name: 'Section 1A & 1B (Languages)', topics: ['Reading Comprehension', 'Literary Aptitude', 'Vocabulary', 'Synonyms and Antonyms'] },
      { name: 'Section 2 (Domain Subjects)', topics: ['Physics', 'Chemistry', 'Biology', 'Mathematics', 'Accountancy', 'Economics', 'History', 'Political Science', 'Geography'] },
      { name: 'Section 3 (General Test)', topics: ['General Knowledge & Current Affairs', 'General Mental Ability', 'Numerical Ability', 'Quantitative Reasoning', 'Logical & Analytical Reasoning'] }
    ]
  },
  exam_pattern: {
    tiers: [
      {
        tier: 'CUET UG 2026 Examination',
        mode: 'Computer Based Test (CBT) / Hybrid',
        duration_minutes: 45,
        total_questions: 50,
        total_marks: 250,
        negative_marking: 1.0,
        sections: [
          'Section IA/IB: 40 questions to be attempted out of 50 (45 mins)',
          'Section II (Domain): 40/50 questions (45/60 mins depending on subject)',
          'Section III (General Test): 50 questions to be attempted out of 60 (60 mins)'
        ]
      }
    ]
  },
  important_dates: [
    { event: 'NTA CUET Information Bulletin', date: 'February 2026', status: 'Announced' },
    { event: 'Online Application Window Opens', date: 'February 2026', status: 'Active' },
    { event: 'Last Date for Application & Fee', date: 'March 2026', status: 'Upcoming' },
    { event: 'Application Correction Window', date: 'April 2026', status: 'Upcoming' },
    { event: 'CUET UG 2026 Exam Window', date: 'May 2026', status: 'Upcoming' },
    { event: 'NTA CUET Result Declaration', date: 'June 2026', status: 'Upcoming' },
    { event: 'DU CSAS Portal Admissions Round 1', date: 'July 2026', status: 'Upcoming' }
  ],
  active: true,
  icon_url: '/icons/graduation-cap.svg',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  category: {
    id: '11111111-1111-1111-1111-111111111110',
    name: 'University Entrances',
    slug: 'university',
    description: 'CUET UG, CUET PG, IPMAT, CLAT, and Central University Admissions.',
    icon: 'GraduationCap',
    display_order: 1,
    active: true
  }
};

const DEFAULT_UPSC_EXAM: Exam = {
  id: '22222222-2222-2222-2222-222222222214',
  category_id: '11111111-1111-1111-1111-111111111106',
  name: 'UPSC Civil Services (CSE) 2026',
  slug: 'upsc',
  description: 'India\'s premier national competitive examination conducted by Union Public Service Commission (UPSC) for recruitment to IAS, IPS, IFS, IRS, and Group A/B Central Civil Services.',
  eligibility: 'Graduate Degree from a recognized University in any discipline. Age limit: 21 to 32 years (General category with category relaxations).',
  selection_process: 'Three-tier selection: 1. Preliminary Examination (Objective), 2. Main Examination (Descriptive Written - 9 Papers), 3. Personality Test (Interview). Total: 2025 marks.',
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
  ],
  active: true,
  icon_url: '/icons/landmark.svg',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  category: {
    id: '11111111-1111-1111-1111-111111111106',
    name: 'Civil Services',
    slug: 'civil-services',
    description: 'UPSC CSE, IFS, IES, NDA, CDS, CAPF, and Central Civil Services.',
    icon: 'Landmark',
    display_order: 6,
    active: true
  }
};

const DEFAULT_SSC_EXAM: Exam = {
  id: '22222222-2222-2222-2222-222222222215',
  category_id: '11111111-1111-1111-1111-111111111101',
  name: 'Staff Selection Commission (SSC) Exams 2026',
  slug: 'ssc',
  description: 'Comprehensive preparation portal for all central government Staff Selection Commission examinations including SSC CGL, SSC CHSL, SSC MTS, SSC GD Constable, SSC CPO (SI in Delhi Police & CAPFs), SSC JE, and SSC Stenographer.',
  eligibility: 'Educational qualification ranges from 10th Pass (MTS/GD), 12th Pass (CHSL/Steno) to Bachelor\'s Degree (CGL/CPO) and Engineering Diploma/Degree (JE). Age limits: 18-32 years depending on post.',
  selection_process: 'Multi-tier Computer Based Examinations (Tier-1 CBT, Tier-2 CBT, PST/PET, Typing/Skill Test) followed by Document Verification.',
  syllabus: {
    sections: [
      { name: 'Quantitative Aptitude', topics: ['Number Systems', 'Arithmetic (Percentage, Profit & Loss, Ratio, Time & Work)', 'Algebra & Quadratic Equations', 'Geometry & Mensuration', 'Trigonometry', 'Statistics & Probability'] },
      { name: 'General Intelligence & Reasoning', topics: ['Analogy & Classification', 'Series Completion', 'Coding-Decoding', 'Blood Relations', 'Direction & Distance', 'Non-Verbal Reasoning & Puzzles'] },
      { name: 'English Language & Comprehension', topics: ['Grammar & Error Spotting', 'Vocabulary, Synonyms & Antonyms', 'Idioms & Phrases', 'Sentence Improvement', 'Cloze Test & Reading Comprehension'] },
      { name: 'General Awareness & Static GK', topics: ['Indian History & National Movement', 'Indian Polity & Constitution', 'Geography', 'Economy', 'General Science', 'Current Affairs'] }
    ]
  },
  exam_pattern: {
    tiers: [
      {
        tier: 'SSC CGL / CHSL Tier-1 Examination',
        mode: 'Computer Based Test (CBT)',
        duration_minutes: 60,
        total_questions: 100,
        total_marks: 200,
        negative_marking: 0.5,
        sections: ['General Intelligence & Reasoning (25 Qs, 50 Marks)', 'General Awareness (25 Qs, 50 Marks)', 'Quantitative Aptitude (25 Qs, 50 Marks)', 'English Comprehension (25 Qs, 50 Marks)']
      },
      {
        tier: 'SSC CGL Tier-2 Examination',
        mode: 'Computer Based Test (CBT)',
        duration_minutes: 150,
        total_questions: 150,
        total_marks: 390,
        negative_marking: 1.0,
        sections: ['Section I: Mathematical Abilities & Reasoning (60 Qs, 180 Marks)', 'Section II: English Language & General Awareness (70 Qs, 210 Marks)', 'Section III: Computer Knowledge Module (20 Qs, 60 Marks, Qualifying)', 'Data Entry Speed Test (DEST) Module']
      }
    ]
  },
  important_dates: [
    { event: 'SSC Annual Exam Calendar 2026 Release', date: 'November 2025', status: 'Announced' },
    { event: 'SSC CGL 2026 Notification & Forms', date: 'June 2026', status: 'Upcoming' },
    { event: 'SSC CHSL 2026 Notification & Forms', date: 'April 2026', status: 'Upcoming' },
    { event: 'SSC MTS 2026 Notification & Forms', date: 'May 2026', status: 'Upcoming' },
    { event: 'SSC GD Constable 2026-27 Forms', date: 'September 2026', status: 'Upcoming' },
    { event: 'SSC CGL 2026 Tier-1 CBT Exam', date: 'September - October 2026', status: 'Upcoming' },
    { event: 'SSC CHSL 2026 Tier-1 CBT Exam', date: 'July 2026', status: 'Upcoming' }
  ],
  active: true,
  icon_url: '/icons/building-2.svg',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  category: {
    id: '11111111-1111-1111-1111-111111111101',
    name: 'SSC Exams',
    slug: 'ssc',
    description: 'Staff Selection Commission (CGL, CHSL, MTS, GD, CPO, JE, Stenographer).',
    icon: 'Landmark',
    display_order: 1,
    active: true
  }
};

const getInitialExam = (slug: string): Exam | null => {
  const canonical = getCanonicalExam(slug);
  if (canonical) return canonical as Exam;
  if (slug === 'neet') return DEFAULT_NEET_EXAM;
  if (slug === 'cuet' || slug === 'cuet-ug') return DEFAULT_CUET_EXAM;
  if (slug === 'upsc' || slug === 'upsc-cse') return DEFAULT_UPSC_EXAM;
  if (slug === 'ssc') return DEFAULT_SSC_EXAM;
  return null;
};

interface ExamHubContainerProps {
  slug: string;
}

export const ExamHubContainer: React.FC<ExamHubContainerProps> = ({ slug }) => {
  const initialExam = getInitialExam(slug);
  const [exam, setExam] = useState<Exam | null>(initialExam);
  const [examSubjects, setExamSubjects] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [mockTests, setMockTests] = useState<MockTest[]>([]);
  const [studyMaterials, setStudyMaterials] = useState<StudyMaterial[]>([]);
  const [pyqs, setPyqs] = useState<Question[]>([]);
  const [updates, setUpdates] = useState<ExamUpdate[]>([]);
  const [qualifyingCutoffs, setQualifyingCutoffs] = useState<ExamQualifyingCutoff[]>([]);
  const [admissionCutoffs, setAdmissionCutoffs] = useState<ExamAdmissionCutoff[]>([]);
  const [liveForms, setLiveForms] = useState<LiveForm[]>([]);
  const [taxonomy, setTaxonomy] = useState<PublicExamTaxonomy>({ stages: [], directSections: [] });
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [loading, setLoading] = useState(!initialExam);
  const [error, setError] = useState<string | null>(null);

  const fetchExamHubData = async () => {
    if (!slug) return;
    if (!initialExam) setLoading(true);
    setError(null);

    try {
      // 1. Fetch Exam record by slug (or fallback alias)
      let examData: any = null;
      const { data: directData } = await supabase
        .from('exams')
        .select('*, category:exam_categories(*)')
        .eq('slug', slug)
        .maybeSingle();

      examData = directData;

      if (!examData) {
        const aliasMap: Record<string, string> = {
          'upsc-cse': 'upsc',
          'cuet-ug': 'cuet',
          'state-govt': 'bpsc',
        };
        if (aliasMap[slug]) {
          const { data: aliasData } = await supabase
            .from('exams')
            .select('*, category:exam_categories(*)')
            .eq('slug', aliasMap[slug])
            .maybeSingle();
          examData = aliasData;
        }
      }

      if (!examData) {
        if (initialExam) {
          examData = initialExam;
        } else {
          throw new Error('Exam details could not be found');
        }
      }

      // Hydrate missing fields from canonical registry if database contains empty arrays/nulls
      const canonical = getCanonicalExam(examData.slug);
      if (canonical) {
        if (!examData.exam_pattern?.tiers || examData.exam_pattern.tiers.length === 0) {
          examData = { ...examData, exam_pattern: canonical.exam_pattern };
        }
        if (!examData.syllabus?.sections || examData.syllabus.sections.length === 0) {
          examData = { ...examData, syllabus: canonical.syllabus };
        }
        if (!examData.important_dates || examData.important_dates.length === 0) {
          examData = { ...examData, important_dates: canonical.important_dates };
        }
        if (!examData.eligibility && canonical.eligibility) {
          examData = { ...examData, eligibility: canonical.eligibility };
        }
        if (!examData.selection_process && canonical.selection_process) {
          examData = { ...examData, selection_process: canonical.selection_process };
        }
        if (!examData.conducting_body && canonical.conducting_body) {
          examData = { ...examData, conducting_body: canonical.conducting_body };
        }
      }

      setExam(examData);

      if (examData.status === 'coming_soon') {
        setLoading(false);
        return;
      }

      // 2. Concurrently fetch all associated exam modules
      let liveCategoryFilter: string[] = ['Other'];
      const catSlug = examData.category?.slug?.toLowerCase() || '';
      const catName = examData.category?.name?.toLowerCase() || '';

      if (slug === 'cuet' || slug === 'cuet-ug' || catSlug.includes('university')) {
        liveCategoryFilter = ['University', 'Other'];
      } else if (slug === 'upsc' || slug === 'upsc-cse' || catSlug.includes('civil')) {
        liveCategoryFilter = ['UPSC', 'Civil Services', 'Other'];
      } else if (slug === 'ssc' || slug.startsWith('ssc-') || catSlug.includes('ssc')) {
        liveCategoryFilter = ['SSC', 'Other'];
      } else if (slug === 'neet' || catSlug.includes('medical')) {
        liveCategoryFilter = ['Medical', 'Other'];
      } else if (slug === 'bpsc' || catSlug.includes('state') || catName.includes('state')) {
        liveCategoryFilter = ['State Govt', 'State PSC', 'BPSC', 'Other'];
      } else if (slug.includes('ibps') || slug.includes('sbi') || catSlug.includes('bank') || catName.includes('bank')) {
        liveCategoryFilter = ['Banking', 'Bank', 'Other'];
      } else if (slug.includes('rrb') || catSlug.includes('railway') || catName.includes('railway')) {
        liveCategoryFilter = ['Railways', 'Railway', 'Other'];
      } else if (slug === 'ctet' || catSlug.includes('teach') || catName.includes('teach')) {
        liveCategoryFilter = ['Teaching', 'Teacher', 'Other'];
      }

      const [
        subjRes,
        mockRes,
        studyRes,
        pyqRes,
        updateRes,
        qualCutoffRes,
        admCutoffRes,
        liveFormsRes,
        taxonomyData
      ] = await Promise.all([
        supabase
          .from('exam_subjects')
          .select('*, subject:subjects(*)')
          .eq('exam_id', examData.id)
          .order('display_order', { ascending: true }),
        supabase
          .from('mock_tests')
          .select('*')
          .eq('exam_id', examData.id)
          .eq('status', 'published')
          .order('created_at', { ascending: false }),
        supabase
          .from('study_materials')
          .select('*, subject:subjects(*)')
          .eq('exam_id', examData.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('questions')
          .select(`
            id,
            question_number,
            question_text,
            question_text_hi,
            question_image,
            explanation,
            explanation_hi,
            explanation_image_path,
            correct_option,
            difficulty,
            marks,
            negative_marks,
            language,
            year,
            shift,
            is_pyq,
            subject:subjects(id, name, slug),
            topic:topics(id, name, slug),
            options:question_options(id, option_key, option_text, option_text_hi, option_image)
          `)
          .eq('exam_id', examData.id)
          .eq('is_pyq', true)
          .order('year', { ascending: false })
          .limit(20),
        supabase
          .from('exam_updates')
          .select('*')
          .eq('exam_id', examData.id)
          .eq('status', 'published')
          .order('published_date', { ascending: false }),
        supabase
          .from('exam_qualifying_cutoffs')
          .select('*')
          .eq('exam_id', examData.id)
          .order('year', { ascending: false }),
        supabase
          .from('exam_admission_cutoffs')
          .select('*')
          .eq('exam_id', examData.id)
          .order('year', { ascending: false })
          .order('closing_rank', { ascending: true }),
        supabase
          .from('live_forms')
          .select('*')
          .in('category', liveCategoryFilter)
          .not('status', 'in', '("draft","archived")')
          .order('application_last_date', { ascending: true })
          .limit(6),
        getPublicExamTaxonomy(examData.id),
      ]);

      if (taxonomyData) {
        setTaxonomy(taxonomyData);
        if (taxonomyData.stages.length > 0) {
          setSelectedStageId((prev) => prev || taxonomyData.stages[0].id);
        }
      }

      // 3. Extract STRICTLY exam-scoped subjects from exam_subjects relation
      let examScopedSubjects: Subject[] = [];
      if (subjRes.data && subjRes.data.length > 0) {
        examScopedSubjects = subjRes.data
          .map((item: any) => item.subject)
          .filter(Boolean);
        setSubjects(examScopedSubjects);
      }

      // 4. Fetch topics strictly belonging to the exam-scoped subjects
      let scopedTopics: Topic[] = [];
      if (examScopedSubjects.length > 0) {
        const subjectIds = examScopedSubjects.map((s) => s.id);
        const { data: topicsData } = await supabase
          .from('topics')
          .select('*')
          .in('subject_id', subjectIds)
          .order('name', { ascending: true });
        
        if (topicsData) {
          scopedTopics = topicsData;
          setTopics(scopedTopics);
        }
      }

      // Map exam subjects with their respective topics
      if (subjRes.data && subjRes.data.length > 0) {
        const mappedExamSubjects = subjRes.data.map((es: any) => {
          const subj = es.subject;
          if (!subj) return es;
          const subjTopics = scopedTopics.filter((t: any) => t.subject_id === subj.id);
          return {
            ...es,
            subject: {
              ...subj,
              topics: subjTopics,
            },
          };
        });
        setExamSubjects(mappedExamSubjects);
      }

      if (mockRes.data) setMockTests(mockRes.data);
      if (studyRes.data) setStudyMaterials(studyRes.data);
      if (pyqRes.data) setPyqs(pyqRes.data);
      if (updateRes.data) setUpdates(updateRes.data);
      if (qualCutoffRes.data && qualCutoffRes.data.length > 0) setQualifyingCutoffs(qualCutoffRes.data);
      if (admCutoffRes.data && admCutoffRes.data.length > 0) setAdmissionCutoffs(admCutoffRes.data);
      if (liveFormsRes.data && liveFormsRes.data.length > 0) {
        setLiveForms(liveFormsRes.data);
      } else {
        // Fallback to all published forms if category specific returned empty
        const { data: fallbackForms } = await supabase
          .from('live_forms')
          .select('*')
          .eq('status', 'published')
          .order('application_last_date', { ascending: true })
          .limit(3);
        if (fallbackForms) setLiveForms(fallbackForms);
      }

    } catch (err: any) {
      console.error('Error fetching exam hub data:', err);
      setError(err.message || 'Unable to load examination hub');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExamHubData();
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-12 h-12 border-4 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <div className="space-y-1">
          <p className="text-slate-800 text-base font-bold">Loading Examination Hub...</p>
          <p className="text-slate-400 text-xs font-semibold">Retrieving verified syllabus, PYQs, and testing series</p>
        </div>
      </div>
    );
  }

  if (error || !exam) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="inline-flex p-4 rounded-3xl bg-rose-100 text-rose-600">
          <AlertCircle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-slate-900">Exam Hub Not Found</h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
            We could not find examination details for &quot;{slug}&quot;. The exam may be under preparation or URL might be incorrect.
          </p>
        </div>
        <div className="flex items-center justify-center space-x-3 pt-2">
          <button
            onClick={fetchExamHubData}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center space-x-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry Connection</span>
          </button>
          <Link 
            href="/exams" 
            className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm"
          >
            Explore All Exams
          </Link>
        </div>
      </div>
    );
  }

  if (exam.status === 'coming_soon') {
    return <ExamComingSoon exam={exam} />;
  }

  // Priority: Authoritative new taxonomy sections
  let authoritativeSections: any[] = [];
  if (taxonomy.stages.length > 0) {
    const activeStage = taxonomy.stages.find((s) => s.id === selectedStageId) || taxonomy.stages[0];
    authoritativeSections = activeStage?.sections || [];
  } else if (taxonomy.directSections.length > 0) {
    authoritativeSections = taxonomy.directSections;
  }

  const examSubjectsList = authoritativeSections.length > 0
    ? authoritativeSections.map((sec, idx) => ({
        subject: {
          id: sec.id,
          name: sec.name,
          slug: sec.slug,
          icon: 'Layers',
          topics: sec.topics || [],
        },
        weightage_marks: 100,
        questions_count: 50,
        chapters_count: (sec.topics || []).length,
        display_order: sec.display_order || idx + 1,
      }))
    : examSubjects.length > 0
    ? examSubjects
    : (subjects.slice(0, 4).map((s, idx) => ({
        subject: s,
        weightage_marks: 100,
        questions_count: 50,
        display_order: idx + 1,
      })));

  const pyqOfTheDay = pyqs.length > 0 ? pyqs[0] : null;

  return (
    <div className="space-y-16 lg:space-y-24 pb-24">
      
      {/* 1. HERO SECTION */}
      <ExamHero exam={exam} />

      {/* 2. PREPARATION HUBS (6 Modern Feature Cards) */}
      <PreparationCards exam={exam} />

      {/* 3. SUBJECT-WISE CARDS WITH STAGE SWITCHER */}
      <div className="space-y-4">
        {taxonomy.stages.length > 1 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="p-1.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs inline-flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 px-3 py-1">
                Stages:
              </span>
              {taxonomy.stages.map((stg) => {
                const isActive = (selectedStageId || taxonomy.stages[0]?.id) === stg.id;
                return (
                  <button
                    key={stg.id}
                    onClick={() => setSelectedStageId(stg.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
                      isActive
                        ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/20'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    {stg.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <SubjectCards 
          examSlug={exam.slug} 
          examSubjects={examSubjectsList} 
        />
      </div>

      {/* 4. QUICK PRACTICE & DAILY DRILLS */}
      <QuickActions 
        exam={exam} 
        pyqOfTheDay={pyqOfTheDay}
      />

      {/* 5. EXAM OVERVIEW & ACCORDION GUIDELINES */}
      <ExamOverview exam={exam} />

      {/* 6. LATEST EXAM UPDATES & NOTIFICATIONS */}
      <LatestUpdates 
        examSlug={exam.slug} 
        examName={exam.name}
        updates={updates}
      />

      {/* 7. UPCOMING / IMPORTANT DATES TIMELINE */}
      <ImportantDates 
        examName={exam.name}
        dates={exam.important_dates}
        examSlug={exam.slug}
        conductingBody={exam.conducting_body}
      />

      {/* 8. CUTOFF & ADMISSION / RECRUITMENT TRENDS */}
      <ExamCutoffSection 
        examSlug={exam.slug}
        examName={exam.name}
        qualifyingCutoffs={qualifyingCutoffs}
        admissionCutoffs={admissionCutoffs}
      />

      {/* 9. LIVE GOVERNMENT APPLICATION FORMS */}
      <ExamLiveForms 
        forms={liveForms} 
        examName={exam.name} 
      />

      {/* 10. MOCK TESTS SECTION */}
      <MockTestSection 
        examSlug={exam.slug}
        examName={exam.name}
        mockTests={mockTests}
      />

      {/* 11. PREVIOUS YEAR QUESTIONS (PYQ EXPERIENCE) */}
      <PYQSection 
        examSlug={exam.slug}
        examName={exam.name}
        questions={pyqs}
        subjects={subjects}
        topics={topics}
      />

      {/* 12. STUDY MATERIAL & FORMULA CAPSULES */}
      <StudyMaterialSection 
        examSlug={exam.slug}
        examName={exam.name}
        studyMaterials={studyMaterials}
        subjects={subjects}
      />

    </div>
  );
};

export default ExamHubContainer;
