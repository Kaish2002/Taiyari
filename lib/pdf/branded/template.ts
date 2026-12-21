/**
 * TaiyariBook: branded PYQ templates.
 *   hall   = two-column question paper, answers held back for a key at the end
 *   solved = one column with answers marked, a solution line and a QR side rail
 * Pages are filled in the browser by measuring, so a question never splits.
 */
import * as fs from 'fs';
import * as path from 'path';
import QRCode from 'qrcode';
import type { PdfExamMeta, PdfQuestionItem } from '../types.ts';
import { BRAND, EXAM_BRANDS, trackedUrl, type ExamKey } from './brand.ts';

export type BrandedDesign = 'hall' | 'solved';
export interface BrandedQuestion extends PdfQuestionItem {
  /** First row is the header. */
  table?: string[][];
  /** Printed height of imageUrl; 18 mm if omitted. */
  imageHeightMm?: number;
  /** Shared text printed above this question, for a group of questions. */
  passageTitle?: string;
  passage?: string;
  /** Overrides the automatic option grid, e.g. 2 for wide option images. */
  optionColumns?: 1 | 2 | 4;
}
export interface BrandedPaper {
  exam: ExamKey;
  meta: PdfExamMeta;
  sectionLabel: string;
  questions: BrandedQuestion[];
}

const root = process.cwd();
const dataUri = (file: string, mime: string) =>
  `data:${mime};base64,${fs.readFileSync(path.join(root, file)).toString('base64')}`;

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FRAC = /\\frac\{([^{}]*)\}\{([^{}]*)\}/g;
const SQRT = /\\sqrt\{([^{}]*)\}/g;
/** Escaped text, with **bold**, [u]underline[/u], \frac{a}{b}, \sqrt{x} (nestable) and line breaks. */
function rich(s: string): string {
  let out = esc(s);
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
    .replace(/\n/g, '<br>');
}
/** Approximate printed length, ignoring markup. */
const printedLength = (s: string) => s.replace(FRAC, '$1').replace(SQRT, '√$1').replace(/\\frac|[{}]/g, '').length;

const qrSvg = (url: string, dark: string) =>
  QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark, light: '#ffffff' } });

const WA_ICON =
  '<svg class="wa" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15l-1.4 5 5.2-1.4A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3-.4-4.300-1.200l-.3-.2-3 .8.8-3-.2-.3A8.200 8.200 0 1 1 12 20.200zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.700 6.700 0 0 1-3.300-2.900c-.3-.4.2-.4.7-1.300.1-.2 0-.3 0-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3A2.900 2.900 0 0 0 6.800 10c0 1.300.9 2.500 1 2.700s1.800 2.800 4.400 3.900c1.600.7 2.300.8 3.100.6.500-.1 1.500-.6 1.700-1.200s.2-1.100.1-1.200-.300-.200-.600-.700z"/></svg>';

