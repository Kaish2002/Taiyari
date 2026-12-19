export interface TaxonomyStageNode {
  id: string;
  exam_id: string;
  name: string;
  code: string | null;
  display_order?: number;
}

export interface TaxonomySectionNode {
  id: string;
  exam_id: string;
  stage_id: string | null;
  name: string;
  slug: string;
  display_order?: number;
}

export interface TaxonomyTopicNode {
  id: string;
  section_id: string;
  parent_topic_id: string | null;
  name: string;
  slug: string;
  display_order?: number;
}

export interface ExamTaxonomyNodes {
  examId: string;
  stages: TaxonomyStageNode[];
  sections: TaxonomySectionNode[];
  topics: TaxonomyTopicNode[];
}

export interface QuestionTaxonomyInput {
  tier?: string | null;
  stage?: string | null;
  section?: string | null;
  subject?: string | null;
  topic?: string | null;
  subtopic?: string | null;
  question_text?: string | null;
  section_id?: string | null;
  exam_topic_id?: string | null;
}

export interface ResolvedQuestionTaxonomy {
  stageId: string | null;
  stageName: string | null;
  sectionId: string | null;
  sectionName: string | null;
  examTopicId: string | null;
  rootTopicId: string | null;
  subtopicId: string | null;
  topicName: string | null;
  matchedBy:
    | 'explicit_uuid'
    | 'subtopic'
    | 'topic'
    | 'section_miscellaneous'
    | 'exam_miscellaneous'
    | 'unmatched';
}

const GENERIC_PLACEHOLDERS = new Set([
  '',
  'general',
  'defaultsection',
  'generalsection',
  'allsections',
  'alltopics',
  'all',
  'default',
  'na',
  'none',
  'other',
  'others',
]);

function normalizeToken(value?: string | null): string {
  return (value || '')
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/\band\b/g, ' ')
    .replace(/[^a-z0-9]+/g, '');
}

function tokenizeWords(value?: string | null): string[] {
  return (value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && w !== 'and' && w !== 'the' && w !== 'for' && w !== 'with');
}

function isMeaningful(value?: string | null): boolean {
  const norm = normalizeToken(value);
  return norm.length > 0 && !GENERIC_PLACEHOLDERS.has(norm);
}

/**
 * Curated mappings from common JSON/CSV topic & subject labels onto canonical section/topic names.
 * Matching still dynamically searches live DB nodes so any exam's exact slugs/names work automatically.
 */
