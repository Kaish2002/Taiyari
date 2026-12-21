/**
 * TaiyariBook: light-branded PDF for a paper that exists only as a scan.
 *
 * Every question is a cleaned crop of the official page, English left and Hindi right, so no wording
 * is retyped. Branding is the web name only: no logo, no watermark. The end matter is the
 * subject-wise analysis and then the QR panel. There are no answers in this format.
 */
import * as fs from 'fs';
import * as path from 'path';
import QRCode from 'qrcode';
import { BRAND, EXAM_BRANDS, trackedUrl, type ExamKey } from './brand.ts';

const LEVELS = ['easy', 'medium', 'hard'] as const;
type Level = (typeof LEVELS)[number];
const LABEL: Record<Level, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

export interface ScanQuestion {
  n: number;
  subject: string;
  topic: string;
  level: Level;
}
export interface ScanPaper {
  exam: ExamKey;
  examName: string;
  year: number;
  set: string;
  time: string;
  totalMarks: number;
  paper: string;
  totalQuestions: number;
  marks: number;
  negative: string;
  /** Crops are `<prefix>en-<n>.png` and `<prefix>hi-<n>.png`; a passage printed before question n is `D<n>`. */
  prefix: string;
  questions: ScanQuestion[];
  /** Page size of the original booklet, for pages appended to it (see analysisTemplate.ts). */
  pageMm?: [number, number];
  analysis?: PaperAnalysis;
  /** Picture of the answer key, printed as it is before the analysis, and the questions it drops. */
  answerKey?: { image: string; dropped: number[] };
  showLogo?: boolean;
}
export interface PaperAnalysis {
  headline: string;
  summary: string;
  formatTitle: string;
  /** [label, number of questions, note]; the counts must add up to the paper. */
  formats: [string, number, string][];
  /** First and last question of the hardest run, if the paper has one. */
  stretch?: [number, number];
  stretchText?: string;
  takeaways: [string, string][];
}

/**
 * Printed size of one scan pixel, in mm. At 300 dpi the true size is 0.0847.
 * Each page picks the largest scale in this range that fits its questions.
 */