function questionHtml(q: BrandedQuestion, design: BrandedDesign, newSection: boolean): string {
  const pictures = q.options.some((o) => o.imageUrl);
  const longest = Math.max(...q.options.map((o) => printedLength(o.text)));
  const wide = design === 'solved';
  const cols = q.optionColumns ? q.optionColumns : pictures ? 4 : longest <= (wide ? 13 : 5) ? 4 : longest <= (wide ? 44 : 17) ? 2 : 1;
  const options = q.options
    .map((o) => {
      const ok = wide && o.key === q.correctOption;
      return `<div class="opt${ok ? ' ok' : ''}"><span class="key">${esc(o.key)}</span><span class="val">${
        o.imageUrl ? `<img src="${o.imageUrl}" alt="Option ${esc(o.key)}">` : rich(o.text)
      }</span></div>`;
    })
    .join('');
  const table = q.table
    ? `<table>${q.table
        .map((r, i) => `<tr>${r.map((c) => (i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`)).join('')}</tr>`)
        .join('')}</table>`
    : '';
  const lead =
    (newSection ? `<h2 class="sec">${esc(q.sectionName!)}</h2>` : '') +
    (q.passage ? `<div class="pas"><h3>${esc(q.passageTitle || 'Passage')}</h3>${rich(q.passage)}</div>` : '');
  return `<div class="item">${lead}<article class="q">
    <div class="num">${q.questionNumber}</div>
    <div class="body">
      ${wide && q.topic ? `<div class="topic">${esc(q.topic)}</div>` : ''}
      <div class="stem">${rich(q.questionText)}</div>
      ${q.imageUrl ? `<img class="fig" style="max-height:${q.imageHeightMm ?? 18}mm" src="${q.imageUrl}" alt="Figure for question ${q.questionNumber}">` : ''}${table}
      <div class="opts c${cols}">${options}</div>
      ${wide ? `<div class="sol"><b>Answer ${esc(q.correctOption)}.</b> ${rich(q.explanation)}</div>` : ''}
    </div>
  </article></div>`;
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

  const title = [meta.examName, meta.year, meta.tier].filter(Boolean).join(' ');
  const first = questions[0].questionNumber;
  const last = questions[questions.length - 1].questionNumber;
  const year = new Date().getFullYear();
  const lockup = `<a class="lockup" href="${homeLink}"><img src="${logo}" alt=""><span>Taiyari <i>Book</i></span></a>`;
  const copy = `© ${year} TaiyariBook. Layout, solutions and branding are ours; please do not re-upload or remove marks.\nQuestions belong to ${ex.bodyShort}. Not affiliated with ${ex.bodyShort}.`;
  const facts = [
    ['Date', meta.examDate],
    ['Shift', meta.shift],
    ['Full paper', `${meta.totalQuestions} Q, ${meta.totalMarks} marks`],
    ['Time', `${meta.durationMinutes} min`],
    ['Marking', `+${meta.marksPerQuestion} / −${meta.negativeMarks}`],
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => `<div><small>${k}</small><b>${esc(String(v))}</b></div>`)
    .join('');
  const footer = `<footer><span>${rich(copy)}</span><a href="${homeLink}">${BRAND.siteLabel}</a><b class="pg"></b></footer>`;
  const edge = `<div class="edge">© ${year} TaiyariBook · ${BRAND.siteLabel}</div>`;
  const mark = `<div class="mark"><img src="${owl}" alt=""><span>${BRAND.siteLabel}</span></div>`;

  const mastHall = `<div class="mast">
      <div class="mast-t">${lockup}<h1>${esc(title)}</h1><p>${esc(paper.sectionLabel)}, questions ${first} to ${last}</p></div>
      <a class="qr" href="${practiceLink}">${practiceQr}<span>Practise<br>${esc(ex.label)}</span></a>
      <a class="qr" href="${BRAND.whatsapp}">${waQr}<span>WhatsApp<br>channel</span></a>
    </div><div class="facts">${facts}</div>`;
  const mastSolved = `<div class="mast">${lockup}<div class="mast-t"><h1>${esc(title)}</h1><p>Solved paper: ${esc(
    paper.sectionLabel
  )}, questions ${first} to ${last}</p></div></div><div class="facts">${facts}</div>`;
  const running = `<div class="run">${lockup}<span>${esc(title)}${meta.examDate ? `, ${esc(meta.examDate)}` : ''}${
    meta.shift ? `, ${esc(meta.shift)}` : ''
  }</span><a href="${BRAND.whatsapp}">${WA_ICON} WhatsApp channel</a></div>`;

  const rail = `<aside>
      <a class="qr" href="${practiceLink}">${practiceQr}<strong>Practise ${esc(ex.label)} questions</strong><span>Topic-wise, on ${BRAND.siteLabel}</span></a>
      <a class="qr" href="${BRAND.whatsapp}">${waQr}<strong>${WA_ICON} WhatsApp channel</strong><span>New papers and exam updates</span></a>
      <nav><a href="${papersLink}">More ${esc(ex.label)} papers</a><a href="${setsLink}">Practice sets</a></nav>
      <div class="rough"><small>Rough work</small></div>
    </aside>`;

  const tail =
    design === 'hall'
      ? `<div class="tail"><div class="keybox"><h2>Answer key</h2><div class="keys">${questions
          .map((q) => `<span>${q.questionNumber}<b>${esc(q.correctOption)}</b></span>`)
          .join('')}</div></div>
        <div class="cta"><a class="qr" href="${practiceLink}">${practiceQr}</a>
          <div><h2>Checked your answers?</h2><p>Practise more ${esc(ex.label)} questions, topic by topic.</p>
            <a class="btn" href="${practiceLink}">Practise ${esc(ex.label)}</a> <a class="lnk" href="${papersLink}">More papers</a> <a class="lnk" href="${setsLink}">Practice sets</a></div>
          <div class="wac"><a class="qr" href="${BRAND.whatsapp}">${waQr}</a><a class="lnk" href="${BRAND.whatsapp}">${WA_ICON} Join the<br>WhatsApp channel</a></div></div></div>`
      : '';

  const shell = (head: string) =>
    `<section class="page ${design}">${mark}${edge}<header>${head}</header><main>${
      design === 'hall' ? '<div class="col"></div><div class="col"></div>' : `<div class="col"></div>${rail}`
    }</main>${footer}</section>`;

  const css = `
@font-face{font-family:Jakarta;src:url(${font('PlusJakartaSans')}) format('woff2');font-weight:200 800}
@font-face{font-family:InterTB;src:url(${font('Inter')}) format('woff2');font-weight:100 900}
@font-face{font-family:Fraunces;src:url(${font('Fraunces')}) format('woff2');font-weight:100 900}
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
.mark{position:absolute!important;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:.075}
.mark img{width:112mm}.mark span{font:800 24pt Jakarta;color:var(--a)}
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
u{text-underline-offset:.15em;font-weight:650}
.body{flex:1;min-width:0}
.num{font-family:Jakarta;font-weight:800;color:var(--a);font-variant-numeric:tabular-nums}
.opts{display:grid;gap:1.100mm 3mm;margin-top:1.600mm}
.c1{grid-template-columns:1fr}.c2{grid-template-columns:1fr 1fr}.c4{grid-template-columns:repeat(4,1fr)}
.opt{display:flex;gap:1.600mm;align-items:flex-start}.key{margin-top:.15mm}.opt:has(img,.fr){align-items:center}
.key{flex:none;width:4.300mm;height:4.300mm;border:.25mm solid #7b8a97;border-radius:50%;font:700 6.600pt/3.800mm InterTB;text-align:center;color:#33414e}
.opt img{height:7.500mm;max-width:100%;display:block}.fig{display:block;max-width:100%;margin-top:1.600mm}
.c2 .opt img{height:5.4mm}.c2 .opt:has(img){padding:.6mm 0}
.opt img,.fig{mix-blend-mode:multiply}
table{border-collapse:collapse;margin-top:1.600mm;font-size:8pt;font-variant-numeric:tabular-nums}
td,th{border:.2mm solid #9fb0bd;padding:.35mm 3.200mm;text-align:center}
footer{margin-top:auto;display:flex;align-items:center;gap:5mm;font-size:6.300pt;line-height:1.35;color:var(--mute)}
footer span{flex:1}footer a{font-weight:700;color:var(--a);font-size:7.500pt}footer .pg{font-size:7.500pt;color:var(--ink)}

.hall{padding:9mm 11mm 6mm}
.hall .mast{display:flex;gap:6mm;align-items:flex-end}
.hall .mast-t{flex:1}.hall h1{font:600 23pt/1.080 Fraunces;margin-top:4mm}.hall .mast p{color:var(--mute);font-size:9.500pt;margin-top:.8mm}
.hall .mast .qr{width:22mm;text-align:center;font-size:7pt;line-height:1.250;font-weight:600}.hall .mast .qr svg{width:22mm;height:22mm;margin-bottom:1.200mm}
.hall .facts{display:flex;justify-content:space-between;border-top:.6mm solid var(--ink);border-bottom:.2mm solid var(--ink);padding:1.600mm 0;margin-top:3.500mm}
.facts small{display:block;font-size:6.800pt;color:var(--mute)}.facts b{font-size:8.800pt;font-weight:650}
.run{display:flex;align-items:center;gap:5mm;font-size:8pt;color:var(--mute)}
.run>span{flex:1;text-align:right}.run>a:last-child{font-weight:650;color:var(--ink)}
.hall .run{border-bottom:.6mm solid var(--ink);padding-bottom:2.500mm}
.hall main{padding:4mm 0 3mm}
.hall .col{justify-content:space-between;gap:3.4mm}.hall .col.short{justify-content:flex-start;gap:5mm}
.hall .col+.col{border-left:.2mm solid var(--line);margin-left:5mm;padding-left:5mm}
.hall .num{width:7mm;letter-spacing:-.04em;font-size:10pt;line-height:1.300}
.tail{border-top:.6mm solid var(--ink);padding:3mm 0 3.500mm}
.tail h2{font-size:10.500pt}
.keybox{display:flex;gap:5mm;align-items:center}.keys{flex:1;display:grid;grid-template-columns:repeat(${Math.min(20, questions.length)},1fr);gap:1.5mm 0;font-size:8pt;color:var(--mute);font-variant-numeric:tabular-nums}
.keys span{text-align:center}.keys b{display:block;color:var(--ink);font-size:9.500pt}
.cta{display:flex;align-items:center;gap:5mm;background:var(--t);margin-top:3mm;padding:3.500mm 4mm}
.cta .qr svg:not(.wa){width:21mm;height:21mm;outline:1.200mm solid #fff}.cta>div:nth-child(2){flex:1}.cta p{margin:.4mm 0 2mm;font-size:8.800pt}
.btn{display:inline-block;background:var(--a);color:#fff;font-weight:700;font-size:8.500pt;padding:1.300mm 3.500mm;border-radius:1mm}
.lnk{font-weight:650;font-size:8.300pt;color:var(--a);margin-left:2.500mm}.wac{display:flex;align-items:center}

.solved header .mast{background:var(--d);color:#fff;padding:8mm 11mm 6mm;display:flex;align-items:center;gap:8mm}
.solved .mast .lockup{color:#fff;font-size:16pt}.solved .mast .lockup img{width:13mm;height:13mm}.solved .mast .lockup i{color:#A5B4FC}
.solved .mast .mast-t{flex:1;text-align:right}.solved h1{font-size:17pt;line-height:1.150;font-weight:800}.solved .mast p{font-size:9pt;color:#d3e2ec;margin-top:.8mm}
.solved .facts{display:flex;justify-content:space-between;background:var(--t);padding:2mm 11mm}
.solved .run{background:var(--d);color:#d3e2ec;padding:3.500mm 11mm}.solved .run .lockup{color:#fff}.solved .run .lockup i{color:#A5B4FC}.solved .run>a:last-child{color:#fff}.solved .run .wa{color:#4ade80}
.solved main{padding:0 0 0 11mm;gap:6mm}
.solved .col{padding:4mm 0 3mm;justify-content:space-between;gap:2mm}.solved .col.short{justify-content:flex-start;gap:4mm}
.solved .item+.item{border-top:.2mm solid var(--line);padding-top:2.600mm}
.solved .num{width:10.5mm;font-size:14.500pt;letter-spacing:-.04em;line-height:1.050}
.topic{font-size:7.300pt;color:var(--mute);font-weight:600;line-height:1.300}
.solved .stem{font-weight:500}
.solved .opt{padding:.7mm 1.400mm;border-radius:1mm}.solved .ok{background:#DDF4E6;font-weight:700}
.solved .ok .key{background:#0F7A43;border-color:#0F7A43;color:#fff}
.sol{margin-top:1.500mm;font-size:8.300pt;color:#33414e;line-height:1.400}.sol b{color:#0F7A43}
aside{width:42mm;background:var(--t);padding:5mm 5mm 4mm;display:flex;flex-direction:column;gap:5mm}
aside .qr svg:not(.wa){width:32mm;height:32mm;outline:1.500mm solid #fff;margin-bottom:3mm}
aside strong{display:block;font:700 8.800pt/1.250 Jakarta}aside .qr span{display:block;font-size:7.300pt;line-height:1.350;color:var(--mute);margin-top:.6mm}
aside nav a{display:block;font-weight:700;font-size:8.300pt;color:var(--a);border-top:.2mm solid #b9d3e1;padding:1.500mm 0}
.rough{flex:1;background:#fff;padding:1.500mm 2mm}.rough small{font-size:7pt;color:var(--mute)}
.solved footer{padding:2.500mm 11mm 5mm;border-top:.2mm solid var(--line)}
`;

  const paginate = `
window.layoutPages=async()=>{
  await document.fonts.ready;
  await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));
  const T=id=>document.getElementById(id).content;
  const book=document.getElementById('book');let cols=[],page;
  const add=n=>{book.append(T(n).cloneNode(true));page=book.lastElementChild;cols=[...page.querySelectorAll('.col')]};
  const over=c=>c.scrollHeight>c.clientHeight+1;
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
  // Closing panel: under the last questions if it fits, otherwise on its own page.
  const t=T('tail').firstElementChild;
  if(t){page.querySelector('main').after(t);if(cols.some(over)){t.remove();add('pn');page.querySelector('main').replaceWith(t)}}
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
