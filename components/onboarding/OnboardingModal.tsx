'use client';

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Calendar, 
  User, 
  Check, 
  ArrowRight, 
  X, 
  Search, 
  CheckCircle2, 
  Layers, 
  GraduationCap, 
  RotateCcw,
  Target,
  AlertCircle
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/context/AuthContext';
import { Exam, ExamCategory, UserGender } from '@/lib/types';
import { calculateAge } from '@/lib/utils/personalization';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCompleted?: () => void;
}

export function OnboardingModal({ isOpen, onClose, onCompleted }: OnboardingModalProps) {
  const { profile, saveOnboardingProfile, skipOnboarding } = useAuth();

  const [step, setStep] = useState<1 | 2>(1);
  const [dob, setDob] = useState<string>(profile?.date_of_birth || '');
  const [gender, setGender] = useState<UserGender>((profile?.gender as UserGender) || 'prefer_not_to_say');
  const [selectedExamIds, setSelectedExamIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [exams, setExams] = useState<Exam[]>([]);
  const [categories, setCategories] = useState<ExamCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch active exams and categories from database
  useEffect(() => {
    if (!isOpen) return;

    const loadExamsAndCategories = async () => {
      setFetchingData(true);
      try {
        const [catsRes, examsRes, userPrefsRes] = await Promise.all([
          supabase.from('exam_categories').select('*').eq('active', true).order('display_order', { ascending: true }),
          supabase.from('exams').select('*, category:exam_categories(*)').eq('active', true).order('name', { ascending: true }),
          profile?.id ? supabase.from('user_exam_preferences').select('exam_id').eq('user_id', profile.id) : Promise.resolve({ data: null }),
        ]);

        if (catsRes.data) setCategories(catsRes.data);
        if (examsRes.data) setExams(examsRes.data);

        // Preselect existing user preferences if available
        if (userPrefsRes?.data && userPrefsRes.data.length > 0) {
          setSelectedExamIds(userPrefsRes.data.map((p: any) => p.exam_id));
        } else if (profile?.target_exams && profile.target_exams.length > 0 && examsRes.data) {
          const matchedIds = examsRes.data
            .filter((e) => profile.target_exams.some((t) => e.id === t || e.slug === t || e.name.toLowerCase().includes(t.toLowerCase()) || t.toLowerCase().includes(e.name.toLowerCase())))
            .map((e) => e.id);
          if (matchedIds.length > 0) setSelectedExamIds(matchedIds);
        }
      } catch (err) {
        console.error('Error fetching exams for onboarding:', err);
      } finally {
        setFetchingData(false);
      }
    };

    loadExamsAndCategories();
  }, [isOpen, profile?.id]);

  if (!isOpen) return null;

  const dynamicAge = calculateAge(dob);

  const toggleExamSelection = (id: string) => {
    setSelectedExamIds((prev) => 
      prev.includes(id) ? prev.filter((eid) => eid !== id) : [...prev, id]
    );
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (dob) {
      const birthDate = new Date(dob);
      const today = new Date();
      if (birthDate > today) {
        setErrorMsg('Date of birth cannot be in the future.');
        return;
      }
      if (dynamicAge !== null && (dynamicAge < 10 || dynamicAge > 90)) {
        setErrorMsg('Please enter a realistic date of birth (age between 10 and 90 years).');
        return;
      }
    }

    setStep(2);
  };

  const handleSave = async () => {
    setLoading(true);
    setErrorMsg('');

    const res = await saveOnboardingProfile(dob || null, gender, selectedExamIds);
    if (res.error) {
      setErrorMsg(res.error.message || 'Failed to save personalization preferences.');
      setLoading(false);
    } else {
      setLoading(false);
      onClose();
      if (onCompleted) onCompleted();
    }
  };

  const handleSkip = async () => {
    await skipOnboarding();
    onClose();
    if (onCompleted) onCompleted();
  };

  const filteredExams = exams.filter((exam) => {
    if (selectedCategory !== 'all' && exam.category_id !== selectedCategory) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = exam.name.toLowerCase().includes(q);
      const matchSlug = exam.slug.toLowerCase().includes(q);
      const matchCat = exam.category?.name.toLowerCase().includes(q);
      return matchName || matchSlug || matchCat;
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="clay-card relative w-full max-w-2xl max-h-[90vh] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shadow-inner">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="inline-flex items-center space-x-1.5 text-[11px] font-bold text-brand-600 uppercase tracking-wider">
                <span>Personalize Your Experience</span>
                <span>•</span>
                <span>Step {step} of 2</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 leading-tight">
                {step === 1 ? 'Tell us about yourself' : 'What exams are you preparing for?'}
              </h2>
            </div>
          </div>

          <button
            onClick={handleSkip}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            title="Skip for now"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mx-6 sm:mx-8 mt-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center space-x-2 shrink-0">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          
          {step === 1 && (
            <form onSubmit={handleNextStep} id="step-1-form" className="space-y-6">
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Provide your details to help us customize relevant eligibility notifications, test series patterns, and age-calculated recruitment alerts.
              </p>

              {/* Date of Birth */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Date of Birth
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="date"
                    value={dob}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all outline-none"
                  />
                </div>
                {dynamicAge !== null ? (
                  <div className="flex items-center space-x-2 text-xs text-emerald-700 font-semibold bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Calculated Age: <strong>{dynamicAge} Years</strong> (Updated dynamically over time)</span>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    Age will be calculated dynamically for real-time exam & form eligibility.
                  </p>
                )}
              </div>

              {/* Gender */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Gender
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { id: 'male', label: 'Male' },
                    { id: 'female', label: 'Female' },
                    { id: 'other', label: 'Other' },
                    { id: 'prefer_not_to_say', label: 'Prefer not to say' },
                  ].map((g) => {
                    const isSelected = gender === g.id;
                    return (
                      <button
                        type="button"
                        key={g.id}
                        onClick={() => setGender(g.id as UserGender)}
                        className={`p-3 rounded-2xl border text-xs font-bold transition-all text-center flex items-center justify-center space-x-1.5 ${
                          isSelected
                            ? 'border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-500/20 shadow-xs'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 text-brand-600" />}
                        <span>{g.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </form>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Select one or more exams you are targeting. Your homepage, mock tests, PYQ papers, and recruitment feed will prioritize these.
              </p>

              {/* Search & Category Filter */}
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search target exams (e.g. SSC CGL, NEET, UPSC, IBPS)..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all outline-none"
                  />
                </div>

                {/* Category Pills */}
                <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
                  <button
                    onClick={() => setSelectedCategory('all')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                      selectedCategory === 'all'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    All Categories
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                        selectedCategory === cat.id
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Selection Counter */}
              <div className="flex items-center justify-between text-xs px-1">
                <span className="font-bold text-slate-600">
                  Selected Exams: <span className="text-brand-600 font-black">{selectedExamIds.length}</span>
                </span>
                {selectedExamIds.length > 0 && (
                  <button
                    onClick={() => setSelectedExamIds([])}
                    className="text-[11px] font-bold text-rose-600 hover:underline"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {/* Exams Selection Grid */}
              {fetchingData ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs">Loading available exams...</p>
                </div>
              ) : filteredExams.length === 0 ? (
                <div className="py-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs">
                  No exams found matching &quot;{searchQuery}&quot;.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[36vh] overflow-y-auto pr-1">
                  {filteredExams.map((exam) => {
                    const isSelected = selectedExamIds.includes(exam.id);
                    return (
                      <button
                        type="button"
                        key={exam.id}
                        onClick={() => toggleExamSelection(exam.id)}
                        className={`p-3.5 rounded-2xl border text-left flex items-start space-x-3 transition-all ${
                          isSelected
                            ? 'border-brand-600 bg-brand-50/70 text-slate-900 ring-2 ring-brand-500/20 shadow-xs'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border ${
                          isSelected
                            ? 'bg-brand-600 border-brand-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}>
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {exam.name}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate mt-0.5">
                            {exam.category?.name || 'Competitive Exam'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="px-6 sm:px-8 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0">
          <div>
            {step === 2 ? (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all"
              >
                Back
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSkip}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
              >
                Skip for now
              </button>
            )}
          </div>

          <div className="flex items-center space-x-3">
            {step === 1 ? (
              <button
                type="submit"
                form="step-1-form"
                className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow-md shadow-brand-600/20 transition-all flex items-center space-x-1.5 cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleSkip}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
                >
                  Skip
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSave}
                  className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow-md shadow-brand-600/20 transition-all flex items-center space-x-1.5 disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                      <span>Personalizing...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Personalize My TaiyariBook</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

export default OnboardingModal;
