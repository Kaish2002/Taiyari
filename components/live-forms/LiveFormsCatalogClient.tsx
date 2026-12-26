'use client';

import React, { useEffect, useMemo, useState, useSyncExternalStore, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Flag, X } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { LiveForm, LiveFormCategory } from '@/lib/types';
import { isFormPublished } from '@/lib/live-forms/liveFormsService';
import type { CatalogFilters } from '@/lib/live-forms/catalogFilters';
import { LIST_SETTING_KEYS, orderByRank, parseListSettings, type FormRanks } from '@/lib/live-forms/formRanks';
import { useAuth } from '@/lib/context/AuthContext';
import { MobileLiveForms } from './MobileLiveForms';
import { DesktopLiveForms } from './DesktopLiveForms';
import { ALL_CATEGORIES, ALL_QUALIFICATIONS, type CatalogViewProps } from './catalogView';
import { useSavedForms } from './useSavedForms';

const CATEGORIES: LiveFormCategory[] = [
  'SSC',
  'Banking',
  'Railways',
  'UPSC',
  'CUET',
  'NEET',
  'Defence',
  'Teaching',
  'Police',
  'State Government',
  'Other',
];

/** The list usually matches the one the page came with; keeping that one saves drawing every card again. */
const keepIfSame = <T,>(shown: T, loaded: T): T => (JSON.stringify(shown) === JSON.stringify(loaded) ? shown : loaded);

const PHONE_QUERY = '(max-width: 639px)';

