'use client';

import React, { useState } from 'react';
import { 
  HelpCircle, 
  ChevronDown, 
  Sparkles,
  CheckCircle2
} from 'lucide-react';

export const SSCFAQs: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  const faqs = [
    {
      q: '1. What are the major recruitments conducted by the Staff Selection Commission (SSC)?',
      a: 'SSC conducts 9 major national-level recruitment examinations: Combined Graduate Level (CGL), Combined Higher Secondary Level (CHSL), Multi-Tasking Staff (MTS & Havaldar), GD Constable in CAPFs, Sub-Inspector in Delhi Police & CAPFs (CPO), Junior Engineer (JE), Stenographer Grade C & D, Junior Hindi Translator (JHT), and Selection Posts.'
    },
    {
      q: '2. Does SSC have one common exam pattern across all examinations?',
      a: 'No. SSC does NOT have a single common pattern. Each examination has its own distinct structure, question count, marking scheme, and tiers. For example, CGL Tier-I has 100 Qs / 200M, GD Constable has 80 Qs / 160M, CPO Paper-I has 200 Qs / 200M, and MTS is divided into Session-I (No negative marking) and Session-II (Negative marking).'
    },
    {
      q: '3. Which sections determine the final merit list in SSC CGL Tier-II?',
      a: 'In SSC CGL Tier-II Paper-I, final merit for general posts is calculated out of 390 marks: Section-I (Math 90M + Reasoning 90M = 180M) + Section-II (English 135M + General Awareness 75M = 210M). Section-III (Computer Knowledge Test) and Section-IV (DEST) are mandatory qualifying modules.'
    },
    {
      q: '4. Is there negative marking in SSC MTS Session-I?',
      a: 'No. As per the official SSC MTS scheme, there is NO negative marking in Session-I (Numerical & Mathematical Ability and Reasoning). However, in Session-II (General Awareness & English), there is negative marking of 1 mark for each wrong answer, and final selection is prepared on Session-II marks.'
    },
    {
      q: '5. What is the difference between physical tests in SSC CPO and SSC GD Constable?',
      a: 'SSC GD Constable PET involves a pure endurance race (5 km in 24 mins for males / 1.6 km in 8.5 mins for females). SSC CPO SI PET is an athletic battery comprising a 100m sprint (16s), 1.6 km run (6.5 mins), Long Jump (3.65m), High Jump (1.2m), and Shot Put (4.5m).'
    },
    {
      q: '6. Are SSC cutoffs common across India for all examinations?',
      a: 'No. SSC publishes exam-specific, category-wise, and post/stage-specific cutoffs. In exams like SSC GD and MTS, state-wise and force-wise cutoffs apply. In SSC CGL, separate cutoff lists are released for JSO, Statistical Investigator, and other general posts.'
    },
    {
      q: '7. What are the typing speed requirements in SSC CHSL Tier-II?',
      a: 'For Lower Division Clerk (LDC) and Junior Secretariat Assistant (JSA), the typing speed is 35 wpm in English (10,500 key depressions/hour) or 30 wpm in Hindi (9,000 key depressions/hour). For Data Entry Operator (DEO), a skill test speed of 15,000 key depressions/hour on computer is required.'
    },
    {
      q: '8. Can a final year college student appear in SSC CGL or CPO?',
      a: 'Yes, candidates appearing in their final year can apply provided they acquire and present the essential Bachelor\'s degree qualification certificate on or before the crucial date specified in that year\'s official notification.'
    },
    {
      q: '9. Is Quantitative Aptitude / Mathematics included in SSC Stenographer Exam?',
      a: 'No. The SSC Stenographer Grade C & D computer-based examination does NOT have a Mathematics/Quant section. It consists of 50 Reasoning, 50 General Awareness, and 100 English Language & Comprehension questions (200 Questions / 200 Marks).'
    },
    {
      q: '10. How are vacancies allocated and revised by SSC?',
      a: 'Vacancies advertised in initial notices are tentative and subject to revision as participating ministries, armed forces, and central departments submit their verified indents to SSC during the recruitment cycle.'
    }
  ];

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
              Frequently Asked Questions
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            SSC Aspirant FAQs
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Authoritative answers clarifying multi-tier structures, negative marking rules, merit calculations, and skill tests.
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

export default SSCFAQs;
