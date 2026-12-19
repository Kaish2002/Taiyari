'use client';

import React, { useState } from 'react';
import { 
  ShieldCheck, 
  ChevronDown, 
  CheckCircle2, 
  AlertCircle, 
  ExternalLink, 
  FileText,
  UserCheck,
  Award,
  Landmark
} from 'lucide-react';
import { AgeEligibilityCalculator } from '@/components/eligibility/AgeEligibilityCalculator';

export const UPSCOfficialInfo: React.FC = () => {
  const [activeAccordion, setActiveAccordion] = useState<string>('eligibility');

  const toggle = (id: string) => {
    setActiveAccordion(activeAccordion === id ? '' : id);
  };

  const infoSections = [
    {
      id: 'eligibility',
      title: '1. Nationality & Eligibility Criteria',
      content: (
        <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
          <p>
            • <strong>For the Indian Administrative Service (IAS), Indian Foreign Service (IFS) and Indian Police Service (IPS):</strong> A candidate must be a citizen of India.
          </p>
          <p>
            • <strong>For other Central Services (IRS, IAAS, etc.):</strong> A candidate must be either a citizen of India, a subject of Nepal, a subject of Bhutan, a Tibetan refugee who came over to India before January 1, 1962, or a person of Indian origin who migrated from specified countries with the intention of permanently settling in India.
          </p>
        </div>
      )
    },
    {
      id: 'age-limit',
      title: '2. Age Limit & Category-Wise Relaxations',
      content: (
        <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
          <p>
            A candidate must have attained the age of <strong>21 years</strong> and must not have attained the age of <strong>32 years</strong> on the 1st of August of the examination year.
          </p>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[720px] text-left text-xs border-collapse">
              <thead className="bg-slate-100 font-bold text-slate-900 border-b border-slate-200">
                <tr>
                  <th className="p-2.5">Category</th>
                  <th className="p-2.5">Upper Age Limit</th>
                  <th className="p-2.5">Age Relaxation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                <tr>
                  <td className="p-2.5 font-semibold text-slate-900">General / EWS</td>
                  <td className="p-2.5">32 Years</td>
                  <td className="p-2.5 text-slate-500">None</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-semibold text-slate-900">Other Backward Classes (OBC-NCL)</td>
                  <td className="p-2.5 font-bold text-maroon-700">35 Years</td>
                  <td className="p-2.5 text-emerald-700 font-semibold">+3 Years</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-semibold text-slate-900">Scheduled Caste (SC) / Scheduled Tribe (ST)</td>
                  <td className="p-2.5 font-bold text-maroon-700">37 Years</td>
                  <td className="p-2.5 text-emerald-700 font-semibold">+5 Years</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-semibold text-slate-900">Persons with Benchmark Disabilities (PwBD)</td>
                  <td className="p-2.5 font-bold text-maroon-700">42 Years</td>
                  <td className="p-2.5 text-emerald-700 font-semibold">+10 Years</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-semibold text-slate-900">Ex-Servicemen / Commissioned Officers</td>
                  <td className="p-2.5 font-bold text-maroon-700">37 Years</td>
                  <td className="p-2.5 text-emerald-700 font-semibold">+5 Years</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="pt-2">
            <AgeEligibilityCalculator
              minAge={21}
              maxAge={32}
              ageAsOnDate="2026-08-01"
              relaxations={[
                { category: 'General / EWS', years: 0 },
                { category: 'Other Backward Classes (OBC-NCL)', years: 3 },
                { category: 'Scheduled Caste (SC) / Scheduled Tribe (ST)', years: 5 },
                { category: 'Persons with Benchmark Disabilities (PwBD)', years: 10 },
                { category: 'Ex-Servicemen / Commissioned Officers', years: 5 },
              ]}
              examTitle="UPSC Civil Services Examination (CSE) 2026"
            />
          </div>
        </div>
      )
    },
    {
      id: 'attempts',
      title: '3. Number of Permissible Attempts',
      content: (
        <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
          <p>
            An attempt at a Preliminary Examination is deemed to be an attempt at the Civil Services Examination if the candidate appears in at least one paper.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] text-slate-400 font-bold block">GENERAL / EWS</span>
              <span className="text-lg font-black text-slate-900">6 Attempts</span>
            </div>
            <div className="p-3 rounded-xl bg-maroon-50 border border-maroon-200">
              <span className="text-[10px] text-maroon-800 font-bold block">OBC-NCL</span>
              <span className="text-lg font-black text-maroon-900">9 Attempts</span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="text-[10px] text-emerald-800 font-bold block">SC / ST</span>
              <span className="text-lg font-black text-emerald-900">Unlimited</span>
              <span className="text-[10px] text-emerald-700 block">Up to 37 Yrs</span>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
              <span className="text-[10px] text-amber-800 font-bold block">PwBD</span>
              <span className="text-lg font-black text-amber-900">9 Attempts</span>
              <span className="text-[10px] text-amber-700 block">Unlimited for SC/ST</span>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'education',
      title: '4. Educational Qualifications',
      content: (
        <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
          <p>
            A candidate must hold a <strong>Graduate Degree</strong> of any University incorporated by an Act of the Central or State Legislature in India or other educational institutions established by an Act of Parliament or declared to be deemed as a University under Section 3 of the UGC Act, 1956, or possess an equivalent qualification.
          </p>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
            <strong>Final Year Appearing Students:</strong> Candidates who have appeared or intend to appear at the qualifying examination and are awaiting results are eligible to appear at the Preliminary Examination. Proof of passing must be submitted during Detailed Application Form (DAF-I) for Mains.
          </div>
        </div>
      )
    },
    {
      id: 'negative-marking',
      title: '5. Negative Marking Scheme (Prelims & Mains Rules)',
      content: (
        <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
          <p>
            • <strong>Prelims GS Paper I:</strong> Each correct answer awards <strong>+2.0 Marks</strong>. Each wrong answer attracts a penalty of <strong>-0.66 Marks (1/3rd)</strong>.
          </p>
          <p>
            • <strong>Prelims CSAT Paper II:</strong> Each correct answer awards <strong>+2.5 Marks</strong>. Each wrong answer attracts a penalty of <strong>-0.83 Marks (1/3rd)</strong>. Unanswered questions attract 0 penalty.
          </p>
          <p>
            • <strong>Mains Written Examination:</strong> No negative marks. However, marks may be deducted if a candidate’s handwriting is not easily legible, or for superficial answers and breach of word limits.
          </p>
        </div>
      )
    },
    {
      id: 'service-allocation',
      title: '6. Service Allocation & Cadre Policy',
      content: (
        <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
          <p>
            Candidates are allocated to services such as <strong>IAS, IPS, IFS, IRS (IT), IRS (Customs & GST), IA&AS, IDAS</strong> based on:
          </p>
          <ul className="list-disc list-inside space-y-1 pl-1 text-slate-600">
            <li>Final All-India Rank (out of 2025 total marks)</li>
            <li>Category and reservation quota entitlement</li>
            <li>Service Preferences entered in DAF-II</li>
            <li>Cadre Allocation Policy (Zone preferences for All India Services)</li>
            <li>Medical fitness board clearance at designated hospitals in New Delhi</li>
          </ul>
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
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <Landmark className="w-3.5 h-3.5 text-amber-600" />
              Official UPSC Guidelines
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            UPSC CSE 2026 — Official Exam Guidelines
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Official rules regarding eligibility, age relaxations, attempt limits, negative marking, and service cadre policies.
          </p>
        </div>

        <a
          href="https://upsc.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors shrink-0"
        >
          <span>upsc.gov.in</span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
        </a>
      </div>

      {/* Accordions */}
      <div className="space-y-3">
        {infoSections.map((sec) => {
          const isOpen = activeAccordion === sec.id;
          return (
            <div
              key={sec.id}
              className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/50 transition-colors"
            >
              <button
                onClick={() => toggle(sec.id)}
                className="w-full p-4.5 px-5 flex items-center justify-between text-left hover:bg-slate-100/70 transition-colors"
              >
                <span className="font-bold text-slate-900 text-sm sm:text-base">
                  {sec.title}
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-amber-600' : ''}`} />
              </button>

              {isOpen && (
                <div className="p-5 pt-0 border-t border-slate-200/80 bg-white animate-in fade-in duration-150">
                  <div className="pt-3">
                    {sec.content}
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

export default UPSCOfficialInfo;