const TOPIC_SYNONYM_MAP: Array<{
  patterns: string[];
  preferredSections: string[];
  preferredTopicTokens: string[];
}> = [
  // Reasoning (Tier 1 & Tier 2)
  { patterns: ['codingdecoding', 'coding decoding', 'lettercoding'], preferredSections: ['generalintelligencereasoning', 'reasoninggeneralintelligence'], preferredTopicTokens: ['codingdecoding', 'codingdecodingmatrixpuzzles', 'verbalreasoning'] },
  { patterns: ['numberseries', 'letterseries', 'seriescompletion', 'alphanumericseries'], preferredSections: ['generalintelligencereasoning', 'reasoninggeneralintelligence'], preferredTopicTokens: ['seriesnumberalphabetalphanumeric', 'numberseriesmissingnumbersmathematicaloperations', 'verbalreasoning'] },
  { patterns: ['classification', 'numberclassification', 'wordclassification', 'oddmanout', 'oddoneout', 'analogy'], preferredSections: ['generalintelligencereasoning', 'reasoninggeneralintelligence'], preferredTopicTokens: ['analogiesclassification', 'semanticnumberpairoddoneout', 'verbalreasoning'] },
  { patterns: ['ranking', 'seatingarrangement', 'sittingarrangement', 'orderandranking'], preferredSections: ['generalintelligencereasoning', 'reasoninggeneralintelligence'], preferredTopicTokens: ['orderrankingseatingarrangement', 'bloodrelationsrankingseatingarrangement', 'verbalreasoning'] },
  { patterns: ['mathematicaloperation', 'signinterchange'], preferredSections: ['generalintelligencereasoning', 'reasoninggeneralintelligence'], preferredTopicTokens: ['mathematicaloperationssigninterchange', 'missingnumberpuzzlesmatrix'] },
  { patterns: ['cubedice', 'cubesdice', 'figurecompletion', 'embeddedfigure', 'mirrorimage', 'waterimage', 'paperfolding', 'figureclassification', 'countingfigure'], preferredSections: ['generalintelligencereasoning', 'reasoninggeneralintelligence'], preferredTopicTokens: ['cubesdice', 'patterncompletionembeddedfigures', 'mirrorwaterimages', 'figureseriesanalogyclassification', 'nonverbalreasoning'] },
  { patterns: ['statementandconclusion', 'statementconclusion', 'statementinference', 'inference', 'syllogism', 'decisionmaking', 'logicalreasoning', 'logicalsequence', 'datassufficiency', 'causeandeffect'], preferredSections: ['generalintelligencereasoning', 'reasoninggeneralintelligence'], preferredTopicTokens: ['statementsconclusionsassumptions', 'syllogisms', 'decisionmakingdatasufficiency', 'wordformationdictionaryorder', 'criticalanalyticalreasoning'] },
  { patterns: ['numberpattern', 'missingnumber', 'matrix'], preferredSections: ['generalintelligencereasoning', 'reasoninggeneralintelligence'], preferredTopicTokens: ['missingnumberpuzzlesmatrix', 'symbolsubstitutionmatrixwordcoding'] },
  { patterns: ['bloodrelation', 'directionsense', 'clock', 'calendar'], preferredSections: ['generalintelligencereasoning', 'reasoninggeneralintelligence'], preferredTopicTokens: ['bloodrelationsdirectionsense', 'clockscalendarsdirectionsense'] },

  // Quantitative Aptitude (Tier 1 & Tier 2)
  { patterns: ['simplification', 'bodmas', 'surdsindices', 'surdsandindices', 'numbersystem', 'hcf', 'lcm', 'divisibility'], preferredSections: ['quantitativeaptitude', 'mathematicalabilities'], preferredTopicTokens: ['surdsindicesfractions', 'bodmassquareroots', 'numbersystemssimplification', 'numbersystemsimplification'] },
  { patterns: ['ratioandproportion', 'ratioproportion', 'partnership'], preferredSections: ['quantitativeaptitude', 'mathematicalabilities'], preferredTopicTokens: ['ratioproportionpartnership', 'percentagesratioproportionsquarerootsaverages', 'arithmetic'] },
  { patterns: ['profitandloss', 'profitloss', 'discount'], preferredSections: ['quantitativeaptitude', 'mathematicalabilities'], preferredTopicTokens: ['profitlossdiscount', 'profitlossdiscountpartnershipbusiness', 'arithmetic'] },
  { patterns: ['percentage'], preferredSections: ['quantitativeaptitude', 'mathematicalabilities'], preferredTopicTokens: ['percentage', 'percentagesratioproportionsquarerootsaverages', 'arithmetic'] },
  { patterns: ['simpleinterest', 'compoundinterest', 'installment'], preferredSections: ['quantitativeaptitude', 'mathematicalabilities'], preferredTopicTokens: ['simplecompoundinterest', 'arithmetic'] },
  { patterns: ['timeandwork', 'pipesandcistern', 'timework'], preferredSections: ['quantitativeaptitude', 'mathematicalabilities'], preferredTopicTokens: ['timeworkwages', 'timeworkpipescisterns', 'pipescisterns', 'arithmetic'] },
  { patterns: ['speedtimedistance', 'timeanddistance', 'boatsandstreams', 'trains'], preferredSections: ['quantitativeaptitude', 'mathematicalabilities'], preferredTopicTokens: ['speedtimedistance', 'timedistancetrainsboatsstreams', 'boatsstreamsraces'] },
  { patterns: ['mixtureandalligation', 'mixturesalligations'], preferredSections: ['quantitativeaptitude', 'mathematicalabilities'], preferredTopicTokens: ['mixturesalligations', 'mixturealligation'] },
  { patterns: ['average', 'ages', 'problemonages'], preferredSections: ['quantitativeaptitude', 'mathematicalabilities'], preferredTopicTokens: ['averagesproblemages'] },
  { patterns: ['coordinategeometry', 'linearequation', 'quadraticequation', 'polynomial', 'algebra'], preferredSections: ['quantitativeaptitude', 'mathematicalabilities'], preferredTopicTokens: ['coordinategeometrygraphsoflinearequations', 'linearquadraticequations', 'basicalgebraicidentitiessurds', 'algebra'] },
  { patterns: ['trigonometry', 'heightsdistances', 'heightsanddistances'], preferredSections: ['quantitativeaptitude', 'mathematicalabilities'], preferredTopicTokens: ['trigonometricratiosstandardidentities', 'heightsdistances', 'trigonometry'] },
  { patterns: ['mensuration', 'prism', 'cylinder', 'cone', 'sphere', 'volume', 'surfacearea'], preferredSections: ['quantitativeaptitude', 'mathematicalabilities'], preferredTopicTokens: ['3dsolidfigures', '2dplanefigures', 'mensuration'] },
  { patterns: ['geometry', 'circle', 'triangle', 'quadrilateral', 'chord', 'tangent'], preferredSections: ['quantitativeaptitude', 'mathematicalabilities'], preferredTopicTokens: ['linesanglestriangles', 'circleschordstangents', 'geometry'] },
  { patterns: ['datainterpretation', 'bargraph', 'piechart', 'histogram', 'linegraph'], preferredSections: ['quantitativeaptitude', 'mathematicalabilities', 'statistics'], preferredTopicTokens: ['barchartshistograms', 'piecharts', 'tableslinegraphs', 'datainterpretation'] },
  { patterns: ['statistics', 'probability', 'permutation', 'combination', 'meanmedianmode'], preferredSections: ['quantitativeaptitude', 'mathematicalabilities', 'statistics'], preferredTopicTokens: ['meanmedianmodestandarddeviation', 'permutationscombinationsbasicprobability', 'statisticsprobability'] },

  // English Comprehension
  { patterns: ['synonym', 'antonym', 'vocabulary', 'homonym', 'confusingword'], preferredSections: ['englishcomprehension', 'englishlanguagecomprehension'], preferredTopicTokens: ['synonymsantonyms', 'homonymsconfusingwordsrootwords', 'vocabulary'] },
  { patterns: ['idiom', 'phrase', 'onewordsubstitution', 'spelling', 'phrasalverb'], preferredSections: ['englishcomprehension', 'englishlanguagecomprehension'], preferredTopicTokens: ['idiomsphrases', 'onewordsubstitutions', 'spellingcorrections', 'phrasalverbsfixedprepositions'] },
  { patterns: ['errordetection', 'spottingerror', 'spoterror', 'grammar'], preferredSections: ['englishcomprehension', 'englishlanguagecomprehension'], preferredTopicTokens: ['spottingerrors', 'grammarerror', 'grammarlanguageusage'] },
  { patterns: ['conditional', 'tense', 'subjectverb'], preferredSections: ['englishcomprehension', 'englishlanguagecomprehension'], preferredTopicTokens: ['tensesmodalsconditionalclauses', 'subjectverbagreement'] },
  { patterns: ['sentenceimprovement', 'fillintheblank', 'cloze', 'articles', 'preposition'], preferredSections: ['englishcomprehension', 'englishlanguagecomprehension'], preferredTopicTokens: ['sentenceimprovement', 'fillinblanks', 'prepositionsconjunctionsarticles', 'clozetest'] },
  { patterns: ['directindirect', 'narration', 'activepassive', 'voice'], preferredSections: ['englishcomprehension', 'englishlanguagecomprehension'], preferredTopicTokens: ['directindirectspeech', 'activepassivevoice', 'directindirectnarrationreportingverbs', 'activepassivecompleximperativeconversions'] },
  { patterns: ['parajumble', 'readingcomprehension', 'passage', 'sentencerearrangement'], preferredSections: ['englishcomprehension', 'englishlanguagecomprehension'], preferredTopicTokens: ['parajumblessentencerearrangement', 'readingcomprehensionpassages', 'clozetest', 'readingcomprehension'] },

  // Current Affairs / Sports BEFORE generic history so "Sports History" stays in Sports
  { patterns: ['currentaffairs', 'governmentscheme', 'defenceexercise', 'sportshistory', 'sports', 'awards', 'books', 'appointments', 'index'], preferredSections: ['generalawareness', 'generalstudies', 'gs'], preferredTopicTokens: ['booksawardssportsimportantdays', 'governmentschemesdefenceexercisesindices', 'nationalinternationalevents', 'currentaffairsstaticgk'] },
  { patterns: ['indiangeography', 'physicalgeography', 'worldgeography', 'geography', 'river', 'agriculture', 'crop', 'soil', 'nationalpark', 'environment', 'ecology', 'biodiversity'], preferredSections: ['generalawareness', 'generalstudies', 'gs', 'geography'], preferredTopicTokens: ['indiangeographyriversclimateagriculture', 'physicalgeography', 'worldgeographyresources', 'environmentecologybiodiversitybasics', 'geography'] },
  { patterns: ['indianhistory', 'ancienthistory', 'medievalhistory', 'modernhistory', 'artandculture', 'folk', 'festival', 'dance', 'temple', 'history'], preferredSections: ['generalawareness', 'generalstudies', 'gs'], preferredTopicTokens: ['indianartdancemusicheritage', 'modernindianhistorynationalmovement', 'indianhistoryculture'] },
  { patterns: ['indianpolity', 'polity', 'constitution', 'fundamentalrights', 'judiciary', 'panchayati'], preferredSections: ['generalawareness', 'generalstudies', 'gs'], preferredTopicTokens: ['constitutionalframeworkpreamble', 'indianpolitygovernance', 'indianpolityconstitution'] },
  { patterns: ['indianeconomy', 'economy', 'economics', 'microeconomics', 'macroeconomics', 'budget', 'rbi', 'gst', 'inflation', 'fiscal'], preferredSections: ['generalawareness', 'generalstudies', 'gs'], preferredTopicTokens: ['basiceconomicconceptsinflation', 'rbimonetarypolicyfiscaldeficitgsttaxation', 'indianeconomy'] },
  { patterns: ['generalscience', 'biology', 'humanbody', 'vitamin', 'disease', 'cell', 'chemistry', 'physics', 'science'], preferredSections: ['generalawareness', 'generalstudies', 'physics', 'chemistry', 'biology', 'botany', 'zoology'], preferredTopicTokens: ['generalscience', 'biology', 'chemistry', 'physics', 'humanorgansystemsvitaminsdiseasescellbiology'] },
  { patterns: ['computer', 'msword', 'msexcel', 'software', 'networking', 'internet', 'hardware'], preferredSections: ['computerknowledge', 'generalawareness'], preferredTopicTokens: ['computerawareness', 'msoffice', 'computerbasicshardware', 'internetnetworkingcybersecurity'] },
];

