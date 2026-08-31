'use client';

import React, { useState } from 'react';
import { 
  HelpCircle, 
  ChevronDown, 
  Sparkles,
  CheckCircle2
} from 'lucide-react';

export const CUETFAQs: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  const faqs = [
    {
      q: '1. What is the maximum number of subjects a candidate can choose in CUET UG 2026?',
      a: 'Candidates can choose up to a maximum of 5 subjects from Section IA/IB (13 Languages), Section II (23 Domain Subjects), and Section III (General Aptitude Test).'
    },
    {
      q: '2. Is there any age limit to appear for the CUET UG 2026 examination?',
      a: 'No. There is no age limit for appearing in CUET UG. Candidates who have passed or are appearing in Class 12 in 2026 can appear irrespective of age, provided they meet the specific age criteria (if any) of their target university.'
    },
    {
      q: '3. Does NTA declare a single national cutoff or universal qualifying score for CUET?',
      a: 'No. NTA does not declare a common national cutoff or universal All India Rank. NTA issues normalized subject-wise scorecards. Participating universities independently compute merit lists and admission cutoffs based on their course-specific subject combinations.'
    },
    {
      q: '4. What is the marking scheme for each paper in CUET UG 2026?',
      a: 'Each test paper contains 50 compulsory MCQs. For each correct answer, +5 marks are awarded. For each incorrect answer, -1 mark is deducted. Unanswered questions receive 0 marks. Maximum score per subject is 250 marks.'
    },
    {
      q: '5. What is the syllabus for domain-specific subjects in CUET UG?',
      a: 'The syllabus for all 23 domain-specific subjects is based strictly on the Class 12 NCERT curriculum as prescribed by NTA.'
    },
    {
      q: '6. Is the General Aptitude Test (GAT) compulsory for every candidate?',
      a: 'No. GAT is optional and only required if the university and undergraduate programme you are applying for explicitly mandates Section III (e.g. B.A. Foreign Languages at JNU, B.A. Arts at BHU, or B.Voc courses).'
    },
    {
      q: '7. How do Central Universities like Delhi University (DU) calculate merit?',
      a: 'Delhi University calculates aggregate merit scores out of 800 marks (1 Language + 3 Domain subjects) for arts/commerce courses, or out of 600 marks (PCM/PCB) for science courses, based on the subjects the candidate passed in Class 12.'
    },
    {
      q: '8. Can I apply to multiple universities using a single CUET UG scorecard?',
      a: 'Yes. A single CUET scorecard is accepted by all participating Central, State, Deemed, and Private Universities across India. However, candidates must register on each target university’s individual admission portal (e.g. DU CSAS, BHU UET).'
    },
    {
      q: '9. How are ties resolved if two candidates obtain identical CUET scores in university merit lists?',
      a: 'Each university has its own tie-breaking protocol. For example, Delhi University uses higher percentage in Class 12 best-3/best-4 subjects, followed by earlier age/date of birth.'
    },
    {
      q: '10. What is the duration allocated for each CUET UG test paper?',
      a: 'Each test paper is allocated 60 minutes duration in computerized CBT mode.'
    }
  ];

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
              Frequently Asked Questions
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            CUET UG Aspirant FAQs
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Authoritative answers to common queries regarding 37 subjects, maximum choices, marking scheme, and university admissions.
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
                <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-indigo-600' : ''}`} />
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

export default CUETFAQs;
