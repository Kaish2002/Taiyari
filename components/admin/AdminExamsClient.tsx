'use client';

import React, { useState, useEffect } from 'react';
import { 
  Layers, 
  Plus, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  X, 
  FolderTree, 
  BookOpen, 
  Tag, 
  Check, 
  Search,
  ChevronRight,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { ExamCategory, Exam, Subject, Topic } from '@/lib/types';
import { ExamTaxonomyManager } from '@/components/admin/ExamTaxonomyManager';
import { isLaunchedExam } from '@/lib/exams/launchedExams';

type ActiveTab = 'exams' | 'taxonomy' | 'categories' | 'subjects' | 'topics';

export default function AdminExamsClient() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('exams');
  const [taxonomyInitialExamId, setTaxonomyInitialExamId] = useState<string>('');
  const [categories, setCategories] = useState<ExamCategory[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  // Exams outside SSC / UPSC / NEET stay in the DB but are hidden unless asked for.
  const [showHiddenExams, setShowHiddenExams] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [topicSubjectFilter, setTopicSubjectFilter] = useState('all');

  // Modals state
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);

  // Editing targets (null = creating new)
  const [editingCategory, setEditingCategory] = useState<ExamCategory | null>(null);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);

  // Category Form
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catIcon, setCatIcon] = useState('Award');
  const [catOrder, setCatOrder] = useState(1);
  const [catActive, setCatActive] = useState(true);

  // Exam Form
  const [examName, setExamName] = useState('');
  const [examSlug, setExamSlug] = useState('');
  const [examCatId, setExamCatId] = useState('');
  const [examShortCode, setExamShortCode] = useState('');
  const [examDesc, setExamDesc] = useState('');
  const [examEligibility, setExamEligibility] = useState('');
  const [examSelection, setExamSelection] = useState('');
  const [examActive, setExamActive] = useState(true);
  const [examSyllabusJson, setExamSyllabusJson] = useState('{"sections": []}');
  const [examPatternJson, setExamPatternJson] = useState('{"tiers": []}');

  // Subject Form
  const [subName, setSubName] = useState('');
  const [subSlug, setSubSlug] = useState('');
  const [subIcon, setSubIcon] = useState('BookOpen');

  // Topic Form
  const [topName, setTopName] = useState('');
  const [topSlug, setTopSlug] = useState('');
  const [topSubjectId, setTopSubjectId] = useState('');
  const [topParentId, setTopParentId] = useState('');
  const [topOrder, setTopOrder] = useState(1);

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadAllData();
  }, []);

  const showNotification = (msg: string, isError: boolean = false) => {
    if (isError) {
      setActionError(msg);
      setTimeout(() => setActionError(null), 5000);
    } else {
      setActionSuccess(msg);
      setTimeout(() => setActionSuccess(null), 4000);
    }
  };

  const loadAllData = async () => {
    try {
      const [cRes, eRes, sRes, tRes] = await Promise.all([
        supabase.from('exam_categories').select('*').order('display_order', { ascending: true }),
        supabase.from('exams').select('*, category:exam_categories(*)').order('name', { ascending: true }),
        supabase.from('subjects').select('*').order('name', { ascending: true }),
        supabase.from('topics').select('*').order('name', { ascending: true }),
      ]);

      if (cRes.data) {
        setCategories(cRes.data);
        if (!examCatId && cRes.data.length > 0) setExamCatId(cRes.data[0].id);
      }
      if (eRes.data) setExams(eRes.data);
      if (sRes.data) {
        setSubjects(sRes.data);
        if (!topSubjectId && sRes.data.length > 0) setTopSubjectId(sRes.data[0].id);
      }
      if (tRes.data) setTopics(tRes.data);
    } catch (err: any) {
      console.error(err);
      showNotification(err.message || 'Failed to fetch data', true);
    } finally {
      setLoading(false);
    }
  };

  // --- Category Actions ---
  const openCategoryModal = (cat?: ExamCategory) => {
    if (cat) {
      setEditingCategory(cat);
      setCatName(cat.name);
      setCatSlug(cat.slug);
      setCatDesc(cat.description || '');
      setCatIcon(cat.icon || 'Award');
      setCatOrder(cat.display_order || 1);
      setCatActive(cat.active !== false);
    } else {
      setEditingCategory(null);
      setCatName('');
      setCatSlug('');
      setCatDesc('');
      setCatIcon('Award');
      setCatOrder(categories.length + 1);
      setCatActive(true);
    }
    setIsCatModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const slug = catSlug || catName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const payload = {
        name: catName,
        slug,
        description: catDesc,
        icon: catIcon,
        display_order: Number(catOrder),
        active: catActive,
        updated_at: new Date().toISOString(),
      };

      if (editingCategory) {
        const { error } = await supabase.from('exam_categories').update(payload).eq('id', editingCategory.id);
        if (error) throw error;
        showNotification('Exam category updated successfully!');
      } else {
        const { error } = await supabase.from('exam_categories').insert(payload);
        if (error) throw error;
        showNotification('New exam category created!');
      }

      setIsCatModalOpen(false);
      loadAllData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to save category', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete category "${name}"? Exams belonging to this category may prevent deletion.`)) return;
    try {
      const { error } = await supabase.from('exam_categories').delete().eq('id', id);
      if (error) throw error;
      showNotification(`Category "${name}" deleted.`);
      loadAllData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete category', true);
    }
  };

  // --- Exam Actions ---
  const openExamModal = (exam?: Exam) => {
    if (exam) {
      setEditingExam(exam);
      setExamName(exam.name);
      setExamSlug(exam.slug);
      setExamCatId(exam.category_id);
      setExamShortCode((exam as any).short_code || '');
      setExamDesc(exam.description || '');
      setExamEligibility(exam.eligibility || '');
      setExamSelection(exam.selection_process || '');
      setExamActive(exam.active !== false);
      setExamSyllabusJson(typeof exam.syllabus === 'object' ? JSON.stringify(exam.syllabus, null, 2) : '{"sections": []}');
      setExamPatternJson(typeof exam.exam_pattern === 'object' ? JSON.stringify(exam.exam_pattern, null, 2) : '{"tiers": []}');
    } else {
      setEditingExam(null);
      setExamName('');
      setExamSlug('');
      setExamCatId(categories[0]?.id || '');
      setExamShortCode('');
      setExamDesc('');
      setExamEligibility('');
      setExamSelection('');
      setExamActive(true);
      setExamSyllabusJson('{\n  "sections": [\n    {\n      "name": "General Intelligence & Reasoning",\n      "topics": ["Analogy", "Series", "Coding-Decoding"]\n    }\n  ]\n}');
      setExamPatternJson('{\n  "tiers": [\n    {\n      "tier": "Tier 1",\n      "duration_minutes": 60,\n      "total_questions": 100,\n      "total_marks": 200,\n      "negative_marking": 0.5\n    }\n  ]\n}');
    }
    setIsExamModalOpen(true);
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const normalizedSlug = (examSlug.trim() || examName.trim())
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      if (!normalizedSlug) {
        throw new Error('Please provide an exam name or valid slug.');
      }
      
      let parsedSyllabus = { sections: [] };
      if (examSyllabusJson.trim()) {
        try {
          parsedSyllabus = JSON.parse(examSyllabusJson);
        } catch (err) {
          throw new Error('Invalid JSON format in Syllabus Sections. Please verify syntax.');
        }
      }

      let parsedPattern = { tiers: [] };
      if (examPatternJson.trim()) {
        try {
          parsedPattern = JSON.parse(examPatternJson);
        } catch (err) {
          throw new Error('Invalid JSON format in Exam Pattern. Please verify syntax.');
        }
      }

      const finalCatId = examCatId || (categories.length > 0 ? categories[0].id : null);

      const payload = {
        name: examName.trim(),
        slug: normalizedSlug,
        category_id: finalCatId,
        short_code: examShortCode.trim() || null,
        description: examDesc.trim() || null,
        eligibility: examEligibility.trim() || null,
        selection_process: examSelection.trim() || null,
        syllabus: parsedSyllabus,
        exam_pattern: parsedPattern,
        active: examActive,
        updated_at: new Date().toISOString(),
      };

      if (editingExam) {
        const { error } = await supabase.from('exams').update(payload).eq('id', editingExam.id);
        if (error) throw error;
        showNotification(`Exam "${examName}" updated successfully!`);
      } else {
        const { error } = await supabase.from('exams').insert(payload);
        if (error) {
          if (error.code === '23505') {
            throw new Error(`An exam with slug "${normalizedSlug}" already exists. Please choose a distinct slug.`);
          }
          throw error;
        }
        showNotification(`New exam "${examName}" added successfully!`);
      }

      setIsExamModalOpen(false);
      loadAllData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to save exam hub', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExam = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete exam "${name}"? This action cannot be undone.`)) return;
    try {
      const { error } = await supabase.from('exams').delete().eq('id', id);
      if (error) throw error;
      showNotification(`Exam "${name}" deleted.`);
      loadAllData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete exam', true);
    }
  };

  // --- Subject Actions ---
  const openSubjectModal = (sub?: Subject) => {
    if (sub) {
      setEditingSubject(sub);
      setSubName(sub.name);
      setSubSlug(sub.slug);
      setSubIcon(sub.icon || 'BookOpen');
    } else {
      setEditingSubject(null);
      setSubName('');
      setSubSlug('');
      setSubIcon('BookOpen');
    }
    setIsSubModalOpen(true);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const slug = subSlug || subName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const payload = {
        name: subName,
        slug,
        icon: subIcon,
      };

      if (editingSubject) {
        const { error } = await supabase.from('subjects').update(payload).eq('id', editingSubject.id);
        if (error) throw error;
        showNotification(`Subject "${subName}" updated!`);
      } else {
        const { error } = await supabase.from('subjects').insert(payload);
        if (error) throw error;
        showNotification(`New subject "${subName}" created!`);
      }

      setIsSubModalOpen(false);
      loadAllData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to save subject', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSubject = async (id: string, name: string) => {
    if (!confirm(`Delete subject "${name}" and its associated topics?`)) return;
    try {
      const { error } = await supabase.from('subjects').delete().eq('id', id);
      if (error) throw error;
      showNotification(`Subject "${name}" deleted.`);
      loadAllData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete subject', true);
    }
  };

  // --- Topic Actions ---
  const openTopicModal = (top?: Topic) => {
    if (top) {
      setEditingTopic(top);
      setTopName(top.name);
      setTopSlug(top.slug);
      setTopSubjectId(top.subject_id);
      setTopParentId((top as any).parent_topic_id || '');
      setTopOrder((top as any).display_order || 1);
    } else {
      setEditingTopic(null);
      setTopName('');
      setTopSlug('');
      setTopSubjectId(topicSubjectFilter !== 'all' ? topicSubjectFilter : subjects[0]?.id || '');
      setTopParentId('');
      setTopOrder(topics.length + 1);
    }
    setIsTopicModalOpen(true);
  };

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const slug = topSlug || topName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const payload = {
        name: topName,
        slug,
        subject_id: topSubjectId,
        parent_topic_id: topParentId || null,
        display_order: Number(topOrder),
      };

      if (editingTopic) {
        const { error } = await supabase.from('topics').update(payload).eq('id', editingTopic.id);
        if (error) throw error;
        showNotification(`Topic "${topName}" updated!`);
      } else {
        const { error } = await supabase.from('topics').insert(payload);
        if (error) throw error;
        showNotification(`New topic "${topName}" added!`);
      }

      setIsTopicModalOpen(false);
      loadAllData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to save topic', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTopic = async (id: string, name: string) => {
    if (!confirm(`Delete topic "${name}"?`)) return;
    try {
      const { error } = await supabase.from('topics').delete().eq('id', id);
      if (error) throw error;
      showNotification(`Topic "${name}" deleted.`);
      loadAllData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete topic', true);
    }
  };

  // Filtered lists
  const launchedExamCount = exams.filter((e) => isLaunchedExam(e as any)).length;
  const hiddenExamCount = exams.length - launchedExamCount;
  const taxonomyExams = exams.filter(
    (e) => showHiddenExams || isLaunchedExam(e as any) || e.id === taxonomyInitialExamId
  );
  const filteredExams = exams.filter((e) =>
    (showHiddenExams || isLaunchedExam(e as any)) &&
    (e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.slug.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredSubjects = subjects.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredTopics = topics.filter((t) => {
    const matchSubject = topicSubjectFilter === 'all' || t.subject_id === topicSubjectFilter;
    const matchQuery = t.name.toLowerCase().includes(searchQuery.toLowerCase()) || t.slug.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSubject && matchQuery;
  });

  return (
    <div className="space-y-6">
      
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Taxonomy & Exams Management</h1>
          <p className="text-xs text-slate-500">
            Configure competitive exam hubs, categories, subjects, and granular syllabus topics.
          </p>
        </div>

        {/* Action Button depending on tab */}
        <div>
          {activeTab === 'exams' && (
            <button
              onClick={() => openExamModal()}
              className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm flex items-center space-x-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Exam</span>
            </button>
          )}
          {activeTab === 'categories' && (
            <button
              onClick={() => openCategoryModal()}
              className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-sm flex items-center space-x-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
          )}
          {activeTab === 'subjects' && (
            <button
              onClick={() => openSubjectModal()}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center space-x-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Subject</span>
            </button>
          )}
          {activeTab === 'topics' && (
            <button
              onClick={() => openTopicModal()}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow-sm flex items-center space-x-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Topic</span>
            </button>
          )}
        </div>
      </div>

      {/* Notifications */}
      {actionSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}
      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* 5-Tab Navigation */}
      <div className="flex items-center space-x-2 border-b border-slate-200 overflow-x-auto pb-1 sm:pb-0">
        <button
          onClick={() => { setActiveTab('exams'); setSearchQuery(''); }}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center space-x-2 shrink-0 ${
            activeTab === 'exams'
              ? 'border-brand-600 text-brand-600 bg-brand-50/50 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Exams Hub ({showHiddenExams ? exams.length : launchedExamCount})</span>
        </button>

        <button
          onClick={() => { setActiveTab('taxonomy'); setSearchQuery(''); }}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center space-x-2 shrink-0 ${
            activeTab === 'taxonomy'
              ? 'border-indigo-600 text-indigo-700 bg-indigo-50/50 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <FolderTree className="w-4 h-4 text-indigo-600" />
          <span className="font-extrabold text-slate-900">Exam Taxonomy Tree</span>
        </button>

        <button
          onClick={() => { setActiveTab('categories'); setSearchQuery(''); }}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center space-x-2 shrink-0 ${
            activeTab === 'categories'
              ? 'border-purple-600 text-purple-600 bg-purple-50/50 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Tag className="w-4 h-4" />
          <span>Categories ({categories.length})</span>
        </button>

        <button
          onClick={() => { setActiveTab('subjects'); setSearchQuery(''); }}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center space-x-2 shrink-0 ${
            activeTab === 'subjects'
              ? 'border-emerald-600 text-emerald-600 bg-emerald-50/50 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Legacy Subjects ({subjects.length})</span>
        </button>

        <button
          onClick={() => { setActiveTab('topics'); setSearchQuery(''); }}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center space-x-2 shrink-0 ${
            activeTab === 'topics'
              ? 'border-amber-500 text-amber-700 bg-amber-50/50 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Tag className="w-4 h-4" />
          <span>Legacy Topics ({topics.length})</span>
        </button>
      </div>

      {/* Global Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder={`Search ${activeTab}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        {activeTab === 'exams' && hiddenExamCount > 0 && (
          <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={showHiddenExams}
              onChange={(e) => setShowHiddenExams(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300"
            />
            Show {hiddenExamCount} hidden exam{hiddenExamCount === 1 ? '' : 's'} (not launched)
          </label>
        )}

        {activeTab === 'topics' && (
          <div className="w-full sm:w-64">
            <select
              value={topicSubjectFilter}
              onChange={(e) => setTopicSubjectFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 font-semibold"
            >
              <option value="all">All Subjects (Filter)</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* TAB 1: EXAMS CATALOG */}
      {activeTab === 'exams' && (
        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-12 text-slate-400 text-xs">Loading exam hubs...</div>
          ) : filteredExams.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredExams.map((exam) => (
                <div
                  key={exam.id}
                  className="p-5 rounded-2xl border border-slate-200 bg-white hover:border-brand-300 transition-all flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
                        {exam.category?.name || 'General Category'}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        exam.active !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {exam.active !== false ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{exam.name}</h3>
                    <p className="text-xs text-slate-500 line-clamp-2">
                      {exam.description || 'No description provided.'}
                    </p>
                    <div className="text-[11px] text-slate-400 font-mono">Slug: /{exam.slug}</div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <span className="text-xs text-slate-400">
                      {exam.syllabus?.sections?.length || 0} Syllabus Sections
                    </span>
                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => {
                          setTaxonomyInitialExamId(exam.id);
                          setActiveTab('taxonomy');
                        }}
                        className="px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg flex items-center space-x-1 transition-colors"
                        title="Manage Stages, Sections, and Topics"
                      >
                        <FolderTree className="w-3.5 h-3.5" />
                        <span>Taxonomy</span>
                      </button>
                      <button
                        onClick={() => openExamModal(exam)}
                        className="px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center space-x-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleDeleteExam(exam.id, exam.name)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                        title="Delete Exam"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-slate-50 rounded-2xl text-xs text-slate-400">
              No exams found. Click &quot;Add New Exam&quot; to create one.
            </div>
          )}
        </div>
      )}

      {/* TAB: EXAM TAXONOMY HIERARCHY */}
      {activeTab === 'taxonomy' && (
        <ExamTaxonomyManager
          exams={taxonomyExams}
          initialExamId={taxonomyInitialExamId || taxonomyExams[0]?.id}
          onRefreshExams={loadAllData}
        />
      )}

      {/* TAB 2: EXAM CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          {filteredCategories.length > 0 ? (
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Category Name</th>
                    <th className="py-3 px-4">Slug</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredCategories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-900">#{cat.display_order}</td>
                      <td className="py-3 px-4 font-bold text-slate-900">{cat.name}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">{cat.slug}</td>
                      <td className="py-3 px-4 text-slate-500 max-w-xs truncate">{cat.description || '-'}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          cat.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {cat.active ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-1">
                        <button
                          onClick={() => openCategoryModal(cat)}
                          className="p-1.5 text-slate-600 hover:text-purple-700 hover:bg-purple-50 rounded-lg"
                          title="Edit Category"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCategory(cat.id, cat.name)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                          title="Delete Category"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 bg-slate-50 rounded-2xl text-xs text-slate-400">
              No categories found.
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SUBJECTS */}
      {activeTab === 'subjects' && (
        <div className="space-y-4">
          {filteredSubjects.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {filteredSubjects.map((sub) => {
                const subTopicsCount = topics.filter((t) => t.subject_id === sub.id).length;
                return (
                  <div key={sub.id} className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 font-bold flex items-center justify-center">
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => openSubjectModal(sub)}
                          className="p-1.5 text-slate-500 hover:text-emerald-700 rounded-lg hover:bg-emerald-50"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteSubject(sub.id, sub.name)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{sub.name}</h4>
                      <p className="text-[11px] text-slate-400 font-mono">Slug: {sub.slug}</p>
                    </div>
                    <div className="pt-2 border-t border-slate-100 text-xs font-semibold text-emerald-700">
                      {subTopicsCount} Granular Topics Configured
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 bg-slate-50 rounded-2xl text-xs text-slate-400">
              No subjects found.
            </div>
          )}
        </div>
      )}

      {/* TAB 4: TOPICS */}
      {activeTab === 'topics' && (
        <div className="space-y-4">
          {filteredTopics.length > 0 ? (
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Topic Name</th>
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">Slug</th>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredTopics.map((top) => {
                    const subjectObj = subjects.find((s) => s.id === top.subject_id);
                    return (
                      <tr key={top.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-bold text-slate-900">{top.name}</td>
                        <td className="py-3 px-4">
                          <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                            {subjectObj?.name || 'Subject'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-500">{top.slug}</td>
                        <td className="py-3 px-4 font-semibold text-slate-600">#{(top as any).display_order || 1}</td>
                        <td className="py-3 px-4 text-right space-x-1">
                          <button
                            onClick={() => openTopicModal(top)}
                            className="p-1.5 text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg"
                            title="Edit Topic"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteTopic(top.id, top.name)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                            title="Delete Topic"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 bg-slate-50 rounded-2xl text-xs text-slate-400">
              No topics found.
            </div>
          )}
        </div>
      )}

      {/* --- MODALS --- */}

      {/* 1. CATEGORY MODAL */}
      {isCatModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingCategory ? 'Edit Exam Category' : 'Create Exam Category'}
              </h3>
              <button onClick={() => setIsCatModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSaveCategory} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Police & Defence Services"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Slug (auto-generated if empty)</label>
                <input
                  type="text"
                  value={catSlug}
                  onChange={(e) => setCatSlug(e.target.value)}
                  placeholder="police-and-defence"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Competitive exams for police and defence personnel..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Display Order</label>
                  <input
                    type="number"
                    value={catOrder}
                    onChange={(e) => setCatOrder(parseInt(e.target.value, 10))}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50"
                  />
                </div>
                <div className="flex items-center pt-5">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={catActive}
                      onChange={(e) => setCatActive(e.target.checked)}
                      className="w-4 h-4 rounded text-brand-600"
                    />
                    <span className="font-bold text-slate-700">Category Active</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button type="button" onClick={() => setIsCatModalOpen(false)} className="px-4 py-2 text-slate-600 font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-purple-600 text-white font-bold">
                  {saving ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. EXAM MODAL */}
      {isExamModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-black text-slate-900">
                {editingExam ? `Edit Exam: ${editingExam.name}` : 'Create New Exam Hub'}
              </h3>
              <button onClick={() => setIsExamModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            <form onSubmit={handleSaveExam} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Exam Full Name *</label>
                  <input
                    type="text"
                    required
                    value={examName}
                    onChange={(e) => setExamName(e.target.value)}
                    placeholder="e.g. SSC Combined Graduate Level (CGL)"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Category *</label>
                  <select
                    value={examCatId}
                    onChange={(e) => setExamCatId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Slug (URL identifier)</label>
                  <input
                    type="text"
                    value={examSlug}
                    onChange={(e) => setExamSlug(e.target.value)}
                    placeholder="ssc-cgl"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Short Code</label>
                  <input
                    type="text"
                    value={examShortCode}
                    onChange={(e) => setExamShortCode(e.target.value)}
                    placeholder="SSC CGL"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Description / Overview</label>
                <textarea
                  rows={2}
                  value={examDesc}
                  onChange={(e) => setExamDesc(e.target.value)}
                  placeholder="Comprehensive examination conducted by Staff Selection Commission..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Eligibility Criteria</label>
                  <textarea
                    rows={2}
                    value={examEligibility}
                    onChange={(e) => setExamEligibility(e.target.value)}
                    placeholder="Bachelor's Degree from a recognized University. Age limit: 18-32 years."
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Selection Process</label>
                  <textarea
                    rows={2}
                    value={examSelection}
                    onChange={(e) => setExamSelection(e.target.value)}
                    placeholder="Tier 1 Computer Based Exam -> Tier 2 Main Exam -> Document Verification."
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                  />
                </div>
              </div>

              {/* JSON Syllabus & Pattern Config */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Syllabus Sections (JSON Format)
                </label>
                <textarea
                  rows={4}
                  value={examSyllabusJson}
                  onChange={(e) => setExamSyllabusJson(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-900 text-emerald-400 font-mono text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Exam Pattern & Tiers (JSON Format)
                </label>
                <textarea
                  rows={4}
                  value={examPatternJson}
                  onChange={(e) => setExamPatternJson(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-900 text-amber-400 font-mono text-xs"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="examActiveToggle"
                  checked={examActive}
                  onChange={(e) => setExamActive(e.target.checked)}
                  className="w-4 h-4 rounded text-brand-600"
                />
                <label htmlFor="examActiveToggle" className="font-bold text-slate-700 cursor-pointer">
                  Publish & Enable on Live Site
                </label>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t">
                <button type="button" onClick={() => setIsExamModalOpen(false)} className="px-4 py-2 text-slate-600 font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-brand-600 text-white font-bold">
                  {saving ? 'Saving Exam...' : 'Save Exam Hub'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. SUBJECT MODAL */}
      {isSubModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingSubject ? 'Edit Subject' : 'Add New Subject'}
              </h3>
              <button onClick={() => setIsSubModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSaveSubject} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Subject Name *</label>
                <input
                  type="text"
                  required
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  placeholder="e.g. Quantitative Aptitude"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Slug</label>
                <input
                  type="text"
                  value={subSlug}
                  onChange={(e) => setSubSlug(e.target.value)}
                  placeholder="quantitative-aptitude"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button type="button" onClick={() => setIsSubModalOpen(false)} className="px-4 py-2 text-slate-600 font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold">
                  {saving ? 'Saving...' : 'Save Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. TOPIC MODAL */}
      {isTopicModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingTopic ? 'Edit Syllabus Topic' : 'Add Syllabus Topic'}
              </h3>
              <button onClick={() => setIsTopicModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSaveTopic} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Parent Subject *</label>
                <select
                  value={topSubjectId}
                  onChange={(e) => setTopSubjectId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Topic Name *</label>
                <input
                  type="text"
                  required
                  value={topName}
                  onChange={(e) => setTopName(e.target.value)}
                  placeholder="e.g. Simple & Compound Interest"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Slug</label>
                <input
                  type="text"
                  value={topSlug}
                  onChange={(e) => setTopSlug(e.target.value)}
                  placeholder="simple-and-compound-interest"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Display Order</label>
                <input
                  type="number"
                  value={topOrder}
                  onChange={(e) => setTopOrder(parseInt(e.target.value, 10))}
                  className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button type="button" onClick={() => setIsTopicModalOpen(false)} className="px-4 py-2 text-slate-600 font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold">
                  {saving ? 'Saving...' : 'Save Topic'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