export function resolveStageIdFromText(
  stages: TaxonomyStageNode[],
  rawStage?: string | null
): string | null {
  if (!rawStage || stages.length === 0) return null;
  const normInput = normalizeToken(rawStage);
  if (!normInput) return null;

  for (const stg of stages) {
    if (stg.id === rawStage.trim()) return stg.id;
    const normCode = normalizeToken(stg.code);
    const normName = normalizeToken(stg.name);
    if (normCode === normInput || normName === normInput) return stg.id;
    // Handle "Tier 1" -> "Tier 1 Examination" & "TIER_1"
    if (normInput.length >= 4 && (normName.includes(normInput) || normInput.includes(normName) || normCode.includes(normInput))) {
      return stg.id;
    }
  }
  return null;
}

function scoreCandidateMatch(candidateName: string, candidateSlug: string, queryText: string): number {
  const normQuery = normalizeToken(queryText);
  if (!normQuery) return 0;

  const normName = normalizeToken(candidateName);
  const normSlug = normalizeToken(candidateSlug);

  if (normName === normQuery || normSlug === normQuery) return 100;
  if (normName.includes(normQuery) || normSlug.includes(normQuery)) {
    return 82 + Math.min(10, normQuery.length);
  }
  if (normQuery.includes(normName) && normName.length >= 5) {
    return 72 + Math.min(10, normName.length);
  }

  const queryWords = tokenizeWords(queryText);
  const candWords = new Set([...tokenizeWords(candidateName), ...tokenizeWords(candidateSlug)]);
  if (queryWords.length === 0 || candWords.size === 0) return 0;

  let overlap = 0;
  for (const w of queryWords) {
    if (candWords.has(w)) {
      overlap++;
    } else {
      for (const cw of candWords) {
        if ((cw.length >= 5 && w.startsWith(cw.slice(0, 5))) || (w.length >= 5 && cw.startsWith(w.slice(0, 5)))) {
          overlap += 0.7;
          break;
        }
      }
    }
  }

  if (overlap === 0) return 0;
  const ratio = overlap / Math.max(queryWords.length, 1);
  return Math.round(ratio * 65);
}

