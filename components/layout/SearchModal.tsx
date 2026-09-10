'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, X, Layers, Clock, FileText, ArrowRight, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [exams, setExams] = useState<any[]>([]);
  const [mockTests, setMockTests] = useState<any[]>([]);
  const [currentAffairs, setCurrentAffairs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Keyboard shortcut Cmd/Ctrl + K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          window.dispatchEvent(new CustomEvent('open-global-command-palette'));
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }

    const performSearch = async () => {
      if (!query.trim()) {
        // Fetch top suggestions
        const [eRes, mRes, cRes] = await Promise.all([
          supabase.from('exams').select('id, name, slug, description').limit(4),
          supabase.from('mock_tests').select('id, title, slug, duration_minutes, total_marks').limit(3),
          supabase.from('current_affairs').select('id, title, slug, category').limit(3),
        ]);
        setExams(eRes.data || []);
        setMockTests(mRes.data || []);
        setCurrentAffairs(cRes.data || []);
        return;
      }

      setLoading(true);
      try {
        const [eRes, mRes, cRes] = await Promise.all([
          supabase.from('exams').select('id, name, slug, description').ilike('name', `%${query}%`).limit(5),
          supabase.from('mock_tests').select('id, title, slug, duration_minutes, total_marks').ilike('title', `%${query}%`).limit(5),
          supabase.from('current_affairs').select('id, title, slug, category').ilike('title', `%${query}%`).limit(4),
        ]);
        setExams(eRes.data || []);
        setMockTests(mRes.data || []);
        setCurrentAffairs(cRes.data || []);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(performSearch, 200);
    return () => clearTimeout(timer);
  }, [query, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 p-4">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Search Header Input */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-100">
          <Search className="w-5 h-5 text-slate-400 mr-3" />
          <input
            type="text"
            placeholder="Search exams (e.g. SSC CGL), mock tests, PYQs, current affairs..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="w-full bg-transparent text-slate-900 placeholder-slate-400 text-sm sm:text-base focus:outline-none"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Results Container */}
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
          {loading && (
            <div className="text-center py-6 text-xs text-slate-400">Searching resources...</div>
          )}

          {/* Exams */}
          {exams.length > 0 && (
            <div>
              <div className="flex items-center text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                <Layers className="w-3.5 h-3.5 mr-1.5 text-brand-600" />
                Target Exams
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {exams.map((exam) => (
                  <Link
                    key={exam.id}
                    href={`/exams/${exam.slug}`}
                    onClick={onClose}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 hover:border-brand-200 hover:bg-brand-50/50 group transition-all"
                  >
                    <div>
                      <h4 className="text-sm font-bold text-slate-800 group-hover:text-brand-600">
                        {exam.name}
                      </h4>
                      <p className="text-xs text-slate-500 line-clamp-1">Explore syllabus & tests</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-brand-600 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Mock Tests */}
          {mockTests.length > 0 && (
            <div>
              <div className="flex items-center text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                <Clock className="w-3.5 h-3.5 mr-1.5 text-amber-500" />
                Online Mock Tests
              </div>
              <div className="space-y-1.5">
                {mockTests.map((test) => (
                  <Link
                    key={test.id}
                    href={`/mock-tests/${test.id}`}
                    onClick={onClose}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 hover:border-amber-200 hover:bg-amber-50/40 group transition-all"
                  >
                    <div>
                      <h4 className="text-sm font-semibold text-slate-800 group-hover:text-amber-800">
                        {test.title}
                      </h4>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                        <span>{test.duration_minutes} Mins</span>
                        <span>•</span>
                        <span>{test.total_marks} Marks</span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 text-xs font-bold text-amber-700 bg-amber-100 rounded-lg group-hover:bg-amber-500 group-hover:text-white transition-colors">
                      Start Test
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Current Affairs */}
          {currentAffairs.length > 0 && (
            <div>
              <div className="flex items-center text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5 mr-1.5 text-purple-600" />
                Current Affairs & Daily Highlights
              </div>
              <div className="space-y-1.5">
                {currentAffairs.map((ca) => (
                  <Link
                    key={ca.id}
                    href={`/current-affairs/${ca.slug}`}
                    onClick={onClose}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 hover:border-purple-200 hover:bg-purple-50/40 group transition-all"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase text-purple-600 bg-purple-50 px-2 py-0.5 rounded">
                        {ca.category}
                      </span>
                      <h4 className="text-xs sm:text-sm font-medium text-slate-800 group-hover:text-purple-900 mt-1 line-clamp-1">
                        {ca.title}
                      </h4>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-purple-600" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Search Footer */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Press <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono">ESC</kbd> to close</span>
          <span>Tip: Type exam names like &quot;SSC&quot; or &quot;Banking&quot;</span>
        </div>

      </div>
    </div>
  );
};

export default SearchModal;
