'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Sparkles, 
  Calendar, 
  Check, 
  ArrowRight, 
  Search, 
  CheckCircle2, 
  Layers, 
  GraduationCap, 
  RotateCcw,
  Target,
  AlertCircle,
  ShieldCheck,
  Building2,
  Stethoscope,
  Landmark
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/context/AuthContext';
import { Exam, ExamCategory, UserGender } from '@/lib/types';
import { calculateAge } from '@/lib/utils/personalization';

export default function OnboardingPage() {
  const router = useRouter();
  const { profile, user, loading: authLoading, saveOnboardingProfile } = useAuth();

  const [step, setStep] = useState<1 | 2>(1);
  const [dob, setDob] = useState<string>(profile?.date_of_birth || '');
  const [gender, setGender] = useState<UserGender>((profile?.gender as UserGender) || 'prefer_not_to_say');
  const [selectedExamIds, setSelectedExamIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [exams, setExams] = useState<Exam[]>([]);
  const [categories, setCategories] = useState<ExamCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  const [submitting, setSubmitting] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // 1. Guard check: redirect if user is unauthenticated or already onboarded
  useEffect(() => {
    if (!authLoading) {
      if (!user && !profile?.id) {
        router.replace('/auth/login?redirect=/onboarding');
      } else if (profile?.onboarding_completed) {
        router.replace('/dashboard');
      }
    }
  }, [user, profile, authLoading, router]);

  // 2. Fetch active exams and categories from database
  useEffect(() => {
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

        // Preselect existing preferences if available
        if (userPrefsRes?.data && userPrefsRes.data.length > 0) {
          setSelectedExamIds(userPrefsRes.data.map((p: any) => p.exam_id));
        } else if (profile?.target_exams && profile.target_exams.length > 0 && examsRes.data) {
          const matchedIds = examsRes.data
            .filter((e) => profile.target_exams.some((t) => e.id === t || e.name.toLowerCase().includes(t.toLowerCase()) || t.toLowerCase().includes(e.name.toLowerCase())))
            .map((e) => e.id);
          if (matchedIds.length > 0) setSelectedExamIds(matchedIds);
        }
      } catch (err) {
        console.error('Error fetching onboarding exams:', err);
      } finally {
        setFetchingData(false);
      }
    };

    if (profile?.id || user?.id) {
      loadExamsAndCategories();
    }
  }, [profile?.id, user?.id]);

  const dynamicAge = calculateAge(dob);

  const toggleExamSelection = (id: string) => {
    setSelectedExamIds((prev) => 
      prev.includes(id) ? prev.filter((eid) => eid !== id) : [...prev, id]
    );
    if (errorMsg) setErrorMsg('');
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!dob) {
      setErrorMsg('Date of birth is required to calculate exam eligibility.');
      return;
    }

    const birthDate = new Date(dob);
    const today = new Date();
    
    if (isNaN(birthDate.getTime())) {
      setErrorMsg('Please enter a valid date of birth.');
      return;
    }

    if (birthDate > today) {
      setErrorMsg('Date of birth cannot be in the future.');
      return;
    }

    if (dynamicAge !== null && (dynamicAge < 10 || dynamicAge > 90)) {
      setErrorMsg('Please enter a realistic date of birth (age between 10 and 90 years).');
      return;
    }

    setStep(2);
  };

  const handleSaveOnboarding = async () => {
    setErrorMsg('');

    if (selectedExamIds.length === 0) {
      setErrorMsg('Please select at least one target exam to personalize your feed.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await saveOnboardingProfile(dob, gender, selectedExamIds);
      if (res?.error) {
        setErrorMsg(res.error.message || 'Failed to complete onboarding. Please check your data and retry.');
        setSubmitting(false);
      } else {
        // Immediate clean navigation to dashboard
        window.location.href = '/dashboard';
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'An error occurred while saving your profile.');
      setSubmitting(false);
    }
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

  if (authLoading || (user && !profile)) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4 p-4 text-white">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-bold text-slate-400">Loading student profile...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-4 sm:p-6 lg:p-8 select-none">
      
      {/* 1. BRAND HEADER */}
      <header className="max-w-4xl mx-auto w-full flex items-center justify-between py-4 border-b border-slate-800">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-2xl bg-brand-600 text-white font-black flex items-center justify-center shadow-md shadow-brand-600/30">
            T
          </div>
          <span className="text-lg font-black tracking-tight text-white">
            Taiyari<span className="text-brand-500">Book</span>
          </span>
        </div>

        <div className="flex items-center space-x-2 text-xs text-slate-400 font-semibold bg-slate-900 px-3 py-1.5 rounded-full border border-slate-800">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Verified Student Setup</span>
        </div>
      </header>

      {/* 2. MAIN ONBOARDING CARD */}
      <main className="max-w-3xl mx-auto w-full my-auto py-8">
        
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl space-y-8">
          
          {/* Header Progress */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase text-brand-400 tracking-wider">
                Welcome to Taiyari • Step {step} of 2
              </span>
              <div className="flex items-center space-x-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${step >= 1 ? 'bg-brand-500' : 'bg-slate-700'}`} />
                <span className={`w-2.5 h-2.5 rounded-full ${step >= 2 ? 'bg-brand-500' : 'bg-slate-700'}`} />
              </div>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              {step === 1 ? "Let's personalize your preparation." : 'What are you preparing for?'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {step === 1 
                ? 'Your Date of Birth enables dynamic age eligibility calculation, attempt tracking, and customized test patterns.'
                : 'Select your target examinations. Questions, PYQ banks, and adaptive recommendations will strictly target these.'}
            </p>
          </div>

          {/* Validation Error Alert */}
          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center space-x-2.5 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: DATE OF BIRTH & GENDER */}
          {step === 1 && (
            <form onSubmit={handleNextStep} id="onboarding-step1-form" className="space-y-6">
              
              {/* Date of Birth Input */}
              <div className="space-y-2">
                <label className="block text-xs font-extrabold uppercase text-slate-300 tracking-wider">
                  Date of Birth <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-500 absolute left-4 top-3.5" />
                  <input
                    type="date"
                    required
                    value={dob}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={(e) => {
                      setDob(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    className="w-full pl-11 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-sm font-medium text-white focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                  />
                </div>

                {dynamicAge !== null ? (
                  <div className="flex items-center space-x-2 text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-3.5 py-2 rounded-xl border border-emerald-500/20">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Calculated Age: <strong>{dynamicAge} Years</strong> (Updated dynamically over time)</span>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Required for accurate exam eligibility and performance tracking.
                  </p>
                )}
              </div>

              {/* Gender Input */}
              <div className="space-y-2">
                <label className="block text-xs font-extrabold uppercase text-slate-300 tracking-wider">
                  Gender (Optional)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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
                            ? 'border-brand-500 bg-brand-500/15 text-white ring-2 ring-brand-500/20 shadow-xs'
                            : 'border-slate-800 bg-slate-950 text-slate-400 hover:bg-slate-800'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 text-brand-400" />}
                        <span>{g.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

            </form>
          )}

          {/* STEP 2: TARGET EXAM(S) */}
          {step === 2 && (
            <div className="space-y-6">
              
              {/* Search & Category Filter */}
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-500 absolute left-4 top-3.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search exams (e.g. NEET UG, SSC CGL, UPSC, Banking)..."
                    className="w-full pl-11 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-xs sm:text-sm font-medium text-white focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                  />
                </div>

                {/* Category Pills */}
                <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                      selectedCategory === 'all'
                        ? 'bg-white text-slate-950'
                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                  >
                    All Categories
                  </button>
                  {categories.map((cat) => (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                        selectedCategory === cat.id
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Selection Counter */}
              <div className="flex items-center justify-between text-xs px-1">
                <span className="font-extrabold text-slate-300">
                  Selected Target Exams: <span className="text-brand-400 font-black">{selectedExamIds.length}</span>
                </span>
                {selectedExamIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedExamIds([])}
                    className="text-[11px] font-bold text-rose-400 hover:underline"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {/* Exams Selection Grid */}
              {fetchingData ? (
                <div className="py-12 text-center text-slate-500 space-y-2">
                  <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs">Loading available competitive exams...</p>
                </div>
              ) : filteredExams.length === 0 ? (
                <div className="py-8 text-center bg-slate-950 rounded-2xl border border-slate-800 text-slate-400 text-xs">
                  No exams found matching &quot;{searchQuery}&quot;.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[38vh] overflow-y-auto pr-1">
                  {filteredExams.map((exam) => {
                    const isSelected = selectedExamIds.includes(exam.id);
                    return (
                      <button
                        type="button"
                        key={exam.id}
                        onClick={() => toggleExamSelection(exam.id)}
                        className={`p-4 rounded-2xl border text-left flex items-start space-x-3.5 transition-all ${
                          isSelected
                            ? 'border-brand-500 bg-brand-500/15 text-white ring-2 ring-brand-500/20 shadow-xs'
                            : 'border-slate-800 bg-slate-950 hover:bg-slate-800/80 text-slate-300'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border transition-colors ${
                          isSelected
                            ? 'bg-brand-600 border-brand-600 text-white'
                            : 'border-slate-700 bg-slate-900'
                        }`}>
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {exam.name}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">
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

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
            {step === 2 ? (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all"
              >
                Back
              </button>
            ) : (
              <div />
            )}

            {step === 1 ? (
              <button
                type="submit"
                form="onboarding-step1-form"
                className="px-8 py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-black shadow-lg shadow-brand-600/30 transition-all flex items-center space-x-2 ml-auto cursor-pointer"
              >
                <span>Continue to Target Exams</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSaveOnboarding}
                className="px-8 py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-black shadow-lg shadow-brand-600/30 transition-all flex items-center space-x-2 ml-auto cursor-pointer"
              >
                {submitting ? (
                  <>
                    <RotateCcw className="w-4 h-4 animate-spin" />
                    <span>Saving Profile...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Start My Preparation</span>
                  </>
                )}
              </button>
            )}
          </div>

        </div>

      </main>

      {/* 3. FOOTER */}
      <footer className="max-w-4xl mx-auto w-full text-center py-4 text-[11px] text-slate-500 border-t border-slate-900">
        © 2026 TaiyariBook. All learning progress and target exam preferences are saved securely to your profile.
      </footer>

    </div>
  );
}
