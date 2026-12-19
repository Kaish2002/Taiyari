'use client';

import React, { useState } from 'react';
import { 
  HelpCircle, 
  ChevronDown, 
  Sparkles,
  CheckCircle2
} from 'lucide-react';

export const NEETFAQs: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  const faqs = [
    {
      q: '1. What is the total duration and question count in NEET UG 2026?',
      a: 'NEET UG 2026 consists of 180 questions (45 Physics, 45 Chemistry, 45 Botany, and 45 Zoology) for a total of 720 marks. The examination duration is 180 minutes (3 hours), from 02:00 PM to 05:00 PM IST, and all 180 questions are compulsory.'
    },
    {
      q: '2. What is the marking scheme for NEET UG 2026?',
      a: 'Each question carries 4 marks. For every correct answer, +4 marks are awarded. For every incorrect answer, -1 mark is deducted (negative marking). Unattempted questions receive 0 marks.'
    },
    {
      q: '3. Is there an upper age limit to appear for NEET UG?',
      a: 'No. As per the National Medical Commission (NMC) regulations, there is NO upper age limit for appearing in NEET UG. Candidates must have completed a minimum of 17 years of age on or before 31st December of the admission year.'
    },
    {
      q: '4. What are the minimum qualifying marks required in Class 12 board exams?',
      a: 'Candidates must pass Physics, Chemistry, Biology/Biotechnology, and English individually and achieve at least 50% aggregate marks in PCB for General/EWS, 40% for SC/ST/OBC-NCL, and 45% for PwD candidates.'
    },
    {
      q: '5. Is the syllabus strictly based on NCERT textbooks?',
      a: 'Yes. The NTA NEET UG syllabus is directly aligned with the core concepts of NCERT Class 11 and Class 12 Physics, Chemistry, and Biology curricula.'
    },
    {
      q: '6. How is counselling conducted for MBBS/BDS admissions after NEET results?',
      a: 'Admissions are conducted through two major routes: 1. Medical Counselling Committee (MCC) for 15% All India Quota (AIQ) seats, Central/Deemed Universities, AIIMS, and JIPMER. 2. Respective State Counselling Authorities for 85% State Quota medical seats.'
    },
    {
      q: '7. What is the qualifying cutoff percentile for General and Reserved categories?',
      a: 'The qualifying criterion is the 50th percentile for General/EWS candidates, 40th percentile for SC/ST/OBC-NCL candidates, and 45th percentile for PwD candidates.'
    },
    {
      q: '8. Can candidates attempt the question paper in regional languages?',
      a: 'Yes. NEET UG is conducted in 13 languages: English, Hindi, Assamese, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu, and Urdu.'
    },
    {
      q: '9. Are AIIMS and JIPMER MBBS admissions covered under NEET UG?',
      a: 'Yes. All medical admissions to AIIMS (New Delhi and all AIIMS institutions), JIPMER Puducherry/Karaikal, AFMC Pune, and Central Universities are conducted exclusively through NEET UG ranks.'
    },
    {
      q: '10. What is the tie-breaking rule if two candidates score equal marks in NEET UG?',
      a: 'Ties are resolved based on: 1. Higher marks in Biology (Botany & Zoology), 2. Higher marks in Chemistry, 3. Higher marks in Physics, 4. Lower proportion of incorrect answers to correct answers across all subjects.'
    }
  ];

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200">
              <HelpCircle className="w-3.5 h-3.5 text-teal-600" />
              Frequently Asked Questions
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            NEET UG Aspirant FAQs
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Authoritative answers clarifying examination format, scoring rules, eligibility norms, and MCC counselling.
          </p>
        </div>
      </div>

      {/* Accordions */}
      <div className="space-y-3">
        {faqs.map((faq, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/50 transition-colors"
            >
              <button
                onClick={() => toggle(idx)}
                className="w-full p-4.5 px-5 flex items-center justify-between text-left hover:bg-slate-100/70 transition-colors gap-3"
              >
                <span className="font-bold text-slate-900 text-sm sm:text-base">
                  {faq.q}
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-teal-600' : ''}`} />
              </button>

              {isOpen && (
                <div className="p-5 pt-0 border-t border-slate-200/80 bg-white animate-in fade-in duration-150">
                  <p className="pt-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

    </section>
  );
};

export default NEETFAQs;
