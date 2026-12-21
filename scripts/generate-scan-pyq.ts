/**
 * Usage: npx tsx scripts/generate-scan-pyq.ts <paper.json> <cropDir> [outDir]
 * Light-branded paper from question crops (see lib/pdf/branded/scanTemplate.ts). No answers.
 */
import * as fs from 'fs';
import * as path from 'path';
import { buildScanPyqHtml, type ScanPaper } from '../lib/pdf/branded/scanTemplate.ts';
import { renderBrandedPyqPdf } from '../lib/pdf/branded/render.ts';

const [input, cropDir, outDir = 'pyq-designs'] = process.argv.slice(2);
if (!input || !cropDir) throw new Error('Pass a paper JSON file and the folder of question crops.');

async function main() {
  const paper: ScanPaper = JSON.parse(fs.readFileSync(input, 'utf8'));
  const { pdf, pages } = await renderBrandedPyqPdf(await buildScanPyqHtml(paper, cropDir));
  const file = path.join(outDir, `taiyaribook-${path.basename(input, '.json')}.pdf`);
  fs.writeFileSync(file, pdf);
  console.log(`${file}: ${pages} pages, ${(pdf.length / 1048576).toFixed(1)} MB`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
