export interface NEETSubject {
  id: string;
  name: string;
  code: string;
  questionsCount: number;
  maxMarks: number;
  ncertScope: string;
  topics: string[];
  color: string;
  badgeColor: string;
}

export interface NEETCutoffPercentile {
  year: string;
  category: string;
  qualifyingPercentile: string;
  marksRange: string;
  candidatesQualified: string;
}

export interface NEETCollegeClosingRank {
  collegeName: string;
  location: string;
  category: string;
  quota: string;
  openingRank: number;
  closingRank: number;
  neetScoreRequired: string;
}

export const NEET_OFFICIAL_CONSTANTS = {
  examName: 'National Eligibility cum Entrance Test [NEET (UG)] 2026',
  shortName: 'NEET UG 2026',
  conductingBody: 'National Testing Agency (NTA)',
  mode: 'Pen & Paper (OMR) / Computer-Based Test Simulation',
  totalMarks: 720,
  totalQuestions: 180,
  durationMinutes: 200,
  durationFormatted: '3 Hours 20 Minutes (200 Mins)',
  timing: '02:00 PM to 05:20 PM IST',
  correctMarks: '+4',
  negativeMarks: '-1',
  unansweredMarks: '0',
  sections: [
    { name: 'Physics', qCount: 45, marks: 180 },
    { name: 'Chemistry', qCount: 45, marks: 180 },
    { name: 'Botany', qCount: 45, marks: 180 },
    { name: 'Zoology', qCount: 45, marks: 180 },
  ],
  eligibility: {
    minAge: '17 years completed on or before 31st December of the admission year',
    upperAgeLimit: 'No upper age limit for appearing in NEET UG',
    qualifyingExam: '10+2 or equivalent with Physics, Chemistry, Biology/Biotechnology & English',
    minMarksPCB: 'General/EWS: 50%, OBC/SC/ST: 40%, PwD: 45% aggregate in PCB'
  },
  counselling: {
    aiq: 'MCC All India Quota 15% Counselling (Central/Deemed Universities, AIIMS, JIPMER, ESIC)',
    state: 'State Counselling Authorities for 85% State Quota medical & dental seats'
  }
};

// 4 SEPARATE NEET UG SUBJECTS
export const NEET_SUBJECTS: NEETSubject[] = [
  {
    id: 'physics',
    name: 'Physics',
    code: 'PHY',
    questionsCount: 45,
    maxMarks: 180,
    ncertScope: 'NCERT Class 11 & Class 12 Physics',
    topics: [
      'Units and Measurements & Mathematical Tools',
      'Kinematics (Motion in a Straight Line & Plane)',
      'Laws of Motion & Work, Energy, Power',
      'Rotational Motion & System of Particles',
      'Gravitation & Properties of Bulk Matter',
      'Thermodynamics & Kinetic Theory of Gases',
      'Oscillations and Waves',
      'Electrostatics & Current Electricity',
      'Magnetic Effects of Current & Magnetism',
      'Electromagnetic Induction & Alternating Currents',
      'Optics (Ray Optics & Wave Optics)',
      'Dual Nature of Radiation and Matter',
      'Atoms and Nuclei',
      'Semiconductor Electronics & Devices'
    ],
    color: 'border-blue-200 bg-blue-50/40 text-blue-900',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200'
  },
  {
    id: 'chemistry',
    name: 'Chemistry',
    code: 'CHEM',
    questionsCount: 45,
    maxMarks: 180,
    ncertScope: 'NCERT Class 11 & Class 12 Chemistry (Physical, Inorganic, Organic)',
    topics: [
      'Some Basic Concepts of Chemistry (Mole Concept)',
      'Structure of Atom',
      'Classification of Elements & Periodicity',
      'Chemical Bonding & Molecular Structure',
      'Chemical Thermodynamics & Energetics',
      'Equilibrium (Physical & Ionic)',
      'Redox Reactions & Electrochemistry',
      'Chemical Kinetics',
      'd-Block and f-Block Elements',
      'Coordination Compounds',
      'Organic Chemistry: Principles & Techniques (GOC)',
      'Hydrocarbons',
      'Haloalkanes and Haloarenes',
      'Alcohols, Phenols and Ethers',
      'Aldehydes, Ketones and Carboxylic Acids',
      'Organic Compounds Containing Nitrogen (Amines)',
      'Biomolecules'
    ],
    color: 'border-emerald-200 bg-emerald-50/40 text-emerald-900',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200'
  },
  {
    id: 'botany',
    name: 'Botany',
    code: 'BOT',
    questionsCount: 45,
    maxMarks: 180,
    ncertScope: 'NCERT Class 11 & Class 12 Plant Biology',
    topics: [
      'The Living World & Biological Classification',
      'Plant Kingdom (Algae, Bryophytes, Pteridophytes, Gymnosperms, Angiosperms)',
      'Morphology & Anatomy of Flowering Plants',
      'Cell: The Unit of Life & Cell Cycle and Cell Division',
      'Photosynthesis in Higher Plants',
      'Respiration in Plants',
      'Plant Growth and Development',
      'Sexual Reproduction in Flowering Plants',
      'Principles of Inheritance and Variation (Mendelian Genetics)',
      'Molecular Basis of Inheritance',
      'Biotechnology: Principles and Processes',
      'Biotechnology and its Applications (Agriculture)',
      'Organisms and Populations',
      'Ecosystem & Biodiversity and Conservation'
    ],
    color: 'border-green-200 bg-green-50/40 text-green-900',
    badgeColor: 'bg-green-100 text-green-800 border-green-200'
  },
  {
    id: 'zoology',
    name: 'Zoology',
    code: 'ZOO',
    questionsCount: 45,
    maxMarks: 180,
    ncertScope: 'NCERT Class 11 & Class 12 Animal Biology & Human Physiology',
    topics: [
      'Animal Kingdom (Non-chordates to Chordates)',
      'Structural Organisation in Animals (Tissues & Frog)',
      'Biomolecules (Proteins, Enzymes, Nucleic Acids, Lipids)',
      'Breathing and Exchange of Gases',
      'Body Fluids and Circulation',
      'Excretory Products and their Elimination',
      'Locomotion and Movement',
      'Neural Control and Coordination',
      'Chemical Coordination and Integration (Endocrine System)',
      'Human Reproduction',
      'Reproductive Health',
      'Evolution (Origin of Life & Adaptive Radiation)',
      'Human Health and Disease (Immunity, AIDS, Cancer, Drugs)',
      'Biotechnology Applications in Medicine (Gene Therapy, Transgenic Animals)'
    ],
    color: 'border-amber-200 bg-amber-50/40 text-amber-900',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200'
  }
];

