'use client';

import React from 'react';
import { 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles,
  ArrowRight
} from 'lucide-react';

export interface ExamDateItem {
  event: string;
  date: string;
  status?: string;
}

interface ImportantDatesProps {
  examName: string;
  dates?: ExamDateItem[] | null;
  examSlug?: string;
  conductingBody?: string;
}

export const ImportantDates: React.FC<ImportantDatesProps> = ({
  examName,
  dates,
  examSlug,
  conductingBody
}) => {
  const isNeet = (examSlug === 'neet') || examName.toLowerCase().includes('neet');

  // Standard fallback sequence if not yet populated in database
  const displayDates: ExamDateItem[] = dates && dates.length > 0 ? dates : [
    { event: 'Application Start', date: 'February 2026', status: 'Announced' },
    { event: 'Application Last Date', date: 'March 2026', status: 'Upcoming' },
    { event: 'Correction Window', date: 'March 2026', status: 'Upcoming' },
    { event: 'Admit Card Release', date: 'April 2026', status: 'Upcoming' },
    { event: 'Exam Date', date: 'May 2026', status: 'Expected' },
    { event: 'Result Declaration', date: 'June 2026', status: 'Upcoming' },
    { event: isNeet ? 'Counselling Round 1' : 'Final Selection / Merit List', date: 'July 2026', status: 'Upcoming' },
  ];

  const portalInfo = React.useMemo(() => {
    if (isNeet) {
      return { url: 'https://neet.nta.nic.in/', label: 'Verify on NTA Portal' };
    }
    const slug = examSlug?.toLowerCase() || '';
    if (slug === 'bpsc') {
      return { url: 'https://www.bpsc.bih.nic.in/', label: 'Verify on BPSC Portal' };
    }
    if (slug === 'upsc' || slug.includes('upsc')) {
      return { url: 'https://upsc.gov.in/', label: 'Verify on UPSC Portal' };
    }
    if (slug.startsWith('ssc')) {
      return { url: 'https://ssc.gov.in/', label: 'Verify on SSC Portal' };
    }
    if (slug.includes('ibps')) {
      return { url: 'https://ibps.in/', label: 'Verify on IBPS Portal' };
    }
    if (slug.includes('sbi')) {
      return { url: 'https://sbi.co.in/careers', label: 'Verify on SBI Portal' };
    }
    if (slug.includes('rrb')) {
      return { url: 'https://indianrailways.gov.in/', label: 'Verify on RRB Portal' };
    }
    if (slug === 'ctet') {
      return { url: 'https://ctet.nic.in/', label: 'Verify on CTET Portal' };
    }
    if (slug.includes('cuet')) {
      return { url: 'https://exams.nta.ac.in/CUET-UG/', label: 'Verify on NTA CUET Portal' };
    }
    return { url: '#exam-overview-section', label: `Official Portal (${conductingBody || 'Authority'})` };
  }, [isNeet, examSlug, conductingBody]);

  const getStatusBadge = (status?: string) => {
    switch (status?.toUpperCase()) {
      case 'ACTIVE':
      case 'OPEN':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'ANNOUNCED':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'UPCOMING':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'COMPLETED':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'REVISED':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'CANCELLED':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-brand-600 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>Timeline Schedule</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Upcoming & Important Dates
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Official examination cycle schedule and key milestones for {examName}.
          </p>
        </div>

        <a
          href={portalInfo.url}
          target={portalInfo.url.startsWith('http') ? '_blank' : undefined}
          rel={portalInfo.url.startsWith('http') ? 'noopener noreferrer' : undefined}
          className="text-xs font-bold text-brand-600 hover:text-brand-700 self-start sm:self-auto inline-flex items-center space-x-1"
        >
          <span>{portalInfo.label}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {displayDates.map((item, idx) => {
          const badgeClass = getStatusBadge(item.status);

          return (
            <div
              key={idx}
              className="clay-card p-5 rounded-3xl bg-white border border-slate-200/90 hover:border-brand-300 hover:shadow-md transition-all flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="w-7 h-7 rounded-xl bg-slate-100 font-black text-xs text-slate-600 flex items-center justify-center">
                    {idx + 1}
                  </span>
                  {item.status && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${badgeClass}`}>
                      {item.status}
                    </span>
                  )}
                </div>

                <h3 className="text-sm font-black text-slate-900 line-clamp-2">
                  {item.event}
                </h3>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold text-slate-400">Scheduled:</span>
                <span className="text-xs font-extrabold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-lg border border-brand-100 shadow-xs">
                  {item.date}
                </span>
              </div>
            </div>
          );
        })}
      </div>

    </section>
  );
};

export default ImportantDates;