const MIN = 0.0705;
const MAX = 0.0815;
const BODY = 266;
const FIRST = 32;
const GAP = 5.2;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const dataUri = (file: string, mime: string) => `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
const pngSize = (b: Buffer) => ({ w: b.readUInt32BE(16), h: b.readUInt32BE(20) });

interface Row {
  id: string;
  label: string;
  /** Height of the taller language, in scan pixels. */
  h: number;
}

function paginate(paper: ScanPaper, dir: string): string[] {
  const file = (lang: 'en' | 'hi', id: string) => path.join(dir, `${paper.prefix}${lang}-${id}.png`);
  const size = (lang: 'en' | 'hi', id: string) => {
    const s = pngSize(fs.readFileSync(file(lang, id)));
    if (s.w * MAX > 87) throw new Error(`${lang}-${id} is ${s.w}px wide and would not fit its column.`);
    return s;
  };
  const row = (id: string, label: string): Row => ({ id, label, h: Math.max(size('en', id).h, size('hi', id).h) });
  const scaleFor = (rows: Row[], room: number) => (room - rows.length * GAP) / rows.reduce((s, r) => s + r.h, 0);
  const render = (rows: Row[], room: number) => {
    const mm = Math.min(MAX, scaleFor(rows, room));
    const img = (lang: 'en' | 'hi', id: string) => {
      const s = size(lang, id);
      return `<div><img src="${dataUri(file(lang, id), 'image/png')}" style="width:${(s.w * mm).toFixed(2)}mm;height:${(s.h * mm).toFixed(2)}mm" alt=""></div>`;
    };
    return rows.map((r) => `<div class="q${r.label ? '' : ' pas'}"><b class="n">${r.label}</b>${img('en', r.id)}${img('hi', r.id)}</div>`).join('');
  };

  // Fill pages in order. A question is never split, and a passage stays with its first question.
  const pages: string[] = [];
  let rows: Row[] = [];
  const room = () => (pages.length ? BODY : BODY - FIRST);
  for (const q of paper.questions) {
    const next = [row(String(q.n), String(q.n))];
    if (fs.existsSync(file('en', `D${q.n}`))) next.unshift(row(`D${q.n}`, ''));
    if (rows.length && scaleFor([...rows, ...next], room()) < MIN) {
      pages.push(render(rows, room()));
      rows = [];
    }
    rows.push(...next);
    if (scaleFor(rows, room()) < MIN) throw new Error(`Question ${q.n} is taller than a page.`);
  }
  return [...pages, render(rows, room())];
}

function analysisHtml(paper: ScanPaper): { subjects: string; topics: string } {
  const qs = paper.questions;
  const at = (list: ScanQuestion[], l: Level) => list.filter((q) => q.level === l);
  const subjects = [...new Set(qs.map((q) => q.subject))]
    .map((s) => [s, qs.filter((q) => q.subject === s)] as const)
    .sort((a, b) => b[1].length - a[1].length);
  const cell = (list: ScanQuestion[], l: Level) => {
    const hit = at(list, l);
    return `<td class="${l}"><b>${hit.length}</b><span>${hit.map((q) => q.n).join(', ')}</span></td>`;
  };
  const tiles = LEVELS.map((l) => {
    const n = at(qs, l).length;
    return `<div class="${l}"><b>${n}</b><span>${LABEL[l]}</span><small>${n * paper.marks} marks</small></div>`;
  }).join('');
  return {
    subjects: `<h2>Paper analysis <span>/ पेपर विश्लेषण</span></h2>
      <p class="lede">Subject-wise count of Easy, Medium and Hard questions. The small numbers are question numbers. Subject and difficulty are TaiyariBook’s own estimate, not UPSC data.</p>
      <div class="tiles"><div><b>${qs.length}</b><span>Questions</span><small>${paper.totalMarks} marks</small></div>${tiles}</div>
      <table><thead><tr><th>Subject</th><th>Total</th>${LEVELS.map((l) => `<th>${LABEL[l]}</th>`).join('')}</tr></thead><tbody>${subjects
        .map(([s, list]) => `<tr><th>${esc(s)}</th><td class="t"><b>${list.length}</b></td>${LEVELS.map((l) => cell(list, l)).join('')}</tr>`)
        .join('')}</tbody><tfoot><tr><th>All subjects</th><td class="t"><b>${qs.length}</b></td>${LEVELS.map((l) => `<td><b>${at(qs, l).length}</b></td>`).join('')}</tr></tfoot></table>`,
    topics: `<h2>What was asked <span>/ क्या पूछा गया</span></h2>
      <p class="lede">Every question by subject. E is Easy, M is Medium, H is Hard.</p>
      <div class="topics">${subjects
        .map(([s, list]) => `<h3>${esc(s)}</h3>${list.map((q) => `<p><b>${q.n}</b><span>${esc(q.topic)}</span><i class="${q.level}">${LABEL[q.level][0]}</i></p>`).join('')}`)
        .join('')}</div>`,
  };
}

export async function buildScanPyqHtml(paper: ScanPaper, cropDir: string): Promise<string> {
  const ex = EXAM_BRANDS[paper.exam];
  const home = esc(trackedUrl('/', 'link'));
  const practice = esc(trackedUrl(ex.practicePath, 'link'));
  const papers = esc(trackedUrl(ex.papersPath, 'link'));
  const qr = (url: string) => QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#15202b', light: '#ffffff' } });
  const [practiceQr, waQr] = await Promise.all([qr(trackedUrl(ex.practicePath, 'qr')), qr(BRAND.whatsapp)]);
  const font = (f: string) => dataUri(`app/fonts/${f}-latin.woff2`, 'font/woff2');
  const title = `${paper.examName} ${paper.year}`;
  const { subjects, topics } = analysisHtml(paper);

  const top = `<div class="top"><h1>${esc(title)}</h1><h4>${esc(paper.paper)}, Set ${paper.set}</h4>
    <p>${paper.totalQuestions} questions<i></i>${paper.totalMarks} marks<i></i>${paper.time}<i></i>+${paper.marks} for a correct answer, ${paper.negative} deducted for a wrong one</p>
    <div class="langs"><span>English</span><span>हिन्दी</span></div></div>`;
  const cta = `<div class="cta"><a class="qr" href="${practice}">${practiceQr}</a>
      <div><h3>Practise UPSC questions</h3><p>Free practice on ${BRAND.siteLabel}</p><a class="btn" href="${practice}">Practise UPSC</a><a class="more" href="${papers}">More UPSC papers</a></div>
      <a class="qr" href="${BRAND.whatsapp}">${waQr}</a>
      <div><h3>Get new papers first</h3><p>Papers and updates on WhatsApp</p><a class="btn wa" href="${BRAND.whatsapp}">Join WhatsApp channel</a></div></div>
    <p class="legal">Questions belong to ${ex.bodyShort}. TaiyariBook is not affiliated with ${ex.bodyShort}. The question images are cleaned scans of the printed paper.</p>`;

  const questionPages = paginate(paper, cropDir).map((h, i) => (i ? h : top + h));
  const all = [...questionPages, subjects, topics + cta];
  const pages = all
    .map(
      (body, i) => `<section class="page"><header><span>${esc(title)}, ${esc(paper.paper)}</span><a href="${home}">TaiyariBook.in</a></header>
      <main>${body}</main><footer><a href="${home}">${BRAND.siteLabel}</a><span>${i + 1} / ${all.length}</span></footer></section>`
    )
    .join('');

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}, ${esc(paper.paper)}</title><style>
@font-face{font-family:Jakarta;src:url(${font('PlusJakartaSans')}) format('woff2');font-weight:200 800}
@font-face{font-family:InterTB;src:url(${font('Inter')}) format('woff2');font-weight:100 900}
@font-face{font-family:Deva;src:url(${dataUri('lib/pdf/branded/assets/NotoSansDevanagari.woff2', 'font/woff2')}) format('woff2');font-weight:100 900}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:400 9pt/1.42 InterTB,Deva,sans-serif;color:#15202b}
a{color:#0B57D0;text-decoration:underline;text-underline-offset:.16em}
h1,h2,h3,h4{font-family:Jakarta,Deva;letter-spacing:-.01em;line-height:1.2}
.page{width:210mm;height:297mm;padding:8mm 11mm 6mm;display:flex;flex-direction:column;overflow:hidden;break-after:page}
.page:last-child{break-after:auto}
header,footer{flex:none;display:flex;justify-content:space-between;font-size:7.500pt;color:#52616f}
header{padding-bottom:1.600mm;border-bottom:.25mm solid #15202b;margin-bottom:3mm}header a{font-weight:700}
footer{padding-top:1.500mm}
main{flex:1;min-height:0;overflow:hidden}
.top{height:${FIRST}mm}.top h1{font-size:19pt}.top h4{font-size:12.500pt;font-weight:600;margin-top:.8mm}
.top p{margin-top:2mm;color:#33414e}.top p i{display:inline-block;width:.8mm;height:.8mm;border-radius:50%;background:#7b8a97;margin:0 2mm;vertical-align:middle}
.langs{display:grid;grid-template-columns:90mm 1fr;margin:3mm 0 0 9mm;font-weight:650;color:#52616f}
.q{display:grid;grid-template-columns:9mm 90mm 1fr;padding:2.500mm 0 2.400mm;border-top:.2mm solid #b9c5ce}
.q>div{padding-left:0}.q img{display:block}
.n{font:800 11pt/1 Jakarta;padding-top:.3mm}
.pas{border-top-width:.5mm;border-top-color:#15202b}
h2{font-size:17pt}h2 span{font-weight:500;font-size:13pt;color:#52616f}
.lede{color:#33414e;margin:1.400mm 0 4mm}
.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;margin-bottom:5mm}
.tiles div{padding:3mm 4mm;background:#f1f4f6;border-radius:1.500mm}.tiles b{font:800 21pt/1 Jakarta;display:block}.tiles span{font-weight:650}.tiles small{float:right;color:#33414e;font-size:8.500pt}
.tiles .easy,td.easy b,i.easy{background:#DDF3E6}.tiles .medium,td.medium b,i.medium{background:#FDEDC4}.tiles .hard,td.hard b,i.hard{background:#F9D9D7}
table{width:100%;border-collapse:collapse;table-layout:fixed}
th,td{text-align:left;vertical-align:top;padding:2.300mm 2mm;border-bottom:.2mm solid #cfd9e1}
thead th{font-size:8.500pt;color:#52616f;border-bottom:.35mm solid #15202b}tbody th{font-weight:650}
tr>:first-child{width:39mm;padding-left:0}tr>:nth-child(2){width:14mm}
td b{display:inline-block;min-width:8mm;text-align:center;border-radius:1mm;padding:.3mm 1mm;font-variant-numeric:tabular-nums}
td.t b{text-align:left;min-width:0;padding-left:0}td span{display:block;margin-top:1mm;font-size:8.200pt;color:#33414e;font-variant-numeric:tabular-nums}
tfoot th,tfoot td{font-weight:700;border-bottom:0}
.topics{columns:3;column-gap:6mm;column-fill:balance}
.topics h3{font-size:9.500pt;margin:2.200mm 0 .8mm;break-after:avoid}.topics h3:first-child{margin-top:0}
.topics p{display:grid;grid-template-columns:6.500mm 1fr 4.500mm;font-size:7.800pt;line-height:1.3;padding:.42mm 0;break-inside:avoid}
.topics p b{font-variant-numeric:tabular-nums}.topics i{font:700 6.500pt/3.600mm InterTB;height:3.600mm;text-align:center;border-radius:.8mm}
.cta{display:grid;grid-template-columns:29mm 1fr 29mm 1fr;gap:4mm;align-items:center;margin-top:6mm;padding-top:5mm;border-top:.35mm solid #15202b}
.qr svg{display:block;width:29mm;height:29mm}.cta h3{font-size:11.500pt}.cta p{font-size:8.500pt;color:#33414e;margin:.8mm 0 2mm}
.btn{display:inline-block;background:#15202b;color:#fff;text-decoration:none;font-weight:650;padding:1.500mm 3.500mm;border-radius:1.200mm}.wa{background:#0E7A43}
.more{display:block;margin-top:1.600mm;font-size:8.500pt}.legal{margin-top:4mm;font-size:7pt;color:#52616f}
</style></head><body>${pages}<script>
window.layoutPages=async()=>{await document.fonts.ready;const p=[...document.querySelectorAll('.page')];
return{pages:p.length,oversized:p.flatMap((s,i)=>{const m=s.querySelector('main');return m.scrollHeight>m.clientHeight+1||m.scrollWidth>m.clientWidth+1?['page '+(i+1)]:[]})}}
</script></body></html>`;
}
