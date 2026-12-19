'use client';

import React, { useState } from 'react';
import { 
  HelpCircle, 
  ChevronDown, 
  Sparkles,
  CheckCircle2
} from 'lucide-react';

export const UPSCFAQs: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  const faqs = [
    {
      q: '1. What is the minimum qualifying standard for CSAT Paper II?',
      a: 'CSAT (General Studies Paper II) requires a minimum qualifying score of 33% (i.e. 66.67 marks out of 200). CSAT marks are not added to the Prelims merit ranking, but clearing CSAT is compulsory for your GS Paper I to be evaluated.'
    },
    {
      q: '2. How is the UPSC Prelims cutoff calculated?',
      a: 'The Prelims cutoff score is determined solely on the basis of marks obtained in General Studies Paper I (out of 200 marks). Candidates scoring equal to or above the category-wise cutoff who have also secured 33%+ in CSAT qualify for the Main written examination.'
    },
    {
      q: '3. Can I choose any Optional Subject regardless of my graduation degree?',
      a: 'Yes, UPSC allows candidates to choose any one optional subject from the official list of 25+ subjects and literature lists, regardless of their undergraduate graduation stream. For instance, an engineering graduate can choose PSIR, Sociology, History, or Anthropology.'
    },
    {
      q: '4. Are the Language papers (Paper A & Paper B) in Mains counted for merit ranking?',
      a: 'No. Paper A (Indian Language - 300 marks) and Paper B (English - 300 marks) are qualifying in nature (minimum qualifying standard is 25%). Marks scored in these two papers are not included in the 1750 written merit total.'
    },
    {
      q: '5. What is the total marks distribution of the UPSC Civil Services Examination?',
      a: 'The final merit ranking is out of 2025 Marks, calculated from 1750 Marks in the 7 Mains written papers (Essay 250, GS 1 to 4 [4 × 250 = 1000], and Optional Papers 1 & 2 [2 × 250 = 500]) plus 275 Marks in the Personality Test (Interview).'
    },
    {
      q: '6. What is the age limit and attempt limit for different categories?',
      a: 'As of 1st August of the exam year: General/EWS: 21 to 32 years (6 attempts); OBC: 21 to 35 years (9 attempts); SC/ST: 21 to 37 years (unlimited attempts); PwBD: 21 to 42 years (9 attempts for General/OBC, unlimited for SC/ST).'
    },
    {
      q: '7. How does negative marking work in the Preliminary examination?',
      a: 'There is a negative marking penalty of 1/3rd for wrong answers. In GS Paper I (2 marks per question), every wrong answer deducts 0.66 marks. In CSAT Paper II (2.5 marks per question), every wrong answer deducts 0.83 marks. Unanswered questions have no penalty.'
    },
    {
      q: '8. Can final-year graduation students appear for UPSC CSE?',
      a: 'Yes, candidates appearing in the final year/semester of their degree examination can appear in the Preliminary Examination. However, they must provide proof of passing their degree when submitting the Detailed Application Form (DAF-I) for the Main Examination.'
    },
    {
      q: '9. How are candidates allocated to IAS, IPS, IFS, and IRS?',
      a: 'Service allocation is made by the Department of Personnel and Training (DoPT) based on the candidate’s Final All-India Rank (out of 2025 marks), category entitlement, service preferences in DAF-II, and medical board clearance.'
    },
    {
      q: '10. What is the ideal timeline to prepare for UPSC CSE from scratch?',
      a: 'A dedicated 12 to 15-month structured roadmap is recommended: 6-8 months for comprehensive NCERT and standard reference foundation + Optional completion, followed by 3-4 months of intense Prelims MCQs and CSAT speed drills, and continuous Mains answer writing.'
    }
  ];

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
              Frequently Asked Questions
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            UPSC CSE Aspirant FAQs
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Authoritative answers to the most common queries regarding eligibility, syllabus, optional subjects, and marks calculation.
          </p>
        </div>
      </div>

      {/* FAQ Accordion List */}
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
                <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-amber-600' : ''}`} />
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

export default UPSCFAQs;
