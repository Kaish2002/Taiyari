'use client';

import React, { useState } from 'react';
import { 
  ShieldCheck, 
  ChevronDown, 
  CheckCircle2, 
  Calendar, 
  FileText, 
  Award,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { NEET_OFFICIAL_CONSTANTS } from './neetData';

export const NEETOfficialInfo: React.FC = () => {
  const [activeAccordion, setActiveAccordion] = useState<string>('eligibility');

  const toggle = (id: string) => {
    setActiveAccordion(activeAccordion === id ? '' : id);
  };

  const infoSections = [
    {
      id: 'eligibility',
      title: '1. Official NTA Eligibility Criteria',
      content: (
        <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
          <p>
            • <strong>Age Limit:</strong> Candidates must have completed 17 years of age at the time of admission or will complete that age on or before 31st December of the year of their admission to the first year Undergraduate Medical Course. <strong>There is no upper age limit.</strong>
          </p>
          <p>
            • <strong>Educational Qualification:</strong> Candidates must have passed Physics, Chemistry, Biology/Biotechnology and English individually and must have obtained a minimum of <strong>50% marks taken together in Physics, Chemistry, and Biology/Biotechnology</strong> in the qualifying examination (Class 12 or equivalent).
          </p>
          <p>
            • <strong>Category-wise PCB Minimum Marks:</strong> General / EWS: 50% | Scheduled Castes (SC) / Scheduled Tribes (ST) / Other Backward Classes (OBC-NCL): 40% | PwD Candidates: 45%.
          </p>
        </div>
      )
    },
    {
      id: 'pattern',
      title: '2. Exam Pattern & Structure (180 Questions / 720 Marks)',
      content: (
        <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
          <p>
            • <strong>Mode of Examination:</strong> Pen & Paper (OMR) test conducted in a single afternoon shift from <strong>02:00 PM to 05:00 PM IST</strong> (Duration: 180 Minutes / 3 Hours; all 180 questions are compulsory).
          </p>
          <p>
            • <strong>Total Questions:</strong> 180 Multiple Choice Questions (MCQs) divided across 4 subjects:
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1 font-semibold text-slate-800">
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">Physics: 45 Questions (180 Marks)</div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">Chemistry: 45 Questions (180 Marks)</div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">Botany: 45 Questions (180 Marks)</div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">Zoology: 45 Questions (180 Marks)</div>
          </div>
        </div>
      )
    },
    {
      id: 'marking',
      title: '3. Official Marking Scheme (+4 / -1)',
      content: (
        <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
          <p>• <strong>Correct Answer:</strong> +4 marks are awarded for each correct option marked on the OMR sheet.</p>
          <p>• <strong>Incorrect Answer:</strong> -1 mark is deducted (Negative marking) for each wrong response.</p>
          <p>• <strong>Unanswered / Blank:</strong> 0 marks (No penalty for questions left blank).</p>
          <p className="text-teal-900 bg-teal-50 p-2.5 rounded-xl border border-teal-200">
            <strong>Formula:</strong> Total NEET Score = (Number of Correct Answers × 4) - (Number of Incorrect Answers × 1)
          </p>
        </div>
      )
    },
    {
      id: 'dates',
      title: '4. Important Dates & Admission Milestones',
      content: (
        <div className="space-y-2 text-xs text-slate-700">
          {[
            { event: 'NTA Official Information Bulletin Released', date: 'February 2026', status: 'Announced' },
            { event: 'Online Application & Registration Window', date: 'February – March 2026', status: 'Active' },
            { event: 'Application Correction Window', date: 'March 2026', status: 'Upcoming' },
            { event: 'NEET UG 2026 City Intimation Slip & Admit Card', date: 'April 2026', status: 'Upcoming' },
            { event: 'NEET UG 2026 Examination Date', date: 'May 2026 (02:00 PM – 05:00 PM)', status: 'Expected' },
            { event: 'Declaration of All-India Result & Merit Lists', date: 'June 2026', status: 'Upcoming' },
            { event: 'MCC AIQ 15% & State 85% Quota Counselling Round 1', date: 'July 2026', status: 'Upcoming' },
          ].map((d, idx) => (
            <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-slate-900">{d.event}</span>
              <span className="font-bold text-teal-700">{d.date}</span>
            </div>
          ))}
        </div>
      )
    }
  ];

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
              National Testing Agency Guidelines
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            NEET UG 2026 Official Information
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Authoritative regulatory guidelines, syllabus mapping, scoring rules, and counselling procedures.
          </p>
        </div>

        <a
          href="https://exams.nta.ac.in/NEET/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors shrink-0"
        >
          <span>exams.nta.ac.in/NEET</span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
        </a>
      </div>

      {/* Accordions */}
      <div className="space-y-3">
        {infoSections.map((item) => {
          const isOpen = activeAccordion === item.id;

          return (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/50 transition-colors"
            >
              <button
                onClick={() => toggle(item.id)}
                className="w-full p-4.5 px-5 flex items-center justify-between text-left hover:bg-slate-100/70 transition-colors"
              >
                <span className="font-bold text-slate-900 text-sm sm:text-base">
                  {item.title}
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-teal-600' : ''}`} />
              </button>

              {isOpen && (
                <div className="p-5 pt-0 border-t border-slate-200/80 bg-white animate-in fade-in duration-150">
                  <div className="pt-3">
                    {item.content}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

    </section>
  );
};

export default NEETOfficialInfo;
