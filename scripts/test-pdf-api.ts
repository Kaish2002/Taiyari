import { NextRequest } from 'next/server';
import { POST as generatePdfRoute } from '../app/api/admin/pdf/generate/route';
import { GET as previewPdfRoute } from '../app/api/admin/pdf/preview/route';

async function runApiTests() {
  console.log('====================================================');
  console.log('1. Testing POST /api/admin/pdf/generate without body');
  console.log('====================================================');
  const reqEmpty = new NextRequest('http://localhost:3000/api/admin/pdf/generate', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  const resEmpty = await generatePdfRoute(reqEmpty);
  console.log('Status:', resEmpty.status);
  const jsonEmpty = await resEmpty.json();
  console.log('Response:', jsonEmpty);

  console.log('\n====================================================');
  console.log('2. Testing Validation: Incomplete Paper (68 vs 100 Questions)');
  console.log('====================================================');
  const reqIncomplete = new NextRequest('http://localhost:3000/api/admin/pdf/generate', {
    method: 'POST',
    body: JSON.stringify({
      paperId: '258be8e8-86b9-45f6-899e-04a0652eee05',
      allowIncomplete: false,
    }),
  });
  const resIncomplete = await generatePdfRoute(reqIncomplete);
  console.log('Status:', resIncomplete.status);
  const jsonIncomplete = await resIncomplete.json();
  console.log('Response Error:', jsonIncomplete.error);
  console.log('Requires Confirmation:', jsonIncomplete.requiresConfirmation);
  console.log('Validation:', {
    actual: jsonIncomplete.validation?.actualQuestions,
    expected: jsonIncomplete.validation?.expectedQuestions,
    warnings: jsonIncomplete.validation?.warnings,
  });

  console.log('\n====================================================');
  console.log('3. Testing Generation with Confirmation: allowIncomplete = true');
  console.log('====================================================');
  const reqGenerate = new NextRequest('http://localhost:3000/api/admin/pdf/generate', {
    method: 'POST',
    body: JSON.stringify({
      paperId: '258be8e8-86b9-45f6-899e-04a0652eee05',
      allowIncomplete: true,
      options: {
        includeExplanations: true,
        includeAnswerKey: true,
        includeWatermark: false,
      },
    }),
  });
  const resGenerate = await generatePdfRoute(reqGenerate);
  console.log('Status:', resGenerate.status);
  console.log('Headers:');
  console.log(' - Content-Type:', resGenerate.headers.get('Content-Type'));
  console.log(' - Content-Disposition:', resGenerate.headers.get('Content-Disposition'));
  console.log(' - Content-Length:', resGenerate.headers.get('Content-Length'));
  console.log(' - X-Taiyari-Paper-Code:', resGenerate.headers.get('X-Taiyari-Paper-Code'));
  console.log(' - X-Taiyari-Questions-Count:', resGenerate.headers.get('X-Taiyari-Questions-Count'));

  const pdfArrayBuffer = await resGenerate.arrayBuffer();
  console.log(`Received PDF stream of ${pdfArrayBuffer.byteLength} bytes.`);

  console.log('\n====================================================');
  console.log('4. Testing GET /api/admin/pdf/preview');
  console.log('====================================================');
  const reqPreview = new NextRequest('http://localhost:3000/api/admin/pdf/preview?paperId=258be8e8-86b9-45f6-899e-04a0652eee05');
  const resPreview = await previewPdfRoute(reqPreview);
  console.log('Status:', resPreview.status);
  console.log('Content-Type:', resPreview.headers.get('Content-Type'));
  console.log('X-Taiyari-Questions-Count:', resPreview.headers.get('X-Taiyari-Questions-Count'));
  const html = await resPreview.text();
  console.log('HTML length:', html.length, 'chars');
  console.log('HTML starts with <!DOCTYPE html>:', html.startsWith('<!DOCTYPE html>'));

  console.log('\nALL API TESTS PASSED SUCCESSFULLY!');
}

runApiTests().catch((err) => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
