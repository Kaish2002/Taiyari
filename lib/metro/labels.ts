/* Short names for the metro map. A bar marks where a name may break into a second line. */

/** By exam_sections.slug. */
const LINES: Record<string, string> = {
  'quantitative-aptitude': 'Maths',
  'mathematical-abilities': 'Maths',
  'general-intelligence-reasoning': 'Reasoning',
  'reasoning-general-intelligence': 'Reasoning',
  'english-comprehension': 'English',
  'english-language-comprehension': 'English',
  'general-awareness': 'Awareness',
  'computer-knowledge': 'Computer',
  'general-studies-paper-1': 'Gen. Studies',
  'csat-paper-2': 'CSAT',
  'general-studies-1': 'GS 1',
  'general-studies-2': 'GS 2',
  'general-studies-3': 'GS 3',
  'general-studies-4': 'GS 4',
};

/** By exam_topics.name. Names that are short enough already are left out. */
const STOPS: Record<string, string> = {
  // NEET
  'Properties of Solids and Liquids': 'Solids and|Liquids',
  Thermodynamics: 'Thermo-|dynamics',
  'Kinetic Theory of Gases': 'Kinetic|Theory',
  Electrostatics: 'Electro-|statics',
  'Magnetic Effects of Current and Magnetism': 'Magnetism',
  'Electromagnetic Induction and Alternating Currents': 'Induction|and AC',
  'Electromagnetic Waves': 'EM Waves',
  'Dual Nature of Matter and Radiation': 'Dual|Nature',
  'Experimental Skills': 'Experiments',
  'Principles Related to Practical Chemistry': 'Practical|Chemistry',
  'Diversity in Living World': 'Living|World',
  'Structural Organisation in Animals and Plants': 'Structure',
  'Cell Structure and Function': 'Cells',
  Reproduction: 'Repro-|duction',
  'Biology and Human Welfare': 'Human|Welfare',
  'Biotechnology and Its Applications': 'Biotech-|nology',
  'Ecology and Environment': 'Ecology',
  // SSC
  'Number System & Simplification': 'Number|System',
  Trigonometry: 'Trigono-|metry',
  'Data Interpretation': 'Data',
  'Statistics & Probability': 'Statistics',
  'Statistics and Probability': 'Statistics',
  'Verbal Reasoning': 'Verbal',
  'Non-Verbal Reasoning': 'Non-Verbal',
  'Critical & Analytical Reasoning': 'Analytical',
  'Clocks, Calendars & Direction Sense': 'Clocks and|Directions',
  'Coding, Matrix & Letter-Number Puzzles': 'Coding and|Puzzles',
  'Grammar & Language Usage': 'Grammar',
  'Reading Comprehension': 'Reading',
  'Voice, Narration & Sentence Connectors': 'Voice and|Narration',
  'Indian History & Culture': 'History',
  'Indian Polity & Governance': 'Polity',
  'Indian Economy': 'Economy',
  'General Science': 'Science',
  'Current Affairs & Static GK': 'Current|Affairs',
  'Computer Awareness': 'Computer',
  'Fundamental Arithmetical Operations': 'Arithmetic',
  'Verbal & Semantic Reasoning': 'Verbal',
  'Symbolic, Number Operations & Coding': 'Symbols and|Coding',
  'Figural & Spatial Non-Verbal Reasoning': 'Figures',
  'Critical Thinking & Syllogisms': 'Critical|Thinking',
  'Emotional, Social Intelligence & Problem Solving': 'Social|Intelligence',
  'Grammar & Error Detection': 'Grammar',
  'Vocabulary & Idiomatic Usage': 'Vocabulary',
  'Active-Passive Voice & Narration': 'Voice and|Narration',
  'Para Jumbles & Cloze Passage': 'Para|Jumbles',
  'Reading Comprehension (Editorial & Literary)': 'Reading',
  'History & Culture of India': 'History',
  'Indian Polity & Constitution': 'Polity',
  'Geography & Environment': 'Geography',
  'Indian Economy, Budget & Schemes': 'Economy',
  'General Science & Technology': 'Science',
  'Computer Basics & Hardware': 'Basics',
  'Software & Operating Systems': 'Software',
  'Internet, Networking & Cyber Security': 'Internet',
  'MS Office (Word, Excel, PowerPoint)': 'MS Office',
  'Databases, Cloud & Computer Abbreviations': 'Databases',
  'Collection, Classification and Presentation of Data': 'Data',
  'Measures of Central Tendency & Dispersion': 'Central|Tendency',
  'Correlation and Regression': 'Correlation',
  'Probability Theory & Random Variables': 'Probability',
  'Sampling Theory & Hypothesis Testing': 'Sampling',
  'Analysis of Variance (ANOVA)': 'ANOVA',
  'Time Series Analysis': 'Time|Series',
  // UPSC Prelims
  'History of India & Indian National Movement': 'Indian|History',
  'Indian Heritage, Art & Culture': 'Art and|Culture',
  'Indian & World Geography': 'Geography',
  'Economic & Social Development': 'Economy',
  'Environment, Ecology & Climate Change': 'Environment',
  'General Science & Emerging Technologies': 'Science',
  'International Relations & Global Institutions': 'World|Affairs',
  'Government Schemes, Reports & Indices': 'Schemes and|Reports',
  'Current Events of National & International Importance': 'Current|Events',
  'Quantitative Aptitude & Numerical Ability': 'Maths',
  'Logical Reasoning & Analytical Ability': 'Reasoning',
  'Decision Making & Interpersonal Skills': 'Decision|Making',
  'Data Interpretation & Data Sufficiency': 'Data',
  // UPSC Mains
  'Philosophical & Abstract Essays': 'Philosophy',
  'Polity, Governance & Social Justice Essays': 'Polity and|Society',
  'Economy, Development & Agriculture Essays': 'Economy',
  'Science, Tech, Environment & Geopolitics Essays': 'Science and|World',
  'Essay Writing Craft & Frameworks': 'Writing|Craft',
  'Indian Heritage & Culture': 'Heritage',
  'Modern Indian History (1757–1947)': 'Modern|History',
  'Post-Independence & World History': 'World|History',
  'Geography of India & the World': 'Geography',
  'Indian Constitution': 'Constitution',
  'Federalism, Parliament & Executive': 'Parliament',
  'Judiciary, Elections & Statutory Bodies': 'Judiciary',
  'Governance & Social Justice': 'Governance',
  'Indian Economy & Inclusive Growth': 'Economy',
  'Agriculture & Food Management': 'Agriculture',
  'Science & Technology': 'Science',
  'Environment & Disaster Management': 'Environment',
  'Ethics & Human Interface': 'Ethics',
  'Attitude, Aptitude & Emotional Intelligence': 'Attitude',
  'Moral Thinkers & Philosophers': 'Moral|Thinkers',
  'Public Service Values & Ethics in Administration': 'Public|Service',
  'Probity in Governance': 'Probity',
  'Case Studies on Ethical Issues': 'Case|Studies',
};

