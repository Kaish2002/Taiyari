/**
 * TaiyariBook: branded PYQ templates.
 *   hall   = two-column question paper, answers held back for a key at the end
 *   solved = one column with answers marked and a solution line, then a diagnosis
 * QR codes appear once per PDF, on the closing panel of the last page.
 * Pages are filled in the browser by measuring, so a question never splits.
 */
import * as fs from 'fs';
import * as path from 'path';
import katex from 'katex';
import 'katex/contrib/mhchem';
import QRCode from 'qrcode';
import type { PdfExamMeta, PdfQuestionItem } from '../types.ts';
import { BRAND, EXAM_BRANDS, trackedUrl, type ExamKey } from './brand.ts';

export type BrandedDesign = 'hall' | 'solved';
export interface BrandedQuestion extends Omit<PdfQuestionItem, 'options'> {
  /** textHi is printed only where it differs from text. */
  options: (PdfQuestionItem['options'][number] & { textHi?: string })[];
  sectionNameHi?: string;
  questionTextHi?: string;
  explanationHi?: string;
  /** Part of the Hindi was missing in the source and is our translation; prints a small note. */
  hindiByUs?: boolean;
  /** Syllabus unit. If set, the diagnosis is grouped by unit instead of sectionName. */
  unit?: string;
  /** First row is the header. */
  table?: string[][];
  /** Left-aligned cells, for "Match List I with List II". */
  tableLeft?: boolean;
  /** Printed height of option images; 7.5 mm (5.4 mm in two columns) if omitted. */
  optionImageHeightMm?: number;
  /** Printed height of imageUrl; 18 mm if omitted. */
  imageHeightMm?: number;
  /** Shared text printed above this question, for a group of questions. */
  passageTitle?: string;
  passage?: string;
  /** Overrides the automatic option grid, e.g. 2 for wide option images. */
  optionColumns?: 1 | 2 | 4;
  /** Same, for the narrow columns of the question paper (`hall`). Also lifts the 24 mm cap on option images there. */
  hallColumns?: 1 | 2 | 4;
  /** Figure redrawn for the narrow columns of `hall`, if the wide one would print too small. */
  hallImageUrl?: string;
  hallImageHeightMm?: number;
  /** Sentence printed under the answer key, e.g. when the official answer is doubtful. */
  keyNote?: string;
}
export interface BrandedPaper {
  exam: ExamKey;
  meta: PdfExamMeta;
  sectionLabel: string;
  /** false leaves the answer key out of the question paper (`hall`). */
  answerKey?: boolean;
  /** Questions to attempt, when the paper asks more than it counts (NEET 2021-24: 180 of 200, shared equally by subject). */
  attempt?: number;
  /** Extra sentence under the diagnosis heading, e.g. where the answers come from. */
  note?: string;
  questions: BrandedQuestion[];
}

const root = process.cwd();
const dataUri = (file: string, mime: string) =>
  `data:${mime};base64,${fs.readFileSync(path.join(root, file)).toString('base64')}`;

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FRAC = /\\frac\{([^{}]*)\}\{([^{}]*)\}/g;
const SQRT = /\\sqrt\{([^{}]*)\}/g;
const MATH = /\$([^$]+)\$/g;
/**
 * Escaped text, with **bold**, [i]italic[/i], [u]underline[/u], \frac{a}{b}, \sqrt{x} (nestable), line breaks,
 * and $...$ for LaTeX (KaTeX, with \ce{} for chemistry).
 */
function rich(s: string): string {
  const math: string[] = [];
  let out = esc(s.replace(MATH, (_, tex) => `\u0001${math.push(katex.renderToString(tex, { output: 'html', strict: false })) - 1}\u0002`));
  for (let prev = ''; prev !== out; ) {
    prev = out;
    out = out
      .replace(FRAC, '<span class="fr"><span>$1</span><span>$2</span></span>')
      .replace(
        SQRT,
        '<span class="rt"><svg viewBox="0 0 10 20" preserveAspectRatio="none"><path d="M.5 12.500 3 11l3 8L9.800.6"/></svg><span>$1</span></span>'
      );
  }
  return out
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\[u\](.+?)\[\/u\]/g, '<u>$1</u>')
    .replace(/\[i\](.+?)\[\/i\]/g, '<em>$1</em>')
    .replace(/\n/g, '<br>')
    .replace(/\u0001(\d+)\u0002([.,;:)]*)/g, (_, i, end) => (end ? `<span class=\"nw\">${math[+i]}${end}</span>` : math[+i]));
}
/** Approximate printed length, ignoring markup. */
const printedLength = (s: string) => s.replace(MATH, (_, tex) => tex.replace(/\\(ce|text|mathrm|vec|d?frac|left|right)\b|[{}^_\\,;!]/g, '')).replace(FRAC, '$1').replace(SQRT, '√$1').replace(/\\frac|[{}]|\p{M}/gu, '').length;

const qrSvg = (url: string, dark: string) =>
  QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark, light: '#ffffff' } });

const WA_ICON =
  '<svg class="wa" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15l-1.4 5 5.2-1.4A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3-.4-4.300-1.200l-.3-.2-3 .8.8-3-.2-.3A8.200 8.200 0 1 1 12 20.200zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.700 6.700 0 0 1-3.300-2.900c-.3-.4.2-.4.7-1.300.1-.2 0-.3 0-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3A2.900 2.900 0 0 0 6.800 10c0 1.300.9 2.500 1 2.700s1.800 2.800 4.400 3.900c1.600.7 2.300.8 3.100.6.500-.1 1.500-.6 1.700-1.200s.2-1.100.1-1.200-.300-.200-.600-.700z"/></svg>';

