import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

export interface ExtractedOcrQuestion {
  question_number: number;
  question_text: string;
  question_text_hi?: string | null;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correct_option: 'A' | 'B' | 'C' | 'D' | '';
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  subject?: string;
  topic?: string;
}

const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20 MB

export async function POST(req: NextRequest) {
  try {
    const { authorized } = await verifyAdminRequest();
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.' },
        { status: 403 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          error: 'GEMINI_API_KEY is not configured on the server. Please add it to .env.local.',
          code: 'MISSING_GEMINI_API_KEY',
        },
        { status: 503 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const examName = (formData.get('examName') as string) || '';
    const subject = (formData.get('subject') as string) || '';
    const language = (formData.get('language') as string) || 'en';

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No PDF file provided.' },
        { status: 400 }
      );
    }

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json(
        { success: false, error: 'Only PDF files are supported.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        { success: false, error: 'PDF file exceeds the 20 MB limit.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64Pdf = Buffer.from(arrayBuffer).toString('base64');

    const prompt = `You are an expert OCR and exam digitization engine.
Extract ALL multiple-choice questions (MCQs) from the attached PDF document (whether scanned images or digital text).
${examName ? `Exam context: ${examName}.` : ''}
${subject ? `Subject context: ${subject}.` : ''}
Language mode: ${language}.

Return a JSON object with this exact structure:
{
  "detectedTitle": "string (title or exam name detected from the PDF, or empty string)",
  "questions": [
    {
      "question_number": 1,
      "question_text": "Full question stem in English (or primary language)",
      "question_text_hi": null,
      "options": {
        "A": "Option A text",
        "B": "Option B text",
        "C": "Option C text",
        "D": "Option D text"
      },
      "correct_option": "A" | "B" | "C" | "D" | "",
      "explanation": "Brief explanation or solution if present in PDF, otherwise empty string",
      "difficulty": "easy" | "medium" | "hard",
      "subject": "Detected subject name",
      "topic": "Detected topic name"
    }
  ]
}

Rules:
- Preserve mathematical expressions cleanly using plain text or LaTeX ($...$).
- Strip any old coaching institute watermarks, URLs, or copyright footers from the question text.
- If an answer key is at the end of the PDF, match it to the corresponding question's correct_option.
- If correct_option is unknown, use "".
- Do not skip any questions.`;

    const geminiModel = process.env.GEMINI_OCR_MODEL || 'gemini-2.5-flash';
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`;

    const geminiRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType: 'application/pdf',
                  data: base64Pdf,
                },
              },
              { text: prompt },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      console.error('[OCR Extract] Gemini API error:', geminiRes.status, errText);
      return NextResponse.json(
        {
          success: false,
          error: `Gemini OCR failed (${geminiRes.status}). Please check your API key and PDF.`,
        },
        { status: 502 }
      );
    }

    const geminiData = await geminiRes.json();
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return NextResponse.json(
        { success: false, error: 'Gemini returned an empty response.' },
        { status: 502 }
      );
    }

    let parsed: { detectedTitle?: string; questions?: any[] };
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        { success: false, error: 'Failed to parse structured JSON from Gemini OCR output.' },
        { status: 502 }
      );
    }

    const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
    const questions: ExtractedOcrQuestion[] = rawQuestions.map((q, idx) => ({
      question_number: typeof q.question_number === 'number' ? q.question_number : idx + 1,
      question_text: String(q.question_text || '').trim(),
      question_text_hi: q.question_text_hi ? String(q.question_text_hi).trim() : null,
      options: {
        A: String(q.options?.A || '').trim(),
        B: String(q.options?.B || '').trim(),
        C: String(q.options?.C || '').trim(),
        D: String(q.options?.D || '').trim(),
      },
      correct_option: ['A', 'B', 'C', 'D'].includes(String(q.correct_option).toUpperCase())
        ? (String(q.correct_option).toUpperCase() as 'A' | 'B' | 'C' | 'D')
        : '',
      explanation: String(q.explanation || '').trim(),
      difficulty: ['easy', 'medium', 'hard'].includes(q.difficulty) ? q.difficulty : 'medium',
      subject: q.subject ? String(q.subject).trim() : subject || undefined,
      topic: q.topic ? String(q.topic).trim() : undefined,
    }));

    return NextResponse.json({
      success: true,
      detectedTitle: parsed.detectedTitle || file.name.replace(/\.pdf$/i, ''),
      totalExtracted: questions.length,
      questions,
    });
  } catch (err: any) {
    console.error('[OCR Extract] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error during OCR extraction.' },
      { status: 500 }
    );
  }
}
