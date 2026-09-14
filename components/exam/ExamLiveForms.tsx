'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Calendar, 
  Clock, 
  FileText, 
  ExternalLink, 
  Building2, 
  Users, 
  CreditCard, 
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { LiveForm } from '@/lib/types';
import { formatIndianDate, calculateFormDeadline } from '@/lib/utils/deadlineHelper';

interface ExamLiveFormsProps {
  forms: LiveForm[];
  examName: string;
}

export const ExamLiveForms: React.FC<ExamLiveFormsProps> = ({ forms, examName }) => {
  if (!forms || forms.length === 0) {
    return null;
  }

  // Calculate status for each form using canonical IST-safe deadline helper
  const getFormStatus = (startDateStr?: string | null, lastDateStr?: string | null) => {
    if (!lastDateStr) return { label: 'Ongoing', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    const deadline = calculateFormDeadline(startDateStr, lastDateStr);

    if (deadline.isClosed) {
      return { label: 'Closed', color: 'bg-slate-100 text-slate-600 border-slate-200' };
    }
    if (deadline.isUrgent) {
      return { label: `Closing Soon (${deadline.daysRemaining}d left)`, color: 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse' };
    }
    if (deadline.isUpcoming) {
      return { label: deadline.timeRemainingText, color: 'bg-amber-50 text-amber-700 border-amber-200' };
    }
    return { label: 'Live Application', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'To be announced';
    return formatIndianDate(dateStr);
  };

  return (
    <section className="mt-12 bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
              Active Government Forms
            </span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-slate-900">
            {examName} & Related Live Applications
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Track official recruitment notifications, fee structures, eligibility guidelines, and apply directly.
          </p>
        </div>
        <Link
          href="/live-forms"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
        >
          View All Live Forms
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {forms.map((form) => {
          const status = getFormStatus(form.application_start_date, form.application_last_date);
          const applyUrl = form.official_application_url || form.official_website || '#';
          const notificationUrl = form.notification_file || form.official_website || null;

          return (
            <div
              key={form.id}
              className="flex flex-col justify-between bg-slate-50 hover:bg-slate-50/80 rounded-xl border border-slate-200 hover:border-emerald-300 transition-all p-5 hover:shadow-md group"
            >
              <div>
                {/* Header with status badge */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${status.color}`}>
                    {status.label}
                  </span>
                  {form.category && (
                    <span className="text-[11px] font-medium text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                      {form.category}
                    </span>
                  )}
                </div>

                {/* Title */}
                <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-emerald-700 transition-colors line-clamp-2">
                  {form.title}
                </h3>

                {/* Organization */}
                <div className="flex items-center gap-1.5 text-xs text-slate-600 mt-2 mb-4">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{form.organization}</span>
                </div>

                {/* Metadata Grid */}
                <div className="space-y-2 text-xs text-slate-600 border-t border-slate-200/80 pt-3 mb-4">
                  {/* Vacancies */}
                  {form.vacancies && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" /> Vacancies:
                      </span>
                      <span className="font-semibold text-slate-800">{form.vacancies}</span>
                    </div>
                  )}

                  {/* Eligibility */}
                  {form.eligibility && (
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500 shrink-0 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" /> Eligibility:
                      </span>
                      <span className="font-medium text-slate-800 text-right line-clamp-1" title={form.eligibility}>
                        {form.eligibility}
                      </span>
                    </div>
                  )}

                  {/* Fee */}
                  {form.application_fee && (
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500 shrink-0 flex items-center gap-1">
                        <CreditCard className="w-3.5 h-3.5" /> Fee:
                      </span>
                      <span className="font-medium text-slate-800 text-right line-clamp-1" title={form.application_fee}>
                        {form.application_fee}
                      </span>
                    </div>
                  )}

                  {/* Application Last Date */}
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Last Date:
                    </span>
                    <span className="font-bold text-rose-600">
                      {formatDate(form.application_last_date)}
                    </span>
                  </div>

                  {/* Exam Date */}
                  {form.exam_date && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> Exam Date:
                      </span>
                      <span className="font-medium text-slate-800">{form.exam_date}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-200/80 mt-2">
                {notificationUrl && (
                  <a
                    href={notificationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Notice PDF
                  </a>
                )}
                <a
                  href={applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-sm"
                >
                  Apply Now
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default ExamLiveForms;
