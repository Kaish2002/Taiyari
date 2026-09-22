'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Save,
  Eye,
  RefreshCw,
  AlertCircle,
  Sparkles,
  Check,
} from 'lucide-react';
import { ExamGuideRecord, GuideSectionKey } from '@/lib/exam-guides/types';
import { ALL_GUIDE_SECTIONS } from '@/lib/exam-guides/sampleIntelligenceGenerator';

interface Props {
  guideId: string;
}

export function EditExamGuideClient({ guideId }: Props) {
  const router = useRouter();
  const [guide, setGuide] = useState<ExamGuideRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Editable fields
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [version, setVersion] = useState('');
  const [examYear, setExamYear] = useState(2026);
  const [enabledSections, setEnabledSections] = useState<GuideSectionKey[]>([]);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const res = await fetch(`/api/admin/exam-guides/${guideId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to fetch guide');

        const g = data.guide as ExamGuideRecord;
        setGuide(g);
        setTitle(g.title);
        setSubtitle(g.subtitle || '');
        setDescription(g.description || '');
        setVersion(g.version);
        setExamYear(g.exam_year);
        setEnabledSections(g.guide_data.enabledSections || []);
      } catch (err: any) {
        setError(err.message || 'Error loading guide');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [guideId]);

  const toggleSection = (key: GuideSectionKey) => {
    setEnabledSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSave = async () => {
    if (!guide) return;
    try {
      setSaving(true);
      setError(null);
      setSuccessMsg(null);

      const updatedGuideData = {
        ...guide.guide_data,
        enabledSections,
        metadata: {
          ...guide.guide_data.metadata,
          title,
          subtitle,
          shortDescription: description,
          version,
          examYear,
          lastUpdated: new Date().toISOString(),
        },
      };

      const payload = {
        title,
        subtitle,
        description,
        version,
        exam_year: examYear,
        guide_data: updatedGuideData,
      };

      const res = await fetch(`/api/admin/exam-guides/${guideId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update guide');

      setGuide(data.guide);
      setSuccessMsg('Guide updated successfully.');
    } catch (err: any) {
      setError(err.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <RefreshCw className="w-6 h-6 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!guide) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/exam-guides"
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl font-black text-slate-900">Edit Exam Guide</h1>
            <p className="text-xs text-slate-500">Exam: {guide.exam_slug.toUpperCase()}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/admin/exam-guides/${guideId}/preview`}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-xs"
          >
            <Eye className="w-4 h-4" />
            <span>Preview Report</span>
          </Link>

          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-brand-700 hover:bg-brand-800 rounded-xl transition-colors shadow-xs disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm mb-6 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm mb-6 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Form Content */}
      <div className="space-y-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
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

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Version
            </label>
            <input
              type="text"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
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
            />
          </div>
        </div>

        {/* Section toggles */}
        <div className="pt-6 border-t border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">
            Enabled Sections ({enabledSections.length} of {ALL_GUIDE_SECTIONS.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
            {ALL_GUIDE_SECTIONS.map((sec) => {
              const active = enabledSections.includes(sec.key);
              return (
                <div
                  key={sec.key}
                  onClick={() => toggleSection(sec.key)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between text-xs ${
                    active
                      ? 'border-brand-300 bg-brand-50/40 text-slate-900 font-bold'
                      : 'border-slate-200 opacity-60 bg-white text-slate-500 font-medium'
                  }`}
                >
                  <span>{sec.label}</span>
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => {}}
                    className="w-3.5 h-3.5 text-brand-600 rounded"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
