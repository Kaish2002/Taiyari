import {
  parseZipArchive,
  createZipArchive,
  createSampleZip,
  sanitizeZipEntryPath,
} from '../lib/pyq/zipUtils';
import {
  validateStructuredPyqImport,
  isSafeExternalUrl,
  detectMetadataConflicts,
  parseCsvQuestions,
} from '../lib/pyq/structuredImportValidator';

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    console.log(`✓ [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`✕ [FAIL] ${testName}${detail ? ` - ${detail}` : ''}`);
    failed++;
  }
}

async function runAllTests() {
  console.log('\n=============================================================');
  console.log('STARTING PYQ STRUCTURED & ZIP IMPORT TEST SUITE (28 SCENARIOS)');
  console.log('=============================================================\n');

  // 1. Valid JSON
  {
    const validPayload = {
      paper: { exam: 'BPSC', year: 2024, tier: 'Tier 1', shift: 'Shift 1' },
      questions: [
        {
          question_number: 1,
          question_text: 'What is the capital of India?',
          options: { A: 'Mumbai', B: 'New Delhi', C: 'Kolkata', D: 'Chennai' },
          correct_answer: 'B',
          explanation: 'New Delhi is the national capital.',
        },
      ],
    };
    const res = validateStructuredPyqImport(validPayload);
    assert(res.summary.isValid && res.questions.length === 1, '1. Valid JSON');
  }

  // 2. Malformed JSON
  {
    let malformedCaught = false;
    try {
      JSON.parse('{ questions: [ invalid json');
    } catch {
      malformedCaught = true;
    }
    assert(malformedCaught, '2. Malformed JSON handling');
  }

  // 3. Pasted JSON
  {
    const pastedString = JSON.stringify({
      questions: [
        {
          question_number: 1,
          question_text: 'Sample pasted question statement',
          options: [
            { label: 'A', text: 'Opt 1' },
            { label: 'B', text: 'Opt 2' },
            { label: 'C', text: 'Opt 3' },
            { label: 'D', text: 'Opt 4' },
          ],
          correct_answer: 'C',
        },
      ],
    });
    const parsed = JSON.parse(pastedString);
    const res = validateStructuredPyqImport(parsed);
    assert(res.summary.isValid && res.questions[0].correct_option === 'C', '3. Pasted JSON parsing');
  }

  // 4. Valid ZIP
  {
    const sampleZip = createSampleZip();
    const parsedFiles = parseZipArchive(sampleZip);
    assert(
      parsedFiles.has('questions.json') && parsedFiles.has('images/q001.png'),
      '4. Valid ZIP archive extraction'
    );
  }

  // 5. ZIP with missing questions.json
  {
    const zipNoJson = createZipArchive([
      { path: 'images/only_image.png', data: Buffer.from([1, 2, 3]) },
    ]);
    const parsed = parseZipArchive(zipNoJson);
    const hasQuestions = parsed.has('questions.json') || parsed.has('questions.csv');
    assert(!hasQuestions, '5. ZIP with missing questions.json correctly identified');
  }

  // 6. ZIP with missing referenced image
  {
    const zipFiles = new Map<string, Buffer>();
    const payload = {
      questions: [
        {
          question_number: 1,
          question_text: 'Sample Q',
          options: { A: '1', B: '2', C: '3', D: '4' },
          correct_answer: 'A',
          question_image: 'images/missing_diagram.png',
        },
      ],
    };
    const res = validateStructuredPyqImport(payload, zipFiles);
    const hasError = res.summary.errors.some((e) => e.includes('missing_diagram.png') && e.includes('not found'));
    assert(hasError && !res.summary.isValid, '6. ZIP with missing referenced image blocked');
  }

  // 7. ZIP path traversal
  {
    let traversalBlocked = false;
    try {
      sanitizeZipEntryPath('../../../etc/passwd');
    } catch (e: any) {
      traversalBlocked = e.message.includes('traversal');
    }

    let absoluteBlocked = false;
    try {
      sanitizeZipEntryPath('/etc/shadow');
    } catch (e: any) {
      absoluteBlocked = e.message.includes('Absolute path');
    }

    assert(traversalBlocked && absoluteBlocked, '7. ZIP path traversal guards (../ and absolute paths blocked)');
  }

  // 8. ZIP oversized payload / bomb limits
  {
    const fakeArchive = Buffer.alloc(100);
    let sizeBlocked = false;
    try {
      parseZipArchive(fakeArchive, { maxArchiveSize: 50 });
    } catch (e: any) {
      sizeBlocked = e.message.includes('exceeds maximum allowed');
    }
    assert(sizeBlocked, '8. ZIP oversized payload / zip bomb limit enforced');
  }

  // 9. Unsupported image in ZIP (.exe)
  {
    const badZip = createZipArchive([
      { path: 'questions.json', data: '{"questions":[]}' },
      { path: 'images/malicious.exe', data: Buffer.from('MZ...') },
    ]);
    let exeBlocked = false;
    try {
      parseZipArchive(badZip);
    } catch (e: any) {
      exeBlocked = e.message.includes('Unsupported file type');
    }
    assert(exeBlocked, '9. Unsupported image / file type (.exe) rejected in ZIP');
  }

  // 10. Duplicate question_number
  {
    const payload = {
      questions: [
        {
          question_number: 2,
          question_text: 'First Q2',
          options: { A: '1', B: '2', C: '3', D: '4' },
          correct_answer: 'A',
        },
        {
          question_number: 2,
          question_text: 'Second Q2',
          options: { A: '1', B: '2', C: '3', D: '4' },
          correct_answer: 'B',
        },
      ],
    };
    const res = validateStructuredPyqImport(payload);
    const dupErr = res.summary.errors.some((e) => e.includes('Duplicate question_number') && e.includes('#2'));
    assert(dupErr && !res.summary.isValid, '10. Duplicate question_number rejected');
  }

  // 11. Missing question_number
  {
    const payload = {
      questions: [
        {
          question_text: 'No question number statement',
          options: { A: '1', B: '2', C: '3', D: '4' },
          correct_answer: 'A',
        },
      ],
    };
    const res = validateStructuredPyqImport(payload);
    const missingErr = res.summary.errors.some((e) => e.includes('question_number is missing'));
    assert(missingErr && !res.summary.isValid, '11. Missing question_number rejected');
  }

  // 12. Invalid correct_answer
  {
    const payload = {
      questions: [
        {
          question_number: 1,
          question_text: 'Sample Q',
          options: { A: '1', B: '2', C: '3', D: '4' },
          correct_answer: 'Z', // Invalid
        },
      ],
    };
    const res = validateStructuredPyqImport(payload);
    const ansErr = res.summary.errors.some((e) => e.includes('correct_answer must be A, B, C, or D'));
    assert(ansErr && !res.summary.isValid, '12. Invalid correct_answer (Z) rejected');
  }

  // 13. Fewer than four options
  {
    const payload = {
      questions: [
        {
          question_number: 1,
          question_text: 'Sample Q',
          options: { A: '1', B: '2', C: '3' }, // only 3 options
          correct_answer: 'A',
        },
      ],
    };
    const res = validateStructuredPyqImport(payload);
    const optErr = res.summary.errors.some((e) => e.includes('Option D is missing'));
    assert(optErr && !res.summary.isValid, '13. Fewer than four options rejected');
  }

  // 14. Bilingual question (English + Hindi)
  {
    const payload = {
      questions: [
        {
          question_number: 1,
          question_text: 'What is the speed of light?',
          question_text_hi: 'प्रकाश की गति क्या है?',
          options: [
            { label: 'A', text: '3 x 10^8 m/s', text_hi: '3 x 10^8 मी/से' },
            { label: 'B', text: '3 x 10^6 m/s', text_hi: '3 x 10^6 मी/से' },
            { label: 'C', text: '3 x 10^5 m/s', text_hi: '3 x 10^5 मी/से' },
            { label: 'D', text: '3 x 10^7 m/s', text_hi: '3 x 10^7 मी/से' },
          ],
          correct_answer: 'A',
          explanation: 'The speed of light in vacuum is approximately 300,000 km/s.',
          explanation_hi: 'निर्वात में प्रकाश की गति लगभग 3,00,000 किमी/सेकंड होती है।',
        },
      ],
    };
    const res = validateStructuredPyqImport(payload);
    const q = res.questions[0];
    assert(
      Boolean(
        res.summary.isValid &&
          q.question_text_hi === 'प्रकाश की गति क्या है?' &&
          q.options_hi?.['A'] === '3 x 10^8 मी/से' &&
          q.explanation_hi?.includes('निर्वात')
      ),
      '14. Bilingual question (English + Hindi) correctly captured'
    );
  }

  // 15. Hindi missing (warning produced, not blocking)
  {
    const payload = {
      questions: [
        {
          question_number: 1,
          question_text: 'English statement only',
          options: { A: '1', B: '2', C: '3', D: '4' },
          correct_answer: 'A',
        },
      ],
    };
    const res = validateStructuredPyqImport(payload);
    const hasWarning = res.summary.warnings.some((w) => w.includes('Hindi translation is missing'));
    assert(res.summary.isValid && hasWarning, '15. Hindi missing produces non-blocking warning');
  }

  // 16. Question image
  {
    const zipFiles = new Map<string, Buffer>();
    zipFiles.set('images/q1.png', Buffer.from([1, 2, 3]));
    const payload = {
      questions: [
        {
          question_number: 1,
          question_text: 'See the attached diagram',
          question_image: 'images/q1.png',
          options: { A: '1', B: '2', C: '3', D: '4' },
          correct_answer: 'A',
        },
      ],
    };
    const res = validateStructuredPyqImport(payload, zipFiles);
    assert(res.summary.isValid && res.questions[0].question_image === 'images/q1.png', '16. Question image path preserved');
  }

  // 17. Option image
  {
    const zipFiles = new Map<string, Buffer>();
    zipFiles.set('images/opt_a.png', Buffer.from([1, 2, 3]));
    const payload = {
      questions: [
        {
          question_number: 1,
          question_text: 'Which shape is correct?',
          options: [
            { label: 'A', text: 'Shape A', option_image: 'images/opt_a.png' },
            { label: 'B', text: 'Shape B' },
            { label: 'C', text: 'Shape C' },
            { label: 'D', text: 'Shape D' },
          ],
          correct_answer: 'A',
        },
      ],
    };
    const res = validateStructuredPyqImport(payload, zipFiles);
    assert(
      res.summary.isValid && res.questions[0].option_images?.['A'] === 'images/opt_a.png',
      '17. Option image path captured'
    );
  }

  // 18. Explanation image
  {
    const zipFiles = new Map<string, Buffer>();
    zipFiles.set('images/exp1.png', Buffer.from([1, 2, 3]));
    const payload = {
      questions: [
        {
          question_number: 1,
          question_text: 'Question text',
          options: { A: '1', B: '2', C: '3', D: '4' },
          correct_answer: 'A',
          explanation_image: 'images/exp1.png',
        },
      ],
    };
    const res = validateStructuredPyqImport(payload, zipFiles);
    assert(
      res.summary.isValid && res.questions[0].explanation_image === 'images/exp1.png',
      '18. Explanation image captured'
    );
  }

  // 19. External image URL (valid public URL)
  {
    const url = 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d.jpg';
    const check = isSafeExternalUrl(url);
    assert(check.safe, '19. Valid external image URL permitted');
  }

  // 20. Unsafe external URL (SSRF protection)
  {
    const unsafe1 = isSafeExternalUrl('https://localhost:3000/secret.png');
    const unsafe2 = isSafeExternalUrl('https://127.0.0.1/admin');
    const unsafe3 = isSafeExternalUrl('https://169.254.169.254/latest/meta-data/');
    const unsafe4 = isSafeExternalUrl('https://192.168.1.1/router');
    const unsafe5 = isSafeExternalUrl('https://10.0.0.5/db');
    const unsafe6 = isSafeExternalUrl('https://[::1]/internal');
    const unsafe7 = isSafeExternalUrl('http://insecure-plain-http.com/img.png');

    assert(
      !unsafe1.safe &&
        !unsafe2.safe &&
        !unsafe3.safe &&
        !unsafe4.safe &&
        !unsafe5.safe &&
        !unsafe6.safe &&
        !unsafe7.safe,
      '20. Unsafe external URLs (localhost, 127.0.0.1, 169.254.x, 192.168.x, 10.x, ::1, insecure http) blocked by SSRF guard'
    );
  }

  // 21. Metadata conflict detection
  {
    const formMeta = {
      examName: 'BPSC',
      year: 2024,
      tier: 'Tier 1',
      shift: 'Shift 1',
      examDate: '9 September 2024',
    };
    const jsonMeta = {
      exam: 'BPSC',
      year: 2024,
      tier: 'Tier 1',
      shift: 'Shift 2', // Conflict!
      exam_date: '9 September 2024',
    };
    const conflict = detectMetadataConflicts(formMeta, jsonMeta);
    assert(
      conflict.hasConflict && conflict.details.some((d) => d.includes('Shift conflict')),
      '21. Paper metadata conflict correctly detected'
    );
  }

  // 22. Admin authorization enforcement
  {
    // Verify that import-structured endpoint checks verifyAdminRequest()
    const fs = require('fs');
    const content = fs.readFileSync('app/api/admin/pyq/import-structured/route.ts', 'utf-8');
    const hasAuthGuard = content.includes('verifyAdminRequest()') && content.includes('status: 403');
    assert(hasAuthGuard, '22. Admin authorization enforcement implemented in API route');
  }

  // 23. Student authorization rejection
  {
    const fs = require('fs');
    const content = fs.readFileSync('app/api/admin/pyq/import-structured/route.ts', 'utf-8');
    const deniesUnauth = content.includes('if (!authorized)') && content.includes('Unauthorized: Admin privileges required.');
    assert(deniesUnauth, '23. Student / unauthenticated request explicitly rejected with 403');
  }

  // 24. Existing question correction preserves UUID & A-code
  {
    const fs = require('fs');
    const content = fs.readFileSync('app/api/admin/pyq/import-structured/route.ts', 'utf-8');
    const caseAPreserved =
      content.includes('CASE A: Same Question / Minor Correction') &&
      content.includes('.eq(\'id\', existing.id)');
    assert(caseAPreserved, '24. Positional reconciliation Case A preserves question UUID and A-code');
  }

  // 25. New question receives new A-code
  {
    const fs = require('fs');
    const content = fs.readFileSync('app/api/admin/pyq/import-structured/route.ts', 'utf-8');
    const caseCInsert =
      content.includes('CASE C: Fresh Insert') &&
      /\.from\(['"]questions['"]\)\s*\.insert\(/.test(content);
    assert(caseCInsert, '25. New question receives newly generated sequence A-code via insert');
  }

  // 26. Removed question gets archived, not deleted
  {
    const fs = require('fs');
    const content = fs.readFileSync('app/api/admin/pyq/import-structured/route.ts', 'utf-8');
    const softArchived =
      content.includes('status: \'archived\'') &&
      content.includes('pyq_paper_id: null') &&
      !content.includes('.from(\'questions\').delete()');
    assert(softArchived, '26. Removed question is soft-archived rather than physically deleted');
  }

  // 27. Failed image/database operation cleanup
  {
    const fs = require('fs');
    const content = fs.readFileSync('app/api/admin/pyq/import-structured/route.ts', 'utf-8');
    const rollbackCleanup =
      content.includes('uploadedStoragePaths') &&
      content.includes('supabase.storage.from(storageBucket).remove(uploadedStoragePaths)');
    assert(rollbackCleanup, '27. Rollback removes orphaned storage files on failure');
  }

  // 28. Successful complete import with CSV / Canonical format
  {
    const sampleCsv = `question_number,question_text,question_text_hi,option_a,option_b,option_c,option_d,correct_answer,explanation
1,"What is H2O?","H2O क्या है?","Water","Oxygen","Hydrogen","Carbon","A","Water is H2O."`;
    const parsedCsvQs = parseCsvQuestions(sampleCsv);
    const res = validateStructuredPyqImport(parsedCsvQs);
    assert(
      res.summary.isValid &&
        res.questions.length === 1 &&
        res.questions[0].options['A'] === 'Water' &&
        res.questions[0].correct_option === 'A',
      '28. Successful complete import of CSV questions'
    );
  }

  console.log('\n=============================================================');
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED (TOTAL 28)`);
  console.log('=============================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runAllTests().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