function findMiscellaneousTopicForSection(
  topics: TaxonomyTopicNode[],
  sectionId: string,
  preferRoot = true
): TaxonomyTopicNode | null {
  const sectionTopics = topics.filter((t) => t.section_id === sectionId);
  if (sectionTopics.length === 0) return null;

  const miscRoot = sectionTopics.find(
    (t) => t.parent_topic_id === null && (normalizeToken(t.name) === 'miscellaneous' || normalizeToken(t.slug) === 'miscellaneous')
  );
  if (preferRoot && miscRoot) return miscRoot;

  const anyMisc = sectionTopics.find(
    (t) => normalizeToken(t.name) === 'miscellaneous' || normalizeToken(t.slug) === 'miscellaneous'
  );
  return miscRoot || anyMisc || sectionTopics.find((t) => t.parent_topic_id === null) || sectionTopics[0];
}

export function resolveQuestionTaxonomyFromNodes(
  input: QuestionTaxonomyInput,
  nodes: ExamTaxonomyNodes,
  paperTier?: string | null
): ResolvedQuestionTaxonomy {
  const { stages, sections, topics } = nodes;
  const stageById = new Map(stages.map((s) => [s.id, s]));
  const sectionById = new Map(sections.map((s) => [s.id, s]));
  const topicById = new Map(topics.map((t) => [t.id, t]));

  // 1. Resolve stage filter preference (question tier/stage > paperTier)
  const resolvedStageId =
    resolveStageIdFromText(stages, input.stage) ||
    resolveStageIdFromText(stages, input.tier) ||
    resolveStageIdFromText(stages, paperTier) ||
    null;

  // 2. Explicit UUIDs supplied and valid within this exam
  const explicitSection = input.section_id ? sectionById.get(input.section_id) : undefined;
  const explicitTopic = input.exam_topic_id ? topicById.get(input.exam_topic_id) : undefined;
  if (explicitSection || explicitTopic) {
    const finalSection =
      explicitSection || (explicitTopic ? sectionById.get(explicitTopic.section_id) : undefined) || null;
    const finalTopic =
      explicitTopic || (finalSection ? findMiscellaneousTopicForSection(topics, finalSection.id, true) : null);
    const parentTopic =
      finalTopic?.parent_topic_id ? topicById.get(finalTopic.parent_topic_id) || null : finalTopic || null;
    const stage = finalSection?.stage_id ? stageById.get(finalSection.stage_id) || null : null;

    return {
      stageId: stage?.id || resolvedStageId,
      stageName: stage?.name || null,
      sectionId: finalSection?.id || null,
      sectionName: finalSection?.name || null,
      examTopicId: finalTopic?.id || null,
      rootTopicId: parentTopic?.id || null,
      subtopicId: finalTopic?.parent_topic_id ? finalTopic.id : null,
      topicName: finalTopic?.name || null,
      matchedBy: 'explicit_uuid',
    };
  }

  // Order sections: if a stage is known, prioritize its sections first
  const candidateSections = resolvedStageId
    ? [
        ...sections.filter((s) => s.stage_id === resolvedStageId),
        ...sections.filter((s) => s.stage_id !== resolvedStageId),
      ]
    : sections;

  // 3. Match section directly from section / subject strings
  let matchedSection: TaxonomySectionNode | null = null;
  let bestSecScore = 0;

  const sectionHints = [input.section, input.subject].filter(isMeaningful) as string[];
  for (const hint of sectionHints) {
    for (const sec of candidateSections) {
      let score = scoreCandidateMatch(sec.name, sec.slug, hint);
      if (resolvedStageId && sec.stage_id === resolvedStageId && score > 0) {
        score += 15;
      }
        if (score > bestSecScore) {
          bestSecScore = score;
          matchedSection = sec;
        }
      }
    }
    if (bestSecScore < 55) {
      matchedSection = null;
    }

  // Gather candidate synonym rules: exact/word pattern matches first, avoiding accidental short substrings
  const combinedWords = new Set(tokenizeWords([input.subtopic, input.topic, input.subject, input.section].filter(isMeaningful).join(' ')));
  const combinedNormHint = normalizeToken([input.subtopic, input.topic, input.subject, input.section].filter(isMeaningful).join(' '));
  const matchedAliasRules = combinedNormHint
    ? TOPIC_SYNONYM_MAP.filter((rule) =>
        rule.patterns.some((p) => {
          const np = normalizeToken(p);
          return np === combinedNormHint || combinedWords.has(np) || (np.length >= 6 && combinedNormHint.includes(np));
        })
      )
    : [];

  // Infer section via synonym rules if not yet matched
  if (!matchedSection && matchedAliasRules.length > 0) {
    for (const rule of matchedAliasRules) {
      for (const secPref of rule.preferredSections) {
        const hit = candidateSections.find(
          (sec) => normalizeToken(sec.name).includes(secPref) || secPref.includes(normalizeToken(sec.name))
        );
        if (hit) {
          matchedSection = hit;
          break;
        }
      }
      if (matchedSection) break;
    }
  }

  // 4. Match L4 Subtopic or L3 Topic
  const sectionScopeIds = matchedSection
    ? new Set([matchedSection.id])
    : new Set(
        (resolvedStageId ? sections.filter((s) => s.stage_id === resolvedStageId) : sections).map((s) => s.id)
      );

  const scopedTopics = topics.filter((t) => sectionScopeIds.has(t.section_id));
  const topicSearchPool = scopedTopics.length > 0 ? scopedTopics : topics;

  const pickBestTopic = (queries: string[], preferredParentId?: string | null): { node: TaxonomyTopicNode; score: number } | null => {
    let bestNode: TaxonomyTopicNode | null = null;
    let bestScore = 0;

    for (const query of queries) {
      if (!isMeaningful(query)) continue;
      for (const t of topicSearchPool) {
        if (normalizeToken(t.name) === 'miscellaneous' && normalizeToken(query) !== 'miscellaneous') continue;
        let score = scoreCandidateMatch(t.name, t.slug, query);
        // Prefer L4 subtopics slightly on exact/strong matches since they map more specifically
        if (score >= 70 && t.parent_topic_id !== null) score += 6;
        if (preferredParentId && (t.id === preferredParentId || t.parent_topic_id === preferredParentId)) {
          score += 12;
        }
        const sec = sectionById.get(t.section_id);
        if (resolvedStageId && sec?.stage_id === resolvedStageId && score > 0) score += 10;
        if (matchedSection && t.section_id === matchedSection.id && score > 0) score += 8;

        if (score > bestScore) {
          bestScore = score;
          bestNode = t;
        }
      }
    }

    // Check curated alias tokens too
    if (bestScore < 65 && matchedAliasRules.length > 0) {
      for (const rule of matchedAliasRules) {
        for (const prefToken of rule.preferredTopicTokens) {
          for (const t of topicSearchPool) {
            if (normalizeToken(t.name) === 'miscellaneous') continue;
            const normT = normalizeToken(t.name);
            const normS = normalizeToken(t.slug);
            let score = 0;
            if (normT === prefToken || normS === prefToken) score = 92;
            else if (normT.includes(prefToken) || prefToken.includes(normT) || normS.includes(prefToken)) score = 78;
            if (score > 0) {
              if (t.parent_topic_id !== null) score += 5;
              const sec = sectionById.get(t.section_id);
              if (resolvedStageId && sec?.stage_id === resolvedStageId) score += 10;
              if (matchedSection && t.section_id === matchedSection.id) score += 8;
              if (score > bestScore) {
                bestScore = score;
                bestNode = t;
              }
            }
          }
        }
      }
    }

    return bestNode && bestScore >= 52 ? { node: bestNode, score: bestScore } : null;
  };

  let chosenTopic: TaxonomyTopicNode | null = null;
  let matchedBy: ResolvedQuestionTaxonomy['matchedBy'] = 'unmatched';

  if (isMeaningful(input.subtopic)) {
    const rootHint = isMeaningful(input.topic) ? pickBestTopic([input.topic!]) : null;
    const subHit = pickBestTopic([input.subtopic!], rootHint?.node.parent_topic_id || rootHint?.node.id);
    if (subHit) {
      chosenTopic = subHit.node;
      matchedBy = chosenTopic.parent_topic_id ? 'subtopic' : 'topic';
    }
  }

  if (!chosenTopic && isMeaningful(input.topic)) {
    const topHit = pickBestTopic([input.topic!]);
    if (topHit) {
      chosenTopic = topHit.node;
      matchedBy = chosenTopic.parent_topic_id ? 'subtopic' : 'topic';
    }
  }

  // If topic wasn't matched directly but section was, or question_text suggests one section
  if (!matchedSection && chosenTopic) {
    matchedSection = sectionById.get(chosenTopic.section_id) || null;
  }

  if (!matchedSection && candidateSections.length > 0) {
    // Fallback to a Miscellaneous section/topic inside the resolved stage (or first exam section)
    const miscSec =
      candidateSections.find((s) => normalizeToken(s.name).includes('miscellaneous')) ||
      candidateSections[0];
    matchedSection = miscSec || null;
  }

  if (!chosenTopic && matchedSection) {
    chosenTopic = findMiscellaneousTopicForSection(topics, matchedSection.id, true);
    matchedBy = normalizeToken(input.section) || normalizeToken(input.subject)
      ? 'section_miscellaneous'
      : 'exam_miscellaneous';
  }

  const finalSection = matchedSection || (chosenTopic ? sectionById.get(chosenTopic.section_id) || null : null);
  const finalStage =
    (finalSection?.stage_id ? stageById.get(finalSection.stage_id) : null) ||
    (resolvedStageId ? stageById.get(resolvedStageId) : null) ||
    null;
  const parentTopic = chosenTopic?.parent_topic_id ? topicById.get(chosenTopic.parent_topic_id) || null : chosenTopic;

  return {
    stageId: finalStage?.id || resolvedStageId,
    stageName: finalStage?.name || null,
    sectionId: finalSection?.id || null,
    sectionName: finalSection?.name || null,
    examTopicId: chosenTopic?.id || null,
    rootTopicId: parentTopic?.id || null,
    subtopicId: chosenTopic?.parent_topic_id ? chosenTopic.id : null,
    topicName: chosenTopic?.name || null,
    matchedBy: chosenTopic ? matchedBy : 'unmatched',
  };
}

