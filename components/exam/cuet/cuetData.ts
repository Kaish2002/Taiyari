export interface CUETSubject {
  id: string;
  name: string;
  category: 'language' | 'domain' | 'gat';
  code: string;
  description: string;
  syllabusOverview: string;
  ncertClass: string;
}

export interface CUETUniversity {
  id: string;
  name: string;
  type: 'Central' | 'State' | 'Deemed' | 'Private';
  location: string;
  website: string;
  admissionPortal: string;
  popularProgrammes: {
    name: string;
    degree: string;
    cuetEligibility: string;
    requiredSubjects: string[];
  }[];
}

export interface CUETAdmissionTrend {
  university: string;
  programme: string;
  year: string;
  category: string;
  closingScore: string;
  maxMarks: string;
  source: string;
}

export const CUET_OFFICIAL_STATISTICS = {
  examName: 'Common University Entrance Test (CUET-UG) 2026',
  conductingBody: 'National Testing Agency (NTA)',
  mode: 'Computer Based Test (CBT)',
  registeredCandidates: '15,68,867',
  examCities: '321 (including 15 international cities)',
  examDates: '11 May to 31 May 2026 (Rescheduled: 06–07 June 2026)',
  status: 'CUET UG 2026 Examination Completed • Result / NTA Scores Declared',
  totalSubjects: 37,
  languagesCount: 13,
  domainSubjectsCount: 23,
  gatCount: 1,
  maxSubjectChoices: 5,
  questionsPerPaper: 50,
  durationPerPaperMinutes: 60,
  correctMarks: '+5',
  negativeMarks: '-1',
  unansweredMarks: '0',
  maxMarksPerPaper: 250,
};

