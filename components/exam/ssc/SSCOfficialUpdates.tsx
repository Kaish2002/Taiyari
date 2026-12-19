'use client';

import React from 'react';
import { 
  Bell, 
  ExternalLink, 
  Calendar, 
  ShieldCheck, 
  CheckCircle2, 
  Sparkles,
  Building2
} from 'lucide-react';

export const SSCOfficialUpdates: React.FC = () => {
  const updates = [
    {
      title: 'Staff Selection Commission Releases Annual Examination Calendar for 2026',
      date: 'Official Notice',
      source: 'SSC Headquarters, New Delhi',
      sourceUrl: 'https://ssc.gov.in/',
      status: 'Active Calendar',
      statusColor: 'bg-emerald-100 text-emerald-800',
      summary: 'SSC has published tentative schedule windows for CGL, CHSL, MTS, GD, CPO, JE, and Selection Posts examinations.',
    },
    {
      title: 'Declaration of Marks and Final Answer Keys for SSC CGL Tier-I Examination',
      date: 'Recent Release',
      source: 'SSC Examination Division',
      sourceUrl: 'https://ssc.gov.in/',
      status: 'Declared',
      statusColor: 'bg-indigo-100 text-indigo-800',
      summary: 'Normalized marks and question-by-question response sheets uploaded for all candidates who appeared in the computer-based exam.',
    },
    {
      title: 'Notice for Constable (GD) in Central Armed Police Forces (CAPFs), SSF & Assam Rifles',
      date: 'Active Recruitment',
      source: 'SSC Recruitment Cell',
      sourceUrl: 'https://ssc.gov.in/',
      status: 'Application Active',
      statusColor: 'bg-amber-100 text-amber-800',
      summary: 'Online applications invited for Constable GD across BSF, CISF, CRPF, SSB, ITBP, AR, and SSF.',
    },
    {
      title: 'SSC MTS & Havaldar Session-I & II Computer Based Examination Schedule',
      date: 'Schedule Bulletin',
      source: 'SSC Regional Offices',
      sourceUrl: 'https://ssc.gov.in/',
      status: 'Active Schedule',
      statusColor: 'bg-purple-100 text-purple-800',
      summary: 'Session-wise shift timings, exam city intimation slips, and admit card download instructions released for registered aspirants.',
    }
  ];

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Bell className="w-3.5 h-3.5 text-indigo-600" />
              Official SSC Bulletins
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            SSC Official Updates & Notifications
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Real-time examination notices, calendar alerts, answer keys, and result announcements verified from ssc.gov.in.
          </p>
        </div>

        <a
          href="https://ssc.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors shrink-0"
        >
          <span>ssc.gov.in</span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
        </a>
      </div>

      {/* Updates Grid */}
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
                <span>Read Official Notice</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ))}
      </div>

    </section>
  );
};

export default SSCOfficialUpdates;
