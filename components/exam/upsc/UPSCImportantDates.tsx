'use client';

import React from 'react';
import { 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  Sparkles
} from 'lucide-react';

export const UPSCImportantDates: React.FC = () => {
  const events = [
    { event: 'UPSC CSE 2026 Official Notification Release', date: 'January 2026', status: 'Announced', isCurrent: false },
    { event: 'Online Application Window (upsconline.nic.in)', date: 'January - February 2026', status: 'Active', isCurrent: true },
    { event: 'Prelims Admit Card Release', date: 'May 2026', status: 'Upcoming', isCurrent: false },
    { event: 'Civil Services (Preliminary) Examination 2026', date: 'May 2026 (Sunday)', status: 'Upcoming', isCurrent: false },
    { event: 'Declaration of Prelims Result & Roll List', date: 'June 2026', status: 'Upcoming', isCurrent: false },
    { event: 'Detailed Application Form (DAF-I) for Mains', date: 'July 2026', status: 'Upcoming', isCurrent: false },
    { event: 'Civil Services (Main) Examination (5 Days)', date: 'September 2026', status: 'Upcoming', isCurrent: false },
    { event: 'Declaration of Mains Result & DAF-II Window', date: 'November - December 2026', status: 'Upcoming', isCurrent: false },
    { event: 'Personality Tests / Interviews (Dholpur House)', date: 'January - March 2027', status: 'Upcoming', isCurrent: false },
    { event: 'Final Merit List & All-India Service Allotment', date: 'April 2027', status: 'Upcoming', isCurrent: false }
  ];

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <Calendar className="w-3.5 h-3.5 text-amber-600" />
              UPSC Examination Calendar
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            UPSC CSE 2026 Important Dates & Timeline
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Track official notification milestones, exam dates, DAF filing schedules, and result declaration windows.
          </p>
        </div>
      </div>

      {/* Timeline Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {events.map((e, idx) => (
          <div
            key={idx}
            className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 transition-all ${
              e.isCurrent
                ? 'bg-amber-50/70 border-amber-400 shadow-xs ring-1 ring-amber-400/20'
                : 'bg-slate-50/60 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  EVENT {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                </span>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase ${
                  e.status === 'Active'
                    ? 'bg-emerald-100 text-emerald-800 animate-pulse'
                    : e.status === 'Announced'
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-slate-100 text-slate-600'
                }`}>
                  {e.status}
                </span>
              </div>

              <h3 className="font-bold text-slate-900 text-xs leading-snug">
                {e.event}
              </h3>
            </div>

            <div className="pt-2 border-t border-slate-200/80 text-[11px] font-extrabold text-amber-700">
              {e.date}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default UPSCImportantDates;