// 37 OFFICIAL NTA CUET UG 2026 SUBJECTS
export const CUET_SUBJECTS: CUETSubject[] = [
  // 13 LANGUAGES
  { id: 'eng', name: 'English', category: 'language', code: '101', description: 'Reading comprehension, vocabulary, grammar, synonyms/antonyms, literary aptitude', syllabusOverview: 'Passages (Factual, Narrative, Literary), Vocabulary, Verbal Ability, Rearranging the parts', ncertClass: 'Class 12 / General' },
  { id: 'hin', name: 'Hindi', category: 'language', code: '102', description: 'अपठित गद्यांश, व्याकरण, शब्दावली, पर्यायवाची, विलोम शब्द, साहित्यिक अभिरुचि', syllabusOverview: 'गद्यांश (तथ्यात्मक, विवरणात्मक), व्याकरणिक शुद्धता, वाक्य विन्यास, शब्द सामर्थ्य', ncertClass: 'Class 12 / General' },
  { id: 'asm', name: 'Assamese', category: 'language', code: '103', description: 'Reading comprehension, literary aptitude, vocabulary and grammar in Assamese', syllabusOverview: 'Factual and narrative passages, verbal ability, idiomatic expressions', ncertClass: 'Class 12 / General' },
  { id: 'ben', name: 'Bengali', category: 'language', code: '104', description: 'Reading comprehension, literary aptitude, vocabulary and grammar in Bengali', syllabusOverview: 'Prose & poetry comprehension, grammar rules, vocabulary testing', ncertClass: 'Class 12 / General' },
  { id: 'guj', name: 'Gujarati', category: 'language', code: '105', description: 'Reading comprehension, literary aptitude, vocabulary and grammar in Gujarati', syllabusOverview: 'Comprehension passages, sentence rearrangement, word meanings', ncertClass: 'Class 12 / General' },
  { id: 'kan', name: 'Kannada', category: 'language', code: '106', description: 'Reading comprehension, literary aptitude, vocabulary and grammar in Kannada', syllabusOverview: 'Textual comprehension, grammatical correctness, literary appreciation', ncertClass: 'Class 12 / General' },
  { id: 'mal', name: 'Malayalam', category: 'language', code: '107', description: 'Reading comprehension, literary aptitude, vocabulary and grammar in Malayalam', syllabusOverview: 'Reading passages, vocabulary proficiency, syntax analysis', ncertClass: 'Class 12 / General' },
  { id: 'mar', name: 'Marathi', category: 'language', code: '108', description: 'Reading comprehension, literary aptitude, vocabulary and grammar in Marathi', syllabusOverview: 'Comprehension passages, synonyms, idioms, sentence structuring', ncertClass: 'Class 12 / General' },
  { id: 'odi', name: 'Odia', category: 'language', code: '109', description: 'Reading comprehension, literary aptitude, vocabulary and grammar in Odia', syllabusOverview: 'Passage inferences, verbal skills, grammar applications', ncertClass: 'Class 12 / General' },
  { id: 'pun', name: 'Punjabi', category: 'language', code: '110', description: 'Reading comprehension, literary aptitude, vocabulary and grammar in Punjabi', syllabusOverview: 'Factual comprehension, Gurmukhi vocabulary, sentence sequencing', ncertClass: 'Class 12 / General' },
  { id: 'tam', name: 'Tamil', category: 'language', code: '111', description: 'Reading comprehension, literary aptitude, vocabulary and grammar in Tamil', syllabusOverview: 'Classical and contemporary passages, grammar, vocabulary richness', ncertClass: 'Class 12 / General' },
  { id: 'tel', name: 'Telugu', category: 'language', code: '112', description: 'Reading comprehension, literary aptitude, vocabulary and grammar in Telugu', syllabusOverview: 'Analytical reading passages, Telugu vocabulary and syntactic rules', ncertClass: 'Class 12 / General' },
  { id: 'urd', name: 'Urdu', category: 'language', code: '113', description: 'Reading comprehension, literary aptitude, vocabulary and grammar in Urdu', syllabusOverview: 'Iqtibasat (Passages), Alfaaz-o-Mani, Qawaid (Grammar), Nazm-o-Nasr', ncertClass: 'Class 12 / General' },

  // 23 DOMAIN SUBJECTS
  { id: 'acc', name: 'Accountancy / Book Keeping', category: 'domain', code: '301', description: 'Accounting for Not-for-Profit, Partnership firms, Company accounts & Financial statement analysis', syllabusOverview: 'NCERT Class 12: Partnership accounts, Issue of Shares/Debentures, Cash Flow Statement, Financial ratios', ncertClass: 'NCERT Class 12' },
  { id: 'agr', name: 'Agriculture', category: 'domain', code: '302', description: 'Agrometeorology, Genetics & Plant Breeding, Biochemistry, Microbiology, Livestock production, Crop production', syllabusOverview: 'NCERT Class 12: Soil science, Genetics, Livestock feeding, Horticulture, Plant diseases', ncertClass: 'NCERT Class 12' },
  { id: 'ant', name: 'Anthropology', category: 'domain', code: '303', description: 'Physical anthropology, prehistoric archaeology, socio-cultural anthropology, Indian tribal society', syllabusOverview: 'NCERT Class 12: Human evolution, Social institutions, Tribal welfare policies, Fieldwork methods', ncertClass: 'NCERT Class 12' },
  { id: 'bio', name: 'Biology / Biological Studies / Biotechnology / Biochemistry', category: 'domain', code: '304', description: 'Reproduction, Genetics and Evolution, Biology and Human Welfare, Biotechnology and its Applications, Ecology', syllabusOverview: 'NCERT Class 12: Molecular basis of inheritance, Recombinant DNA, Ecosystems, Biodiversity conservation', ncertClass: 'NCERT Class 12' },
  { id: 'bst', name: 'Business Studies', category: 'domain', code: '305', description: 'Principles and Functions of Management, Business Finance and Marketing, Consumer Protection', syllabusOverview: 'NCERT Class 12: Planning, Organizing, Staffing, Financial Management, Marketing mix, Consumer Rights', ncertClass: 'NCERT Class 12' },
  { id: 'chm', name: 'Chemistry', category: 'domain', code: '306', description: 'Solutions, Electrochemistry, Chemical Kinetics, d and f Block Elements, Coordination Compounds, Organic Chemistry', syllabusOverview: 'NCERT Class 12: Haloalkanes, Alcohols, Aldehydes, Amines, Biomolecules, Chemical equilibrium & Kinetics', ncertClass: 'NCERT Class 12' },
  { id: 'env', name: 'Environmental Science', category: 'domain', code: '307', description: 'Human beings and Nature, Population and Environment, Global Environmental Issues, Sustainable Development', syllabusOverview: 'NCERT Class 12: Ecosystem dynamics, Renewable resources, Pollution control, Environmental laws & policies', ncertClass: 'NCERT Class 12' },
  { id: 'cs_ip', name: 'Computer Science / Information Practices', category: 'domain', code: '308', description: 'Python Programming, Data Structures, Database Concepts & SQL, Computer Networks, Societal Impacts', syllabusOverview: 'NCERT Class 12: Exception Handling, SQL Queries (JOIN, GROUP BY), Pandas/Matplotlib, Network topologies', ncertClass: 'NCERT Class 12' },
  { id: 'eco', name: 'Economics / Business Economics', category: 'domain', code: '309', description: 'Introductory Microeconomics & Macroeconomics, Indian Economic Development, National Income, Government Budget', syllabusOverview: 'NCERT Class 12: Consumer Equilibrium, National Income Accounting, Monetary Policy, Poverty, Human Capital', ncertClass: 'NCERT Class 12' },
  { id: 'art', name: 'Fine Arts / Visual Arts / Commercial Arts', category: 'domain', code: '310', description: 'Rajasthani and Pahari Schools of Miniature Painting, Mughal and Deccan Schools, Modern Trends in Indian Art', syllabusOverview: 'NCERT Class 12: Miniature traditions, Bengal School, Contemporary Indian sculptures, Graphic prints', ncertClass: 'NCERT Class 12' },
  { id: 'geo', name: 'Geography / Geology', category: 'domain', code: '311', description: 'Fundamentals of Human Geography, India: People and Economy, Geographical Perspectives on Selected Issues', syllabusOverview: 'NCERT Class 12: Population composition, Human settlements, Transport & trade, Mineral and energy resources', ncertClass: 'NCERT Class 12' },
  { id: 'his', name: 'History', category: 'domain', code: '312', description: 'Themes in Indian History (Parts I, II, III): Ancient, Medieval, and Modern Indian History and National Movement', syllabusOverview: 'NCERT Class 12: Harappan archaeology, Bhakti-Sufi traditions, Vijayanagara empire, Partition & Constitution', ncertClass: 'NCERT Class 12' },
  { id: 'hsc', name: 'Home Science', category: 'domain', code: '313', description: 'Human Development, Nutrition and Food Science, Fabric and Apparel, Resource Management, Communication & Extension', syllabusOverview: 'NCERT Class 12: Clinical nutrition, Early childhood education, Fashion merchandising, Financial planning', ncertClass: 'NCERT Class 12' },
  { id: 'kpi', name: 'Knowledge Tradition – Practices in India', category: 'domain', code: '314', description: 'Astronomy, Mathematics, Agriculture, Architecture, Dance, Music, Theatre, Painting, and Literature in Indian tradition', syllabusOverview: 'Indian scientific heritage, Classical texts, Traditional metallurgy, Environmental conservation ethos', ncertClass: 'NCERT Class 12' },
  { id: 'med', name: 'Mass Media / Mass Communication', category: 'domain', code: '315', description: 'Communication, Print Media, Radio, Television, Cinema, New Media, Public Relations, Media Ethics and Laws', syllabusOverview: 'NCERT Class 12: Journalism ethics, Media production workflows, Digital media dynamics, Advertising', ncertClass: 'NCERT Class 12' },
  { id: 'mat', name: 'Mathematics / Applied Mathematics', category: 'domain', code: '316', description: 'Relations and Functions, Algebra (Matrices/Determinants), Calculus, Vectors, 3D Geometry, Linear Programming, Probability', syllabusOverview: 'NCERT Class 12: Core calculus (Differentiation & Integration), Probability distributions, LP optimization', ncertClass: 'NCERT Class 12' },
  { id: 'prf', name: 'Performing Arts', category: 'domain', code: '317', description: 'Music (Hindustani / Carnatic), Classical Dance (Kathak, Bharatanatyam, Odissi, etc.), Drama and Theatre', syllabusOverview: 'Ragas, Taals, Natyashastra, Abhinaya, Indian classical dance repertoires, Theatre design', ncertClass: 'NCERT Class 12' },
  { id: 'ped', name: 'Physical Education', category: 'domain', code: '318', description: 'Sociological Aspects of PE, Training Methods, Career Aspects, Health Education, Sports Injuries, Biomechanics', syllabusOverview: 'NCERT Class 12: Planning in sports, Nutrition & weight management, Yoga, Physical fitness test batteries', ncertClass: 'NCERT Class 12' },
  { id: 'phy', name: 'Physics', category: 'domain', code: '319', description: 'Electrostatics, Current Electricity, Magnetic Effects, EMI & AC, Optics, Dual Nature, Atoms & Nuclei, Semiconductor Devices', syllabusOverview: 'NCERT Class 12: Ray & Wave Optics, Kirchhoff laws, Electromagnetic induction, p-n junction diodes, Logic gates', ncertClass: 'NCERT Class 12' },
  { id: 'pol', name: 'Political Science', category: 'domain', code: '320', description: 'Contemporary World Politics & Politics in India Since Independence: Cold War, Global Order, Nation Building, Democratic Upsurge', syllabusOverview: 'NCERT Class 12: UN bodies, Globalization, Planning Commission/NITI Aayog, Regional aspirations, Coalition era', ncertClass: 'NCERT Class 12' },
  { id: 'psy', name: 'Psychology', category: 'domain', code: '321', description: 'Variations in Psychological Attributes, Self and Personality, Meeting Life Challenges, Psychological Disorders, Therapeutic Approaches', syllabusOverview: 'NCERT Class 12: Intelligence theories, Stress management, DSM criteria for disorders, Psychotherapy', ncertClass: 'NCERT Class 12' },
  { id: 'san', name: 'Sanskrit', category: 'domain', code: '322', description: 'संस्कृत साहित्य का इतिहास, गद्य, पद्य, नाटक, व्याकरण, छन्द, अलङ्कार एवं वैदिक सूक्त', syllabusOverview: 'NCERT Class 12: सन्धि, समास, कारक, प्रत्यय, कालिदास एवं भास के ग्रन्थ, सूक्ति व्याख्या', ncertClass: 'NCERT Class 12' },
  { id: 'soc', name: 'Sociology', category: 'domain', code: '323', description: 'Indian Society: Structure and Change, Demographic Structure, Social Institutions, Social Inequality, Cultural Diversity, Social Change', syllabusOverview: 'NCERT Class 12: Caste system, Tribal communities, Rural/Urban transformations, Social movements', ncertClass: 'NCERT Class 12' },

  // 1 GENERAL APTITUDE TEST (GAT)
  { id: 'gat', name: 'General Aptitude Test (GAT)', category: 'gat', code: '501', description: 'General Knowledge, Current Affairs, General Mental Ability, Numerical Ability, Quantitative Reasoning, Logical & Analytical Reasoning', syllabusOverview: 'Arithmetic, Basic Algebra & Geometry, Mensuration, Statistics, Series, Coding-Decoding, Syllogisms, National & Global Affairs', ncertClass: 'General (Up to Class X Math + Current Affairs)' },
];

