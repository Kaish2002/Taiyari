'use client';

import React from 'react';
import { 
  Bell, 
  ExternalLink, 
  Calendar, 
  ShieldCheck, 
  CheckCircle2, 
  Sparkles 
} from 'lucide-react';

export const CUETOfficialUpdates: React.FC = () => {
  const updates = [
    {
      title: 'Declaration of NTA Scores for Common University Entrance Test [CUET (UG)] 2026',
      date: 'June 2026',
      source: 'National Testing Agency (NTA)',
      sourceUrl: 'https://nta.ac.in/',
      status: 'Declared',
      statusColor: 'bg-emerald-100 text-emerald-800',
      summary: 'NTA has hosted the scorecards of all 15,68,867 registered candidates on the official portal cuetug.ntaonline.in. No common merit list is declared by NTA.',
    },
    {
      title: 'University of Delhi Launches Common Seat Allocation System (CSAS UG 2026)',
      date: 'July 2026',
      source: 'University of Delhi',
      sourceUrl: 'https://ugadmission.uod.ac.in/',
      status: 'Active',
      statusColor: 'bg-indigo-100 text-indigo-800',
      summary: 'Candidates seeking admission to undergraduate courses at DU must register on the CSAS portal with their CUET application number and fill college/course preferences.',
    },
    {
      title: 'Banaras Hindu University (BHU) UET Undergraduate Portal Opens for Preference Filling',
      date: 'July 2026',
      source: 'BHU Admission Board',
      sourceUrl: 'https://bhuonline.in/',
      status: 'Active',
      statusColor: 'bg-indigo-100 text-indigo-800',
      summary: 'BHU counselling portal active for B.A. (Hons.), B.Sc. (Hons.), and B.Com. (Hons.) admissions. Subject mapping verification in progress.',
    },
    {
      title: 'Release of Final Answer Keys for 37 Subjects of CUET UG 2026',
      date: 'June 2026',
      source: 'NTA Official Release',
      sourceUrl: 'https://nta.ac.in/',
      status: 'Archived',
      statusColor: 'bg-slate-100 text-slate-700',
      summary: 'Final answer keys published after review of candidate challenges by the panel of subject experts.',
    }
  ];

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Bell className="w-3.5 h-3.5 text-indigo-600" />
              NTA & University Bulletins
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            CUET UG Official Updates
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Verified notifications sourced directly from NTA, University of Delhi, and participating institutions.
          </p>
        </div>

        <a
          href="https://nta.ac.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors shrink-0"
        >
          <span>nta.ac.in</span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
        </a>
      </div>

      {/* Updates List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {updates.map((item, idx) => (
          <div
            key={idx}
            className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between space-y-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${item.statusColor}`}>
                  {item.status}
                </span>
                <span className="text-[11px] text-slate-400 font-medium">{item.date}</span>
              </div>

              <h3 className="font-bold text-slate-900 text-sm leading-snug">
                {item.title}
              </h3>

              <p className="text-xs text-slate-600 leading-relaxed">
                {item.summary}
              </p>
            </div>

            <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">{item.source}</span>
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-indigo-600 hover:underline inline-flex items-center gap-1"
              >
                <span>Read Bulletin</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default CUETOfficialUpdates;
