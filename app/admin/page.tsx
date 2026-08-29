'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  BarChart3, 
  Layers, 
  FileQuestion, 
  Clock, 
  Sparkles, 
  BookOpen, 
  HelpCircle, 
  ArrowRight,
  PlusCircle,
  CheckCircle2, 
  Zap,
  FolderPlus,
  UploadCloud,
  FileCheck,
  Plus
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils/formatters';

export default function AdminOverviewPage() {
  const [stats, setStats] = useState({
    questionsCount: 0,
    practiceSetsCount: 0,
    mockTestsCount: 0,
    examsCount: 0,
    categoriesCount: 0,
    materialsCount: 0,
    currentAffairsCount: 0,
    liveFormsCount: 0,
    attemptsCount: 0,
    supportCount: 0,
  });

  const [recentPracticeSets, setRecentPracticeSets] = useState<any[]>([]);
  const [recentMockTests, setRecentMockTests] = useState<any[]>([]);
  const [recentAttempts, setRecentAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminStats();
  }, []);

  const fetchAdminStats = async () => {
    try {
      const [
        qRes, 
        pRes, 
        mRes, 
        eRes, 
        cRes, 
        smRes, 
        caRes, 
        lfRes, 
        attRes, 
        supRes,
        recentPRes,
        recentMRes,
      ] = await Promise.all([
        supabase.from('questions').select('id', { count: 'exact' }),
        supabase.from('practice_sets').select('id', { count: 'exact' }),
        supabase.from('mock_tests').select('id', { count: 'exact' }),
        supabase.from('exams').select('id', { count: 'exact' }),
        supabase.from('exam_categories').select('id', { count: 'exact' }),
        supabase.from('study_materials').select('id', { count: 'exact' }),
        supabase.from('current_affairs_days').select('id', { count: 'exact' }),
        supabase.from('live_forms').select('id', { count: 'exact' }),
        supabase.from('test_attempts').select('*, mock_test:mock_tests(*)').order('created_at', { ascending: false }).limit(5),
        supabase.from('support_requests').select('id', { count: 'exact' }).eq('status', 'open'),
        supabase.from('practice_sets').select('*, exam:exams(*), subject:subjects(*)').order('created_at', { ascending: false }).limit(4),
        supabase.from('mock_tests').select('*, exam:exams(*)').order('created_at', { ascending: false }).limit(4),
      ]);

      setStats({
        questionsCount: qRes.count || 0,
        practiceSetsCount: pRes.count || 0,
        mockTestsCount: mRes.count || 0,
        examsCount: eRes.count || 0,
        categoriesCount: cRes.count || 0,
        materialsCount: smRes.count || 0,
        currentAffairsCount: caRes.count || 0,
        liveFormsCount: lfRes.count || 0,
        attemptsCount: attRes.data?.length || 0,
        supportCount: supRes.count || 0,
      });

      if (recentPRes.data) setRecentPracticeSets(recentPRes.data);
      if (recentMRes.data) setRecentMockTests(recentMRes.data);
      if (attRes.data) setRecentAttempts(attRes.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Content Management Overview</h1>
          <p className="text-xs text-slate-500">
            Real-time platform statistics, content repository health, and fast bulk actions.
          </p>
        </div>

        {/* Top Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/practice-sets"
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-sm flex items-center space-x-1.5 transition-all"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Quick Practice Set</span>
          </Link>

          <Link
            href="/admin/questions/import"
            className="px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm flex items-center space-x-1.5 transition-all"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Bulk Import</span>
          </Link>
        </div>
      </div>

      {/* --- QUICK ACTION BUTTONS BAR --- */}
      <div className="bg-slate-50 p-4 rounded-3xl border border-slate-200 space-y-2.5">
        <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
          Fast Content Creation Actions
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <Link
            href="/admin/questions"
            className="p-3 rounded-2xl bg-white hover:bg-brand-50/50 border border-slate-200 text-slate-800 text-xs font-bold flex items-center space-x-2 transition-all shadow-sm"
          >
            <FileQuestion className="w-4 h-4 text-brand-600 shrink-0" />
            <span className="truncate">+ Add Question</span>
          </Link>

          <Link
            href="/admin/practice-sets"
            className="p-3 rounded-2xl bg-white hover:bg-brand-50/50 border border-slate-200 text-slate-800 text-xs font-bold flex items-center space-x-2 transition-all shadow-sm"
          >
            <FolderPlus className="w-4 h-4 text-brand-600 shrink-0" />
            <span className="truncate">+ Practice Set</span>
          </Link>

          <Link
            href="/admin/mock-tests"
            className="p-3 rounded-2xl bg-white hover:bg-amber-50/50 border border-slate-200 text-slate-800 text-xs font-bold flex items-center space-x-2 transition-all shadow-sm"
          >
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="truncate">+ Mock Test</span>
          </Link>

          <Link
            href="/admin/questions/import"
            className="p-3 rounded-2xl bg-white hover:bg-purple-50/50 border border-slate-200 text-slate-800 text-xs font-bold flex items-center space-x-2 transition-all shadow-sm"
          >
            <UploadCloud className="w-4 h-4 text-purple-600 shrink-0" />
            <span className="truncate">Bulk Import</span>
          </Link>

          <Link
            href="/admin/live-forms"
            className="p-3 rounded-2xl bg-white hover:bg-emerald-50/50 border border-slate-200 text-slate-800 text-xs font-bold flex items-center space-x-2 transition-all shadow-sm"
          >
            <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">+ Live Form</span>
          </Link>

          <Link
            href="/admin/current-affairs"
            className="p-3 rounded-2xl bg-white hover:bg-rose-50/50 border border-slate-200 text-slate-800 text-xs font-bold flex items-center space-x-2 transition-all shadow-sm"
          >
            <Sparkles className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="truncate">+ Current Affairs</span>
          </Link>
        </div>
      </div>

      {/* --- CONTENT OVERVIEW METRICS GRID --- */}
      <div className="space-y-3">
        <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
          Content Repository & Platform Health
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Question Bank */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-brand-600">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Question Bank</span>
              <FileQuestion className="w-4 h-4" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">{stats.questionsCount}</div>
            <Link href="/admin/questions" className="text-[11px] text-brand-600 font-bold hover:underline block pt-1">
              Manage questions →
            </Link>
          </div>

          {/* Practice Sets */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-brand-600">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Practice Sets</span>
              <FolderPlus className="w-4 h-4" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">{stats.practiceSetsCount}</div>
            <Link href="/admin/practice-sets" className="text-[11px] text-brand-600 font-bold hover:underline block pt-1">
              Subject-wise drills →
            </Link>
          </div>

          {/* Mock Tests */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-amber-600">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Mock Tests</span>
              <Clock className="w-4 h-4" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">{stats.mockTestsCount}</div>
            <Link href="/admin/mock-tests" className="text-[11px] text-amber-600 font-bold hover:underline block pt-1">
              Mock examinations →
            </Link>
          </div>

          {/* Active Exams */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-purple-600">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Active Exams</span>
              <Layers className="w-4 h-4" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">{stats.examsCount}</div>
            <Link href="/admin/exams" className="text-[11px] text-purple-600 font-bold hover:underline block pt-1">
              Exams & Categories →
            </Link>
          </div>

          {/* Study Materials */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-emerald-600">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Study Materials</span>
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black text-slate-900">{stats.materialsCount} Files</div>
            <Link href="/admin/study-material" className="text-[11px] text-emerald-600 font-bold hover:underline block pt-1">
              PDFs & formulas →
            </Link>
          </div>

          {/* Current Affairs Days */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-rose-600">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Current Affairs</span>
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black text-slate-900">{stats.currentAffairsCount} Days</div>
            <Link href="/admin/current-affairs" className="text-[11px] text-rose-600 font-bold hover:underline block pt-1">
              Daily digest & quiz →
            </Link>
          </div>

          {/* Live Government Forms */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-blue-600">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Live Govt Forms</span>
              <FileCheck className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black text-slate-900">{stats.liveFormsCount} Forms</div>
            <Link href="/admin/live-forms" className="text-[11px] text-blue-600 font-bold hover:underline block pt-1">
              Track deadlines →
            </Link>
          </div>

          {/* Open Tickets */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-indigo-600">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Support Inquiries</span>
              <HelpCircle className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black text-indigo-600">{stats.supportCount} Open</div>
            <Link href="/admin/support" className="text-[11px] text-indigo-600 font-bold hover:underline block pt-1">
              Resolve reports →
            </Link>
          </div>

        </div>
      </div>

      {/* --- RECENT ACTIVITY PANELS --- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
        
        {/* Recent Practice Sets */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
              <FolderPlus className="w-4 h-4 text-brand-600" />
              <span>Recently Created Practice Sets</span>
            </h3>
            <Link href="/admin/practice-sets" className="text-xs font-bold text-brand-600 hover:underline">
              View all
            </Link>
          </div>

          {recentPracticeSets.length > 0 ? (
            <div className="space-y-2">
              {recentPracticeSets.map((set) => (
                <div
                  key={set.id}
                  className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors flex items-center justify-between text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-slate-900 truncate">{set.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {set.subject?.name || 'General'} • {set.exam?.name || 'Exam'}
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                    set.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {set.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-slate-400 text-xs">No practice sets created yet.</div>
          )}
        </div>

        {/* Recent Mock Tests */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Recently Configured Mock Tests</span>
            </h3>
            <Link href="/admin/mock-tests" className="text-xs font-bold text-amber-600 hover:underline">
              View all
            </Link>
          </div>

          {recentMockTests.length > 0 ? (
            <div className="space-y-2">
              {recentMockTests.map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors flex items-center justify-between text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-slate-900 truncate">{t.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {t.duration_minutes} Mins • {t.total_marks} Marks • {t.exam?.name || 'Exam'}
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                    t.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {t.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-slate-400 text-xs">No mock tests created yet.</div>
          )}
        </div>

      </div>

    </div>
  );
}
