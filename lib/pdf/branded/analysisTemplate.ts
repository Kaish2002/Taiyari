/**
 * TaiyariBook: analysis pages to append after an original question booklet, which stays untouched.
 * An answer key page comes first if the paper has one. Then page 1 is the overview, page 2 every topic by subject and difficulty, page 3 the advice and QR links.
 */
import * as fs from 'fs';
import QRCode from 'qrcode';
import { BRAND, EXAM_BRANDS, trackedUrl } from './brand.ts';
import type { ScanPaper, ScanQuestion } from './scanTemplate.ts';

const LEVELS = ['easy', 'medium', 'hard'] as const;
type Level = (typeof LEVELS)[number];
const LABEL: Record<Level, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const dataUri = (file: string, mime: string) => `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;

export async function buildAnalysisHtml(paper: ScanPaper): Promise<string> {
  const { analysis: a, pageMm, questions: qs } = paper;
  if (!a || !pageMm) throw new Error('The paper JSON needs "analysis" and "pageMm".');
  if (a.formats.reduce((s, f) => s + f[1], 0) !== qs.length) throw new Error('The "formats" counts do not add up to the paper.');
  const [W, H] = pageMm;
  const ex = EXAM_BRANDS[paper.exam];
  const link = (p: string) => esc(trackedUrl(p, 'link'));
  const qr = (url: string) => QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: ex.dark, light: '#ffffff' } });
  const [practiceQr, waQr] = await Promise.all([qr(trackedUrl(ex.practicePath, 'qr')), qr(BRAND.whatsapp)]);
  const font = (f: string) => dataUri(`app/fonts/${f}-latin.woff2`, 'font/woff2');

  const dropped = paper.answerKey?.dropped ?? [];
  const droppedIn = (list: ScanQuestion[]) => list.filter((q) => dropped.includes(q.n)).length;
  const droppedText = dropped.map((n) => `Q${n}`).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const worth = (list: ScanQuestion[]) => (dropped.length ? `${list.length - droppedIn(list)} counted` : `${list.length * paper.marks} marks`);
  const ringed = (n: number) => (a.stretch ? n >= a.stretch[0] && n <= a.stretch[1] : dropped.includes(n));
  const ringText = a.stretchText ?? (dropped.length ? `Dropped in the answer key: ${droppedText}` : '');
  const logo = paper.showLogo ? `<a class="logo" href="${link('/')}"><img src="${dataUri('public/logo.png', 'image/jpeg')}" alt="">TaiyariBook</a>` : '';

  const at = (list: ScanQuestion[], l: Level) => list.filter((q) => q.level === l);
  const subjects = [...new Set(qs.map((q) => q.subject))]
    .map((s) => [s, qs.filter((q) => q.subject === s)] as const)
    .sort((x, y) => y[1].length - x[1].length);
  const longest = subjects[0][1].length;
  const segments = (list: ScanQuestion[]) =>
    LEVELS.filter((l) => at(list, l).length)
      .map((l) => `<i class="${l}" style="flex:${at(list, l).length}">${at(list, l).length}</i>`)
      .join('');
  const legend = `<p class="legend">${LEVELS.map((l) => `<span><i class="${l}"></i>${LABEL[l]}</span>`).join('')}</p>`;
  const name = `${paper.examName} ${paper.year}, ${paper.paper}`;

  const overview = `<div class="hero">${logo}<p>${esc(name)}, Set ${paper.set}</p><h1>${esc(a.headline)}</h1><p class="sum">${esc(a.summary)}</p>
      <div class="total">${LEVELS.map((l) => {
        const n = at(qs, l).length;
        return `<div style="flex:${n}"><b>${n}</b><span>${LABEL[l]}</span><i class="${l}"></i><small>${worth(at(qs, l))}</small></div>`;
      }).join('')}</div></div>
    <div class="cols"><section><h2>Questions by subject</h2>${legend}<div class="bars">${subjects
      .map(([s, list]) => `<div><p><span>${esc(s)}</span><b>${list.length}</b></p><div class="bar" style="width:${(100 * list.length) / longest}%">${segments(list)}</div></div>`)
      .join('')}</div></section>
    <section><h2>The paper, question by question</h2><div class="map">${qs
      .map((q) => `<i class="${q.level}${ringed(q.n) ? ' on' : ''}">${q.n}</i>`)
      .join('')}</div>${ringText && `<p class="note"><i class="ring"></i>${esc(ringText)}</p>`}</section></div>
    <section class="formats"><h2>${esc(a.formatTitle)}</h2><div>${a.formats
      .map(([label, n, note]) => `<div style="flex:${n}"><b>${n}</b><strong>${esc(label)}</strong><span>${esc(note)}</span></div>`)
      .join('')}</div></section>`;

  // Neighbouring questions on the same topic (one passage) share a line.
  const topics = (list: ScanQuestion[]) => {
    const rows: { n: number[]; topic: string }[] = [];
    for (const q of list) {
      const last = rows[rows.length - 1];
      if (last?.topic === q.topic) last.n.push(q.n);
      else rows.push({ n: [q.n], topic: q.topic });
    }
    return rows.map((t) => `<p><b>${t.n.join(', ')}</b> ${esc(t.topic)}</p>`).join('') || '<p class="none">None</p>';
  };
  const matrix = `${logo}<h1 class="h">What was asked, subject by subject</h1>
    <div class="mx head"><span>Question, topic</span>${LEVELS.map((l) => `<b><i class="${l}"></i>${LABEL[l]}</b>`).join('')}</div>
    ${subjects
      .map(
        ([s, list]) => `<div class="mx"><h3>${esc(s)}<small>${list.length} questions${dropped.length ? (droppedIn(list) ? `, ${droppedIn(list)} dropped` : '') : `, ${worth(list)}`}</small></h3>${LEVELS.map(
          (l) => `<div>${topics(at(list, l))}</div>`
        ).join('')}</div>`
      )
      .join('')}`;

  const next = `${logo}<h1 class="h">What this paper tells you</h1><div class="tips">${a.takeaways
    .map(([h, t]) => `<div><h3>${esc(h)}</h3><p>${esc(t)}</p></div>`)
    .join('')}</div>
    <section class="score"><h2>Score yourself</h2><p>Check your answers against ${paper.answerKey ? 'the answer key' : 'an answer key'}, then fill this in. Score = right × ${paper.marks} − wrong × ${(paper.marks / 3).toFixed(2)}.${dropped.length ? ` ${droppedText} are left out because the key drops them.` : ''}</p>
      <table><tr><th>Subject</th><th>Questions</th><th>Right</th><th>Wrong</th><th>Left blank</th><th>Score</th></tr>${subjects
        .map(([s, list]) => `<tr><td>${esc(s)}</td><td>${list.length - droppedIn(list)}</td><td></td><td></td><td></td><td></td></tr>`)
        .join('')}<tr class="sum"><td>Total</td><td>${qs.length - dropped.length}</td><td></td><td></td><td></td><td></td></tr></table></section>
    <div class="cta"><h1>Now put it into practice</h1>
      <div class="qrs"><a class="qr" href="${link(ex.practicePath)}">${practiceQr}</a><div><h3>UPSC practice questions</h3><p>Scan, or tap the button, to practise on ${BRAND.siteLabel}.</p><a class="btn" href="${link(ex.practicePath)}">Practise UPSC</a></div>
      <a class="qr" href="${BRAND.whatsapp}">${waQr}</a><div><h3>WhatsApp channel</h3><p>New papers and exam updates, as they come out.</p><a class="btn" href="${BRAND.whatsapp}">Join WhatsApp channel</a></div></div>
      <div class="more"><a href="${link(ex.setsPath)}"><b>Practice sets</b><span>Timed sets by subject and topic</span></a><a href="${link(ex.papersPath)}"><b>More UPSC papers</b><span>Previous year papers</span></a></div></div>
    <p class="legal">Analysis by TaiyariBook. Subjects and difficulty are our own estimate, not UPSC data. The question paper belongs to ${ex.bodyShort}; TaiyariBook is not affiliated with ${ex.bodyShort}.</p>`;

  const bodies = [overview, matrix, next];
  const keyPage = paper.answerKey
    ? `<section class="page key"><main>${logo}<h1 class="h">Answer key, Set ${paper.set}</h1><img src="${dataUri(paper.answerKey.image, 'image/png')}" alt="">${
        dropped.length ? `<p>X marks a dropped question: ${droppedText}.</p>` : ''
      }</main><footer><span></span><a href="${link('/')}">${BRAND.siteLabel}</a><span>Answer key</span></footer></section>`
    : '';
  const pages = keyPage + bodies
    .map(
      (b, i) => `<section class="page p${i + 1}"><main>${b}</main><footer><span>Difficulty is TaiyariBook’s estimate</span><a href="${link('/')}">${BRAND.siteLabel}</a><span>Analysis ${i + 1} of ${bodies.length}</span></footer></section>`
    )
    .join('');

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(name)}: analysis</title><style>
@font-face{font-family:Jakarta;src:url(${font('PlusJakartaSans')}) format('woff2');font-weight:200 800}
@font-face{font-family:InterTB;src:url(${font('Inter')}) format('woff2');font-weight:100 900}
@page{size:${W}mm ${H}mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
:root{--d:${ex.dark};--easy:#F0C4B8;--medium:#C05A50;--hard:#5E1119;--ink:#231416;--mute:#6A5557;--line:#DDD0D0;--cell:${qs.length > 90 ? 7.2 : 9.4}mm;--bar:${subjects.length > 6 ? 4.6 : 7.4}mm}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:400 8.800pt/1.42 InterTB,sans-serif;color:var(--ink)}
i{font-style:normal}a{color:inherit}
h1,h2,h3{font-family:Jakarta;letter-spacing:-.015em;line-height:1.15;text-wrap:balance}
.page{width:${W}mm;height:${H}mm;padding:0 12mm 7mm;display:flex;flex-direction:column;overflow:hidden;break-after:page;position:relative}
.page:last-child{break-after:auto}
main{flex:1;min-height:0;display:flex;flex-direction:column}
footer{flex:none;display:grid;grid-template-columns:1fr auto 1fr;font-size:7pt;color:var(--mute);padding-top:3mm}footer :last-child{text-align:right}footer a{font-weight:700;color:var(--ink)}
.easy{background:var(--easy);color:var(--ink)}.medium{background:var(--medium);color:#fff}.hard{background:var(--hard);color:#fff}
.hero{margin:0 -12mm;padding:12mm 12mm 8mm;background:var(--d);color:#fff}
.hero>p{color:#EBD3D3}.hero h1{font-size:27pt;font-weight:750;max-width:145mm;margin:2.500mm 0 3mm}.hero .sum{font-size:10pt;max-width:140mm;color:#F6EAEA}
.total{display:flex;gap:1mm;margin-top:7mm}.total b{font:750 22pt/1 Jakarta}.total span{margin-left:1.800mm;font-weight:600;font-size:9.500pt}.total i{display:block;height:4mm;margin:2mm 0 1.300mm}.total .hard{background:#A32634}.total small{font-size:8pt;color:#EBD3D3}
h2{font-size:12.500pt}
.cols{display:grid;grid-template-columns:1fr 78mm;gap:10mm;margin-top:8mm}
.legend{display:flex;gap:4mm;font-size:8pt;margin:2mm 0 2.500mm}.legend i{display:inline-block;width:3mm;height:3mm;margin-right:1.300mm;vertical-align:-.4mm}
.bars{display:grid;gap:${subjects.length > 6 ? 2.1 : 4}mm}.bars p{display:flex;justify-content:space-between;font-size:8.500pt;line-height:1.3}.bars b{font-variant-numeric:tabular-nums}
.bar{display:flex;gap:.4mm;height:var(--bar);margin-top:.6mm}.bar i{font:650 7pt/var(--bar) InterTB;padding-left:1.200mm;min-width:3.600mm}
.map{display:grid;grid-template-columns:repeat(10,1fr);gap:.8mm;margin-top:3mm}.map i{font:600 7pt/var(--cell) InterTB;height:var(--cell);text-align:center;font-variant-numeric:tabular-nums}
.map .on{box-shadow:0 0 0 .8mm var(--ink)}
.note{display:flex;gap:2mm;align-items:center;margin-top:3mm;font-size:8.500pt}.ring{flex:none;width:3.400mm;height:3.400mm;border:.5mm solid var(--ink)}
.formats{margin-top:auto;padding:5mm 0 3mm}.formats>div{display:flex;gap:4mm;margin-top:3mm}.formats>div>div{min-width:38mm;border-top:1.200mm solid var(--d);padding-top:2mm}
.formats b{display:block;font:750 20pt/1 Jakarta}.formats strong{display:block;font-weight:650;margin-top:1.400mm}.formats span{color:var(--mute);font-size:8pt;line-height:1.35;display:block}
.p2,.p3{padding-top:11mm}.h{font-size:21pt;font-weight:750}.p2 .h{margin-bottom:4mm}
.mx{display:grid;grid-template-columns:32mm 1fr 1.18fr 1.06fr;column-gap:3mm;padding:${qs.length > 90 ? 1 : 2.4}mm 0;border-top:.2mm solid var(--line)}
.mx.head{border-top:0;padding:0 0 1.600mm;border-bottom:.4mm solid var(--ink)}.mx.head span{font-size:7.300pt;color:var(--mute)}.mx.head+.mx{border-top:0}.mx.head i{display:inline-block;width:3mm;height:3mm;margin-right:1.500mm;vertical-align:-.4mm}
.mx h3{font-size:9.500pt}.mx small{display:block;font:400 7.300pt/1.4 InterTB;color:var(--mute);letter-spacing:0;margin-top:.6mm}
.mx div p{font-size:${qs.length > 90 ? 7.2 : 7.9}pt;line-height:${qs.length > 90 ? 1.25 : 1.42};padding-left:5.600mm;text-indent:-5.600mm}.mx div p b{display:inline-block;min-width:5.600mm;padding-right:1mm;text-indent:0;font-variant-numeric:tabular-nums}.mx div .none{padding:0;text-indent:0;color:var(--mute)}
.tips{display:grid;grid-template-columns:1fr 1fr;gap:5mm 10mm;margin-top:6mm}.tips h3{font-size:12pt;padding-top:2.600mm;border-top:.5mm solid var(--ink)}.tips p{font-size:9pt;line-height:1.45;margin-top:1.200mm}
.score{margin:auto 0}.score>p{color:var(--mute);margin:1mm 0 2mm}.score table{width:100%;border-collapse:collapse}.score th{font-size:7.800pt;color:var(--mute);font-weight:600;text-align:left}.score td,.score th{border-bottom:.2mm solid #B9A6A7;height:${subjects.length > 6 ? 5.3 : 7}mm;font-size:8.300pt}.score td+td,.score th+th{border-left:.2mm solid #B9A6A7;padding-left:2mm;width:22mm}.score .sum td{font-weight:700;border-bottom:.5mm solid var(--ink)}
.cta{margin:0 -12mm;padding:7mm 12mm;background:var(--d);color:#fff}.cta h1{font-size:19pt}
.qrs{display:grid;grid-template-columns:31mm 1fr 31mm 1fr;gap:5mm;margin-top:4mm;align-items:center}.qr{display:block;background:#fff;padding:2.500mm}.qr svg{display:block;width:100%}
.qrs h3{font-size:11.500pt}.qrs p{font-size:8.500pt;color:#F6EAEA;margin:1.200mm 0 2.600mm}
.btn{display:inline-block;background:#fff;color:var(--d);font-weight:700;font-size:8.500pt;text-decoration:none;padding:1.700mm 3mm;border-radius:1mm;white-space:nowrap}
.more{display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-top:5mm}.more a{text-decoration:none;border-top:.25mm solid #9B6A6E;padding-top:2.400mm}.more b{display:block;font-size:10pt;text-decoration:underline;text-underline-offset:.18em}.more span{font-size:8.500pt;color:#EBD3D3}
.legal{font-size:7.300pt;color:var(--mute);margin-top:4mm}
.logo{position:absolute;right:12mm;top:10mm;display:flex;align-items:center;gap:2mm;font:750 11pt/1 Jakarta;text-decoration:none}.logo img{width:9mm;height:9mm;border-radius:50%}
.key{padding-top:11mm}.key main>img{width:100%;max-height:212mm;object-fit:contain;margin-top:8mm}.key main>p{margin-top:4mm;font-size:9.500pt}
.p3 footer span:first-child{visibility:hidden}
</style></head><body>${pages}<script>
window.layoutPages=async()=>{await document.fonts.ready;const p=[...document.querySelectorAll('.page')];
return{pages:p.length,oversized:p.flatMap((s,i)=>{const m=s.querySelector('main');return m.scrollHeight>m.clientHeight+1||s.scrollWidth>s.clientWidth+1?['page '+(i+1)+' by '+(m.scrollHeight-m.clientHeight)+'px']:[]})}}
</script></body></html>`;
}
