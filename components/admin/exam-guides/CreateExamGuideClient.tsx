'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Sliders,
  Layers,
  Sparkles,
  Info,
  Check,
  AlertTriangle,
  History,
  Clock,
} from 'lucide-react';
import { CANONICAL_EXAMS_REGISTRY } from '@/lib/exams/canonicalExamRegistry';
import {
  ALL_GUIDE_SECTIONS,
  DEFAULT_DATA_SOURCES,
} from '@/lib/exam-guides/sampleIntelligenceGenerator';
import { GuideSectionKey, GuideDataSourceConfig } from '@/lib/exam-guides/types';
import { buildGuideSlug } from '@/lib/exam-guides/versionManager';

interface VersionSummary {
  allVersions: string[];
  currentPublished: {
    id: string;
    version: string;
    title: string;
    slug: string;
    status: string;
  } | null;
  existingDraft: {
    id: string;
    version: string;
    title: string;
    slug: string;
  } | null;
  nextSuggestedVersion: string;
  nextMajorVersion: string;
}

export function CreateExamGuideClient() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Canonical exam options list
  const canonicalExamsList = Object.entries(CANONICAL_EXAMS_REGISTRY).map(([slug, exam]) => ({
    slug,
    name: exam.name || slug.toUpperCase(),
    shortCode: exam.short_code || slug.toUpperCase(),
    conductingBody: exam.conducting_body || 'Central Commission',
    level: exam.exam_level || 'National Level',
  }));

  // Form State
  const [selectedExamSlug, setSelectedExamSlug] = useState<string>('rrb-ntpc');
  const [title, setTitle] = useState<string>('RRB NTPC Graduate Level 2026');
  const [subtitle, setSubtitle] = useState<string>('Complete Exam Intelligence Guide');
  const [examYear, setExamYear] = useState<number>(2026);
  const [version, setVersion] = useState<string>('v1.0');
  const [description, setDescription] = useState<string>(
    'Complete analysis covering syllabus, exam pattern, PYQ trends, cutoff trends and 90-day preparation strategy.'
  );

  const [versionSummary, setVersionSummary] = useState<VersionSummary | null>(null);
  const [checkingVersion, setCheckingVersion] = useState(false);

  const [dataSources, setDataSources] = useState<GuideDataSourceConfig[]>(DEFAULT_DATA_SOURCES);
  const [enabledSections, setEnabledSections] = useState<GuideSectionKey[]>(
    ALL_GUIDE_SECTIONS.map((s) => s.key)
  );

  // When exam selection changes or year changes, check existing versions & set defaults
  useEffect(() => {
    let isMounted = true;
    const checkVersionInfo = async () => {
      try {
        setCheckingVersion(true);
        const res = await fetch(`/api/admin/exam-guides?examSlug=${selectedExamSlug}&examYear=${examYear}`);
        const data = await res.json();
        if (res.ok && data.versionSummary && isMounted) {
          const vs: VersionSummary = data.versionSummary;
          setVersionSummary(vs);

          const exam = CANONICAL_EXAMS_REGISTRY[selectedExamSlug];
          const code = exam?.short_code || selectedExamSlug.toUpperCase();

          if (vs.currentPublished) {
            // A published guide exists -> auto-suggest the next available version (e.g. v1.1)
            const nextVer = vs.nextSuggestedVersion || 'v1.1';
            setVersion(nextVer);
            setTitle(`${code} ${examYear} (${nextVer})`);
          } else if (vs.existingDraft) {
            // A draft already exists -> set version to that draft's version
            setVersion(vs.existingDraft.version);
            setTitle(`${code} ${examYear}`);
          } else {
            setVersion('v1.0');
            setTitle(`${code} ${examYear}`);
          }
        }
      } catch (err) {
        console.error('Failed to query version summary:', err);
      } finally {
        if (isMounted) setCheckingVersion(false);
      }
    };

    checkVersionInfo();
    return () => {
      isMounted = false;
    };
  }, [selectedExamSlug, examYear]);

  const handleExamChange = (slug: string) => {
    setSelectedExamSlug(slug);
    const exam = CANONICAL_EXAMS_REGISTRY[slug];
    const code = exam?.short_code || slug.toUpperCase();
    setTitle(`${code} ${examYear}`);
    setSubtitle('Complete Exam Intelligence Guide');
    setDescription(
      `Complete analysis covering syllabus, exam pattern, PYQ trends, cutoff trends and preparation strategy for ${exam?.name || code}.`
    );
  };

  const toggleDataSource = (id: string) => {
    setDataSources((prev) =>
      prev.map((ds) => (ds.id === id ? { ...ds, enabled: !ds.enabled } : ds))
    );
  };

  const toggleSection = (key: GuideSectionKey) => {
    setEnabledSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSelectAllSections = () => {
    setEnabledSections(ALL_GUIDE_SECTIONS.map((s) => s.key));
  };

  const handleDeselectAllSections = () => {
    setEnabledSections([]);
  };

  const handleSaveDraft = async () => {
    try {
      setLoading(true);
      setError(null);

      const payload = {
        examSlug: selectedExamSlug,
        title,
        subtitle,
        description,
        examYear,
        version,
        dataSources,
        enabledSections,
      };

      const res = await fetch('/api/admin/exam-guides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create guide.');
      }

      // Redirect to preview page
      router.push(`/admin/exam-guides/${data.guide.id}/preview`);
    } catch (err: any) {
      console.error('[CreateExamGuideClient] Error:', err);
      const isFetchError =
        err?.message?.toLowerCase().includes('fetch failed') ||
        err?.message?.toLowerCase().includes('networkerror') ||
        err?.name === 'TypeError';
      const userMessage = isFetchError
        ? 'Unable to load guide configuration. Please retry.'
        : (err.message || 'Unable to load guide configuration. Please retry.');
      setError(userMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* Back Link */}
      <div className="mb-6">
        <Link
          href="/admin/exam-guides"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Exam Intelligence Guides</span>
        </Link>
      </div>

      {/* Header */}
      <div className="border-b border-slate-200 pb-5 mb-8">
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Create Exam Intelligence Guide
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Configure metadata, analytical sources, and section coverage for a new publication.
        </p>
      </div>

      {/* Step Progress Bar */}
      <div className="grid grid-cols-4 gap-3 mb-8">
        {[
          { step: 1, label: 'Select Exam' },
          { step: 2, label: 'Metadata' },
          { step: 3, label: 'Data Sources' },
          { step: 4, label: 'Sections' },
        ].map((item) => (
          <button
            key={item.step}
            onClick={() => setCurrentStep(item.step as any)}
            className={`p-3 rounded-xl border text-left transition-all ${
              currentStep === item.step
                ? 'bg-brand-50 border-brand-300 ring-2 ring-brand-500/20 shadow-xs'
                : currentStep > item.step
                ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                : 'bg-white border-slate-200 text-slate-500'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold mb-1">
              <span>Step 0{item.step}</span>
              {currentStep > item.step && <Check className="w-3.5 h-3.5 text-emerald-600" />}
            </div>
            <div className="text-sm font-extrabold text-slate-900">{item.label}</div>
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm mb-6">
          {error}
        </div>
      )}

      {/* Wizard Card Container */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        {/* ================================================================= */}
        {/* STEP 1: SELECT EXAM                                               */}
        {/* ================================================================= */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-black text-slate-900">Step 1: Select Canonical Exam</h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Choose an authoritative exam from the TaiyariBook Canonical Exam Registry.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {canonicalExamsList.map((exam) => {
                const isSelected = selectedExamSlug === exam.slug;
                return (
                  <div
                    key={exam.slug}
                    onClick={() => handleExamChange(exam.slug)}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'border-brand-600 bg-brand-50/40 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-900 text-base">
                          {exam.shortCode}
                        </span>
                        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          {exam.slug}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-700 mt-1">
                        {exam.name}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {exam.conductingBody} • {exam.level}
                      </div>
                    </div>

                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-1 ${
                        isSelected
                          ? 'border-brand-600 bg-brand-600 text-white'
                          : 'border-slate-300'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Published Notice for Selected Exam */}
            {versionSummary?.currentPublished && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-black text-emerald-950 flex items-center gap-2">
                      <span>Published version exists: {versionSummary.currentPublished.version}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold uppercase">
                        Current Live
                      </span>
                    </div>
                    <div className="text-xs text-emerald-800 mt-0.5">
                      {versionSummary.currentPublished.title} is currently published. This creation wizard will safely configure the next release: <strong className="font-bold text-emerald-950">{versionSummary.nextSuggestedVersion}</strong>.
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm rounded-xl transition-all shadow-xs"
              >
                <span>Continue to Metadata</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* STEP 2: GUIDE METADATA                                            */}
        {/* ================================================================= */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-black text-slate-900">Step 2: Guide Metadata & Identification</h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Define the cover title, edition year, and summary for candidate search surfaces.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Guide Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="e.g. RRB NTPC Graduate Level 2026"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Subtitle
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="e.g. Complete Exam Intelligence Guide"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Exam Year
                </label>
                <input
                  type="number"
                  value={examYear}
                  onChange={(e) => setExamYear(parseInt(e.target.value, 10) || 2026)}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              {/* Versioning & Unique Slug Card */}
              <div className="sm:col-span-2 space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Guide Versioning & Release Strategy
                    </label>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {versionSummary?.currentPublished ? (
                        <>Published version exists: <strong className="text-emerald-700 font-extrabold">{versionSummary.currentPublished.version}</strong>. Select release strategy below.</>
                      ) : (
                        'Initial publication version for this examination cycle.'
                      )}
                    </p>
                  </div>

                  {versionSummary?.existingDraft && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold border border-amber-200">
                      <Clock className="w-3.5 h-3.5 text-amber-700" />
                      <span>Draft in progress: {versionSummary.existingDraft.version}</span>
                    </span>
                  )}
                </div>

                {versionSummary?.currentPublished && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setVersion(versionSummary.nextSuggestedVersion)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                        version === versionSummary.nextSuggestedVersion
                          ? 'bg-brand-700 text-white border-brand-700 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Minor Revision ({versionSummary.nextSuggestedVersion})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setVersion(versionSummary.nextMajorVersion)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                        version === versionSummary.nextMajorVersion
                          ? 'bg-brand-700 text-white border-brand-700 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>Major Overhaul ({versionSummary.nextMajorVersion})</span>
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Release Version String
                    </label>
                    <input
                      type="text"
                      value={version}
                      onChange={(e) => setVersion(e.target.value)}
                      className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm"
                      placeholder="e.g. v1.1"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Computed Unique Slug
                    </label>
                    <div className="w-full px-4 py-2 bg-slate-100 border border-slate-200 rounded-xl font-mono text-xs font-bold text-slate-700 truncate select-all flex items-center h-[38px]">
                      {buildGuideSlug(selectedExamSlug, examYear, version)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Short Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm leading-relaxed"
                  placeholder="Brief synopsis of what this guide covers..."
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm rounded-xl transition-all shadow-xs"
              >
                <span>Continue to Data Sources</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* STEP 3: DATA SOURCES                                              */}
        {/* ================================================================= */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-black text-slate-900">Step 3: Analytical Data Sources</h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Toggle the empirical data streams integrated into this guide.
              </p>
            </div>

            <div className="space-y-3">
              {dataSources.map((ds) => (
                <div
                  key={ds.id}
                  onClick={() => toggleDataSource(ds.id)}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-start justify-between gap-3 ${
                    ds.enabled
                      ? 'border-brand-500 bg-brand-50/30'
                      : 'border-slate-200 opacity-60 bg-white'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{ds.name}</span>
                      {ds.isVerified ? (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          Verified Canonical Source
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          Phase 1 Demo Analytics Interface
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">{ds.description}</p>
                    {ds.notes && (
                      <p className="text-[11px] text-amber-700 font-medium pt-1">ℹ {ds.notes}</p>
                    )}
                  </div>

                  <input
                    type="checkbox"
                    checked={ds.enabled}
                    onChange={() => {}}
                    className="w-4 h-4 rounded text-brand-600 mt-1"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setCurrentStep(4)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm rounded-xl transition-all shadow-xs"
              >
                <span>Configure Sections</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* STEP 4: SECTIONS TOGGLE                                           */}
        {/* ================================================================= */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-lg font-black text-slate-900">Step 4: Section Customization (22 Modules)</h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Select which chapters and analytical modules are included in the generated report.
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={handleSelectAllSections}
                  className="font-bold text-brand-700 hover:underline"
                >
                  Select All
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={handleDeselectAllSections}
                  className="font-bold text-slate-500 hover:underline"
                >
                  Deselect All
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[460px] overflow-y-auto pr-1">
              {ALL_GUIDE_SECTIONS.map((sec) => {
                const isChecked = enabledSections.includes(sec.key);
                return (
                  <div
                    key={sec.key}
                    onClick={() => toggleSection(sec.key)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start justify-between gap-2.5 ${
                      isChecked
                        ? 'border-brand-300 bg-brand-50/40 text-slate-900'
                        : 'border-slate-200 opacity-60 bg-white text-slate-500'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{sec.label}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{sec.description}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}}
                      className="w-4 h-4 rounded text-brand-600 mt-0.5 shrink-0"
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={loading || enabledSections.length === 0}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm rounded-xl transition-all shadow-md disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{loading ? 'Creating Guide...' : 'Save Draft & Preview'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
