import * as fs from 'fs';
import * as path from 'path';
import { getPdfDocumentDataForPyq } from '../lib/pdf/adapters/supabasePyqAdapter';
import { validatePaperForPdf } from '../lib/pdf/validation/paperValidator';
import { buildStandalonePdfHtml } from '../lib/pdf/htmlBuilder';
import { generatePdfFromHtml, generatePdfFilename } from '../lib/pdf/pdfGenerator';

async function main() {
  const paperId = process.argv[2] || '258be8e8-86b9-45f6-899e-04a0652eee05';
  console.log(`Fetching live paper data from Supabase for ID: ${paperId}...`);

  const data = await getPdfDocumentDataForPyq(paperId);

  console.log(`Loaded: ${data.meta.examName} ${data.meta.tier || ''} (${data.meta.examDate || '2024'} - ${data.meta.shift || 'Shift 1'})`);
  console.log(`Total sections: ${data.sections.length}, Total questions: ${data.meta.totalQuestions}`);

  // Validation Check
  const validation = validatePaperForPdf(data);
  console.log(`Paper validation result: ${validation.valid ? 'VALID' : 'INVALID'}`);
  if (validation.warnings.length > 0) {
    console.log('Warnings:', validation.warnings);
  }
  if (validation.errors.length > 0) {
    console.error('Errors:', validation.errors);
  }

  console.log('Compiling standalone HTML...');
  const html = buildStandalonePdfHtml(data, {
    includeExplanations: true,
    includeAnswerKey: true,
    includeWatermark: true,
  });

  const outDir = path.join(process.cwd(), 'scratch_tmp');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const htmlPath = path.join(outDir, 'SSC-CGL-2024-Tier1-Shift1.html');
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log(`HTML saved to: ${htmlPath} (${(html.length / 1024).toFixed(1)} KB)`);

  console.log('Rendering PDF via managed Chromium engine...');
  const pdfBuffer = await generatePdfFromHtml(html);

  const filename = generatePdfFilename(data.meta);
  const pdfPath = path.join(outDir, filename);
  fs.writeFileSync(pdfPath, pdfBuffer);

  console.log(`PDF successfully generated! Size: ${(pdfBuffer.length / 1024).toFixed(1)} KB`);
  console.log(`Saved to: ${pdfPath}`);
}

main().catch((err) => {
  console.error('Error generating PDF HTML:', err);
  process.exit(1);
});
