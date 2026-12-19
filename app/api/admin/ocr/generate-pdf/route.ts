import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { buildStandalonePdfHtml } from '@/lib/pdf/htmlBuilder';
import { generatePdfFromHtml } from '@/lib/pdf/pdfGenerator';
import { PdfDocumentData, PdfRenderOptions } from '@/lib/pdf/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { authorized } = await verifyAdminRequest();
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      title = 'Digitized Question Paper',
      examName = 'Taiyari Practice Set',
      year = new Date().getFullYear(),
      copyrightText = '© Taiyari. All Rights Reserved.',
      watermarkText = 'TAIYARI.IN',
      includeExplanations = true,
      includeAnswerKey = true,
      includeWatermark = true,
      questions = [],
    } = body;

    if (!Array.isArray(questions) || questions.length === 0) {
      return NextResponse.json(
        { success: false, error: 'At least one question is required to generate a PDF.' },
        { status: 400 }
      );
    }

    const docData: PdfDocumentData = {
      meta: {
        examName: examName || title,
        year: Number(year) || new Date().getFullYear(),
        paperType: title,
        totalQuestions: questions.length,
        expectedQuestions: questions.length,
        durationMinutes: Math.max(15, questions.length),
        totalMarks: questions.length * 2,
        marksPerQuestion: 2,
        negativeMarks: 0.5,
        officialNotice: copyrightText,
      },
      sections: [
        {
          id: 'ocr-section-1',
          sectionNumber: 1,
          name: title || 'Extracted Questions',
          totalQuestions: questions.length,
          questions: questions.map((q: any, idx: number) => ({
            questionNumber: q.question_number ?? idx + 1,
            questionText: String(q.question_text || ''),
            questionTextHi: q.question_text_hi || null,
            options: [
              { key: 'A', text: String(q.options?.A || '') },
              { key: 'B', text: String(q.options?.B || '') },
              { key: 'C', text: String(q.options?.C || '') },
              { key: 'D', text: String(q.options?.D || '') },
            ],
            correctOption: q.correct_option || '',
            explanation: String(q.explanation || ''),
            subject: q.subject || undefined,
            topic: q.topic || undefined,
            difficulty: q.difficulty || 'medium',
            marks: 2,
            negativeMarks: 0.5,
          })),
        },
      ],
    };

    const renderOptions: PdfRenderOptions = {
      includeExplanations,
      includeAnswerKey,
      includeWatermark,
      watermarkText,
      includeQrCode: true,
      language: 'en',
    };

    const html = buildStandalonePdfHtml(docData, renderOptions);
    const pdfBuffer = await generatePdfFromHtml(html);

    const safeFilename = `${(title || 'taiyari-ocr-paper')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}.pdf`;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeFilename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err: any) {
    console.error('[OCR Generate PDF] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to generate branded PDF.' },
      { status: 500 }
    );
  }
}
