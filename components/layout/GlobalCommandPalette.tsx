'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { 
  Search, 
  X, 
  Layers, 
  Clock, 
  FileText, 
  Sparkles, 
  FileCheck, 
  BookOpen, 
  FolderPlus, 
  ArrowRight, 
  CornerDownLeft, 
  Command, 
  ShieldCheck, 
  Home, 
  Flame,
  Globe,
  Calculator,
  GraduationCap,
} from 'lucide-react';
import { parseQuestionCode } from '@/lib/questions/questionCode';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/context/AuthContext';
import { isLaunchedExam } from '@/lib/exams/launchedExams';

export interface PaletteItem {
  id: string;
  category: 'Quick Actions' | 'Exams' | 'Mock Tests' | 'Practice Sets' | 'Live Forms' | 'Current Affairs' | 'Study Material' | 'Admin Control Center';
  title: string;
  subtitle?: string;
  url: string;
  badge?: string;
  icon: any;
}

export function GlobalCommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const { isAdmin, isSuperAdmin } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Dynamic Search Results
  const [adminResults, setAdminResults] = useState<PaletteItem[]>([]);
  const [examResults, setExamResults] = useState<PaletteItem[]>([]);
  const [mockResults, setMockResults] = useState<PaletteItem[]>([]);
  const [practiceResults, setPracticeResults] = useState<PaletteItem[]>([]);
  const [liveFormResults, setLiveFormResults] = useState<PaletteItem[]>([]);
  const [caResults, setCaResults] = useState<PaletteItem[]>([]);
  const [materialResults, setMaterialResults] = useState<PaletteItem[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const resultsContainerRef = useRef<HTMLDivElement>(null);

  // Default Quick Actions
  const quickActions = useMemo<PaletteItem[]>(() => {
    const base: PaletteItem[] = [
      { id: 'qa-home', category: 'Quick Actions', title: 'Home Page', subtitle: 'Return to TaiyariBook main dashboard', url: '/', icon: Home },
      { id: 'qa-age-calc', category: 'Quick Actions', title: 'Age Calculator', subtitle: 'Calculate exact age from date of birth — years, months and days', url: '/age-calculator', icon: Calculator },
      { id: 'qa-cgpa-calc', category: 'Quick Actions', title: 'CGPA Calculator', subtitle: 'Convert CGPA to percentage, calculate SGPA & semester averages', url: '/cgpa-calculator', icon: GraduationCap },
      { id: 'qa-mocks', category: 'Quick Actions', title: 'CBT Mock Tests', subtitle: 'All-India test series & real CBT interface', url: '/mock-tests', icon: Clock },
      { id: 'qa-pyqs', category: 'Quick Actions', title: 'Previous Year Papers (PYQ)', subtitle: 'Practice shift-wise verified question papers', url: '/pyqs', icon: FileText },
      { id: 'qa-liveforms', category: 'Quick Actions', title: 'Live Government Forms', subtitle: 'Track active notification deadlines & vacancies', url: '/live-forms', icon: FileCheck },
      { id: 'qa-ca', category: 'Quick Actions', title: 'Daily Current Affairs', subtitle: 'Daily digest, news analysis & 10-Q retention quizzes', url: '/current-affairs', icon: Sparkles },
      { id: 'qa-materials', category: 'Quick Actions', title: 'Study Materials & Formula Sheets', subtitle: 'Revision capsules, formula PDFs & notes', url: '/study-material', icon: BookOpen },
    ];

    if (isAdmin || isSuperAdmin) {
      base.unshift(
        { id: 'qa-admin', category: 'Quick Actions', title: 'Admin Control Center', subtitle: 'Access platform overview, CMS & data management', url: '/admin', icon: ShieldCheck, badge: 'Admin' },
        { id: 'qa-hero', category: 'Quick Actions', title: 'Homepage Banners', subtitle: 'Manage homepage carousel slides & CTAs', url: '/admin/website/hero', icon: Layers, badge: 'CMS' }
      );
    }

    return base;
  }, [isAdmin, isSuperAdmin]);

  // Global Keyboard Shortcut: ⌘K / Ctrl+K & Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check for Cmd+K (Mac) or Ctrl+K (Windows/Linux)
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        const target = e.target as HTMLElement;
        // Do not open if user is currently typing in an editable field unless palette is already open
        const isEditable = target && (
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable ||
          Boolean(target.closest && target.closest('input, textarea, [contenteditable="true"]'))
        );

        if (!isOpen && isEditable) {
          return;
        }

        e.preventDefault();
        setIsOpen((prev) => !prev);
      }

      if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        setIsOpen(false);
      }
    };

    const handleCustomOpen = () => {
      setIsOpen(true);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('open-global-command-palette', handleCustomOpen);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('open-global-command-palette', handleCustomOpen);
    };
  }, [isOpen]);

  // Auto-focus input and reset query on open
  useEffect(() => {
    if (isOpen) {
      setActiveIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } else {
      setQuery('');
      setExamResults([]);
      setMockResults([]);
      setPracticeResults([]);
      setLiveFormResults([]);
      setCaResults([]);
      setMaterialResults([]);
    }
  }, [isOpen]);

  // Close on route navigation
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Perform Real Search against Database
  useEffect(() => {
    if (!isOpen) return;

    if (!query.trim()) {
      setExamResults([]);
      setMockResults([]);
      setPracticeResults([]);
      setLiveFormResults([]);
      setCaResults([]);
      setMaterialResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const performSearch = async () => {
      const q = query.trim();
      try {
        const [eRes, mRes, pRes, lfRes, caRes, smRes] = await Promise.all([
          // Exams
          supabase
            .from('exams')
            .select('id, name, slug, description')
            .or(`name.ilike.%${q}%,slug.ilike.%${q}%`)
            .limit(12),
          // Mock Tests
          supabase
            .from('mock_tests')
            .select('id, title, slug, duration_minutes, total_marks')
            .ilike('title', `%${q}%`)
            .eq('status', 'published')
            .limit(4),
          // Practice Sets
          supabase
            .from('practice_sets')
            .select('id, title, slug, total_questions')
            .ilike('title', `%${q}%`)
            .eq('status', 'published')
            .limit(3),
          // Live Forms
          supabase
            .from('live_forms')
            .select('id, title, slug, organization, category')
            .or(`title.ilike.%${q}%,organization.ilike.%${q}%`)
            .not('status', 'in', '("draft","archived")')
            .limit(3),
          // Current Affairs
          supabase
            .from('current_affairs')
            .select('id, title, slug, category')
            .ilike('title', `%${q}%`)
            .limit(3),
          // Study Materials
          supabase
            .from('study_materials')
            .select('id, title, slug, resource_type')
            .ilike('title', `%${q}%`)
            .limit(3),
        ]);

        if (eRes.data) {
          setExamResults(eRes.data.filter((e: any) => isLaunchedExam(e)).slice(0, 4).map((e: any) => ({
            id: `exam-${e.id}`,
            category: 'Exams',
            title: e.name,
            subtitle: e.description ? e.description.substring(0, 60) + '...' : 'Syllabus & CBT Mock Tests',
            url: `/exams/${e.slug}`,
            icon: Layers,
          })));
        }

        if (mRes.data) {
          setMockResults(mRes.data.map((m: any) => ({
            id: `mock-${m.id}`,
            category: 'Mock Tests',
            title: m.title,
            subtitle: `${m.duration_minutes} Mins • ${m.total_marks} Marks`,
            url: `/mock-tests/${m.id}`,
            badge: 'CBT Mock',
            icon: Clock,
          })));
        }

        if (pRes.data) {
          setPracticeResults(pRes.data.map((p: any) => ({
            id: `practice-${p.id}`,
            category: 'Practice Sets',
            title: p.title,
            subtitle: `${p.total_questions || 10} Questions Drill`,
            url: `/practice-sets/${p.id}`,
            icon: FolderPlus,
          })));
        }

        if (lfRes.data) {
          setLiveFormResults(lfRes.data.map((f: any) => ({
            id: `form-${f.id}`,
            category: 'Live Forms',
            title: f.title,
            subtitle: `${f.organization || f.category} • Applications Open`,
            url: `/live-forms/${f.slug}`,
            badge: 'Govt Form',
            icon: FileCheck,
          })));
        }

        if (caRes.data) {
          setCaResults(caRes.data.map((c: any) => ({
            id: `ca-${c.id}`,
            category: 'Current Affairs',
            title: c.title,
            subtitle: c.category || 'General Awareness',
            url: `/current-affairs/${c.slug}`,
            icon: Sparkles,
          })));
        }

        if (smRes.data) {
          setMaterialResults(smRes.data.map((s: any) => ({
            id: `sm-${s.id}`,
            category: 'Study Material',
            title: s.title,
            subtitle: `Resource Type: ${s.resource_type || 'PDF'}`,
            url: `/study-material`,
            icon: BookOpen,
          })));
        }

        // Admin-only question number (AP11, A308) and paper code (B004) lookup via secure server-side endpoint
        let adminHits: PaletteItem[] = [];
        if (isAdmin || isSuperAdmin) {
          if (parseQuestionCode(q)) {
            try {
              const res = await fetch(`/api/admin/lookup?q=${encodeURIComponent(q)}`);
              if (res.ok) {
                const { questions = [], papers = [] } = await res.json();

                if (questions.length > 0) {
                  adminHits = adminHits.concat(
                    questions.map((item: any) => ({
                      id: `admin-q-${item.id}`,
                      category: 'Admin Control Center' as const,
                      title: `Question [${item.admin_code}]`,
                      subtitle: item.question_text ? item.question_text.substring(0, 75) + '...' : 'Open in Admin Question Bank',
                      url: `/admin/questions?search=${encodeURIComponent(item.admin_code)}`,
                      badge: 'Question',
                      icon: ShieldCheck,
                    }))
                  );
                }

                if (papers.length > 0) {
                  adminHits = adminHits.concat(
                    papers.map((item: any) => ({
                      id: `admin-b-${item.id}`,
                      category: 'Admin Control Center' as const,
                      title: `PYQ Paper [${item.admin_code}]: ${item.title || ''}`,
                      subtitle: `${item.year || ''} ${item.shift || ''}`.trim() || 'Open in Admin PYQ Manager',
                      url: `/admin/pyqs?search=${encodeURIComponent(item.admin_code)}`,
                      badge: 'Paper',
                      icon: ShieldCheck,
                    }))
                  );
                }
              }
            } catch (lookupErr) {
              console.warn('Admin lookup failed:', lookupErr);
            }
          }
        }
        setAdminResults(adminHits);

      } catch (err) {
        console.error('Error during global search:', err);
      } finally {
        setLoading(false);
      }
    };

    const debounceTimer = setTimeout(performSearch, 180);
    return () => clearTimeout(debounceTimer);
  }, [query, isOpen, isAdmin, isSuperAdmin]);

  // Flattened results for continuous index navigation
  const flatResults = useMemo<PaletteItem[]>(() => {
    if (!query.trim()) {
      return quickActions;
    }

    return [
      ...adminResults,
      ...examResults,
      ...mockResults,
      ...practiceResults,
      ...liveFormResults,
      ...caResults,
      ...materialResults,
      // Include matching quick actions
      ...quickActions.filter((qa) =>
        qa.title.toLowerCase().includes(query.toLowerCase()) ||
        (qa.subtitle && qa.subtitle.toLowerCase().includes(query.toLowerCase()))
      ),
    ];
  }, [query, quickActions, adminResults, examResults, mockResults, practiceResults, liveFormResults, caResults, materialResults]);

  // Keyboard Navigation inside palette
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (flatResults.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatResults.length) % flatResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = flatResults[activeIndex];
      if (selected) {
        handleSelectItem(selected);
      }
    }
  };

  const handleSelectItem = (item: PaletteItem) => {
    setIsOpen(false);
    router.push(item.url);
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Search and Command Palette"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-sm flex items-start justify-center pt-14 sm:pt-20 p-4 animate-in fade-in duration-150"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        
        {/* Search Input Bar */}
        <div className="flex items-center px-5 py-4 border-b border-slate-100 bg-white">
          <Search className="w-5 h-5 text-brand-600 mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search exams, mock tests, PYQs, current affairs, or jump to page..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            className="w-full bg-transparent text-slate-900 placeholder-slate-400 text-sm sm:text-base font-semibold focus:outline-none"
          />
          {loading && (
            <div className="w-4 h-4 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mr-2 shrink-0" />
          )}
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
            title="Close Search (Escape)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Results List */}
        <div
          ref={resultsContainerRef}
          className="max-h-[60vh] overflow-y-auto p-3 space-y-1 divide-y divide-slate-50"
        >
          {flatResults.length > 0 ? (
            flatResults.map((item, idx) => {
              const Icon = item.icon || ArrowRight;
              const isSelected = idx === activeIndex;

              return (
                <div
                  key={item.id}
                  onClick={() => handleSelectItem(item)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-brand-50/80 text-brand-950 shadow-2xs'
                      : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-brand-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600'
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-xs sm:text-sm truncate">{item.title}</span>
                        {item.badge && (
                          <span className="px-1.5 py-0.2 rounded-md bg-purple-100 text-purple-800 text-[9px] font-black uppercase">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      {item.subtitle && (
                        <p className="text-[11px] text-slate-400 truncate max-w-md">{item.subtitle}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <span className="text-[10px] uppercase font-bold text-slate-400 hidden sm:inline">
                      {item.category}
                    </span>
                    {isSelected && (
                      <CornerDownLeft className="w-3.5 h-3.5 text-brand-600 animate-in fade-in" />
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-10 text-xs text-slate-400 space-y-1">
              <Search className="w-8 h-8 mx-auto text-slate-300" />
              <p className="font-bold text-slate-600">No results found for &quot;{query}&quot;</p>
              <p>Try typing &quot;SSC&quot;, &quot;NEET&quot;, &quot;UPSC&quot;, or &quot;Current Affairs&quot;.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
          <div className="flex items-center space-x-3">
            <span className="flex items-center space-x-1">
              <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-[10px]">↑</kbd>
              <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-[10px]">↓</kbd>
              <span className="hidden sm:inline">to navigate</span>
            </span>
            <span className="flex items-center space-x-1">
              <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-[10px]">↵</kbd>
              <span className="hidden sm:inline">to open</span>
            </span>
          </div>

          <span className="flex items-center space-x-1">
            <span>Press</span>
            <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-[10px]">ESC</kbd>
            <span>to close</span>
          </span>
        </div>

      </div>
    </div>
  );
}

export default GlobalCommandPalette;