export async function loadExamTaxonomyNodes(
  supabase: any,
  examId: string
): Promise<ExamTaxonomyNodes> {
  if (!examId) {
    return { examId: '', stages: [], sections: [], topics: [] };
  }

  const [stagesRes, sectionsRes] = await Promise.all([
    supabase
      .from('exam_stages')
      .select('id, exam_id, name, code, display_order')
      .eq('exam_id', examId)
      .eq('is_active', true)
      .order('display_order', { ascending: true }),
    supabase
      .from('exam_sections')
      .select('id, exam_id, stage_id, name, slug, display_order')
      .eq('exam_id', examId)
      .eq('is_active', true)
      .order('display_order', { ascending: true }),
  ]);

  const sections: TaxonomySectionNode[] = sectionsRes.data || [];
  const sectionIds = sections.map((s) => s.id);
  let topics: TaxonomyTopicNode[] = [];

  if (sectionIds.length > 0) {
    const { data: topicsData } = await supabase
      .from('exam_topics')
      .select('id, section_id, parent_topic_id, name, slug, display_order')
      .in('section_id', sectionIds)
      .eq('is_active', true)
      .order('display_order', { ascending: true });
    topics = topicsData || [];
  }

  return {
    examId,
    stages: stagesRes.data || [],
    sections,
    topics,
  };
}
