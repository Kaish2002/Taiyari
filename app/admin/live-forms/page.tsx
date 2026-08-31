'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  FileCheck, 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  ExternalLink, 
  X, 
  Calendar, 
  Users, 
  Building2, 
  IndianRupee, 
  ArrowRight, 
  ShieldCheck, 
  AlertCircle,
  Eye,
  Star,
  Clock
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { LiveForm, LiveFormCategory } from '@/lib/types';
import { calculateFormDeadline, formatIndianDate } from '@/lib/utils/deadlineHelper';

const CATEGORIES: LiveFormCategory[] = [
  'SSC',
  'Banking',
  'Railways',
  'UPSC',
  'State Government',
  'Teaching',
  'Defence',
  'Police',
  'Other',
];

export default function AdminLiveFormsPage() {
  const [forms, setForms] = useState<LiveForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [notification, setNotification] = useState<{ message: string; error?: boolean } | null>(null);

  // Form Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingForm, setEditingForm] = useState<LiveForm | null>(null);
  const [saving, setSaving] = useState(false);

  // Form Fields
  const [formTitle, setFormTitle] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formOrg, setFormOrg] = useState('');
  const [formCategory, setFormCategory] = useState<LiveFormCategory>('SSC');
  const [formDescription, setFormDescription] = useState('');
  const [formEligibility, setFormEligibility] = useState('');
  const [formEduQual, setFormEduQual] = useState('');
  const [formAgeMin, setFormAgeMin] = useState<number>(18);
  const [formAgeMax, setFormAgeMax] = useState<number>(32);
  const [formAgeRelaxation, setFormAgeRelaxation] = useState('');
  const [formFee, setFormFee] = useState('General/OBC: ₹100 | SC/ST/Female: ₹0');
  const [formVacancies, setFormVacancies] = useState('10,000+ Posts');
  const [formStartDate, setFormStartDate] = useState('');
  const [formLastDate, setFormLastDate] = useState('');
  const [formExamDate, setFormExamDate] = useState('');
  const [formCorrectionStart, setFormCorrectionStart] = useState('');
  const [formCorrectionLast, setFormCorrectionLast] = useState('');
  const [formSelectionProcess, setFormSelectionProcess] = useState('');
  const [formExamPattern, setFormExamPattern] = useState('');
  const [formWebsite, setFormWebsite] = useState('https://ssc.gov.in');
  const [formAppUrl, setFormAppUrl] = useState('https://ssc.gov.in');
  const [formStatus, setFormStatus] = useState<'published' | 'draft' | 'archived'>('published');
  const [formFeatured, setFormFeatured] = useState(false);

  useEffect(() => {
    loadForms();
  }, []);

  const showNotification = (message: string, error = false) => {
    setNotification({ message, error });
    setTimeout(() => setNotification(null), 3500);
  };

  const loadForms = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('live_forms')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) setForms(data);
    } catch (err: any) {
      showNotification(err.message || 'Failed to load live forms', true);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingForm(null);
    setFormTitle('');
    setFormSlug('');
    setFormOrg('');
    setFormCategory('SSC');
    setFormDescription('');
    setFormEligibility('Graduation in any discipline');
    setFormEduQual('');
    setFormAgeMin(18);
    setFormAgeMax(32);
    setFormAgeRelaxation('SC/ST: 5 Years, OBC: 3 Years, PwD: 10 Years');
    setFormFee('General/OBC: ₹100 | SC/ST/Female: ₹0');
    setFormVacancies('10,000+ Posts');
    setFormStartDate(new Date().toISOString().split('T')[0]);
    setFormLastDate(new Date(Date.now() + 20 * 86400000).toISOString().split('T')[0]);
    setFormExamDate('December 2026');
    setFormCorrectionStart('');
    setFormCorrectionLast('');
    setFormSelectionProcess('Tier-1 (CBT), Tier-2 (CBT), Document Verification');
    setFormExamPattern('Tier-1 CBT: 100 MCQs (200 Marks) in 60 Minutes');
    setFormWebsite('https://ssc.gov.in');
    setFormAppUrl('https://ssc.gov.in');
    setFormStatus('published');
    setFormFeatured(false);
    setIsModalOpen(true);
  };

  const openEditModal = (f: LiveForm) => {
    setEditingForm(f);
    setFormTitle(f.title);
    setFormSlug(f.slug);
    setFormOrg(f.organization);
    setFormCategory(f.category);
    setFormDescription(f.description || '');
    setFormEligibility(f.eligibility);
    setFormEduQual(f.educational_qualification || '');
    setFormAgeMin(f.age_min || 18);
    setFormAgeMax(f.age_max || 32);
    setFormAgeRelaxation(f.age_relaxation || '');
    setFormFee(f.application_fee || '');
    setFormVacancies(f.vacancies !== undefined && f.vacancies !== null ? String(f.vacancies) : '');
    setFormStartDate(f.application_start_date ? f.application_start_date.split('T')[0] : '');
    setFormLastDate(f.application_last_date ? f.application_last_date.split('T')[0] : '');
    setFormExamDate(f.exam_date || '');
    setFormCorrectionStart(f.correction_start_date ? f.correction_start_date.split('T')[0] : '');
    setFormCorrectionLast(f.correction_last_date ? f.correction_last_date.split('T')[0] : '');
    setFormSelectionProcess(f.selection_process || '');
    setFormExamPattern(f.exam_pattern || '');
    setFormWebsite(f.official_website || '');
    setFormAppUrl(f.official_application_url);
    setFormStatus(f.status);
    setFormFeatured(f.featured);
    setIsModalOpen(true);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formOrg || !formAppUrl || !formStartDate || !formLastDate) {
      showNotification('Please fill in all required fields.', true);
      return;
    }

    setSaving(true);
    try {
      const slugValue = formSlug.trim() || formTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

      const payload = {
        title: formTitle.trim(),
        slug: slugValue,
        organization: formOrg.trim(),
        category: formCategory,
        description: formDescription.trim() || null,
        eligibility: formEligibility.trim(),
        educational_qualification: formEduQual.trim() || null,
        age_min: formAgeMin,
        age_max: formAgeMax,
        age_relaxation: formAgeRelaxation.trim() || null,
        application_fee: formFee.trim(),
        vacancies: formVacancies.trim() || null,
        application_start_date: new Date(`${formStartDate.split('T')[0]}T00:00:00+05:30`).toISOString(),
        application_last_date: new Date(`${formLastDate.split('T')[0]}T23:59:59+05:30`).toISOString(),
        exam_date: formExamDate.trim() || null,
        correction_start_date: formCorrectionStart ? new Date(`${formCorrectionStart.split('T')[0]}T00:00:00+05:30`).toISOString() : null,
        correction_last_date: formCorrectionLast ? new Date(`${formCorrectionLast.split('T')[0]}T23:59:59+05:30`).toISOString() : null,
        selection_process: formSelectionProcess.trim() || null,
        exam_pattern: formExamPattern.trim() || null,
        official_website: formWebsite.trim() || null,
        official_application_url: formAppUrl.trim(),
        status: formStatus,
        featured: formFeatured,
        updated_at: new Date().toISOString(),
      };

      if (editingForm) {
        const { error } = await supabase
          .from('live_forms')
          .update(payload)
          .eq('id', editingForm.id);
        if (error) throw error;
        showNotification('Recruitment form updated successfully!');
      } else {
        const { error } = await supabase
          .from('live_forms')
          .insert([payload]);
        if (error) throw error;
        showNotification('New recruitment form published!');
      }

      setIsModalOpen(false);
      loadForms();
    } catch (err: any) {
      showNotification(err.message || 'Failed to save form', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteForm = async (id: string) => {
    if (!confirm('Are you sure you want to delete this live form listing?')) return;
    try {
      const { error } = await supabase.from('live_forms').delete().eq('id', id);
      if (error) throw error;
      showNotification('Recruitment form deleted.');
      setForms((prev) => prev.filter((f) => f.id !== id));
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete form', true);
    }
  };

  const toggleFeatured = async (f: LiveForm) => {
    try {
      const { error } = await supabase
        .from('live_forms')
        .update({ featured: !f.featured, updated_at: new Date().toISOString() })
        .eq('id', f.id);
      if (error) throw error;
      setForms((prev) => prev.map((item) => (item.id === f.id ? { ...item, featured: !item.featured } : item)));
      showNotification(f.featured ? 'Removed from featured' : 'Marked as featured on homepage');
    } catch (err: any) {
      showNotification(err.message || 'Failed to update status', true);
    }
  };

  const filteredForms = forms.filter((f) => {
    const matchCat = filterCategory === 'all' || f.category === filterCategory;
    const matchSearch =
      searchQuery === '' ||
      f.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.organization.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-6">
      
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-bold shadow-lg animate-in fade-in duration-150 ${
            notification.error ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {notification.error ? <AlertCircle className="w-4 h-4 text-rose-600" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <FileCheck className="w-6 h-6 text-brand-600" />
            <span>Live Government Forms Manager</span>
          </h1>
          <p className="text-xs text-slate-500">
            Publish and manage active central & state exam recruitment alerts with automated deadline countdowns and official links.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-1.5 transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Post Live Form</span>
        </button>
      </div>

      {/* Search & Category Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search recruitment form or organization..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 w-full sm:w-auto"
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Forms Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading government recruitment listings...</div>
        ) : filteredForms.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase text-[10px] font-black">
                <tr>
                  <th className="py-3 px-4">Exam & Organization</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Vacancies</th>
                  <th className="py-3 px-3">Last Date</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-center">Featured</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredForms.map((f) => {
                  const deadline = calculateFormDeadline(f.application_start_date, f.application_last_date);

                  return (
                    <tr key={f.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 line-clamp-1">{f.title}</div>
                        <div className="text-[11px] text-slate-400 flex items-center space-x-1">
                          <Building2 className="w-3 h-3" />
                          <span>{f.organization}</span>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-lg bg-brand-50 text-brand-700 font-extrabold text-[10px]">
                          {f.category}
                        </span>
                      </td>

                      <td className="py-3 px-3 font-bold text-slate-900">
                        {f.vacancies || 'N/A'}
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{formatIndianDate(f.application_last_date)}</div>
                        <div className="text-[10px] text-slate-400">{deadline.timeRemainingText}</div>
                      </td>

                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${deadline.badgeStyle.bg} ${deadline.badgeStyle.text} ${deadline.badgeStyle.border}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${deadline.badgeStyle.dot}`} />
                          <span>{deadline.status}</span>
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => toggleFeatured(f)}
                          className={`p-1 rounded-lg transition-colors ${
                            f.featured ? 'text-amber-500 hover:bg-amber-50' : 'text-slate-300 hover:text-slate-500'
                          }`}
                          title="Toggle Featured on Homepage"
                        >
                          <Star className={`w-4 h-4 ${f.featured ? 'fill-amber-500' : ''}`} />
                        </button>
                      </td>

                      <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                        <Link
                          href={`/live-forms/${f.slug}`}
                          target="_blank"
                          className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-slate-100 rounded-lg inline-flex"
                          title="View Live Listing"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => openEditModal(f)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg inline-flex"
                          title="Edit Form"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteForm(f.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg inline-flex"
                          title="Delete Form"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-slate-400">No recruitment forms found matching criteria.</div>
        )}
      </div>

      {/* --- CREATE / EDIT MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-5">
            
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-black text-slate-900">
                {editingForm ? 'Edit Recruitment Form' : 'Post New Live Government Form'}
              </h3>
              <button onClick={() => setIsModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            <form onSubmit={handleSaveForm} className="space-y-4 text-xs">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Form Title *</label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g. SSC CGL 2026 Recruitment"
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Organization *</label>
                  <input
                    type="text"
                    required
                    value={formOrg}
                    onChange={(e) => setFormOrg(e.target.value)}
                    placeholder="e.g. Staff Selection Commission"
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Category *</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as LiveFormCategory)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Vacancies</label>
                  <input
                    type="text"
                    value={formVacancies}
                    onChange={(e) => setFormVacancies(e.target.value)}
                    placeholder="e.g. 14,582 Posts"
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Exam Date</label>
                  <input
                    type="text"
                    value={formExamDate}
                    onChange={(e) => setFormExamDate(e.target.value)}
                    placeholder="e.g. Dec 2026"
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-200">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Application Start Date *</label>
                  <input
                    type="date"
                    required
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Application Last Date *</label>
                  <input
                    type="date"
                    required
                    value={formLastDate}
                    onChange={(e) => setFormLastDate(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-white font-bold"
                  />
                </div>
              </div>

              {/* Eligibility & Fee */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">Eligibility Summary *</label>
                <input
                  type="text"
                  required
                  value={formEligibility}
                  onChange={(e) => setFormEligibility(e.target.value)}
                  placeholder="e.g. Graduation in any stream"
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Min Age</label>
                  <input
                    type="number"
                    value={formAgeMin}
                    onChange={(e) => setFormAgeMin(parseInt(e.target.value, 10))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Max Age</label>
                  <input
                    type="number"
                    value={formAgeMax}
                    onChange={(e) => setFormAgeMax(parseInt(e.target.value, 10))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fee Structure *</label>
                  <input
                    type="text"
                    required
                    value={formFee}
                    onChange={(e) => setFormFee(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              {/* URLs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Official Website</label>
                  <input
                    type="url"
                    value={formWebsite}
                    onChange={(e) => setFormWebsite(e.target.value)}
                    placeholder="https://..."
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Official Application URL *</label>
                  <input
                    type="url"
                    required
                    value={formAppUrl}
                    onChange={(e) => setFormAppUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-bold text-brand-700"
                  />
                </div>
              </div>

              {/* Status & Featured */}
              <div className="flex items-center justify-between pt-2 border-t">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formFeatured}
                    onChange={(e) => setFormFeatured(e.target.checked)}
                    className="rounded text-brand-600"
                  />
                  <span className="font-bold text-slate-700">Feature on Homepage</span>
                </label>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-slate-600 font-bold text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20"
                  >
                    {saving ? 'Saving...' : editingForm ? 'Save Changes' : 'Publish Live Form'}
                  </button>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