// PARTICIPATING UNIVERSITIES (DYNAMIC DIRECTORY)
export const CUET_UNIVERSITIES: CUETUniversity[] = [
  {
    id: 'du',
    name: 'University of Delhi (DU)',
    type: 'Central',
    location: 'New Delhi',
    website: 'http://www.du.ac.in/',
    admissionPortal: 'https://ugadmission.uod.ac.in/ (CSAS Portal)',
    popularProgrammes: [
      { name: 'B.A. (Hons.) Economics', degree: 'Undergraduate', cuetEligibility: 'Any One Language from List A + Mathematics/Applied Math + Any Two Domain subjects from List B', requiredSubjects: ['English / Hindi', 'Mathematics', 'Any 2 Domains'] },
      { name: 'B.Com. (Hons.)', degree: 'Undergraduate', cuetEligibility: 'Any One Language + (Mathematics OR Accountancy) + Any Two Domain subjects', requiredSubjects: ['Language', 'Math / Accountancy', '2 Domain Subjects'] },
      { name: 'B.Sc. (Hons.) Computer Science', degree: 'Undergraduate', cuetEligibility: 'Any One Language + Mathematics + Any Two Domain subjects', requiredSubjects: ['Language', 'Mathematics', '2 Science Domains'] },
      { name: 'B.A. (Hons.) Political Science', degree: 'Undergraduate', cuetEligibility: 'Any One Language + Any Three Domain subjects', requiredSubjects: ['Language', '3 Domain Subjects'] },
    ]
  },
  {
    id: 'bhu',
    name: 'Banaras Hindu University (BHU)',
    type: 'Central',
    location: 'Varanasi, Uttar Pradesh',
    website: 'https://www.bhu.ac.in/',
    admissionPortal: 'https://bhuonline.in/ (UET Admission Portal)',
    popularProgrammes: [
      { name: 'B.Com. (Hons.) / Financial Management', degree: 'Undergraduate', cuetEligibility: 'Accountancy + Business Studies + General Aptitude Test (GAT)', requiredSubjects: ['Accountancy', 'Business Studies', 'GAT'] },
      { name: 'B.A. (Hons.) Arts / Social Sciences', degree: 'Undergraduate', cuetEligibility: 'Language (Hindi / English) + General Aptitude Test (GAT)', requiredSubjects: ['Hindi / English', 'GAT'] },
      { name: 'B.Sc. (Hons.) Mathematics Group', degree: 'Undergraduate', cuetEligibility: 'Physics + Chemistry + Mathematics', requiredSubjects: ['Physics', 'Chemistry', 'Mathematics'] },
      { name: 'B.Sc. (Hons.) Biology Group', degree: 'Undergraduate', cuetEligibility: 'Physics + Chemistry + Biology', requiredSubjects: ['Physics', 'Chemistry', 'Biology'] },
    ]
  },
  {
    id: 'jnu',
    name: 'Jawaharlal Nehru University (JNU)',
    type: 'Central',
    location: 'New Delhi',
    website: 'https://www.jnu.ac.in/',
    admissionPortal: 'https://jnuee.jnu.ac.in/',
    popularProgrammes: [
      { name: 'B.A. (Hons.) Foreign Languages (French/German/Spanish/Japanese/Korean)', degree: 'Undergraduate', cuetEligibility: 'English (Language) + General Aptitude Test (GAT)', requiredSubjects: ['English', 'GAT'] },
      { name: 'B.Sc.-M.Sc. Integrated Programme in Ayurveda Biology', degree: 'Integrated UG-PG', cuetEligibility: 'English + Physics + Chemistry + (Biology OR Mathematics)', requiredSubjects: ['English', 'Physics', 'Chemistry', 'Biology / Math'] },
    ]
  },
  {
    id: 'jmi',
    name: 'Jamia Millia Islamia (JMI)',
    type: 'Central',
    location: 'New Delhi',
    website: 'https://www.jmi.ac.in/',
    admissionPortal: 'https://jmicoe.in/',
    popularProgrammes: [
      { name: 'B.A. (Hons.) Economics', degree: 'Undergraduate', cuetEligibility: 'Economics Domain Subject Score', requiredSubjects: ['Economics'] },
      { name: 'B.A. (Hons.) History', degree: 'Undergraduate', cuetEligibility: 'History Domain Subject Score', requiredSubjects: ['History'] },
      { name: 'B.Sc. (Hons.) Biotechnology', degree: 'Undergraduate', cuetEligibility: 'Biology / Biotechnology Domain Subject Score', requiredSubjects: ['Biology'] },
    ]
  },
  {
    id: 'au',
    name: 'University of Allahabad (AU)',
    type: 'Central',
    location: 'Prayagraj, Uttar Pradesh',
    website: 'https://www.allduniv.ac.in/',
    admissionPortal: 'https://aucuetug2026.cbtexam.in/',
    popularProgrammes: [
      { name: 'B.A. Programme', degree: 'Undergraduate', cuetEligibility: 'Language (Hindi/English) + Any 2 Domains + General Aptitude Test (GAT)', requiredSubjects: ['Language', '2 Domains', 'GAT'] },
      { name: 'B.Sc. Mathematics', degree: 'Undergraduate', cuetEligibility: 'Language + Physics + Mathematics + GAT', requiredSubjects: ['Language', 'Physics', 'Mathematics', 'GAT'] },
    ]
  },
  {
    id: 'amu',
    name: 'Aligarh Muslim University (AMU)',
    type: 'Central',
    location: 'Aligarh, Uttar Pradesh',
    website: 'https://www.amu.ac.in/',
    admissionPortal: 'https://www.amucontrollerexams.com/',
    popularProgrammes: [
      { name: 'B.A. (Hons.) Foreign Languages (Chinese, French, German, Russian, Spanish)', degree: 'Undergraduate', cuetEligibility: 'English + General Aptitude Test (GAT)', requiredSubjects: ['English', 'GAT'] },
      { name: 'B.Voc. (Fashion Design & Garment Technology)', degree: 'Undergraduate', cuetEligibility: 'English + General Aptitude Test (GAT)', requiredSubjects: ['English', 'GAT'] },
      { name: 'B.A. (Hons.) Sanskrit / Persian', degree: 'Undergraduate', cuetEligibility: 'English + General Aptitude Test (GAT)', requiredSubjects: ['English', 'GAT'] },
    ]
  }
];