function questionHtml(q: BrandedQuestion, design: BrandedDesign, newSection: boolean): string {
  const pictures = q.options.some((o) => o.imageUrl);
  const wide = design === 'solved';
  // Two languages share a line ("Yes / हाँ") when short, otherwise Hindi goes underneath.
  const both = (o: BrandedQuestion['options'][number]) => `${o.text} / ${o.textHi}`;
  const oneLine = q.options.every((o) => !o.textHi || printedLength(both(o)) <= (wide ? 58 : 38));
  const longest = Math.max(
    ...q.options.map((o) => (o.textHi && oneLine ? printedLength(both(o)) : Math.max(printedLength(o.text), printedLength(o.textHi ?? ''))))
  );
  const fixed = wide || !q.unit ? q.optionColumns : (q.hallColumns ?? (pictures ? 2 : undefined));
  const cols = fixed ? fixed : pictures ? 4 : longest <= (wide ? 20 : 5) ? 4 : longest <= (wide ? 58 : 17) ? 2 : 1;
  const accepted = q.correctOption.split(',');
  const fig = (!wide && q.hallImageUrl) || q.imageUrl;
  const figMm = !wide && q.hallImageUrl ? q.hallImageHeightMm : q.imageHeightMm;
  // Items set side by side ("A. x   B. y") must not break between the letter and its text.
  const stem = q.questionText.includes('\u2003\u2003')
    ? q.questionText.split('\n').map((l) => l.split('\u2003\u2003').map((p, _, a) => (a.length > 1 ? `<span class="nw it">${rich(p)}</span>` : rich(p))).join(' ')).join('<br>')
    : rich(q.questionText);
  const optionMm = q.optionImageHeightMm && !wide && q.unit && cols === 2 && !q.hallColumns ? Math.min(q.optionImageHeightMm, 24) : q.optionImageHeightMm;
  const imgStyle = q.optionImageHeightMm ? ` style="height:${optionMm}mm"` : '';
  const options = q.options
    .map((o) => {
      const ok = wide && accepted.includes(o.key);
      return `<div class="opt${ok ? ' ok' : ''}"><span class="key">${esc(o.key)}</span><span class="val">${
        o.imageUrl ? `<img src="${o.imageUrl}" alt="Option ${esc(o.key)}"${imgStyle}>` : o.textHi ? (oneLine ? rich(both(o)) : `${rich(o.text)}<br>${rich(o.textHi)}`) : rich(o.text)
      }</span></div>`;
    })
    .join('');
  const table = q.table
    ? `<table${q.tableLeft ? ' class="left"' : ''}>${q.table
        .map((r, i) => `<tr>${r.map((c) => (i ? `<td>${rich(c)}</td>` : `<th>${rich(c)}</th>`)).join('')}</tr>`)
        .join('')}</table>`
    : '';
  const lead =
    (newSection ? `<h2 class="sec">${esc(q.sectionName!)}${q.sectionNameHi ? ` / ${esc(q.sectionNameHi)}` : ''}</h2>` : '') +
    (q.passage ? `<div class="pas"><h3>${esc(q.passageTitle || 'Passage')}</h3>${rich(q.passage)}</div>` : '');
  return `<div class="item">${lead}<article class="q">
    <div class="num${q.questionNumber > 99 ? ' long' : ''}">${q.questionNumber}</div>
    <div class="body">
      ${wide && q.topic ? `<div class="topic">${esc(q.topic)}</div>` : ''}
      <div class="stem">${stem}</div>${
        q.questionTextHi ? `<div class="stem hi" lang="hi">${rich(q.questionTextHi)}</div>` : ''
      }
      ${fig ? `<img class="fig" style="max-height:${figMm ?? 18}mm" src="${fig}" alt="Figure for question ${q.questionNumber}">` : ''}${table}
      <div class="opts c${cols}">${options}</div>
      ${wide ? `<div class="sol"><b>${q.correctOption === 'Drop' ? 'Dropped by NTA.' : `Answer ${esc(accepted.join(' or '))}.`}</b> ${rich(q.explanation)}${q.explanationHi ? `<div lang="hi">${rich(q.explanationHi)}</div>` : ''}</div>` : ''}
      ${q.hindiByUs ? '<div class="tr">* हिन्दी अनुवाद (पूरा या आंशिक): TaiyariBook</div>' : ''}
    </div>
  </article></div>`;
}

const LEVELS = ['easy', 'medium', 'hard'] as const;
const LEVEL_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const levelOf = (q: BrandedQuestion) => q.difficulty ?? 'medium';
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const listOf = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const chip = (q: BrandedQuestion) => `<i class="chip ${levelOf(q)}">${q.questionNumber}</i>`;
const legend = `<div class="legend">${LEVELS.map((l) => `<span><i class="chip ${l}"></i>${LEVEL_LABEL[l]}</span>`).join('')}</div>`;

function groupBy<K>(qs: BrandedQuestion[], key: (q: BrandedQuestion) => K): [K, BrandedQuestion[]][] {
  const m = new Map<K, BrandedQuestion[]>();
  for (const q of qs) m.set(key(q), [...(m.get(key(q)) ?? []), q]);
  return [...m];
}
const bySection = (qs: BrandedQuestion[]) => {
  const groups = groupBy(qs, (q) => q.unit ?? q.sectionName ?? 'All questions');
  return qs.some((q) => q.unit) ? groups.sort((a, b) => b[1].length - a[1].length) : groups;
};
/** Adds Hindi after the English when the paper has Hindi questions. */
const withHindi = (qs: BrandedQuestion[]) => (en: string, hi: string) => (qs.some((q) => q.questionTextHi) ? `${en} <span lang="hi">${hi}</span>` : en);
const shortSection = (s: string) => s.replace(/^Part \w+:\s*/, '');

