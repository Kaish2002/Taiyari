'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  Check, 
  ArrowRight, 
  Search, 
  RotateCcw,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  X,
  Calendar
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/context/AuthContext';
import { Exam, ExamCategory, UserGender } from '@/lib/types';
import { isSafeInternalRedirect } from '@/lib/security/redirectValidation';
import { isLaunchedExam } from '@/lib/exams/launchedExams';

// Fallback exams matching the exact database exams taxonomy
const FALLBACK_POPULAR_EXAMS: { id: string; name: string; categoryName: string }[] = [
  { id: '22222222-2222-2222-2222-222222222201', name: 'SSC CGL', categoryName: 'Staff Selection Commission' },
  { id: '22222222-2222-2222-2222-222222222202', name: 'SSC CHSL', categoryName: 'Staff Selection Commission' },
  { id: '22222222-2222-2222-2222-222222222214', name: 'UPSC Civil Services (CSE) 2026', categoryName: 'Civil Services' },
  { id: '22222222-2222-2222-2222-222222222212', name: 'NEET UG 2026', categoryName: 'Medical & Dental' },
  { id: '22222222-2222-2222-2222-222222222213', name: 'CUET UG 2026', categoryName: 'University Admissions' },
  { id: '22222222-2222-2222-2222-222222222203', name: 'IBPS PO', categoryName: 'Banking & Financial' },
  { id: '22222222-2222-2222-2222-222222222204', name: 'SBI PO', categoryName: 'Banking & Financial' },
  { id: '22222222-2222-2222-2222-222222222205', name: 'RRB NTPC', categoryName: 'Railways' },
  { id: '22222222-2222-2222-2222-222222222207', name: 'CTET (Central Teacher Eligibility Test)', categoryName: 'Teaching' },
  { id: '89a5cbf0-c5e1-40a4-b7f6-27ca4b6a7f4b', name: 'BPSC', categoryName: 'State Government' },
];

function OnboardingForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get('redirect') || searchParams.get('next');
  const isEditMode = searchParams.get('edit') === 'true';

  const { profile, user, loading: authLoading, saveOnboardingProfile, isAdmin } = useAuth();

  // 1. Target Exam state
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [selectedExamName, setSelectedExamName] = useState<string>('');
  const [isOtherSelected, setIsOtherSelected] = useState<boolean>(false);
  const [customExamName, setCustomExamName] = useState<string>('');

  // Dropdown UI states
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [examSearchQuery, setExamSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 2. Optional Date of Birth state (clean date string YYYY-MM-DD)
  const [dob, setDob] = useState<string>(profile?.date_of_birth || '');

  // 3. Optional Gender state
  const [gender, setGender] = useState<UserGender | ''>(
    (profile?.gender as UserGender) || ''
  );

  // Data fetching states
  const [exams, setExams] = useState<Exam[]>([]);
  const [categories, setCategories] = useState<ExamCategory[]>([]);
  const [fetchingData, setFetchingData] = useState(true);

  // Submission & Error states
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // 1. Guard check: only redirect once auth is settled, never prematurely
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      window.location.href = '/auth/login?redirect=/onboarding';
      return;
    }
    if (profile && profile.onboarding_completed === true && !isEditMode) {
      const isSafe = isSafeInternalRedirect(redirectParam) && !redirectParam?.startsWith('/onboarding');
      const destination = isSafe
        ? (redirectParam as string)
        : isAdmin
          ? '/admin'
          : '/dashboard';
      window.location.href = destination;
    }
  }, [user, profile, authLoading, redirectParam, isEditMode]);

  // 2. Fetch active exams and categories from database and prepopulate if returning user
  useEffect(() => {
    const loadExamsAndCategories = async () => {
      setFetchingData(true);
      try {
        const [catsRes, examsRes, userPrefsRes] = await Promise.all([
          supabase.from('exam_categories').select('*').eq('active', true).order('display_order', { ascending: true }),
          supabase.from('exams').select('*, category:exam_categories(*)').eq('active', true).order('name', { ascending: true }),
          profile?.id ? supabase.from('user_exam_preferences').select('exam_id').eq('user_id', profile.id) : Promise.resolve({ data: null }),
        ]);

        // Only launched exams (SSC, UPSC CSE, NEET UG) can be chosen as targets for now.
        const launched = (examsRes.data ?? []).filter((e) => isLaunchedExam(e));
        const launchedCats = new Set(launched.map((e) => e.category_id));
        if (catsRes.data) setCategories(catsRes.data.filter((c) => launchedCats.has(c.id)));
        setExams(launched);

        // Prepopulate existing preference if user has one
        if (userPrefsRes?.data && userPrefsRes.data.length > 0) {
          const firstPref = userPrefsRes.data[0].exam_id;
          const matched = examsRes.data?.find((e: Exam) => e.id === firstPref);
          if (matched) {
            setSelectedExamId(matched.id);
            setSelectedExamName(matched.name);
          }
        } else if (profile?.target_exams && profile.target_exams.length > 0) {
          const firstTarget = profile.target_exams[0];
          const matched = examsRes.data?.find((e: Exam) => 
            e.id === firstTarget || 
            e.name.toLowerCase() === firstTarget.toLowerCase() ||
            e.slug.toLowerCase() === firstTarget.toLowerCase()
          );
          if (matched) {
            setSelectedExamId(matched.id);
            setSelectedExamName(matched.name);
          } else {
            setSelectedExamId('other');
            setSelectedExamName('Other Exam');
            setIsOtherSelected(true);
            setCustomExamName(firstTarget);
          }
        }

        // Prepopulate DOB and gender if already in profile
        if (profile?.date_of_birth) {
          setDob(profile.date_of_birth);
        }
        if (profile?.gender) {
          setGender(profile.gender as UserGender);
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

  // Close dropdown on outside click or escape key
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Filtered exams for searchable dropdown
  const allAvailableExams = exams.length > 0 ? exams : FALLBACK_POPULAR_EXAMS;
  const filteredExams = allAvailableExams.filter((exam) => {
    if (!examSearchQuery.trim()) return true;
    const q = examSearchQuery.toLowerCase();
    const nameMatch = exam.name.toLowerCase().includes(q);
    const catMatch = (exam as any).category?.name?.toLowerCase().includes(q) || (exam as any).categoryName?.toLowerCase().includes(q);
    return nameMatch || catMatch;
  });

  // Handle selecting an exam from the dropdown
  const handleSelectExam = (id: string, name: string) => {
    if (id === 'other') {
      setSelectedExamId('other');
      setSelectedExamName('Other Exam');
      setIsOtherSelected(true);
    } else {
      setSelectedExamId(id);
      setSelectedExamName(name);
      setIsOtherSelected(false);
      setCustomExamName('');
    }
    setIsDropdownOpen(false);
    setExamSearchQuery('');
    if (errorMsg) setErrorMsg('');
  };

  // Submission handler
  const handleSaveOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    // 1. Determine target exam value (Required)
    let targetExamValue = '';
    if (isOtherSelected) {
      if (!customExamName.trim()) {
        setErrorMsg('Please enter your exam name.');
        return;
      }
      targetExamValue = customExamName.trim();
    } else if (selectedExamId) {
      targetExamValue = selectedExamId;
    } else {
      setErrorMsg('Please select your target exam to continue.');
      return;
    }

    // 2. Optional Date of Birth validation
    let validDob: string | null = null;
    if (dob.trim()) {
      const birthDate = new Date(dob);
      if (isNaN(birthDate.getTime())) {
        setErrorMsg('Please enter a valid date of birth or leave it blank.');
        return;
      }
      if (birthDate > new Date()) {
        setErrorMsg('Date of birth cannot be in the future.');
        return;
      }
      const ageInMs = Date.now() - birthDate.getTime();
      const ageInYears = ageInMs / (365.25 * 24 * 60 * 60 * 1000);
      if (ageInYears < 10 || ageInYears > 90) {
        setErrorMsg('Age must be between 10 and 90 years, or you may leave Date of Birth blank.');
        return;
      }
      validDob = dob.trim();
    }

    setSubmitting(true);

    try {
      const res = await saveOnboardingProfile(
        validDob,
        gender || null,
        [targetExamValue]
      );

      if (res?.error) {
        setErrorMsg(res.error.message || 'Failed to complete personalization. Please try again.');
        setSubmitting(false);
      } else {
        const isSafe = isSafeInternalRedirect(redirectParam) && !redirectParam?.startsWith('/onboarding');
        const destination = isSafe
          ? (redirectParam as string)
          : isAdmin
            ? '/admin'
            : '/dashboard';
        window.location.href = destination;
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'An error occurred while saving your profile.');
      setSubmitting(false);
    }
  };

  if (authLoading || (user && !profile)) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-4 p-4 text-slate-700">
        <div className="w-10 h-10 border-3 border-brand-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-slate-500">Loading your profile...</p>
      </div>
    );
  }

  // CTA is disabled until a target exam is selected
  const isFormValid = isOtherSelected ? customExamName.trim().length > 0 : Boolean(selectedExamId);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between py-6 sm:py-10 px-4 sm:px-6 lg:px-8 select-none">
      
      {/* Centered Main Content Area */}
      <main className="w-full flex-1 flex items-center justify-center">
        <div className="max-w-[580px] w-full bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-slate-200/50 p-6 sm:p-10 space-y-7 animate-in fade-in zoom-in-95 duration-200">
          
          {/* Header Block: Logo & Primary Question */}
          <div className="flex flex-col items-center text-center space-y-3">
            {/* Official TaiyariBook Logo Asset */}
            <Link href="/" className="inline-flex items-center space-x-2.5 group">
              <div className="w-11 h-11 rounded-2xl overflow-hidden shadow-sm shadow-brand-500/20 group-hover:scale-105 transition-transform duration-150 border border-slate-100 flex items-center justify-center bg-white shrink-0">
                <img 
                  src="/logo.png" 
                  alt="TaiyariBook Official Logo" 
                  width={44} 
                  height={44} 
                  style={{ width: '44px', height: '44px', maxWidth: '44px', maxHeight: '44px', objectFit: 'cover' }}
                  className="w-11 h-11 object-cover rounded-2xl" 
                />
              </div>
              <div className="flex flex-col items-start">
                <span className="text-2xl font-black tracking-tight text-slate-900 flex items-center gap-1 leading-none">
                  Taiyari <span className="text-brand-600">Book</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mt-1">
                  Prepare • Practice • Succeed
                </span>
              </div>
            </Link>

            {/* Primary Question & Supporting Text */}
            <div className="space-y-1.5 pt-2">
              <span className="text-xs uppercase font-bold tracking-widest text-brand-600">
                Welcome to Taiyari
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Personalize your preparation
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-md mx-auto">
                Tell us about your target exam so we can tailor your study material and mock tests.
              </p>
            </div>
          </div>

          {/* Validation Error Alert */}
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center space-x-2.5 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* SINGLE-PAGE ONBOARDING FORM */}
          <form onSubmit={handleSaveOnboarding} className="space-y-6">
            
            {/* ============================================================= */}
            {/* 1. TARGET EXAM (FIRST & PRIMARY - REQUIRED)                    */}
            {/* ============================================================= */}
            <div className="space-y-2" ref={dropdownRef}>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider">
                  Which exam are you preparing for? <span className="text-brand-600">*</span>
                </label>
                <span className="text-[11px] font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full border border-brand-200/60">
                  Required
                </span>
              </div>

              {/* Clean Modern Dropdown Trigger */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className={`w-full min-h-[48px] px-4 py-3 rounded-2xl border text-sm flex items-center justify-between transition-all text-left bg-slate-50/70 hover:bg-slate-50 cursor-pointer ${
                    isDropdownOpen 
                      ? 'border-brand-500 ring-2 ring-brand-500/20 bg-white shadow-xs' 
                      : selectedExamName 
                        ? 'border-slate-300 text-slate-900 font-semibold bg-white' 
                        : 'border-slate-200 text-slate-400'
                  }`}
                >
                  <span className="truncate">
                    {selectedExamName ? selectedExamName : 'Select your target exam...'}
                  </span>
                  <div className="flex items-center space-x-1.5 shrink-0 ml-2 text-slate-400">
                    {isDropdownOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>

                {/* Dropdown Popover Menu */}
                {isDropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
                    
                    {/* Search Input inside Dropdown */}
                    <div className="p-2.5 border-b border-slate-100 bg-slate-50/50">
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          autoFocus
                          value={examSearchQuery}
                          onChange={(e) => setExamSearchQuery(e.target.value)}
                          placeholder="Search exams e.g. SSC, UPSC, Banking, NEET..."
                          className="w-full pl-9 pr-8 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 text-slate-900 placeholder:text-slate-400"
                        />
                        {examSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setExamSearchQuery('')}
                            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Scrollable Exam List */}
                    <div className="max-h-60 overflow-y-auto p-1.5 divide-y divide-slate-100/60">
                      
                      {filteredExams.length > 0 ? (
                        filteredExams.map((exam) => {
                          const isSelected = selectedExamId === exam.id;
                          const catName = (exam as any).category?.name || (exam as any).categoryName;

                          return (
                            <button
                              key={exam.id}
                              type="button"
                              onClick={() => handleSelectExam(exam.id, exam.name)}
                              className={`w-full text-left px-3 py-2.5 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer ${
                                isSelected 
                                  ? 'bg-brand-50 text-brand-700 font-bold' 
                                  : 'hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <div className="flex flex-col min-w-0 pr-2">
                                <span className="truncate">{exam.name}</span>
                                {catName && (
                                  <span className="text-[10px] text-slate-400 font-medium">
                                    {catName}
                                  </span>
                                )}
                              </div>
                              {isSelected && (
                                <Check className="w-4 h-4 text-brand-600 shrink-0" />
                              )}
                            </button>
                          );
                        })
                      ) : (
                        <div className="p-4 text-center text-xs text-slate-400">
                          No matching exams found. Choose &quot;Other Exam&quot; below.
                        </div>
                      )}

                      {/* Always Available "Other Exam" Option */}
                      <button
                        type="button"
                        onClick={() => handleSelectExam('other', 'Other Exam')}
                        className={`w-full text-left px-3 py-2.5 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer ${
                          selectedExamId === 'other'
                            ? 'bg-brand-50 text-brand-700 font-bold'
                            : 'hover:bg-slate-50 text-brand-600 font-semibold'
                        }`}
                      >
                        <div className="flex flex-col">
                          <span>Other Exam</span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            Enter any competitive, state, entrance, or recruitment exam
                          </span>
                        </div>
                        {selectedExamId === 'other' && (
                          <Check className="w-4 h-4 text-brand-600 shrink-0" />
                        )}
                      </button>

                    </div>
                  </div>
                )}
              </div>

              {/* Inline Input for "Other Exam" */}
              {isOtherSelected && (
                <div className="pt-2 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="bg-brand-50/60 border border-brand-200/80 rounded-2xl p-4 space-y-2">
                    <label className="block text-xs font-bold uppercase text-brand-900 tracking-wider">
                      Tell us your exam <span className="text-brand-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={customExamName}
                      onChange={(e) => {
                        setCustomExamName(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder="Enter exam name (e.g. REET, UPPSC PCS, CAT, GATE, DSSSB)"
                      className="w-full px-4 py-2.5 rounded-xl border border-brand-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white text-slate-900 font-medium placeholder:text-slate-400"
                    />
                    <p className="text-[11px] text-brand-700">
                      We will tailor your tests, PYQs, and recommendations for this exam.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* ============================================================= */}
            {/* 2. DATE OF BIRTH (OPTIONAL)                                    */}
            {/* ============================================================= */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider">
                  Date of Birth (Optional)
                </label>
                <span className="text-xs text-slate-400 font-medium">Optional</span>
              </div>

              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                <input
                  type="date"
                  max={new Date().toISOString().split('T')[0]}
                  value={dob}
                  onChange={(e) => {
                    setDob(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-900 font-medium placeholder:text-slate-400 transition-colors"
                />
              </div>

              <p className="text-[11px] text-slate-400">
                Optional — helps us personalize age-based eligibility information.
              </p>
            </div>

            {/* ============================================================= */}
            {/* 3. GENDER (OPTIONAL COMPACT CHIPS)                             */}
            {/* ============================================================= */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider">
                  Gender (Optional)
                </label>
                <span className="text-xs text-slate-400 font-medium">Optional</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { label: 'Male', val: 'male' },
                  { label: 'Female', val: 'female' },
                  { label: 'Other', val: 'other' },
                  { label: 'Prefer not to say', val: 'prefer_not_to_say' },
                ].map((item) => {
                  const isSelected = gender === item.val;
                  return (
                    <button
                      key={item.val}
                      type="button"
                      onClick={() => setGender(isSelected ? '' : (item.val as UserGender))}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all text-center cursor-pointer min-h-[44px] ${
                        isSelected
                          ? 'bg-brand-50 border-brand-500 text-brand-700 shadow-2xs'
                          : 'bg-slate-50/80 border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Subtle Benefits Highlight */}
            <div className="bg-slate-50/90 border border-slate-200/70 rounded-2xl p-3.5 flex items-center justify-around text-xs text-slate-600">
              <div className="flex items-center space-x-1.5">
                <Check className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                <span className="font-medium">Tailored PYQs</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <Check className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                <span className="font-medium">Curated Mock Tests</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <Check className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                <span className="font-medium">Adaptive Syllabus</span>
              </div>
            </div>

            {/* ============================================================= */}
            {/* 4. PRIMARY CTA (DISABLED UNTIL EXAM SELECTED)                 */}
            {/* ============================================================= */}
            <button
              type="submit"
              disabled={submitting || !isFormValid}
              className="w-full py-3.5 min-h-[48px] rounded-2xl bg-brand-600 hover:bg-brand-700 active:scale-[0.99] disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold text-sm shadow-md shadow-brand-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              {submitting ? (
                <>
                  <RotateCcw className="w-4 h-4 animate-spin" />
                  <span>Personalizing your preparation...</span>
                </>
              ) : (
                <>
                  <span>Save & Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

          </form>

        </div>
      </main>

      {/* Subtle Footer Note */}
      <footer className="w-full py-4 text-center text-xs text-slate-400">
        You can always adjust your target exams later from your Profile Settings.
      </footer>

    </div>
  );
}

function OnboardingLoadingFallback() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-4 p-4 text-slate-700">
      <div className="w-10 h-10 border-3 border-brand-600 border-t-transparent rounded-full animate-spin" />
      <p className="text-xs font-bold text-slate-500">Loading personalization...</p>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<OnboardingLoadingFallback />}>
      <OnboardingForm />
    </Suspense>
  );
}