const MAX_LINE = 14;
const cut = (text: string) => (text.length > MAX_LINE ? `${text.slice(0, MAX_LINE - 1).trim()}…` : text);

/** Two lines of about the same length, or one when the name is short or a single word. */
function balance(text: string): string[] {
  const words = text.split(' ');
  if (text.length <= 11 || words.length === 1) return [text];
  const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  return splits.reduce((best, split) => (Math.max(...split.map((s) => s.length)) < Math.max(...best.map((s) => s.length)) ? split : best));
}

/** A name without its bracket, and without what follows the first comma or "&" when it is long. */
function shorten(name: string): string {
  const plain = name.replace(/\s*\([^)]*\)/g, '').trim();
  return plain.length <= 24 ? plain : plain.split(/,| & | and /)[0].trim();
}

export const lineName = (section: { name: string; slug: string }): string => LINES[section.slug] ?? shorten(section.name);

/** The name at a stop of the drawn map, in one or two lines. */
export const stopLabel = (name: string): string[] => (STOPS[name]?.split('|') ?? balance(shorten(name))).map(cut);

/** The name in a heading: the full one unless it is long. */
export const stopTitle = (name: string): string => (name.length <= 24 ? name : (STOPS[name] ?? shorten(name)).replace('-|', '').replace('|', ' '));
