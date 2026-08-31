'use client';

import React, { useState } from 'react';
import { 
  ShieldCheck, 
  ChevronDown, 
  CheckCircle2, 
  AlertCircle, 
  ExternalLink, 
  Award,
  GraduationCap
} from 'lucide-react';

export const CUETEligibility: React.FC = () => {
  const [activeAccordion, setActiveAccordion] = useState<string>('nta-age');

  const toggle = (id: string) => {
    setActiveAccordion(activeAccordion === id ? '' : id);
  };

  const eligibilityItems = [
    {
      id: 'nta-age',
      title: '1. Age Limit (NTA Official Criterion)',
      content: (
        <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
          <p>
            • <strong>No Age Limit:</strong> For appearing in the CUET (UG) 2026 examination, there is <strong>no age limit</strong> for the candidates.
          </p>
          <p>
            • Candidates who have passed the Class 12 / equivalent examination or are appearing in 2026 irrespective of their age can appear in the examination.
          </p>
          <p className="text-amber-800 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
            <strong>Important University Caveat:</strong> Candidates must fulfill the age criteria (if any) of the specific University/Institution/Organisation in which they are desirous of taking admission.
          </p>
        </div>
      )
    },
    {
      id: 'qualifying-exam',
      title: '2. Educational Qualifications & Class 12 Criteria',
      content: (
        <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
          <p>
            • The candidate must have passed the Class 12 examination conducted by CBSE, CISCE, State Boards, NIOS, or any other recognized Indian/foreign board, OR be appearing in the final Class 12 examination in 2026.
          </p>
          <p>
            • Minimum qualifying aggregate percentages (e.g. 50% for General, 45% for SC/ST in Class 12) are determined independently by each participating university.
          </p>
        </div>
      )
    },
    {
      id: 'programme-mapping',
      title: '3. University / Programme-Specific Subject Mapping (Mandatory)',
      content: (
        <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
          <p>
            • <strong>Crucial Rule:</strong> Appearing in CUET (UG) <strong>does not automatically guarantee admission</strong> or make a candidate eligible for every university or undergraduate programme.
          </p>
          <p>
            • Candidates must ensure they select the specific subject combination required by the target university (for example: University of Delhi mandates that candidates appear in domain subjects that they have passed in their Class 12 board examination).
          </p>
        </div>
      )
    },
    {
      id: 'reservation-rules',
      title: '4. Reservation & Quota Norms',
      content: (
        <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
          <p>
            • For Central Universities, the Central Government reservation policy applies (GEN-EWS: 10%, OBC-NCL: 27%, SC: 15%, ST: 7.5%, PwBD: 5% horizontal).
          </p>
          <p>
            • For State and Private Universities, state-level reservation lists and institutional quotas (such as minority quotas or internal candidate preferences) apply.
          </p>
        </div>
      )
    }
  ];

  return (
    <section id="eligibility-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
              Official NTA & University Norms
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            CUET UG 2026 Eligibility Criteria
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Official NTA appearing regulations and university-specific undergraduate admission requirements.
          </p>
        </div>
      </div>

      {/* Accordions */}
      <div className="space-y-3">
        {eligibilityItems.map((item) => {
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
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-indigo-600' : ''}`} />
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

export default CUETEligibility;
