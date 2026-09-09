import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '../../../../../lib/pyq/authGuard';
import { getPdfDocumentDataForPyq } from '../../../../../lib/pdf/adapters/supabasePyqAdapter';
import { validatePaperForPdf } from '../../../../../lib/pdf/validation/paperValidator';
import { buildStandalonePdfHtml } from '../../../../../lib/pdf/htmlBuilder';
import { generatePdfFromHtml, generatePdfFilename } from '../../../../../lib/pdf/pdfGenerator';
import {
  buildPdfStoragePath,
  uploadPdfToStorage,
  attachPdfToPaperRecord,
  generateSignedPdfUrl,
} from '../../../../../lib/pdf/storage/pdfStorageService';
import { PdfRenderOptions } from '../../../../../lib/pdf/types';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/pdf/generate
 * Production API endpoint to generate a commercial-grade A4 PDF from live Supabase data,
 * upload it to the secure 'documents' Supabase Storage bucket, and attach the storage path
 * to the corresponding pyq_papers (or pyq_processing_jobs) database record.
 *
 * Protected server-side by admin authorization.
 */
export async function POST(req: NextRequest) {
  try {
    // 1. Admin Authentication Check
    const { authorized, userId } = await verifyAdminRequest();
    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin privileges required to generate PDFs.' },
        { status: 403 }
      );
    }

    // 2. Parse Request Payload
    let body: {
      paperId?: string;
      options?: PdfRenderOptions;
      allowIncomplete?: boolean;
      stream?: boolean;
    };

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const { paperId, options = {}, allowIncomplete = false, stream = false } = body;

    if (!paperId || typeof paperId !== 'string' || paperId.trim() === '') {
      return NextResponse.json(
        { error: 'A valid "paperId" string is required.' },
        { status: 400 }
      );
    }

    const cleanPaperId = paperId.trim();

    // 3. Fetch Live PYQ Data from Supabase
    let paperData;
    try {
      paperData = await getPdfDocumentDataForPyq(cleanPaperId);
    } catch (fetchErr: any) {
      return NextResponse.json(
        { error: fetchErr.message || 'Failed to retrieve paper data from database.' },
        { status: 404 }
      );
    }

    // 4. Paper Validation Check
    const validation = validatePaperForPdf(paperData);

    // Fatal structural validation failure (0 questions, empty stems, etc.)
    if (!validation.valid || !validation.canGeneratePdf) {
      return NextResponse.json(
        {
          error: 'Paper validation failed. Cannot generate PDF due to structural errors.',
          validation,
        },
        { status: 422 }
      );
    }

    // Question count mismatch guard: inform admin if paper has incomplete question count
    if (!validation.isCountMatched && !allowIncomplete) {
      return NextResponse.json(
        {
          error: `Paper contains ${validation.actualQuestions} questions out of standard ${validation.expectedQuestions} expected. If you wish to generate the PDF anyway, set "allowIncomplete": true.`,
          validation,
          requiresConfirmation: true,
        },
        { status: 422 }
      );
    }

    // 5. Build Standalone HTML Document with inlined tokens & KaTeX
    const htmlContent = buildStandalonePdfHtml(paperData, options);

    // 6. Compile PDF Buffer via Managed Headless Chromium
    const pdfBuffer = await generatePdfFromHtml(htmlContent);

    // 7. Format Clean Sanitized Filename
    const filename = generatePdfFilename(paperData.meta);

    // 8. Safe Storage Upload Pipeline (Atomic: Generate -> Upload -> Attach -> Sign)
    const storagePath = buildPdfStoragePath(paperData.meta, cleanPaperId, filename);

    // Upload buffer to private storage bucket 'documents'
    const uploadResult = await uploadPdfToStorage(pdfBuffer, storagePath);

    // Attach PDF metadata directly to the database record
    const attachment = await attachPdfToPaperRecord(cleanPaperId, storagePath, pdfBuffer.length);

    // Generate immediate short-lived signed URL for admin preview/download
    const downloadUrl = await generateSignedPdfUrl(storagePath, 3600);

    // 9. Return Response
    // If client requested raw stream explicitly (Accept: application/pdf or ?stream=true or body.stream)
    const wantsStream =
      stream ||
      req.nextUrl.searchParams.get('stream') === 'true' ||
      req.headers.get('Accept')?.includes('application/pdf');

    if (wantsStream) {
      return new NextResponse(new Uint8Array(pdfBuffer), {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Content-Length': String(pdfBuffer.length),
          'X-Taiyari-Paper-Code': paperData.meta.paperCode || 'PYQ',
          'X-Taiyari-Questions-Count': String(paperData.meta.totalQuestions),
          'X-Taiyari-Storage-Path': storagePath,
          'X-Taiyari-Admin-User': userId || 'admin',
        },
      });
    }

    // Standard JSON response for Admin UI workflows
    return NextResponse.json({
      success: true,
      paperId: cleanPaperId,
      storagePath,
      storageBucket: uploadResult.storageBucket,
      filename,
      size: pdfBuffer.length,
      generatedAt: attachment.updatedAt,
      downloadUrl,
      attachedTo: attachment.attachedToTable,
      validation: {
        actualQuestions: validation.actualQuestions,
        expectedQuestions: validation.expectedQuestions,
        isCountMatched: validation.isCountMatched,
        warnings: validation.warnings,
      },
    });
  } catch (err: any) {
    console.error('Unhandled error in PDF generation API:', err);
    return NextResponse.json(
      {
        error: 'PDF generation failed on server.',
        details: process.env.NODE_ENV === 'development' ? err.message : undefined,
      },
      { status: 500 }
    );
  }
}