function onPhoneChange(notify: () => void): () => void {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

/** True on a phone. The phone has its own layout, so only one of the two is built. */
function useIsPhone(): boolean {
  return useSyncExternalStore(onPhoneChange, () => window.matchMedia(PHONE_QUERY).matches, () => false);
}

interface LiveFormsCatalogProps {
  initialForms?: LiveForm[];
  /** Ids of the forms that the admin keeps on top, in order. */
  initialPriorityIds?: string[];
  /** Places in the list that the admin gave to single forms. */
  initialRanks?: FormRanks;
}

function LiveFormsContent({ initialForms, initialPriorityIds, initialRanks }: LiveFormsCatalogProps = {}) {
  const isPhone = useIsPhone();
  const searchParams = useSearchParams();
  const { profile } = useAuth();
  const { savedIds, toggleSaved } = useSavedForms();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORIES);
  const [selectedStatus, setSelectedStatus] = useState<string>('open');
  const [selectedQualification, setSelectedQualification] = useState<string>(ALL_QUALIFICATIONS);
  const [sortBy, setSortBy] = useState<string | null>(null);

  const [forms, setForms] = useState<LiveForm[]>(initialForms || []);
  const [priorityIds, setPriorityIds] = useState<string[]>(initialPriorityIds || []);
  const [ranks, setRanks] = useState<FormRanks>(initialRanks || {});
  const [loading, setLoading] = useState<boolean>(!initialForms || initialForms.length === 0);

  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [reportingForm, setReportingForm] = useState<LiveForm | null>(null);
  const [reportType, setReportType] = useState<string>('date_discrepancy');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [reportSubmitted, setReportSubmitted] = useState<boolean>(false);
  const [submittingReport, setSubmittingReport] = useState<boolean>(false);

  useEffect(() => {
    fetchForms();
  }, []);

  const fetchForms = async () => {
    if (!initialForms || initialForms.length === 0) {
      setLoading(true);
    }
    try {
      const [{ data, error }, settings] = await Promise.all([
        supabase
          .from('live_forms')
          .select('*')
          .not('status', 'in', '("draft","archived")')
          .not('publication_status', 'eq', 'draft')
          .order('application_last_date', { ascending: true }),
        supabase.from('website_settings').select('key, value').in('key', LIST_SETTING_KEYS),
      ]);

      if (!settings.error) {
        const saved = parseListSettings(settings.data);
        setPriorityIds((shown) => keepIfSame(shown, saved.priorityIds));
        setRanks((shown) => keepIfSame(shown, saved.ranks));
      }
      if (error) throw error;
      if (data) {
        const published = data.filter((f) => isFormPublished(f));
        setForms((shown) => keepIfSame(shown, published));
      }
    } catch (err) {
      console.error('Error fetching live forms:', err);
    } finally {
      setLoading(false);
    }
  };

  const filters: CatalogFilters = useMemo(
    () => ({ status: selectedStatus, category: selectedCategory, qualification: selectedQualification, query: searchQuery }),
    [selectedStatus, selectedCategory, selectedQualification, searchQuery]
  );
  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingForm) return;
    setSubmittingReport(true);
    try {
      await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profile?.name || 'Aspirant',
          email: profile?.email || 'aspirant@taiyaribook.com',
          query_type: 'other',
          message: `[Live Form: ${reportingForm.title} (ID: ${reportingForm.id})] Type: ${reportType}. Details: ${reportDetails}`,
        }),
      });
      setReportSubmitted(true);
      setTimeout(() => {
        setReportModalOpen(false);
        setReportSubmitted(false);
        setReportingForm(null);
        setReportDetails('');
      }, 1500);
    } catch (err) {
      console.error('Error submitting form report:', err);
    } finally {
      setSubmittingReport(false);
    }
  };

  const resetFilters = () => {
    setSelectedCategory(ALL_CATEGORIES);
    setSelectedStatus('open');
    setSelectedQualification(ALL_QUALIFICATIONS);
    setSortBy(null);
    setSearchQuery('');
  };

  const view: CatalogViewProps = {
    forms,
    loading,
    categories: CATEGORIES,
    filters,
    onFilter: (change) => {
      if (change.status !== undefined) setSelectedStatus(change.status);
      if (change.category !== undefined) setSelectedCategory(change.category);
      if (change.qualification !== undefined) setSelectedQualification(change.qualification);
      if (change.query !== undefined) setSearchQuery(change.query);
    },
    sortBy,
    onSort: setSortBy,
    onReset: resetFilters,
    priorityIds,
    ranks,
    savedIds,
    onToggleBookmark: toggleSaved,
  };

  if (isPhone) return <MobileLiveForms {...view} />;

  return (
    <>
      <DesktopLiveForms {...view} onReport={(form) => { setReportingForm(form); setReportModalOpen(true); }} />

      {/* Report a mistake */}
      {reportModalOpen && reportingForm && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in duration-150">
            
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center space-x-2">
                <Flag className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-bold text-slate-900">Report Form Error</h3>
              </div>
              <button
                onClick={() => setReportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reportSubmitted ? (
              <div className="p-6 text-center space-y-2 bg-emerald-50 rounded-2xl">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="text-sm font-bold text-emerald-900">Report Submitted</h4>
                <p className="text-xs text-emerald-700">Thank you! Our verification team will review this notice.</p>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-3.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Recruitment</label>
                  <input
                    type="text"
                    disabled
                    value={reportingForm.title}
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-600"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Issue Type</label>
                  <select
                    value={reportType}
                    onChange={(e) => setReportType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                  >
                    <option value="date_discrepancy">Incorrect Deadline / Dates</option>
                    <option value="broken_apply_link">Broken Official Apply Link</option>
                    <option value="eligibility_error">Wrong Eligibility / Age Limit</option>
                    <option value="fee_or_vacancy">Incorrect Vacancy or Fee Structure</option>
                    <option value="other">Other Information Discrepancy</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Details / Official Source</label>
                  <textarea
                    required
                    rows={3}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Provide details or official notification link..."
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReport || !reportDetails.trim()}
                    className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-bold shadow-sm"
                  >
                    {submittingReport ? 'Submitting...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}
    </>
  );
}

export function LiveFormsCatalogClient({ initialForms, initialPriorityIds, initialRanks }: LiveFormsCatalogProps = {}) {
  return (
    // The fallback is what the server sends (the filters read the URL), so it carries the heading and links
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-100 pb-10">
          <div className="bg-brand-950 py-5 text-white sm:py-7">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-[42px] sm:leading-none">Live government exam application forms</h1>
              <p className="mt-2 text-sm text-white/80 sm:mt-3">Last dates, fees, eligibility, vacancies and official apply links.</p>
            </div>
          </div>
          <ul className="mx-auto grid max-w-7xl gap-2 p-3 sm:gap-4 sm:px-6 sm:py-5 lg:px-8 xl:grid-cols-2">
            {orderByRank(initialForms ?? [], initialRanks ?? {}).map((form) => (
              <li key={form.slug}>
                <a href={`/live-forms/${form.slug}`} className="flex min-h-[72px] items-center rounded-[14px] bg-white px-4 text-sm font-semibold text-slate-900 sm:min-h-[152px] sm:rounded-2xl sm:px-6 sm:text-lg">{form.title}</a>
              </li>
            ))}
          </ul>
        </div>
      }
    >
      <LiveFormsContent initialForms={initialForms} initialPriorityIds={initialPriorityIds} initialRanks={initialRanks} />
    </Suspense>
  );
}

export default LiveFormsCatalogClient;
