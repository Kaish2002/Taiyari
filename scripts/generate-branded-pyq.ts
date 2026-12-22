/**
 * Usage: npx tsx scripts/generate-branded-pyq.ts <paper.json> [outDir] [hall|solved] [maxQuestions]
 * Without a design name, both are generated. Image paths are relative to the JSON file.
 */
import * as fs from 'fs';
import * as path from 'path';
import { buildBrandedPyqHtml, type BrandedDesign, type BrandedPaper } from '../lib/pdf/branded/template.ts';
import { renderBrandedPyqPdf } from '../lib/pdf/branded/render.ts';

const [input, outDir = 'pyq-designs', only, max] = process.argv.slice(2);
if (!input) throw new Error('Pass a paper JSON file.');
if (only && only !== 'hall' && only !== 'solved') throw new Error(`Unknown design "${only}". Use hall or solved.`);

const paper: BrandedPaper = JSON.parse(fs.readFileSync(input, 'utf8'));
const embed = (ref?: string | null) =>
  ref && !/^(data|https?):/.test(ref)
    ? `data:image/${ref.endsWith('.svg') ? 'svg+xml' : 'png'};base64,${fs.readFileSync(path.join(path.dirname(input), ref)).toString('base64')}`
    : ref;
if (max) paper.questions = paper.questions.slice(0, Number(max));
for (const q of paper.questions) {
  q.imageUrl = embed(q.imageUrl);
  q.hallImageUrl = embed(q.hallImageUrl) ?? undefined;
  for (const o of q.options) o.imageUrl = embed(o.imageUrl);
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  for (const design of (only ? [only] : ['hall', 'solved']) as BrandedDesign[]) {
    const { pdf, pages } = await renderBrandedPyqPdf(await buildBrandedPyqHtml(paper, design));
    const file = path.join(outDir, `taiyaribook-${path.basename(input, '.json')}-${design}.pdf`);
    fs.writeFileSync(file, pdf);
    console.log(`${file}: ${pages} pages, ${(pdf.length / 1024).toFixed(0)} KB`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
