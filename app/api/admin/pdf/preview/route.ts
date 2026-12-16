import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '../../../../../lib/pyq/authGuard';
import { getPdfDocumentDataForPyq } from '../../../../../lib/pdf/adapters/supabasePyqAdapter';
import { validatePaperForPdf } from '../../../../../lib/pdf/validation/paperValidator';
import { buildStandalonePdfHtml } from '../../../../../lib/pdf/htmlBuilder';
import { PdfRenderOptions } from '../../../../../lib/pdf/types';

export const dynamic = 'force-dynamic';

/**
 * GET / POST /api/admin/pdf/preview
 * Returns the exact standalone HTML rendered with real Supabase data for fast admin visual preview.
 * Shares 100% of its data-resolution and template-compilation logic with the PDF generation route.
 */
export async function GET(req: NextRequest) {
  return handlePreview(req);
}

export async function POST(req: NextRequest) {
  return handlePreview(req);
}

async function handlePreview(req: NextRequest) {
  try {
    // 1. Admin Authentication Check
    const { authorized } = await verifyAdminRequest({ permission: 'manage_content', request: req });
    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin privileges required.' },
        { status: 403 }
      );
    }

    // 2. Resolve paperId and options
    let paperId = req.nextUrl.searchParams.get('paperId');
    const watermarkParam = req.nextUrl.searchParams.get('watermark');
    const watermarkTextParam = req.nextUrl.searchParams.get('watermarkText');
    let options: PdfRenderOptions = {
      includeExplanations: req.nextUrl.searchParams.get('explanations') !== 'false',
      includeAnswerKey: req.nextUrl.searchParams.get('answerKey') !== 'false',
      includeWatermark: watermarkParam !== 'false',
      ...(watermarkTextParam ? { watermarkText: watermarkTextParam } : {}),
    };

    if (req.method === 'POST') {
      try {
        const body = await req.json();
        if (body.paperId) paperId = body.paperId;
        if (body.options) options = { ...options, ...body.options };
      } catch {
        // Continue with query params if body parsing fails
      }
    }

    if (!paperId) {
      return NextResponse.json(
        { error: 'A valid "paperId" query param or body field is required.' },
        { status: 400 }
      );
    }

    // 3. Fetch Live PYQ Data
    let paperData;
    try {
      paperData = await getPdfDocumentDataForPyq(paperId.trim());
    } catch (fetchErr: any) {
      return NextResponse.json(
        { error: fetchErr.message || 'Paper not found in database.' },
        { status: 404 }
      );
    }

    // 4. Paper Validation
    const validation = validatePaperForPdf(paperData);

    // 5. Build Standalone HTML using the canonical template
    const htmlContent = buildStandalonePdfHtml(paperData, options);

    return new NextResponse(htmlContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Taiyari-Validation-Valid': String(validation.valid),
        'X-Taiyari-Questions-Count': String(validation.actualQuestions),
      },
    });
  } catch (err: any) {
    console.error('Unhandled error in PDF preview API:', err);
    return NextResponse.json(
      { error: 'PDF preview generation failed on server.' },
      { status: 500 }
    );
  }
}