/** Diagnosis, page 1: difficulty by section and what it means. All figures come from the questions. */
function diagnosisHtml({ meta, questions, note, attempt }: BrandedPaper, practiceLink: string, name = '', wholeTopics = false): string {
  const sections = bySection(questions);
  const t = withHindi(questions);
  const group = questions.some((q) => q.unit) ? 'unit' : 'subject';
  const at = (qs: BrandedQuestion[], l: (typeof LEVELS)[number]) => qs.filter((q) => levelOf(q) === l);
  const longest = Math.max(...sections.map(([, qs]) => qs.length));
  const marks = (n: number) => +(n * meta.marksPerQuestion).toFixed(2);
  const rank = (l: 'easy' | 'hard') => {
    const top = Math.max(...sections.map(([, qs]) => at(qs, l).length));
    const names = sections.filter(([, qs]) => at(qs, l).length === top).map(([s]) => esc(shortSection(s)));
    return { top, names: listOf(names), tied: names.length, each: names.length > 1 ? ' each' : '' };
  };
  const [easiest, hardest] = [rank('easy'), rank('hard')];
  // Botany and Zoology share chapters, so a whole-paper list counts them together as Biology.
  const subjectOf = (s: string) => (wholeTopics && /^(Botany|Zoology)$/.test(s) ? 'Biology' : s);
  const topics = groupBy(questions, (q) => `${q.topic ?? ''}|${q.unit ?? subjectOf(q.sectionName ?? '')}`)
    .filter(([k]) => !k.startsWith('|'))
    .sort((a, b) => b[1].length - a[1].length);
  // With units, end the list at a tie boundary (8 topics at most) instead of cutting a tie arbitrarily.
  // A list of one or two topics says little, so a longer tie group is allowed before falling back to those.
  const cut = [8, 7, 6, 5, 4, 3, 9, 10, 2, 1].find((n) => topics.length >= n && topics[n - 1][1].length > (topics[n]?.[1].length ?? 0));
  const biggest = topics.slice(0, (group === 'unit' || wholeTopics) && cut ? cut : 6);
  // Many units or a long topic list need tighter spacing to stay on one page.
  const crowded = biggest.length >= 7;
  const density = sections.length > 8 || (sections.length === 8 && biggest.length >= 8) ? ' dense' : sections.length === 8 || crowded || questions.length >= 200 ? ' snug' : '';
  const tiles = LEVELS.map((l) => {
    const n = at(questions, l).length;
    return `<div><b>${n}</b><span><i class="chip ${l}"></i>${LEVEL_LABEL[l]}</span><small>${marks(n)} marks</small></div>`;
  }).join('');
  const bars = sections
    .map(
      ([s, qs]) =>
        `<div class="bar"><span>${esc(shortSection(s))}</span><div style="width:${(100 * qs.length) / longest}%">${LEVELS.filter((l) => at(qs, l).length)
          .map((l) => `<i class="${l}" style="flex:${at(qs, l).length}">${at(qs, l).length}</i>`)
          .join('')}</div></div>`
    )
    .join('');
  const lists = (['easy', 'hard'] as const)
    .map(
      (l) => `<div><h3>${l === 'easy' ? t('Easy: do not lose these', '/ आसान प्रश्न') : t('Hard: revise these solutions', '/ कठिन प्रश्न')}</h3>${sections
        .map(([s, qs]) => `<p><b>${esc(shortSection(s))}</b><span>${at(qs, l).map(chip).join('') || 'None'}</span></p>`)
        .join('')}</div>`
    )
    .join('');
  return `<div class="tail own diag${group === 'unit' ? ' units' : ''}${density}"><h2 class="big">${name ? `${esc(name)} diagnosis` : t('Paper diagnosis', '/ पेपर विश्लेषण')}</h2>
    <p class="lede">Where the ${questions.length} questions came from, and how hard they were. Difficulty is TaiyariBook’s own estimate, not data from the exam body.${note ? ` ${esc(note)}` : ''}</p>
    <div class="stats"><div><b>${questions.length}</b><span>Questions</span><small>${attempt ? `attempt ${attempt}, ${marks(attempt)} marks` : `${marks(questions.length)} marks`}</small></div>${tiles}</div>
    <h3>${t(`Difficulty by ${group}`, '/ विषयवार कठिनाई')} <small>(number of questions)</small></h3>${legend}<div class="bars">${bars}</div>
    <div class="two">${lists}</div>
    <div class="two"><div><h3>${t('Most asked topics', '/ सबसे ज़्यादा पूछे गए')}</h3><table class="top"><tr><th>Topic</th><th>${group === 'unit' ? 'Unit' : 'Subject'}</th><th>Questions</th></tr>${biggest
      .map(([k, qs]) => `<tr><td>${esc(k.split('|')[0])}</td><td>${esc(shortSection(k.split('|')[1]))}</td><td>${qs.length}</td></tr>`)
      .join('')}</table></div>
    <div><h3>${t('What this means for you', '/ आपके लिए सुझाव')}</h3><ul>
      <li>Easy questions alone carry <b>${marks(at(questions, 'easy').length)} marks</b>. Secure them first.${t('', 'पहले आसान प्रश्न हल करें।')}</li>
      <li>${easiest.names} had the most easy questions (${easiest.top}${easiest.each}).</li>
      ${hardest.tied > 3 || !hardest.top ? '' : `<li>${hardest.names} had the most hard questions (${hardest.top}${hardest.each}).</li>`}
      <li>The ${biggest.length > 1 ? `${biggest.length} most asked topics` : 'most asked topic'} made up ${plural(biggest.reduce((n, [, q]) => n + q.length, 0), 'question')}.</li>
      ${meta.negativeMarks ? `<li>Each wrong answer costs ${plural(meta.negativeMarks, 'mark')}, so leave a hard question you cannot narrow down.${t('', 'पक्का न हो तो कठिन प्रश्न छोड़ दें।')}</li>` : ''}
    </ul><a class="btn" href="${practiceLink}">Practise these topics</a></div></div></div>`;
}

