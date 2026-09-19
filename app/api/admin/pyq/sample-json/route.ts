import { NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { authorized } = await verifyAdminRequest();
  if (!authorized) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
      { status: 403 }
    );
  }

  const sampleData = {
    paper: {
      exam: 'BPSC',
      year: 2024,
      tier: 'Tier 1',
      shift: 'Shift 1',
      exam_date: '9 September 2024',
    },
    questions: [
      {
        question_number: 1,
        question_text: 'Who is known as the Father of the Indian Constitution?',
        question_text_hi: 'भारतीय संविधान के जनक के रूप में किसे जाना जाता है?',
        question_image: 'images/q001.png',
        options: [
          {
            label: 'A',
            text: 'Mahatma Gandhi',
            text_hi: 'महात्मा गांधी',
            option_image: 'images/q001-a.png',
          },
          {
            label: 'B',
            text: 'B. R. Ambedkar',
            text_hi: 'बी. आर. अम्बेडकर',
            option_image: null,
          },
          {
            label: 'C',
            text: 'Jawaharlal Nehru',
            text_hi: 'जवाहरलाल नेहरू',
            option_image: null,
          },
          {
            label: 'D',
            text: 'Rajendra Prasad',
            text_hi: 'राजेंद्र प्रसाद',
            option_image: null,
          },
        ],
        correct_answer: 'B',
        explanation: 'Dr. B. R. Ambedkar was the Chairman of the Drafting Committee of the Constituent Assembly.',
        explanation_hi: 'डॉ. बी. आर. अम्बेडकर संविधान सभा की प्रारूप समिति के अध्यक्ष थे।',
        explanation_image: 'images/q001-explanation.png',
        topic: 'Indian Polity',
        difficulty: 'easy',
      },
      {
        question_number: 2,
        question_text: 'Which planet is known as the Red Planet in our Solar System?',
        question_text_hi: 'हमारे सौर मंडल में किस ग्रह को लाल ग्रह के नाम से जाना जाता है?',
        question_image: null,
        options: [
          {
            label: 'A',
            text: 'Venus',
            text_hi: 'शुक्र',
            option_image: null,
          },
          {
            label: 'B',
            text: 'Mars',
            text_hi: 'मंगल',
            option_image: null,
          },
          {
            label: 'C',
            text: 'Jupiter',
            text_hi: 'बृहस्पति',
            option_image: null,
          },
          {
            label: 'D',
            text: 'Saturn',
            text_hi: 'शनि',
            option_image: null,
          },
        ],
        correct_answer: 'B',
        explanation: 'Mars is called the Red Planet because of iron minerals in the Martian soil.',
        explanation_hi: 'मंगल ग्रह की मिट्टी में लौह खनिजों की उपस्थिति के कारण इसे लाल ग्रह कहा जाता है।',
        explanation_image: null,
        topic: 'General Science',
        difficulty: 'easy',
      },
    ],
  };

  return new NextResponse(JSON.stringify(sampleData, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="taiyarii-pyq-sample.json"',
    },
  });
}
