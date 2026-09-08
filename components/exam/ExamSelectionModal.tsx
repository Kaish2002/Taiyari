'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  X, 
  Search, 
  GraduationCap, 
  ArrowRight, 
  Sparkles, 
  BookOpen, 
  Clock, 
  FileText, 
  Layers, 
  CheckCircle2 
} from 'lucide-react';
import { Exam } from '@/lib/types';
import { supabase } from '@/lib/supabase/client';

export type ExamActionIntent = 'practice' | 'pyqs' | 'mocks' | 'pdf';

interface ExamSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  intent?: ExamActionIntent;
  exams?: Exam[];
  onSelect?: (exam: Exam) => void;
}

const DEFAULT_POPULAR_EXAMS: { id: string; name: string; slug: string; categoryName: string; tag: string }[] = [
  { id: 'ssc-cgl', name: 'SSC CGL', slug: 'ssc-cgl', categoryName: 'SSC', tag: 'Tier 1 & Tier 2 • All Shifts' },
  { id: 'ssc-chsl', name: 'SSC CHSL', slug: 'ssc-chsl', categoryName: 'SSC', tag: '10+2 Level • Full PYQs' },
  { id: 'rrb-ntpc', name: 'RRB NTPC', slug: 'rrb-ntpc', categoryName: 'Railways', tag: 'CBT 1 & CBT 2 • Verified' },
  { id: 'ibps-po', name: 'IBPS PO', slug: 'ibps-po', categoryName: 'Banking', tag: 'Prelims & Mains • CBT' },
  { id: 'sbi-po', name: 'SBI PO', slug: 'sbi-po', categoryName: 'Banking', tag: 'Probationary Officer' },
  { id: 'upsc-cse', name: 'UPSC Civil Services (CSE)', slug: 'upsc', categoryName: 'Civil Services', tag: 'GS Paper 1 & CSAT' },
  { id: 'neet-ug', name: 'NEET UG', slug: 'neet', categoryName: 'Medical', tag: 'Physics, Chem & Biology' },
  { id: 'cuet-ug', name: 'CUET UG', slug: 'cuet', categoryName: 'University', tag: 'Domain & General Test' },
  { id: 'ssc-gd', name: 'SSC GD Constable', slug: 'ssc-gd', categoryName: 'SSC', tag: 'Constable Examination' },
  { id: 'rrb-group-d', name: 'RRB Group D', slug: 'rrb-group-d', categoryName: 'Railways', tag: 'Trackman & Level 1' },
];

