import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';

export const dynamic = 'force-dynamic';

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
    const { questions = [], year = new Date().getFullYear(), source = 'imported' } = body;

    if (!Array.isArray(questions) || questions.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No questions provided to save.' },
        { status: 400 }
      );
    }

    const supabase = getPyqServerSupabase();
    let savedCount = 0;
    const errors: string[] = [];

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question_text || !String(q.question_text).trim()) {
        errors.push(`Question #${i + 1}: Empty question text, skipped.`);
        continue;
      }

      if (!['A', 'B', 'C', 'D'].includes(q.correct_option)) {
        errors.push(`Question #${i + 1}: no correct option set, skipped.`);
        continue;
      }

      const { data: insertedQ, error: qError } = await supabase
        .from('questions')
        .insert({
          question_number: q.question_number ?? i + 1,
          question_text: String(q.question_text).trim(),
          question_text_hi: q.question_text_hi ? String(q.question_text_hi).trim() : null,
          explanation: q.explanation ? String(q.explanation).trim() : '',
          correct_option: q.correct_option,
          difficulty: ['easy', 'medium', 'hard'].includes(q.difficulty) ? q.difficulty : null,
          marks: 2,
          negative_marks: 0.5,
          is_pyq: false,
          year: Number(year) || null,
          question_type: 'single_choice',
          status: 'draft',
          origin_type: 'imported',
          source,
        })
        .select('id')
        .single();

      if (qError || !insertedQ) {
        errors.push(`Question #${i + 1}: ${qError?.message || 'Insert failed'}`);
        continue;
      }

      const optionRows = (['A', 'B', 'C', 'D'] as const)
        .filter((key) => q.options?.[key] && String(q.options[key]).trim() !== '')
        .map((key) => ({
          question_id: insertedQ.id,
          option_key: key,
          option_text: String(q.options[key]).trim(),
        }));

      if (optionRows.length > 0) {
        const { error: optError } = await supabase.from('question_options').insert(optionRows);
        if (optError) {
          errors.push(`Question #${i + 1} options: ${optError.message}`);
        }
      }

      savedCount++;
    }

    return NextResponse.json({
      success: true,
      savedCount,
      totalAttempted: questions.length,
      errors,
    });
  } catch (err: any) {
    console.error('[OCR Save Questions] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to save questions.' },
      { status: 500 }
    );
  }
}
