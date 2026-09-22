'use client';

import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  TrendingDown,
  Minus,
  ShieldCheck, 
  ExternalLink, 
  Filter, 
  Layers, 
  MapPin, 
  Briefcase, 
  Award, 
  HelpCircle,
  BarChart3,
  Calendar,
  AlertCircle,
  Camera,
  X,
  Maximize2,
  FileText,
  Table
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend 
} from 'recharts';
import { LiveForm, LiveFormCutoffDataset, LiveFormCutoffRecord } from '@/lib/types';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';
import { getCutoffSourceLabel } from '@/lib/cutoffs/cutoffImportPipeline';
import { normalizeCutoffDatasets } from '@/lib/cutoffs/cutoffNormalizer';
import { getSafeUrl } from '@/lib/live-forms/liveFormSchema';

interface CutoffTrendsSectionProps {
  form: LiveForm;
}

const CATEGORY_COLORS: Record<string, { stroke: string; bg: string; text: string; border: string }> = {
  'UR': { stroke: '#4f46e5', bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
  'GEN': { stroke: '#4f46e5', bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
  'GENERAL': { stroke: '#4f46e5', bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
  'OBC': { stroke: '#d97706', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  'OBC-NCL': { stroke: '#d97706', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  'EWS': { stroke: '#7c3aed', bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  'SC': { stroke: '#059669', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  'ST': { stroke: '#e11d48', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
  'PWD': { stroke: '#0891b2', bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
  'PWBD': { stroke: '#0891b2', bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
  'ESM': { stroke: '#475569', bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-300' },
  'OH': { stroke: '#0284c7', bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
  'HH': { stroke: '#0d9488', bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' },
  'VH': { stroke: '#ca8a04', bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
  'PWBD-OTHERS': { stroke: '#6b7280', bg: 'bg-gray-100', text: 'text-gray-700', border: 'border-gray-300' },
};

const DYNAMIC_PALETTE = [
  { stroke: '#4f46e5', bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
  { stroke: '#d97706', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  { stroke: '#7c3aed', bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  { stroke: '#059669', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  { stroke: '#e11d48', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
  { stroke: '#0891b2', bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
  { stroke: '#0284c7', bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
  { stroke: '#475569', bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-300' },
];

function getCategoryColor(cat: string, index = 0) {
  const normalized = cat.toUpperCase().replace(/\s+/g, '-');
  if (CATEGORY_COLORS[normalized]) return CATEGORY_COLORS[normalized];
  if (CATEGORY_COLORS[cat.toUpperCase()]) return CATEGORY_COLORS[cat.toUpperCase()];
  return DYNAMIC_PALETTE[index % DYNAMIC_PALETTE.length];
}

export const CutoffTrendsSection: React.FC<CutoffTrendsSectionProps> = ({ form }) => {
  // Normalize datasets across snake_case, camelCase, and nested structures
  const normalizedDatasets = useMemo(() => {
    return normalizeCutoffDatasets(form.cutoff_datasets);
  }, [form.cutoff_datasets]);

  // Extract and validate active datasets with records or preserved source image/PDF
  const activeDatasets: LiveFormCutoffDataset[] = useMemo(() => {
    return normalizedDatasets.filter((ds) =>
      ds.is_enabled !== false && (
        (Array.isArray(ds.records) && ds.records.length > 0) ||
        Boolean(ds.source_image_url)
      )
    );
  }, [normalizedDatasets]);

  // View Switcher: Trend Graph vs Year-Wise Cards vs Full Matrix Table
  const [viewMode, setViewMode] = useState<'graph' | 'cards' | 'table'>('graph');

  // Selected Dataset ID
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>(
    activeDatasets.length > 0 ? activeDatasets[0].id : ''
  );

  // Cutoff Source Image/PDF Lightbox Modal State
  const [cutoffLightbox, setCutoffLightbox] = useState<{ url: string; title: string; isVerified?: boolean } | null>(null);

  // Active Dataset
  const currentDataset = useMemo(() => {
    return activeDatasets.find((ds) => ds.id === selectedDatasetId) || activeDatasets[0] || null;
  }, [activeDatasets, selectedDatasetId]);

  // Extract available filter dimensions for the current dataset
  const availableDisciplines = useMemo(() => {
    if (!currentDataset) return [];
    if (currentDataset.available_disciplines && currentDataset.available_disciplines.length > 0) {
      return currentDataset.available_disciplines;
    }
    const set = new Set<string>();
    (currentDataset.records || []).forEach((r) => {
      if (r.discipline) set.add(r.discipline);
    });
    return Array.from(set);
  }, [currentDataset]);

  const availableZones = useMemo(() => {
    if (!currentDataset) return [];
    if (currentDataset.available_zones && currentDataset.available_zones.length > 0) {
      return currentDataset.available_zones;
    }
    const set = new Set<string>();
    (currentDataset.records || []).forEach((r) => {
      if (r.zone) set.add(r.zone);
      if (r.region) set.add(r.region);
    });
    return Array.from(set);
  }, [currentDataset]);

  // Dimension filter states
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>('all');
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [visibleCategories, setVisibleCategories] = useState<string[]>([]);

  // Filter records based on selected dimensions
  const filteredRecords = useMemo(() => {
    if (!currentDataset) return [];
    return (currentDataset.records || []).filter((r) => {
      const matchDiscipline =
        selectedDiscipline === 'all' ||
        !r.discipline ||
        r.discipline.toLowerCase() === selectedDiscipline.toLowerCase();
      const matchZone =
        selectedZone === 'all' ||
        (!r.zone && !r.region) ||
        (r.zone && r.zone.toLowerCase() === selectedZone.toLowerCase()) ||
        (r.region && r.region.toLowerCase() === selectedZone.toLowerCase());
      return matchDiscipline && matchZone;
    });
  }, [currentDataset, selectedDiscipline, selectedZone]);

  // Categories present in the filtered records
  const presentCategories = useMemo(() => {
    const cats = new Set<string>();
    filteredRecords.forEach((r) => {
      if (r.category) cats.add(r.category.toUpperCase());
    });
    return Array.from(cats);
  }, [filteredRecords]);

  // Distinct years sorted ascending for charts, descending for table and cards
  const distinctYearsAsc = useMemo(() => {
    const years = Array.from(new Set(filteredRecords.map((r) => r.year))).filter(Boolean);
    return years.sort((a, b) => a - b);
  }, [filteredRecords]);

  const distinctYearsDesc = useMemo(() => {
    return [...distinctYearsAsc].reverse();
  }, [distinctYearsAsc]);

  // Chart Data: { year: '2021', UR: 144.25858, OBC: 139.12, ... }
  // EXACT numeric value preserved without rounding
  const chartData = useMemo(() => {
    return distinctYearsAsc.map((yr) => {
      const point: Record<string, any> = { year: String(yr) };
      presentCategories.forEach((cat) => {
        const match = filteredRecords.find(
          (r) => r.year === yr && r.category?.toUpperCase() === cat
        );
        if (match && typeof match.cutoff_value === 'number') {
          point[cat] = match.cutoff_value;
        }
      });
      return point;
    });
  }, [distinctYearsAsc, presentCategories, filteredRecords]);

  // Active categories for display
  const activeDisplayCategories = useMemo(() => {
    if (visibleCategories.length > 0) {
      return visibleCategories;
    }
    return presentCategories;
  }, [visibleCategories, presentCategories]);

  const toggleCategory = (cat: string) => {
    if (visibleCategories.length === 0) {
      setVisibleCategories([cat]);
    } else if (visibleCategories.includes(cat)) {
      const next = visibleCategories.filter((c) => c !== cat);
      setVisibleCategories(next.length === 0 ? [] : next);
    } else {
      setVisibleCategories([...visibleCategories, cat]);
    }
  };

  const showAllCategories = () => {
    setVisibleCategories([]);
  };

  // Insight calculations for primary category (defaults to UR, or first category)
  const primaryCategory = useMemo(() => {
    if (presentCategories.includes('UR')) return 'UR';
    if (presentCategories.includes('GEN')) return 'GEN';
    if (presentCategories.includes('GENERAL')) return 'GENERAL';
    return presentCategories[0] || null;
  }, [presentCategories]);

  const insights = useMemo(() => {
    if (!primaryCategory || chartData.length === 0) return null;

    const values = chartData
      .map((d) => d[primaryCategory])
      .filter((v): v is number => typeof v === 'number' && !isNaN(v));

    if (values.length === 0) return null;

    const latest = values[values.length - 1];
    const sum = values.reduce((a, b) => a + b, 0);
    const avg = sum / values.length;
    const highest = Math.max(...values);
    const lowest = Math.min(...values);

    let trend: 'increasing' | 'decreasing' | 'stable' = 'stable';
    if (values.length >= 2) {
      const diff = values[values.length - 1] - values[0];
      if (diff > 1.5) trend = 'increasing';
      else if (diff < -1.5) trend = 'decreasing';
    }

    return {
      category: primaryCategory,
      latest,
      avg: Number(avg.toFixed(2)),
      highest,
      lowest,
      trend,
      yearsCount: values.length,
    };
  }, [primaryCategory, chartData]);

  // CLEAN EMPTY STATE: Never return null!
  // If no datasets exist or no records have been populated, show friendly informational empty state.
  if (!currentDataset || activeDatasets.length === 0) {
    return (
      <section id="cutoff-trends-section" className="p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-4 scroll-mt-20">
        <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight">
              Previous Year Cutoff Trends
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Historical qualification benchmarks and category-wise closing scores.
            </p>
          </div>
        </div>

        <div className="py-12 px-4 text-center space-y-3 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
          <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 shadow-2xs flex items-center justify-center mx-auto text-slate-400">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-800">
              Cutoff trends will be available once official data is published.
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Official previous year cutoff archives for {form.title} will be displayed here once verified exam gazettes are released.
            </p>
          </div>
        </div>
      </section>
    );
  }

  // Image/PDF-Only Mode: When dataset has an official preserved document but no structured numeric records yet
  if (filteredRecords.length === 0 && currentDataset.source_image_url) {
    const labels = getCutoffSourceLabel(currentDataset);
    const isPdf = currentDataset.source_image_url.toLowerCase().endsWith('.pdf') || currentDataset.source_image_name?.toLowerCase().endsWith('.pdf');

    return (
      <section id="cutoff-trends-section" className="p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-5 sm:space-y-6 scroll-mt-20 min-w-0 overflow-hidden">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight">
                  Previous Year Cutoff Trends
                </h2>
                {currentDataset.is_verified && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/80">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    <span>Official Source Verified</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Official cutoff document preserved for {form.title} ({currentDataset.stage || 'Official Archive'}).
              </p>
            </div>
          </div>

          {activeDatasets.length > 1 && (
            <div className="flex items-center space-x-1.5 p-1 bg-slate-100 rounded-2xl shrink-0 overflow-x-auto">
              {activeDatasets.map((ds) => (
                <button
                  key={ds.id}
                  onClick={() => {
                    setSelectedDatasetId(ds.id);
                    setSelectedDiscipline('all');
                    setSelectedZone('all');
                    setVisibleCategories([]);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    currentDataset.id === ds.id
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {ds.title || ds.stage}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Official Cutoff Table Image/PDF Preservation Card */}
        <div className="p-6 sm:p-8 rounded-2xl bg-slate-50/80 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center space-x-4">
            <div 
              onClick={() => setCutoffLightbox({
                url: currentDataset.source_image_url!,
                title: currentDataset.source_name || `${form.title} Cutoff Document`,
                isVerified: currentDataset.is_verified,
              })}
              className="relative w-24 h-24 rounded-2xl border border-slate-300 overflow-hidden bg-white shadow-2xs cursor-pointer group shrink-0 flex items-center justify-center"
              title="Click to view full cutoff document"
            >
              {isPdf ? (
                <div className="text-center p-2">
                  <FileText className="w-8 h-8 text-rose-600 mx-auto" />
                  <span className="text-[10px] font-bold text-slate-600 mt-1 block">PDF Document</span>
                </div>
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={currentDataset.source_image_url}
                  alt="Official Cutoff Table"
                  className="w-full h-full object-cover transition-transform group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                <Maximize2 className="w-5 h-5" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center space-x-2">
                <h3 className="text-sm sm:text-base font-black text-slate-900">
                  {currentDataset.is_verified ? 'Official Cutoff Gazette' : 'Cutoff Reference Document'}
                </h3>
                {currentDataset.is_verified ? (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                    Verified
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 text-[10px] font-semibold">
                    Reference
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 leading-relaxed max-w-lg">
                The authentic cutoff notification for {currentDataset.stage || 'this recruitment'} has been preserved for candidate reference. View or inspect the original high-resolution gazette below.
              </p>
              {currentDataset.source_name && (
                <p className="text-[11px] text-slate-400 font-medium">
                  Source: <strong>{currentDataset.source_name}</strong>
                  {currentDataset.verified_date && ` • Verified on ${formatIndianDate(currentDataset.verified_date)}`}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              type="button"
              onClick={() => setCutoffLightbox({
                url: currentDataset.source_image_url!,
                title: currentDataset.source_name || `${form.title} Cutoff Document`,
                isVerified: currentDataset.is_verified,
              })}
              className={`px-4 py-2 rounded-xl font-bold text-xs shadow-xs flex items-center space-x-1.5 transition-all ${
                currentDataset.is_verified
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              <Camera className="w-4 h-4 text-white" />
              <span>{labels.buttonLabel}</span>
            </button>
            {(() => {
              const safeSourceUrl = getSafeUrl(currentDataset.source_url);
              return safeSourceUrl ? (
                <a
                  href={safeSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl font-bold text-xs flex items-center space-x-1"
                >
                  <span>External Link</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : null;
            })()}
          </div>
        </div>

        {/* Disclaimer */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-500 flex items-start space-x-2 leading-relaxed">
          <HelpCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <p>
            <strong>Notice & Disclaimer:</strong> Previous-year cutoffs are indicative reference benchmarks only. Actual cutoffs for the current recruitment may vary based on vacancies, question paper difficulty, normalization formulae, number of test-takers, and commission reservation policies.
          </p>
        </div>

        {/* Document Lightbox Modal */}
        {cutoffLightbox && (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => setCutoffLightbox(null)}
          >
            <div 
              className="relative max-w-5xl w-full max-h-[90vh] bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col border border-slate-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center space-x-2">
                  <Camera className="w-5 h-5 text-indigo-600" />
                  <h4 className="font-black text-slate-900 text-sm">
                    {cutoffLightbox.isVerified ? '✓ Official Cutoff Document Reference' : 'Cutoff Document Reference'}
                  </h4>
                  {cutoffLightbox.isVerified && (
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md text-[10px] font-bold">
                      Official Source Verified
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  {(() => {
                    const safeUrl = getSafeUrl(cutoffLightbox.url);
                    return safeUrl ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-white rounded-xl transition-colors text-xs font-bold flex items-center space-x-1"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Open in New Tab</span>
                      </a>
                    ) : null;
                  })()}
                  <button
                    type="button"
                    onClick={() => setCutoffLightbox(null)}
                    className="p-2 text-slate-400 hover:text-slate-700 hover:bg-white rounded-xl transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-4 overflow-auto flex-1 flex items-center justify-center bg-slate-950/5">
                {getSafeUrl(cutoffLightbox.url) && (
                  cutoffLightbox.url.toLowerCase().endsWith('.pdf') ? (
                    <iframe
                      src={getSafeUrl(cutoffLightbox.url)!}
                      title={cutoffLightbox.title}
                      className="w-full h-[75vh] rounded-xl border border-slate-200 bg-white"
                    />
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={getSafeUrl(cutoffLightbox.url)!}
                      alt={cutoffLightbox.title}
                      className="max-w-full max-h-[75vh] object-contain rounded-xl shadow-xs"
                    />
                  )
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <section id="cutoff-trends-section" className="p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-5 sm:space-y-6 scroll-mt-20 min-w-0 overflow-hidden">
      
      {/* 1. SECTION HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight">
                Previous Year Cutoff Trends
              </h2>
              {currentDataset.is_verified && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/80">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  <span>Official Source Verified</span>
                </span>
              )}
              {currentDataset.source_image_url && (
                <button
                  type="button"
                  onClick={() => setCutoffLightbox({
                    url: currentDataset.source_image_url!,
                    title: currentDataset.source_name || `${form.title} Cutoff Table`,
                    isVerified: currentDataset.is_verified,
                  })}
                  className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full transition-all shadow-2xs border ${
                    currentDataset.is_verified
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100'
                  }`}
                  title="Click to view original source cutoff table"
                >
                  <Camera className="w-3 h-3 text-current" />
                  <span>{getCutoffSourceLabel(currentDataset).buttonLabel}</span>
                </button>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Analyze multi-year historical cutoffs to understand competition and benchmark your target score.
            </p>
          </div>
        </div>

        {/* Dataset / Stage Switcher (if multiple datasets exist) */}
        {activeDatasets.length > 1 && (
          <div className="flex items-center space-x-1.5 p-1 bg-slate-100 rounded-2xl shrink-0 overflow-x-auto">
            {activeDatasets.map((ds) => (
              <button
                key={ds.id}
                onClick={() => {
                  setSelectedDatasetId(ds.id);
                  setSelectedDiscipline('all');
                  setSelectedZone('all');
                  setVisibleCategories([]);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  currentDataset.id === ds.id
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ds.title || ds.stage}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 2. VIEW SWITCHER & MULTI-DIMENSION FILTERS */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs">
        {/* View Mode Toggle */}
        <div className="flex items-center space-x-1 p-1 bg-slate-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => setViewMode('graph')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
              viewMode === 'graph'
                ? 'bg-white text-indigo-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Trend Graph</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
              viewMode === 'cards'
                ? 'bg-white text-indigo-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Year-Wise Cards</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
              viewMode === 'table'
                ? 'bg-white text-indigo-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Table className="w-3.5 h-3.5" />
            <span>Full Matrix Table</span>
          </button>
        </div>

        {/* Discipline / Zone Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {availableDisciplines.length > 0 && (
            <div className="flex items-center space-x-1.5">
              <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={selectedDiscipline}
                onChange={(e) => setSelectedDiscipline(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 font-bold text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">All Disciplines / Streams</option>
                {availableDisciplines.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          )}

          {availableZones.length > 0 && (
            <div className="flex items-center space-x-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 font-bold text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">All Zones / Regions</option>
                {availableZones.map((z) => (
                  <option key={z} value={z}>{z}</option>
                ))}
              </select>
            </div>
          )}

          {/* Dataset Metadata Badge */}
          <div className="flex items-center space-x-2 text-[11px] text-slate-500 ml-auto">
            <span className="font-semibold text-slate-700">{currentDataset.stage || 'Cutoffs'}</span>
            {currentDataset.max_marks && (
              <>
                <span>•</span>
                <span>Max Marks: <strong>{currentDataset.max_marks}</strong></span>
              </>
            )}
            {currentDataset.cutoff_type && (
              <>
                <span>•</span>
                <span className="px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-800 font-bold text-[10px]">
                  {currentDataset.cutoff_type}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 3. VIEW 1: TREND GRAPH & METRICS */}
      {viewMode === 'graph' && (
        <div className="space-y-5">
          {/* Category Filter Pills on Chart */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                Filter Categories on Chart:
              </span>
              {visibleCategories.length > 0 && (
                <button
                  onClick={showAllCategories}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 underline"
                >
                  Show All Categories
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {presentCategories.map((cat, idx) => {
                const isSelected = activeDisplayCategories.includes(cat);
                const style = getCategoryColor(cat, idx);

                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center space-x-1.5 ${
                      isSelected
                        ? `${style.bg} ${style.text} ${style.border} shadow-2xs`
                        : 'bg-white text-slate-400 border-slate-200 hover:text-slate-600'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: isSelected ? style.stroke : '#cbd5e1' }}
                    />
                    <span>{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recharts Responsive Line Chart */}
          <div className="p-3.5 sm:p-6 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3 min-w-0 overflow-hidden">
            <div className="h-64 sm:h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 10, right: 20, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="year"
                    stroke="#64748b"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: '#cbd5e1' }}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: '#cbd5e1' }}
                    domain={['dataMin - 5', 'dataMax + 5']}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderRadius: '16px',
                      border: 'none',
                      color: '#fff',
                      fontSize: '12px',
                      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
                      padding: '10px 14px',
                    }}
                    labelStyle={{ fontWeight: 'bold', color: '#94a3b8', marginBottom: '4px' }}
                    formatter={(val: any, name: any) => [
                      `${val} ${currentDataset.max_marks ? `/ ${currentDataset.max_marks}` : 'Marks'}`,
                      `${name} Category`,
                    ]}
                  />
                  <Legend
                    wrapperStyle={{ paddingTop: '10px', fontSize: '11px', fontWeight: 'bold' }}
                  />
                  {presentCategories.map((cat, idx) => {
                    const isVisible = activeDisplayCategories.includes(cat);
                    if (!isVisible) return null;
                    const style = getCategoryColor(cat, idx);

                    return (
                      <Line
                        key={cat}
                        type="monotone"
                        dataKey={cat}
                        name={`${cat}`}
                        stroke={style.stroke}
                        strokeWidth={cat === primaryCategory ? 3 : 2}
                        dot={{ r: 4, fill: style.stroke, strokeWidth: 1, stroke: '#fff' }}
                        activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
                        connectNulls
                      />
                    );
                  })}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Summary Insight Metrics */}
          {insights && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-indigo-700 block">
                  Latest Cutoff ({insights.category})
                </span>
                <div className="text-xl sm:text-2xl font-black text-indigo-950">
                  {insights.latest}
                  {currentDataset.max_marks && (
                    <span className="text-xs text-indigo-700 font-semibold ml-1">
                      / {currentDataset.max_marks}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-500 block">
                  {insights.yearsCount}-Year Average
                </span>
                <div className="text-xl sm:text-2xl font-black text-slate-900">
                  {insights.avg}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-500 block">
                  Historical Range
                </span>
                <div className="text-sm font-black text-slate-900 pt-1">
                  {insights.lowest} <span className="text-slate-400 font-normal">to</span> {insights.highest}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-500 block">
                  Trend Trajectory
                </span>
                <div className="flex items-center space-x-1.5 pt-0.5">
                  {insights.trend === 'increasing' ? (
                    <>
                      <TrendingUp className="w-4 h-4 text-rose-600" />
                      <span className="text-xs font-extrabold text-rose-700">Increasing</span>
                    </>
                  ) : insights.trend === 'decreasing' ? (
                    <>
                      <TrendingDown className="w-4 h-4 text-emerald-600" />
                      <span className="text-xs font-extrabold text-emerald-700">Decreasing</span>
                    </>
                  ) : (
                    <>
                      <Minus className="w-4 h-4 text-slate-600" />
                      <span className="text-xs font-extrabold text-slate-700">Stable</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. VIEW 2: YEAR-WISE CARDS (MOBILE OPTIMIZED) */}
      {viewMode === 'cards' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {distinctYearsDesc.map((yr) => {
              const yrRecords = filteredRecords.filter((r) => r.year === yr);
              const first = yrRecords[0];

              return (
                <div key={yr} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs hover:border-indigo-300 transition-all space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center space-x-2">
                      <span className="text-base font-black text-slate-900">{yr}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {currentDataset.stage || 'Exam Stage'}
                      </span>
                    </div>

                    {currentDataset.max_marks && (
                      <span className="text-xs text-slate-500 font-semibold">
                        Max: <strong>{currentDataset.max_marks}</strong>
                      </span>
                    )}
                  </div>

                  {(first?.discipline || first?.zone) && (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      {first?.discipline && (
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="w-3 h-3 text-slate-400" />
                          <span>{first.discipline}</span>
                        </span>
                      )}
                      {first?.zone && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span>{first.zone}</span>
                        </span>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                    {presentCategories.map((cat, idx) => {
                      const rec = yrRecords.find((r) => r.category?.toUpperCase() === cat);
                      const style = getCategoryColor(cat, idx);

                      return (
                        <div
                          key={cat}
                          className={`p-2.5 rounded-xl border flex flex-col justify-between ${style.bg} ${style.border}`}
                        >
                          <span className={`text-[10px] font-extrabold uppercase ${style.text}`}>
                            {cat}
                          </span>
                          <span className="text-sm font-black text-slate-900 mt-1">
                            {rec && typeof rec.cutoff_value === 'number' ? rec.cutoff_value : '—'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. VIEW 3: FULL MATRIX TABLE (RENDERED IN TABLE MODE OR AT BOTTOM OF GRAPH MODE) */}
      {(viewMode === 'table' || viewMode === 'graph') && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Award className="w-4 h-4 text-indigo-600" />
              <span>Exact Year-Wise Cutoff Marks Matrix</span>
            </h3>
            <span className="text-[11px] text-slate-400">
              {distinctYearsDesc.length} Years Archived
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-2xs">
            <table className="w-full text-left text-xs border-collapse min-w-[500px]">
              <thead className="bg-slate-100/90 text-slate-800 font-bold border-b border-slate-200 text-[11px]">
                <tr>
                  <th className="py-3 px-4 font-black">Year</th>
                  {(selectedDiscipline !== 'all' || availableDisciplines.length > 0) && (
                    <th className="py-3 px-3">Discipline / Post</th>
                  )}
                  {(selectedZone !== 'all' || availableZones.length > 0) && (
                    <th className="py-3 px-3">Zone / Region</th>
                  )}
                  {presentCategories.map((cat) => (
                    <th key={cat} className="py-3 px-3 text-center">
                      {cat}
                    </th>
                  ))}
                  {currentDataset.max_marks && (
                    <th className="py-3 px-3 text-right">Max Marks</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white font-medium text-slate-700">
                {distinctYearsDesc.map((yr) => {
                  const yrRecords = filteredRecords.filter((r) => r.year === yr);
                  const first = yrRecords[0];

                  return (
                    <tr key={yr} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-black text-slate-900 text-sm">
                        {yr}
                      </td>

                      {(selectedDiscipline !== 'all' || availableDisciplines.length > 0) && (
                        <td className="py-3 px-3 text-slate-600 text-xs">
                          {first?.discipline || (selectedDiscipline !== 'all' ? selectedDiscipline : 'All Posts')}
                        </td>
                      )}

                      {(selectedZone !== 'all' || availableZones.length > 0) && (
                        <td className="py-3 px-3 text-slate-600 text-xs">
                          {first?.zone || first?.region || (selectedZone !== 'all' ? selectedZone : 'All Zones')}
                        </td>
                      )}

                      {presentCategories.map((cat, idx) => {
                        const rec = yrRecords.find((r) => r.category?.toUpperCase() === cat);
                        const style = getCategoryColor(cat, idx);

                        return (
                          <td key={cat} className="py-3 px-3 text-center">
                            {rec && typeof rec.cutoff_value === 'number' ? (
                              <span className={`inline-block px-2.5 py-1 rounded-lg font-black text-xs ${style.bg} ${style.text} border ${style.border}`}>
                                {rec.cutoff_value}
                              </span>
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                        );
                      })}

                      {currentDataset.max_marks && (
                        <td className="py-3 px-3 text-right text-slate-500 font-bold">
                          {currentDataset.max_marks}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. SOURCE ATTRIBUTION & VERIFICATION */}
      <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
        currentDataset.is_verified 
          ? 'bg-emerald-50/60 border-emerald-200/80 text-emerald-950'
          : 'bg-slate-50 border-slate-200 text-slate-800'
      }`}>
        <div className="flex items-start sm:items-center space-x-2.5">
          {currentDataset.is_verified ? (
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
          ) : (
            <HelpCircle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5 sm:mt-0" />
          )}
          <div className="space-y-0.5">
            <span className="font-bold block">
              {currentDataset.is_verified ? '✓ Official Source Verified' : 'Historical Benchmark Data'}
            </span>
            {(currentDataset.source_name || currentDataset.verified_date) && (
              <p className={`text-[11px] ${currentDataset.is_verified ? 'text-emerald-800' : 'text-slate-500'}`}>
                {currentDataset.source_name && `Source: ${currentDataset.source_name}`}
                {currentDataset.source_name && currentDataset.verified_date && ' • '}
                {currentDataset.verified_date && `Verified on ${formatIndianDate(currentDataset.verified_date)}`}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {currentDataset.source_image_url && (
            <button
              type="button"
              onClick={() => setCutoffLightbox({
                url: currentDataset.source_image_url!,
                title: currentDataset.source_name || `${form.title} Cutoff Document`,
                isVerified: currentDataset.is_verified,
              })}
              className={`px-3 py-1.5 rounded-xl border font-bold text-xs inline-flex items-center space-x-1.5 transition-colors shadow-2xs ${
                currentDataset.is_verified
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-transparent'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white border-transparent'
              }`}
            >
              <Camera className="w-3.5 h-3.5 text-white" />
              <span>{getCutoffSourceLabel(currentDataset).buttonLabel}</span>
            </button>
          )}

          {(() => {
            const safeSourceUrl = getSafeUrl(currentDataset.source_url);
            return safeSourceUrl ? (
              <a
                href={safeSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`px-3 py-1.5 rounded-xl border font-bold text-xs inline-flex items-center space-x-1 transition-colors shadow-2xs ${
                  currentDataset.is_verified
                    ? 'bg-white hover:bg-emerald-100/50 border-emerald-200 text-emerald-900'
                    : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <span>{currentDataset.is_verified ? 'View Official Source' : 'View Source Link'}</span>
                <ExternalLink className="w-3 h-3 text-current" />
              </a>
            ) : null;
          })()}
        </div>
      </div>

      {/* 7. MANDATORY UX DISCLAIMER */}
      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-500 flex items-start space-x-2 leading-relaxed">
        <HelpCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
        <p>
          <strong>Notice & Disclaimer:</strong> Previous-year cutoffs are indicative reference benchmarks only. Actual cutoffs for the current recruitment may vary based on vacancies, question paper difficulty, normalization formulae, number of test-takers, and commission reservation policies.
        </p>
      </div>

      {/* Lightbox Modal */}
      {cutoffLightbox && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setCutoffLightbox(null)}
        >
          <div 
            className="relative max-w-5xl w-full max-h-[90vh] bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center space-x-2">
                <Camera className="w-5 h-5 text-indigo-600" />
                <h4 className="font-black text-slate-900 text-sm">
                  {cutoffLightbox.isVerified ? '✓ Official Cutoff Document Reference' : 'Cutoff Document Reference'}
                </h4>
                {cutoffLightbox.isVerified && (
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md text-[10px] font-bold">
                    Official Source Verified
                  </span>
                )}
              </div>

              <div className="flex items-center space-x-2">
                {(() => {
                  const safeUrl = getSafeUrl(cutoffLightbox.url);
                  return safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-white rounded-xl transition-colors text-xs font-bold flex items-center space-x-1"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Open in New Tab</span>
                    </a>
                  ) : null;
                })()}
                <button
                  type="button"
                  onClick={() => setCutoffLightbox(null)}
                  className="p-2 text-slate-400 hover:text-slate-700 hover:bg-white rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 overflow-auto flex-1 flex items-center justify-center bg-slate-950/5">
              {getSafeUrl(cutoffLightbox.url) && (
                cutoffLightbox.url.toLowerCase().endsWith('.pdf') ? (
                  <iframe
                    src={getSafeUrl(cutoffLightbox.url)!}
                    title={cutoffLightbox.title}
                    className="w-full h-[75vh] rounded-xl border border-slate-200 bg-white"
                  />
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={getSafeUrl(cutoffLightbox.url)!}
                    alt={cutoffLightbox.title}
                    className="max-w-full max-h-[75vh] object-contain rounded-xl shadow-xs"
                  />
                )
              )}
            </div>
          </div>
        </div>
      )}

    </section>
  );
};

export default CutoffTrendsSection;