export function ExamSelectionModal({
  isOpen,
  onClose,
  intent = 'practice',
  exams: initialExams,
  onSelect,
}: ExamSelectionModalProps) {
  const router = useRouter();
  const [examsList, setExamsList] = useState<Exam[]>(initialExams || []);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(false);

  // Fetch active exams from Supabase if not provided
  useEffect(() => {
    if (initialExams && initialExams.length > 0) {
      setExamsList(initialExams);
      return;
    }

    if (isOpen) {
      setIsLoading(true);
      supabase
        .from('exams')
        .select('*, category:exam_categories(*)')
        .eq('active', true)
        .order('name', { ascending: true })
        .then(({ data }) => {
          if (data && data.length > 0) {
            setExamsList(data);
          }
          setIsLoading(false);
        });
    }
  }, [isOpen, initialExams]);

  // Handle ESC key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Normalized list of exams for searching
  const displayExams = useMemo(() => {
    if (examsList.length > 0) {
      return examsList.map((e) => ({
        id: e.id,
        name: e.name,
        slug: e.slug,
        categoryName: (e.category as any)?.name || 'Competitive Exams',
        tag: e.short_code ? `Code: ${e.short_code}` : 'Verified Shift Bank',
        raw: e,
      }));
    }
    return DEFAULT_POPULAR_EXAMS.map((e) => ({
      ...e,
      raw: { id: e.id, name: e.name, slug: e.slug } as unknown as Exam,
    }));
  }, [examsList]);

  // Categories list
  const categories = useMemo(() => {
    const catSet = new Set<string>();
    displayExams.forEach((e) => {
      if (e.categoryName) catSet.add(e.categoryName);
    });
    return ['all', ...Array.from(catSet)];
  }, [displayExams]);

  // Filtered exams
  const filteredExams = useMemo(() => {
    return displayExams.filter((exam) => {
      const matchesSearch = 
        exam.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exam.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exam.categoryName.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = 
        selectedCategory === 'all' || exam.categoryName === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [displayExams, searchQuery, selectedCategory]);

  if (!isOpen) return null;

  const getIntentBadge = () => {
    switch (intent) {
      case 'practice':
        return { label: 'CHAPTER & TOPIC DRILLS', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
      case 'pyqs':
        return { label: 'AUTHENTIC SHIFT PAPERS', color: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'mocks':
        return { label: 'ALL-INDIA CBT SIMULATION', color: 'bg-amber-50 text-amber-800 border-amber-200' };
      case 'pdf':
        return { label: 'OFFLINE QUESTION PAPERS', color: 'bg-cyan-50 text-cyan-800 border-cyan-200' };
      default:
        return { label: 'CHOOSE YOUR EXAM', color: 'bg-brand-50 text-brand-700 border-brand-200' };
    }
  };

  const badge = getIntentBadge();

  const handleSelectExam = (examItem: typeof displayExams[0]) => {
    // Persist user target selection locally
    if (typeof window !== 'undefined') {
      localStorage.setItem('taiyari_target_exam_slug', examItem.slug);
      localStorage.setItem('taiyari_target_exam_name', examItem.name);
    }

    if (onSelect) {
      onSelect(examItem.raw);
    }

    onClose();

    // Route based on intent
    switch (intent) {
      case 'practice':
        router.push(`/pyqs/practice?exam=${examItem.slug}`);
        break;
      case 'pyqs':
        router.push(`/pyqs?exam=${examItem.slug}`);
        break;
      case 'mocks':
        router.push(`/mock-tests?exam=${examItem.slug}`);
        break;
      case 'pdf':
        router.push(`/pyqs?exam=${examItem.slug}#download`);
        break;
      default:
        router.push(`/exams/${examItem.slug}`);
        break;
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-slate-100 z-10 animate-in fade-in zoom-in-95 duration-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 sm:p-7 border-b border-slate-100 relative bg-gradient-to-b from-slate-50/70 to-white">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="space-y-2 max-w-lg">
            <span className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${badge.color}`}>
              <GraduationCap className="w-3.5 h-3.5" />
              <span>{badge.label}</span>
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Select Your Target Exam
            </h3>
            <p className="text-xs sm:text-sm text-slate-500">
              Choose an exam to open verified questions, previous year shifts, and official CBT mocks.
            </p>
          </div>

          {/* Search Bar */}
          <div className="mt-4 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by exam name (e.g. SSC CGL, RRB NTPC, NEET, IBPS)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:border-transparent bg-white shadow-2xs transition-all"
              autoFocus
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs text-slate-400 hover:text-slate-600"
              >
                Clear
              </button>
            )}
          </div>

          {/* Category Filter Tabs */}
          {categories.length > 2 && (
            <div className="flex items-center space-x-2 mt-3 overflow-x-auto pb-1 scrollbar-none">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat === 'all' ? 'All Exams' : cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Exams Grid */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-2.5 flex-1">
          {filteredExams.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-800">No exams found matching &quot;{searchQuery}&quot;</p>
                <p className="text-xs text-slate-400">Try searching with a different abbreviation or category.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredExams.map((exam) => (
                <button
                  key={exam.id}
                  onClick={() => handleSelectExam(exam)}
                  className="p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-brand-500 hover:bg-brand-50/40 hover:shadow-sm text-left transition-all group flex items-center justify-between space-x-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md group-hover:bg-brand-100 group-hover:text-brand-700 transition-colors">
                        {exam.categoryName}
                      </span>
                    </div>
                    <h4 className="text-sm font-black text-slate-900 group-hover:text-brand-900 transition-colors truncate">
                      {exam.name}
                    </h4>
                    <p className="text-[11px] text-slate-400 truncate">
                      {exam.tag}
                    </p>
                  </div>

                  <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-100 text-slate-400 group-hover:bg-brand-600 group-hover:text-white group-hover:border-brand-600 flex items-center justify-center shrink-0 transition-all">
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer Note */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span>All examination papers are cross-verified with official answer keys.</span>
          <button
            onClick={onClose}
            className="font-bold text-slate-600 hover:text-slate-900"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
