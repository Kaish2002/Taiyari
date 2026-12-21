/**
 * Usage: npx tsx scripts/generate-paper-analysis.ts <paper.json> [outDir]
 * Writes the analysis pages only. Add them to the original paper with scripts/append-pages.py.
 */
import * as fs from 'fs';
import * as path from 'path';
import { buildAnalysisHtml } from '../lib/pdf/branded/analysisTemplate.ts';
import { renderBrandedPyqPdf } from '../lib/pdf/branded/render.ts';

const [input, outDir = 'pyq-designs/analysis'] = process.argv.slice(2);
if (!input) throw new Error('Pass a paper JSON file.');

async function main() {
  const { pdf, pages } = await renderBrandedPyqPdf(await buildAnalysisHtml(JSON.parse(fs.readFileSync(input, 'utf8'))));
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, `${path.basename(input, '.json')}-analysis.pdf`);
  fs.writeFileSync(file, pdf);
  console.log(`${file}: ${pages} pages, ${(pdf.length / 1024).toFixed(0)} KB`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