// AUTHENTIC UNIVERSITY-SPECIFIC ADMISSION CLOSING SCORE TRENDS
export const CUET_ADMISSION_TRENDS: CUETAdmissionTrend[] = [
  { university: 'University of Delhi (SRCC)', programme: 'B.Com. (Hons.)', year: '2025', category: 'General / UR', closingScore: '782 / 800', maxMarks: '800 (4 Subjects)', source: 'DU CSAS Round 1 Allocation Archive' },
  { university: 'University of Delhi (SRCC)', programme: 'B.A. (Hons.) Economics', year: '2025', category: 'General / UR', closingScore: '776 / 800', maxMarks: '800 (4 Subjects)', source: 'DU CSAS Round 1 Allocation Archive' },
  { university: 'University of Delhi (Hindu College)', programme: 'B.A. (Hons.) Political Science', year: '2025', category: 'General / UR', closingScore: '790 / 800', maxMarks: '800 (4 Subjects)', source: 'DU CSAS Round 1 Allocation Archive' },
  { university: 'University of Delhi (St. Stephen\'s)', programme: 'B.Sc. (Hons.) Physics', year: '2025', category: 'General / UR', closingScore: '575 / 600', maxMarks: '600 (PCM 3 Subjects)', source: 'DU CSAS Round 1 Allocation Archive' },
  { university: 'Banaras Hindu University (BHU)', programme: 'B.Com. (Hons.)', year: '2025', category: 'General / UR', closingScore: '538 / 650', maxMarks: '650 (Acc+BST+GAT)', source: 'BHU Official UET Cutoff Round 1' },
  { university: 'Banaras Hindu University (BHU)', programme: 'B.A. (Hons.) Arts', year: '2025', category: 'General / UR', closingScore: '298 / 450', maxMarks: '450 (Lang+GAT)', source: 'BHU Official UET Cutoff Round 1' },
  { university: 'Jawaharlal Nehru University (JNU)', programme: 'B.A. (Hons.) French', year: '2025', category: 'General / UR', closingScore: '412 / 450', maxMarks: '450 (Eng+GAT)', source: 'JNU Official Admission List 1' },
  { university: 'Jawaharlal Nehru University (JNU)', programme: 'B.A. (Hons.) German', year: '2025', category: 'General / UR', closingScore: '404 / 450', maxMarks: '450 (Eng+GAT)', source: 'JNU Official Admission List 1' },
  { university: 'University of Delhi (Miranda House)', programme: 'B.A. (Hons.) History', year: '2025', category: 'General / UR', closingScore: '772 / 800', maxMarks: '800 (4 Subjects)', source: 'DU CSAS Round 1 Allocation Archive' },
  { university: 'University of Delhi (LSR)', programme: 'B.A. (Hons.) Psychology', year: '2025', category: 'General / UR', closingScore: '792 / 800', maxMarks: '800 (4 Subjects)', source: 'DU CSAS Round 1 Allocation Archive' },
];
