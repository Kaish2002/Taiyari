'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  TrendingUp, 
  TrendingDown,
  Minus,
  ShieldCheck, 
  ExternalLink, 
  Layers, 
  MapPin, 
  Briefcase, 
  Award, 
  HelpCircle,
  BarChart3,
  Camera,
  X,
  Maximize2,
  FileText,
  Table,
  ChevronDown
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

  // Dynamic Stages extracted from active datasets
  const availableStages = useMemo(() => {
    const set = new Set<string>();
    activeDatasets.forEach((ds) => {
      const stg = ds.stage ? ds.stage.trim() : '';
      if (stg) set.add(stg);
    });
    return Array.from(set);
  }, [activeDatasets]);

  // Stage Selector State
  const [selectedStage, setSelectedStage] = useState<string>(
    availableStages[0] || (activeDatasets[0]?.stage ? activeDatasets[0].stage.trim() : '')
  );

  // Sync selectedStage if availableStages changes
  useEffect(() => {
    if (availableStages.length > 0) {
      if (!selectedStage || !availableStages.includes(selectedStage)) {
        setSelectedStage(availableStages[0]);
      }
    }
  }, [availableStages, selectedStage]);

  // Datasets matching currently selected stage
  const datasetsInStage = useMemo(() => {
    if (!selectedStage) return activeDatasets;
    const matched = activeDatasets.filter((ds) => (ds.stage?.trim() || '') === selectedStage);
    return matched.length > 0 ? matched : activeDatasets;
  }, [activeDatasets, selectedStage]);

  // Selected Dataset ID
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>(
    datasetsInStage[0]?.id || activeDatasets[0]?.id || ''
  );

  // Sync selectedDatasetId when stage changes
  useEffect(() => {
    if (datasetsInStage.length > 0) {
      const exists = datasetsInStage.some((ds) => ds.id === selectedDatasetId);
      if (!exists) {
        setSelectedDatasetId(datasetsInStage[0].id);
      }
    }
  }, [datasetsInStage, selectedDatasetId]);

  // Active Dataset
  const currentDataset = useMemo(() => {
    const found = datasetsInStage.find((ds) => ds.id === selectedDatasetId);
    return found || datasetsInStage[0] || activeDatasets[0] || null;
  }, [datasetsInStage, selectedDatasetId, activeDatasets]);

  // View Switcher: Trend Graph vs Category Cards vs Full Matrix Table
  const [viewMode, setViewMode] = useState<'cards' | 'graph' | 'table'>('cards');

  // Cutoff Source Image/PDF Lightbox Modal State
  const [cutoffLightbox, setCutoffLightbox] = useState<{ url: string; title: string; isVerified?: boolean } | null>(null);

  // Extract available Post Groups / Disciplines for the current dataset
  const availablePostGroups = useMemo(() => {
    if (!currentDataset) return [];
    if (currentDataset.available_disciplines && currentDataset.available_disciplines.length > 0) {
      return currentDataset.available_disciplines;
    }
    const set = new Set<string>();
    (currentDataset.records || []).forEach((r) => {
      const pg = r.discipline || (r as any).postGroup || (r as any).post_group;
      if (pg && typeof pg === 'string' && pg.trim()) set.add(pg.trim());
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
  const [selectedPostGroup, setSelectedPostGroup] = useState<string>('all');
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [visibleCategories, setVisibleCategories] = useState<string[]>([]);

  // Filter records based on selected dimensions
  const filteredRecords = useMemo(() => {
    if (!currentDataset) return [];
    return (currentDataset.records || []).filter((r) => {
      const pg = r.discipline || (r as any).postGroup || (r as any).post_group;
      const matchPost =
        selectedPostGroup === 'all' ||
        !pg ||
        String(pg).toLowerCase() === selectedPostGroup.toLowerCase();
      const matchZone =
        selectedZone === 'all' ||
        (!r.zone && !r.region) ||
        (r.zone && r.zone.toLowerCase() === selectedZone.toLowerCase()) ||
        (r.region && r.region.toLowerCase() === selectedZone.toLowerCase());
      return matchPost && matchZone;
    });
  }, [currentDataset, selectedPostGroup, selectedZone]);

  // Dynamic available years from dataset records (descending: newest year first)
  const availableYears = useMemo(() => {
    const set = new Set<number>();
    filteredRecords.forEach((r) => {
      if (r.year) set.add(r.year);
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [filteredRecords]);

  // Year Selector State (defaults dynamically to newest available year)
  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  // Sync selectedYear to newest available year whenever availableYears changes
  useEffect(() => {
    if (availableYears.length > 0) {
      if (selectedYear === null || !availableYears.includes(selectedYear)) {
        setSelectedYear(availableYears[0]);
      }
    } else {
      setSelectedYear(null);
    }
  }, [availableYears, selectedYear]);

  // Categories present in the filtered records
  const presentCategories = useMemo(() => {
    const cats = new Set<string>();
    filteredRecords.forEach((r) => {
      if (r.category) cats.add(r.category.toUpperCase());
    });
    return Array.from(cats);
  }, [filteredRecords]);

  // Chart Data: multi-year points with exact numeric decimal values
  const chartData = useMemo(() => {
    const sortedYearsAsc = [...availableYears].sort((a, b) => a - b);
    return sortedYearsAsc.map((yr) => {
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
  }, [availableYears, presentCategories, filteredRecords]);

  // Active categories for display on graph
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

  // Filtered records specifically for selected year (Category Cards View)
  const selectedYearRecords = useMemo(() => {
    if (!selectedYear) return [];
    return filteredRecords.filter((r) => r.year === selectedYear);
  }, [filteredRecords, selectedYear]);

  // Group selected year records by postGroup / discipline to prevent misleading flattening
  const groupedYearRecords = useMemo(() => {
    const groups: Record<string, LiveFormCutoffRecord[]> = {};
    selectedYearRecords.forEach((r) => {
      const key = r.discipline || (r as any).postGroup || (r as any).post_group || 'Standard Qualification';
      if (!groups[key]) groups[key] = [];
      groups[key].push(r);
    });
    return groups;
  }, [selectedYearRecords]);

  // CLEAN EMPTY STATE: Never return null
  if (!currentDataset || activeDatasets.length === 0) {
    return (
      <section id="cutoff-trends-section" className="p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4 scroll-mt-36">
        <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 leading-tight">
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
      <section id="cutoff-trends-section" className="p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5 sm:space-y-6 scroll-mt-36 min-w-0 overflow-hidden">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap">
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 leading-tight">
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
                The authentic cutoff notification for {currentDataset.stage || 'this recruitment'} has been preserved for candidate reference.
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
                </div>
                <button
                  type="button"
                  onClick={() => setCutoffLightbox(null)}
                  className="p-2 text-slate-400 hover:text-slate-700 hover:bg-white rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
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
    <section id="cutoff-trends-section" className="p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4 sm:space-y-5 scroll-mt-36 min-w-0 max-w-full overflow-hidden">
      
      {/* 1. COMPACT HEADER & DYNAMIC YEAR/STAGE SELECTORS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        {/* Header Left: Icon, Title, Subtitle, Verified Badge */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2 flex-wrap">
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 leading-tight">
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
                  className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full transition-all border bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  title="View original official gazette document"
                >
                  <Camera className="w-3 h-3 text-current" />
                  <span>Gazette</span>
                </button>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Analyze historical cutoff trends and compare previous years.
            </p>
          </div>
        </div>

        {/* Header Right / Mobile Stack: Dynamic Compact Year & Stage Selectors */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Year Selector */}
          <div className="flex items-center space-x-1.5">
            <label className="text-xs font-bold text-slate-600 shrink-0">Year</label>
            {availableYears.length > 1 ? (
              <div className="relative">
                <select
                  value={selectedYear || ''}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="bg-white border border-slate-200 rounded-xl pl-3 pr-8 py-1.5 font-black text-slate-900 text-xs focus:ring-2 focus:ring-indigo-500 shadow-2xs appearance-none cursor-pointer"
                  aria-label="Select Cutoff Year"
                >
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            ) : availableYears.length === 1 ? (
              <span className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-black text-slate-800">
                {availableYears[0]}
              </span>
            ) : null}
          </div>

          {/* Stage Selector */}
          <div className="flex items-center space-x-1.5">
            <label className="text-xs font-bold text-slate-600 shrink-0">Stage</label>
            {availableStages.length > 1 ? (
              <div className="relative">
                <select
                  value={selectedStage}
                  onChange={(e) => {
                    setSelectedStage(e.target.value);
                    setSelectedPostGroup('all');
                    setSelectedZone('all');
                  }}
                  className="bg-white border border-slate-200 rounded-xl pl-3 pr-8 py-1.5 font-bold text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 shadow-2xs appearance-none cursor-pointer"
                  aria-label="Select Examination Stage"
                >
                  {availableStages.map((stg) => (
                    <option key={stg} value={stg}>
                      {stg}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            ) : (
              <span className="px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-bold">
                {availableStages[0] || currentDataset.stage || 'Cutoffs'}
              </span>
            )}
          </div>

          {/* Dataset Selector (if stage contains multiple distinct datasets/lists) */}
          {datasetsInStage.length > 1 && (
            <div className="relative">
              <select
                value={currentDataset.id}
                onChange={(e) => setSelectedDatasetId(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl pl-3 pr-8 py-1.5 font-medium text-slate-700 text-xs focus:ring-2 focus:ring-indigo-500 shadow-2xs appearance-none cursor-pointer max-w-[160px] truncate"
                aria-label="Select Cutoff Dataset"
              >
                {datasetsInStage.map((ds) => (
                  <option key={ds.id} value={ds.id}>
                    {ds.title || ds.stage}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}
        </div>
      </div>

      {/* 2. VIEW SWITCHER & MULTI-DIMENSION CONTEXT CONTROLS */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-2.5 sm:p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs">
        {/* View Mode Switcher: Trend Graph | Category Cards | Full Matrix Table */}
        <div className="flex items-center space-x-1 p-1 bg-slate-200/70 rounded-xl shrink-0">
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
            <span className="hidden sm:inline">Trend Graph</span>
            <span className="sm:hidden">Trend</span>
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
            <span className="hidden sm:inline">Category Cards</span>
            <span className="sm:hidden">Categories</span>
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
            <span className="hidden sm:inline">Full Matrix Table</span>
            <span className="sm:hidden">Table</span>
          </button>
        </div>

        {/* Discipline / Zone / Score Type Metadata */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 ml-auto">
          {availablePostGroups.length > 1 && (
            <div className="flex items-center space-x-1.5">
              <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={selectedPostGroup}
                onChange={(e) => setSelectedPostGroup(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 font-bold text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 shadow-2xs"
                aria-label="Filter Post Group"
              >
                <option value="all">All Post Groups</option>
                {availablePostGroups.map((pg) => (
                  <option key={pg} value={pg}>{pg}</option>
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
                className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 font-bold text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 shadow-2xs"
                aria-label="Filter Zone or Region"
              >
                <option value="all">All Zones</option>
                {availableZones.map((z) => (
                  <option key={z} value={z}>{z}</option>
                ))}
              </select>
            </div>
          )}

          {currentDataset.cutoff_type && (
            <span className="px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-800 font-bold text-[10px] hidden sm:inline-block">
              {currentDataset.cutoff_type}
            </span>
          )}
        </div>
      </div>

      {/* 3. VIEW 1: TREND GRAPH & INSIGHTS */}
      {viewMode === 'graph' && (
        <div className="space-y-4">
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

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {presentCategories.map((cat, idx) => {
                const isSelected = activeDisplayCategories.includes(cat);
                const style = getCategoryColor(cat, idx);

                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center space-x-1.5 ${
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
          <div className="p-3 sm:p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3 min-w-0 overflow-hidden">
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
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: '#cbd5e1' }}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '16px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                      fontSize: '12px',
                    }}
                    formatter={(value: any, name: any) => [
                      <span key="val" className="font-mono font-bold text-slate-900">{value}</span>,
                      <span key="name" className="font-bold text-slate-700">{name}</span>,
                    ]}
                  />
                  <Legend
                    wrapperStyle={{ paddingTop: 12, fontSize: '11px', fontWeight: 700 }}
                  />
                  {activeDisplayCategories.map((cat, idx) => {
                    const style = getCategoryColor(cat, idx);
                    return (
                      <Line
                        key={cat}
                        type="monotone"
                        dataKey={cat}
                        name={cat}
                        stroke={style.stroke}
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: style.stroke, strokeWidth: 2, stroke: '#ffffff' }}
                        activeDot={{ r: 6, fill: style.stroke }}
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
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
              <div className="p-3.5 sm:p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-indigo-700 block">
                  Latest Cutoff ({insights.category})
                </span>
                <div className="text-lg sm:text-2xl font-black text-indigo-950 font-mono">
                  {insights.latest}
                  {currentDataset.max_marks && (
                    <span className="text-xs text-indigo-700 font-semibold ml-1">
                      / {currentDataset.max_marks}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-500 block">
                  {insights.yearsCount}-Year Average
                </span>
                <div className="text-lg sm:text-2xl font-black text-slate-900 font-mono">
                  {insights.avg}
                </div>
              </div>

              <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-500 block">
                  Historical Range
                </span>
                <div className="text-xs sm:text-sm font-black text-slate-900 pt-1 font-mono">
                  {insights.lowest} <span className="text-slate-400 font-normal">to</span> {insights.highest}
                </div>
              </div>

              <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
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

      {/* 4. VIEW 2: CATEGORY CARDS (RESPONSIVE GRID FOR SELECTED YEAR) */}
      {viewMode === 'cards' && (
        <div className="space-y-4">
          {/* Header showing Selected Year Context */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-base sm:text-lg font-black text-slate-900">
                  {selectedYear} Cutoff Benchmarks
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {currentDataset.stage || 'Exam Stage'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Exact qualification marks for {selectedYear} recruitment cycle without rounding.
              </p>
            </div>
            {currentDataset.max_marks && (
              <span className="text-xs text-slate-500 font-semibold bg-slate-100 px-2.5 py-1 rounded-xl shrink-0">
                Max Marks: <strong className="text-slate-900">{currentDataset.max_marks}</strong>
              </span>
            )}
          </div>

          {selectedYearRecords.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              No cutoff entries found for year {selectedYear}.
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(groupedYearRecords).map(([groupTitle, recs]) => (
                <div key={groupTitle} className="space-y-2.5">
                  {Object.keys(groupedYearRecords).length > 1 && (
                    <div className="flex items-center space-x-2 text-xs font-bold text-slate-700 pt-1">
                      <Briefcase className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span>{groupTitle}</span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        ({recs.length} Categories)
                      </span>
                    </div>
                  )}

                  {/* Clean responsive category card grid: 3 cols on desktop, 1 or 2 on mobile */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3.5">
                    {recs.map((rec, idx) => {
                      const style = getCategoryColor(rec.category, idx);
                      return (
                        <div
                          key={`${groupTitle}-${rec.category}`}
                          className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex items-center justify-between shadow-2xs hover:shadow-sm ${style.bg} ${style.border}`}
                        >
                          <div className="space-y-1">
                            <span className={`inline-block px-2.5 py-1 rounded-xl text-xs font-black uppercase tracking-wider ${style.text} bg-white shadow-2xs border ${style.border}`}>
                              {rec.category}
                            </span>
                            {groupTitle !== 'Standard Qualification' && Object.keys(groupedYearRecords).length === 1 && (
                              <span className="text-[11px] text-slate-500 font-medium block truncate max-w-[130px]">
                                {groupTitle}
                              </span>
                            )}
                          </div>
                          <div className="text-right">
                            <span className="text-base sm:text-xl font-black text-slate-900 font-mono tracking-tight block">
                              {rec.cutoff_value}
                            </span>
                            {currentDataset.max_marks && (
                              <span className="text-[10px] font-semibold text-slate-500 block">
                                / {currentDataset.max_marks} marks
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. VIEW 3: FULL MATRIX TABLE (CONTAINED HORIZONTAL SCROLL) */}
      {viewMode === 'table' && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Award className="w-4 h-4 text-indigo-600" />
              <span>Full Historical Cutoff Marks Matrix</span>
            </h3>
            <span className="text-[11px] text-slate-400">
              {availableYears.length} Years Archived
            </span>
          </div>

          {/* Contained horizontal scroll area: strictly isolates table overflow from whole page */}
          <div className="overflow-x-auto max-w-full rounded-2xl border border-slate-200 shadow-2xs">
            <table className="w-full text-left text-xs border-collapse min-w-[500px]">
              <thead className="bg-slate-100/90 text-slate-800 font-bold border-b border-slate-200 text-[11px]">
                <tr>
                  <th className="py-3 px-4 font-black sticky left-0 bg-slate-100 z-10 shadow-[1px_0_0_0_#e2e8f0]">
                    Year
                  </th>
                  {(selectedPostGroup !== 'all' || availablePostGroups.length > 0) && (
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
                {availableYears.map((yr) => {
                  const yrRecords = filteredRecords.filter((r) => r.year === yr);
                  const first = yrRecords[0];
                  const isSelected = yr === selectedYear;

                  return (
                    <tr
                      key={yr}
                      onClick={() => setSelectedYear(yr)}
                      className={`hover:bg-indigo-50/40 transition-colors cursor-pointer ${
                        isSelected ? 'bg-indigo-50/70 font-semibold' : ''
                      }`}
                    >
                      <td className={`py-3 px-4 font-black text-sm sticky left-0 z-10 shadow-[1px_0_0_0_#e2e8f0] ${
                        isSelected ? 'bg-indigo-50 text-indigo-900' : 'bg-white text-slate-900'
                      }`}>
                        <div className="flex items-center space-x-1.5">
                          <span>{yr}</span>
                          {isSelected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                          )}
                        </div>
                      </td>

                      {(selectedPostGroup !== 'all' || availablePostGroups.length > 0) && (
                        <td className="py-3 px-3 text-slate-600 text-xs">
                          {first?.discipline || ((first as any)?.postGroup) || ((first as any)?.post_group) || (selectedPostGroup !== 'all' ? selectedPostGroup : 'All Posts')}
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
                              <span className={`inline-block px-2.5 py-1 rounded-lg font-black font-mono text-xs ${style.bg} ${style.text} border ${style.border}`}>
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