/** Diagnosis, page 2: every topic with its question numbers. */
const topicMapHtml = ({ questions }: BrandedPaper, name = '') =>
  `<div class="diag"><h2 class="big">${name ? `${esc(name)} topic map` : withHindi(questions)('Topic map', '/ टॉपिक सूची')}</h2><p class="lede">Every topic asked, with its question numbers. Darker means harder.</p>${legend}<div class="map">${bySection(questions)
    .map(
      ([s, qs]) =>
        `<section><h3>${esc(shortSection(s))} <small>${plural(qs.length, 'question')}</small></h3>${groupBy(qs, (q) => q.topic ?? 'Other')
          .sort((a, b) => b[1].length - a[1].length)
          .map(([t, tq]) => `<p><b>${esc(t)}</b><span>${tq.map(chip).join('')}</span></p>`)
          .join('')}</section>`
    )
    .join('')}</div></div>`;

/**
 * Closing pages of a paper made of several subjects: the whole paper by subject, then a diagnosis per
 * subject, then the topic maps, up to two to a page, with the QR panel under the last one.
 */
function multiSubjectTail(paper: BrandedPaper, subjects: [string, BrandedQuestion[]][], practiceLink: string, panel: string): string {
  const whole = { ...paper, questions: paper.questions.map((q) => ({ ...q, unit: undefined })) };
  const last = subjects[subjects.length - 1];
  const mapHtml = ([name, questions]: [string, BrandedQuestion[]]) => topicMapHtml({ ...paper, questions }, name);
  // Two maps share a page when they are small enough (about 100 questions together).
  const groups: [string, BrandedQuestion[]][][] = [];
  for (const subject of subjects.slice(0, -1)) {
    const open = groups[groups.length - 1];
    if (open?.length === 1 && open[0][1].length + subject[1].length <= 100) open.push(subject);
    else groups.push([subject]);
  }
  const pairs = groups.map((g) => `<div class="tail own maps">${g.map(mapHtml).join('')}</div>`);
  return [
    diagnosisHtml(whole, practiceLink, '', true),
    ...subjects.map(([name, questions]) => diagnosisHtml({ ...paper, questions, note: undefined, attempt: paper.attempt && paper.attempt / subjects.length }, practiceLink, name)),
    ...pairs,
    `<div class="tail end">${mapHtml(last)}${panel}</div>`,
  ].join('');
}