// OFFICIAL NEET QUALIFYING CUTOFF PERCENTILE BENCHMARKS
export const NEET_QUALIFYING_CUTOFFS: NEETCutoffPercentile[] = [
  { year: '2024', category: 'UR / EWS', qualifyingPercentile: '50th Percentile', marksRange: '720 – 164', candidatesQualified: '11,65,904' },
  { year: '2024', category: 'OBC-NCL', qualifyingPercentile: '40th Percentile', marksRange: '163 – 129', candidatesQualified: '1,00,340' },
  { year: '2024', category: 'SC', qualifyingPercentile: '40th Percentile', marksRange: '163 – 129', candidatesQualified: '34,250' },
  { year: '2024', category: 'ST', qualifyingPercentile: '40th Percentile', marksRange: '163 – 129', candidatesQualified: '14,880' },
  { year: '2024', category: 'UR / EWS - PwD', qualifyingPercentile: '45th Percentile', marksRange: '163 – 146', candidatesQualified: '4,520' },
  { year: '2023', category: 'UR / EWS', qualifyingPercentile: '50th Percentile', marksRange: '720 – 137', candidatesQualified: '10,14,372' },
  { year: '2023', category: 'OBC-NCL', qualifyingPercentile: '40th Percentile', marksRange: '136 – 107', candidatesQualified: '88,592' },
  { year: '2023', category: 'SC', qualifyingPercentile: '40th Percentile', marksRange: '136 – 107', candidatesQualified: '29,918' },
  { year: '2023', category: 'ST', qualifyingPercentile: '40th Percentile', marksRange: '136 – 107', candidatesQualified: '12,437' },
];

// TOP MEDICAL INSTITUTES MCC ALL INDIA CLOSING RANKS
export const NEET_COLLEGE_CLOSING_RANKS: NEETCollegeClosingRank[] = [
  { collegeName: 'AIIMS, New Delhi', location: 'New Delhi', category: 'General / UR', quota: 'AIQ / Institute', openingRank: 1, closingRank: 57, neetScoreRequired: '715 / 720' },
  { collegeName: 'Maulana Azad Medical College (MAMC)', location: 'New Delhi', category: 'General / UR', quota: 'Delhi State / AIQ', openingRank: 58, closingRank: 92, neetScoreRequired: '710 / 720' },
  { collegeName: 'VMMC & Safdarjung Hospital', location: 'New Delhi', category: 'General / UR', quota: 'AIQ 15%', openingRank: 95, closingRank: 145, neetScoreRequired: '708 / 720' },
  { collegeName: 'JIPMER, Puducherry', location: 'Puducherry', category: 'General / UR', quota: 'Open / All India', openingRank: 100, closingRank: 277, neetScoreRequired: '705 / 720' },
  { collegeName: 'King George\'s Medical University (KGMU)', location: 'Lucknow, UP', category: 'General / UR', quota: 'AIQ 15%', openingRank: 450, closingRank: 1097, neetScoreRequired: '695 / 720' },
  { collegeName: 'Seth GS Medical College (KEM)', location: 'Mumbai, MH', category: 'General / UR', quota: 'AIQ 15%', openingRank: 320, closingRank: 980, neetScoreRequired: '697 / 720' },
  { collegeName: 'Madras Medical College (MMC)', location: 'Chennai, TN', category: 'General / UR', quota: 'AIQ 15%', openingRank: 520, closingRank: 1250, neetScoreRequired: '692 / 720' },
];