export async function buildBrandedPyqHtml(paper: BrandedPaper, design: BrandedDesign): Promise<string> {
  const ex = EXAM_BRANDS[paper.exam];
  const { meta, questions } = paper;
  const practiceLink = esc(trackedUrl(ex.practicePath, 'link'));
  const papersLink = esc(trackedUrl(ex.papersPath, 'link'));
  const setsLink = esc(trackedUrl(ex.setsPath, 'link'));
  const homeLink = esc(trackedUrl('/', 'link'));
  const [practiceQr, waQr] = await Promise.all([
    qrSvg(trackedUrl(ex.practicePath, 'qr'), ex.dark),
    qrSvg(BRAND.whatsapp, ex.dark),
  ]);
  const logo = dataUri('public/logo.png', 'image/jpeg');
  const owl = dataUri('lib/pdf/branded/assets/owl-line.png', 'image/png');
  const font = (f: string) => dataUri(`app/fonts/${f}-latin.woff2`, 'font/woff2');
  // Every family gets Devanagari glyphs from Noto Sans, so Hindi works in any text style.
  const hasHindi = /[\u0900-\u097f]/.test(JSON.stringify(paper));
  const deva = hasHindi ? dataUri('lib/pdf/branded/assets/NotoSansDevanagari.woff2', 'font/woff2') : '';
  const devaFaces = hasHindi
    ? ['Jakarta', 'InterTB', 'Fraunces']
        .map((f) => `@font-face{font-family:${f};src:url(${deva}) format('woff2');font-weight:100 900;unicode-range:U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+25CC,U+A830-A839,U+A8E0-A8FF}`)
        .join('\n')
    : '';

  const katexCss = JSON.stringify(paper).includes('$')
    ? fs
        .readFileSync(path.join(root, 'node_modules/katex/dist/katex.min.css'), 'utf8')
        .replace(/src:url\((fonts\/[^)]+\.woff2)\)[^;}]*/g, (_, f) => `src:url(${dataUri(`node_modules/katex/dist/${f}`, 'font/woff2')}) format("woff2")`)
    : '';

  // A paper made of several subjects gets its key subject by subject.
  const subjects = [...new Set(questions.map((q) => q.sectionName))];
  const keyGroups: [string, BrandedQuestion[]][] =
    questions[0]?.unit && subjects.length > 1
      ? subjects.map((s) => [s ?? '', questions.filter((q) => q.sectionName === s)])
      : [['', questions]];
  const title = [meta.examName, meta.year, meta.tier].filter(Boolean).join(' ');
  const first = questions[0].questionNumber;
  const last = questions[questions.length - 1].questionNumber;
  const year = new Date().getFullYear();
  const lockup = `<a class="lockup" href="${homeLink}"><img src="${logo}" alt=""><span>Taiyari <i>Book</i></span></a>`;
  const copy = `© ${year} TaiyariBook. Layout, solutions and branding are ours; please do not re-upload or remove marks.\nQuestions belong to ${ex.bodyShort}. Not affiliated with ${ex.bodyShort}.`;
  const facts = [
    ['Date', meta.examDate],
    ['Shift', meta.shift],
    ['Full paper', `${meta.totalQuestions} Q${paper.attempt ? ` (attempt ${paper.attempt})` : ''}, ${meta.totalMarks} marks`],
    ['Time', `${meta.durationMinutes} min`],
    ['Marking', `+${meta.marksPerQuestion} / −${meta.negativeMarks}`],
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => `<div><small>${k}</small><b>${esc(String(v))}</b></div>`)
    .join('');
  const footer = `<footer><span>${rich(copy)}</span><a class="site" href="${homeLink}">${BRAND.siteLabel}</a><b class="pg"></b></footer>`;
  const edge = `<div class="edge">© ${year} TaiyariBook · ${BRAND.siteLabel}</div>`;
  // Fixed spots (mm from the page's top left) so no two marks touch each other, the owl or the footer.
  const spots = [50, 246].flatMap((y) => [28, 105, 182].map((x) => [x, y])).concat([99, 148, 197].flatMap((y) => [28, 182].map((x) => [x, y])));
  const tiles = spots.map(([x, y]) => `<b style="left:${x}mm;top:${y}mm">TaiyariBook</b>`).join('');
  const mark = `<div class="mark"><img src="${owl}" alt=""></div><div class="tiles" aria-hidden="true">${tiles}</div>`;
  const links = `<nav class="links"><a href="${practiceLink}">Practise ${esc(ex.label)}</a><a href="${BRAND.whatsapp}">${WA_ICON}Join WhatsApp channel</a></nav>`;

  const mastHall = `<div class="mast">
      <div class="mast-t">${lockup}<h1>${esc(title)}</h1><p>${esc(paper.sectionLabel)}, questions ${first} to ${last}</p></div>
      ${links}
    </div><div class="facts">${facts}</div>`;
  const mastSolved = `<div class="mast">${lockup}<div class="mast-t"><h1>${esc(title)}</h1><p>Solved paper: ${esc(
    paper.sectionLabel
  )}, questions ${first} to ${last}</p></div></div><div class="facts">${facts}</div><div class="linkbar">${links}</div>`;
  const running = `<div class="run">${lockup}<span>${esc(title)}${meta.examDate ? `, ${esc(meta.examDate)}` : ''}${
    meta.shift ? `, ${esc(meta.shift)}` : ''
  }</span>${links}</div>`;

  const cta = (heading: string) => `<div class="cta">
      <a class="qr" href="${practiceLink}">${practiceQr}</a>
      <div><h2>${heading}</h2><p>Practise more ${esc(ex.label)} questions on ${BRAND.siteLabel}.</p>
        <a class="btn" href="${practiceLink}">Practise ${esc(ex.label)}</a>
        <p class="more"><a href="${papersLink}">More papers</a><a href="${setsLink}">Practice sets</a></p></div>
      <div><h2>Get new papers first</h2><p>Papers and exam updates on our WhatsApp channel.</p>
        <a class="btn wab" href="${BRAND.whatsapp}">${WA_ICON}Join WhatsApp channel</a></div>
      <a class="qr" href="${BRAND.whatsapp}">${waQr}</a></div>`;
  const keyNotes = [
    ...questions.filter((q) => q.correctOption === 'Drop').map((q) => `Question ${q.questionNumber} was dropped by the exam body.`),
    ...questions
      .filter((q) => q.correctOption.includes(','))
      .map((q) => `Question ${q.questionNumber} accepts either ${esc(q.correctOption.split(',').join(' or '))}.`),
    ...questions.flatMap((q) => (q.keyNote ? [esc(q.keyNote)] : [])),
  ].join(' ');
  const tail =
    design === 'hall'
      ? paper.answerKey === false
        ? `<div class="tail">${cta('Finished the paper?')}</div>`
        : `<div class="tail"><div class="keybox"><h2>Answer key</h2>${keyGroups.map(([name, qs]) => `${name ? `<h3>${esc(name)}</h3>` : ''}<div class="keys">${qs
          .map((q) => `<span>${q.questionNumber}<b>${esc(q.correctOption)}</b></span>`)
          .join('')}</div>`).join('')}${keyNotes ? `<p class="kn">${keyNotes}</p>` : ''}</div>${cta('Checked your answers?')}</div>`
      : keyGroups.length > 1
        ? multiSubjectTail(paper, keyGroups, practiceLink, cta('Work on your weak topics'))
        : `${diagnosisHtml(paper, practiceLink)}<div class="tail end">${topicMapHtml(paper)}${cta('Work on your weak topics')}</div>`;

  const shell = (head: string) =>
    `<section class="page ${design}">${mark}${edge}<header>${head}</header><main>${
      design === 'hall' ? '<div class="col"></div><div class="col"></div>' : '<div class="col"></div>'
    }</main>${footer}</section>`;

  const css = `
@font-face{font-family:Jakarta;src:url(${font('PlusJakartaSans')}) format('woff2');font-weight:200 800}
@font-face{font-family:InterTB;src:url(${font('Inter')}) format('woff2');font-weight:100 900}
@font-face{font-family:Fraunces;src:url(${font('Fraunces')}) format('woff2');font-weight:100 900}
${devaFaces}
${katexCss}
.katex{font-size:1.08em}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
:root{--a:${ex.accent};--d:${ex.dark};--t:${ex.tint};--ink:#15202b;--mute:#52616f;--line:#cfd9e1}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:InterTB,Inter,'Noto Sans','Noto Sans Devanagari',sans-serif;color:var(--ink);font-size:9.2pt;line-height:1.42}
a{color:inherit;text-decoration:none}
.page{position:relative;width:210mm;height:297mm;overflow:hidden;display:flex;flex-direction:column;break-after:page;background:#fff}
.page:last-child{break-after:auto}
.page>*{position:relative}
#qs{position:absolute;left:0;top:0;width:90mm;visibility:hidden}
.mark{position:absolute!important;inset:0;display:flex;align-items:center;justify-content:center;opacity:.07}.mark img{width:112mm}
.tiles{position:absolute!important;inset:0;opacity:.11;font:800 19pt/1 Jakarta;color:var(--a);white-space:nowrap}.tiles b{position:absolute;transform:translate(-50%,-50%) rotate(-32deg)}
.links{display:flex;gap:4.500mm;white-space:nowrap}.links a,.site,.more a{color:#0B57D0;font-weight:650;text-decoration:underline;text-underline-offset:.16em}
.edge{position:absolute!important;left:2.6mm;top:50%;writing-mode:vertical-rl;transform:translateY(-50%) rotate(180deg);font-size:6pt;color:#7b8a97;letter-spacing:.04em}
.lockup{display:inline-flex;align-items:center;gap:2mm;font:800 13pt/1 Jakarta;color:var(--ink);letter-spacing:-.02em}
.lockup img{width:8.500mm;height:8.500mm;border-radius:50%;object-fit:cover}.lockup i{font-style:normal;color:#4F46E5}
h1,h2{font-family:Jakarta;letter-spacing:-.01em;word-spacing:.08em}
.wa{width:3.300mm;height:3.300mm;vertical-align:-.6mm;color:#128C4A}
.qr{display:block}.qr svg:not(.wa){display:block;background:#fff}
main{flex:1;min-height:0;display:flex}
.col{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column}
.q{display:flex;break-inside:avoid;flex:none}
.item{flex:none}
.sec{font-size:11.500pt;line-height:1.250;padding-bottom:1.300mm;margin-bottom:2.600mm;border-bottom:.5mm solid var(--a);color:var(--d)}
.pas{background:var(--t);padding:2.500mm 3mm;margin-bottom:3mm;font-size:8.800pt}.pas h3{font:700 9pt Jakarta;margin-bottom:1mm;color:var(--a)}
.fr{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;font-size:.86em;line-height:1.250;margin:0 .15em}
.fr>span{padding:0 .2em;white-space:nowrap}.fr>span:first-child{border-bottom:.22mm solid currentColor}
.rt{display:inline-flex;align-items:stretch;vertical-align:middle;line-height:1.200}
.rt svg{width:.62em;flex:none}.rt path{fill:none;stroke:currentColor;stroke-width:1.300;vector-effect:non-scaling-stroke}.rt>span{border-top:.24mm solid currentColor;padding:0 .12em}
[lang=hi]{line-height:1.5}.stem.hi{margin-top:1mm}.tr{font-size:6.800pt;color:var(--mute);margin-top:.8mm}
u{text-underline-offset:.15em;font-weight:650}
.body{flex:1;min-width:0}
.num{font-family:Jakarta;font-weight:800;color:var(--a);font-variant-numeric:tabular-nums}
.opts{display:grid;gap:1.100mm 3mm;margin-top:1.600mm}
.c1{grid-template-columns:1fr}.c2{grid-template-columns:1fr 1fr}.c4{grid-template-columns:repeat(4,1fr)}
.opt{display:flex;gap:1.600mm;align-items:flex-start}.key{margin-top:.15mm}.opt:has(img,.fr,.mfrac){align-items:center}
.key{flex:none;width:4.300mm;height:4.300mm;border:.25mm solid #7b8a97;border-radius:50%;font:700 6.600pt/3.800mm InterTB;text-align:center;color:#33414e}
.opt img{height:7.500mm;max-width:100%;display:block;object-fit:contain;object-position:left}.val{min-width:0}.fig{display:block;max-width:100%;margin-top:1.600mm}
.c2 .opt img{height:5.4mm}.c2 .opt:has(img){padding:.6mm 0}
.opt img,.fig{mix-blend-mode:multiply}
table{border-collapse:collapse;margin-top:1.600mm;font-size:8pt;font-variant-numeric:tabular-nums}
td,th{border:.2mm solid #9fb0bd;padding:.35mm 3.200mm;text-align:center}
.nw{white-space:nowrap}.it{margin-right:1.4em}
.left td,.left th{text-align:left;padding:.5mm 3mm}
footer{margin-top:auto;display:flex;align-items:center;gap:5mm;font-size:6.300pt;line-height:1.35;color:var(--mute)}
footer span{flex:1}footer a{font-size:7.500pt}footer .pg{font-size:7.500pt;color:var(--ink)}

.hall{padding:9mm 11mm 6mm}
.hall .mast{display:flex;gap:6mm;align-items:flex-end}
.hall .mast-t{flex:1}.hall h1{font:600 23pt/1.080 Fraunces;margin-top:4mm}.hall .mast p{color:var(--mute);font-size:9.500pt;margin-top:.8mm}
.hall .mast .links{flex-direction:column;align-items:flex-end;gap:1.500mm;font-size:9.500pt}
.hall .facts{display:flex;justify-content:space-between;border-top:.6mm solid var(--ink);border-bottom:.2mm solid var(--ink);padding:1.600mm 0;margin-top:3.500mm}
.facts small{display:block;font-size:6.800pt;color:var(--mute)}.facts b{font-size:8.800pt;font-weight:650}
.run{display:flex;align-items:center;gap:5mm;font-size:8pt;color:var(--mute)}
.run>span{flex:1}
.hall .run{border-bottom:.6mm solid var(--ink);padding-bottom:2.500mm}
.hall main{padding:4mm 0 3mm}
.hall .col{justify-content:space-between;gap:3.4mm}.hall .col.short{justify-content:flex-start;gap:5mm}
.hall .col+.col{border-left:.2mm solid var(--line);margin-left:5mm;padding-left:5mm}
.hall .num{width:7mm;letter-spacing:-.04em;font-size:10pt;line-height:1.300}
.hall .num.long{font-size:8.800pt;line-height:1.480}
.tail{border-top:.6mm solid var(--ink);padding:3mm 0 3.500mm}
.tail h2{font-size:10.500pt}
.keybox h2{font-size:14pt;margin-bottom:3mm}.kn{margin-top:4mm;font-size:8.5pt;color:var(--mute)}.keybox h3{font:700 10.5pt Jakarta;color:var(--d);margin:5mm 0 2mm}.keys{display:grid;grid-template-columns:repeat(${Math.min(20, questions.length)},1fr);gap:2.5mm 0;font-size:8pt;color:var(--mute);font-variant-numeric:tabular-nums}
.keys span{text-align:center}.keys b{display:block;color:var(--ink);font-size:9.500pt}
.cta{display:flex;align-items:center;gap:5mm;background:var(--t);margin-top:14mm;padding:4mm}
.cta .qr svg{width:25mm;height:25mm;outline:1.200mm solid #fff}.cta>div{flex:1}.cta>div+div{border-left:.2mm solid #b9d3e1;padding-left:5mm}.cta p{margin:.6mm 0 2mm;font-size:8.500pt;line-height:1.350}.cta .more{display:flex;gap:4mm;margin:2mm 0 0}
.btn{display:inline-block;background:var(--a);color:#fff;font-weight:700;font-size:9pt;padding:1.500mm 4mm;border-radius:1mm}.wab{background:#0F7A43}.wab .wa{color:#fff;margin-right:1.200mm}.links .wa{margin-right:1mm}
.solved .tail{border:0;margin:0 11mm;padding:6mm 0 4mm}.solved .tail.own,.solved .tail.end{flex:1;min-height:0}.solved .tail.end{display:flex;flex-direction:column;justify-content:space-between}.solved .cta{margin-top:6mm}
.solved .tail .big{font-size:17pt;line-height:1.200}.diag h3{font:700 10.500pt/1.300 Jakarta;color:var(--d)}.diag small{font:500 8pt InterTB;color:var(--mute)}.lede{color:var(--mute);margin:.6mm 0 0}
.chip{display:inline-block;min-width:6mm;height:4mm;padding:0 .8mm;border-radius:.8mm;font:650 7.500pt/4mm InterTB;text-align:center;margin:0 .6mm .6mm 0;font-variant-numeric:tabular-nums}
.easy{background:#9CCBE6;color:var(--ink)}.medium{background:#2A7CAC;color:#fff}.hard{background:#0A3450;color:#fff}
.legend{display:flex;gap:5mm;font-size:8.300pt;margin:1.500mm 0 2.500mm}.legend .chip,.stats .chip{min-width:3.200mm;width:3.200mm;height:3.200mm;padding:0;margin:0 1.400mm 0 0;vertical-align:-.5mm}
.stats{display:flex;border-top:.5mm solid var(--d);border-bottom:.2mm solid var(--line);margin:5mm 0 7mm;padding:3mm 0}.stats div{flex:1}.stats b{display:block;font:800 23pt/1.100 Jakarta}.stats span{display:block;font-weight:600}
.bars{display:grid;gap:2.500mm}.bar{display:flex;align-items:center}.bar>span{width:52mm;flex:none;line-height:1.250;padding-right:3mm}.bar>div{display:flex;gap:.5mm;height:6mm;max-width:136mm;flex:0 1 auto}.bar i{font:700 8.500pt/6mm InterTB;text-align:center}.bar i:last-child{border-radius:0 1mm 1mm 0}
.two{display:grid;grid-template-columns:1fr 1fr;gap:9mm;margin-top:8mm}.two h3{border-bottom:.3mm solid var(--d);padding-bottom:1mm;margin-bottom:2mm}.two p{margin-bottom:2mm}.two p b{display:block;font-size:8.300pt;font-weight:600}
.two ul{padding-left:4mm;margin-bottom:3mm}.two li{margin-bottom:1.300mm}.top{width:100%;margin:0;font-size:8.500pt}.top td,.top th{border:0;border-bottom:.2mm solid var(--line);padding:1.100mm 3mm 1.100mm 0;text-align:left}.top td:last-child,.top th:last-child{text-align:right;padding-right:0}
.units .two p{display:flex;justify-content:space-between;align-items:baseline;gap:3mm;margin-bottom:.7mm}.units .two p b{flex:none;max-width:34mm}.units .two p span{text-align:right}
.snug .stats{margin:3.5mm 0 4.5mm;padding:2mm 0}.snug .bars{gap:1.8mm}.snug .two{margin-top:5mm}.snug .top td,.snug .top th{padding-top:.75mm;padding-bottom:.75mm}
.dense .stats{margin:2mm 0 3mm;padding:1.5mm 0}.dense .bars{gap:.9mm}.dense .bar>div{height:4.2mm}.dense .bar i{line-height:4.2mm}.dense .two{margin-top:3.5mm}.dense .two li{margin-bottom:.8mm}.dense .bars+.two{grid-template-columns:3fr 2fr}.dense .two p{margin-bottom:.1mm;line-height:1.25}.dense .two p b{max-width:46mm;font-size:7.8pt}.dense .two .chip{min-width:5.4mm;font-size:7pt}.dense .two p .chip{margin-right:.4mm;margin-bottom:.4mm}.dense .top td,.dense .top th{padding-top:.45mm;padding-bottom:.45mm}
.maps .diag+.diag{margin-top:9mm}.map{columns:2;column-gap:9mm}.map section{break-inside:avoid;margin-bottom:5mm}.map h3{border-bottom:.3mm solid var(--d);padding-bottom:.8mm}.map p{display:flex;justify-content:space-between;align-items:center;gap:3mm;border-bottom:.2mm solid var(--line);font-size:8.300pt;line-height:1.200;padding:.45mm 0}.map p b{font-weight:500}.map span .chip{margin:0 0 0 .6mm}

.solved header .mast{background:var(--d);color:#fff;padding:8mm 11mm 6mm;display:flex;align-items:center;gap:8mm}
.solved .mast .lockup{color:#fff;font-size:16pt}.solved .mast .lockup img{width:13mm;height:13mm}.solved .mast .lockup i{color:#A5B4FC}
.solved .mast .mast-t{flex:1;text-align:right}.solved h1{font-size:17pt;line-height:1.150;font-weight:800}.solved .mast p{font-size:9pt;color:#d3e2ec;margin-top:.8mm}
.solved .facts{display:flex;justify-content:space-between;background:var(--t);padding:2mm 11mm}
.solved .run{background:var(--d);color:#d3e2ec;padding:3.500mm 11mm}.solved .run .lockup{color:#fff}.solved .run .lockup i{color:#A5B4FC}.solved .run .links a{color:#fff}.solved .run .wa{color:#4ade80}.linkbar{padding:2mm 11mm;border-bottom:.2mm solid var(--line);font-size:9pt}.linkbar .links{justify-content:space-between}
.solved main{padding:0 11mm}
.solved .col{padding:4mm 0 3mm;justify-content:space-between;gap:2mm}.solved .col.short{justify-content:flex-start;gap:4mm}
.solved .item+.item{border-top:.2mm solid var(--line);padding-top:2.600mm}
.solved .num{width:10.5mm;font-size:14.500pt;letter-spacing:-.04em;line-height:1.050}
.solved .num.long{font-size:12.800pt;line-height:1.190}
.topic{font-size:7.300pt;color:var(--mute);font-weight:600;line-height:1.300}
.solved .stem{font-weight:500}
.solved .opt{padding:.7mm 1.400mm;border-radius:1mm}.solved .ok{background:#DDF4E6;font-weight:700}
.solved .ok .key{background:#0F7A43;border-color:#0F7A43;color:#fff}
.sol{margin-top:1.500mm;font-size:8.300pt;color:#33414e;line-height:1.400}.sol b{color:#0F7A43}
.solved footer{padding:2.500mm 11mm 5mm;border-top:.2mm solid var(--line)}
`;

  const paginate = `
window.layoutPages=async()=>{
  await document.fonts.ready;
  await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));
  const T=id=>document.getElementById(id).content;
  const book=document.getElementById('book');let cols=[],page;
  const add=n=>{book.append(T(n).cloneNode(true));page=book.lastElementChild;cols=[...page.querySelectorAll('.col')]};
  // Measured from the last block: scrollHeight also counts invisible struts inside KaTeX maths.
  const over=c=>c.lastElementChild&&c.matches('.col')?c.lastElementChild.getBoundingClientRect().bottom>c.getBoundingClientRect().bottom+1:c.scrollHeight>c.clientHeight+1;
  add('p1');let i=0;const bad=[];
  for(const q of [...document.getElementById('qs').children]){
    cols[i].append(q);
    if(over(cols[i])&&cols[i].children.length>1){q.remove();if(++i>=cols.length){add('pn');i=0}cols[i].append(q)}
    if(over(cols[i]))bad.push(q.querySelector('.num').textContent);
  }
  // Even out the last page's columns.
  if(cols.length===2){const h=c=>[...c.children].reduce((s,e)=>s+e.offsetHeight+14,0);
    while(cols[0].children.length>1){const m=cols[0].lastElementChild,before=Math.max(...cols.map(h));cols[1].prepend(m);
      if(Math.max(...cols.map(h))>=before||over(cols[1])){cols[0].append(m);break}}}
  // Closing panels: under the last questions if it fits, otherwise (or if marked own/end) on a new page.
  for(const t of [...T('tail').children]){
    if(!t.matches('.own,.end')){page.querySelector('main').after(t);if(!cols.some(over))continue;t.remove()}
    add('pn');page.querySelector('main').replaceWith(t);if(over(t))bad.push('closing page "'+(t.querySelector('h2')?.textContent??'')+'" (over by '+(t.scrollHeight-t.clientHeight)+' px)');
  }
  const pages=[...book.children];
  pages.forEach((p,n)=>{p.querySelector('.pg').textContent=(n+1)+' / '+pages.length});
  document.querySelectorAll('.col').forEach(c=>{const used=[...c.children].reduce((s,e)=>s+e.offsetHeight,0);if(c.children.length<2||used<c.clientHeight*.8)c.classList.add('short')});
  document.getElementById('qs').remove();
  document.querySelectorAll('.col').forEach(c=>{if(over(c))bad.push(...[...c.querySelectorAll('.num')].slice(-1).map(e=>e.textContent))});
  return {pages:pages.length,oversized:[...new Set(bad)]};
};`;

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(
    [title, meta.examDate, meta.shift, 'TaiyariBook'].filter(Boolean).join(' | ')
  )}</title><meta name="author" content="TaiyariBook"><style>${css}</style></head><body>
<template id="p1">${shell(design === 'hall' ? mastHall : mastSolved)}</template><template id="pn">${shell(running)}</template>
<div id="qs" class="${design}">${questions
    .map((q, i) => questionHtml(q, design, Boolean(q.sectionName) && q.sectionName !== questions[i - 1]?.sectionName))
    .join('')}</div><template id="tail">${tail}</template>
<div id="book"></div><script>${paginate}</script></body></html>`;
}
