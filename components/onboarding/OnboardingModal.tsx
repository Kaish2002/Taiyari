'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Check, 
  ArrowRight, 
  X, 
  Search, 
  CheckCircle2, 
  RotateCcw,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Calendar
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/context/AuthContext';
import { Exam, ExamCategory, UserGender } from '@/lib/types';
import { isLaunchedExam } from '@/lib/exams/launchedExams';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCompleted?: () => void;
}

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

export function OnboardingModal({ isOpen, onClose, onCompleted }: OnboardingModalProps) {
  const { profile, saveOnboardingProfile } = useAuth();

  // Target exam state
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [selectedExamName, setSelectedExamName] = useState<string>('');
  const [isOtherSelected, setIsOtherSelected] = useState<boolean>(false);
  const [customExamName, setCustomExamName] = useState<string>('');

  // Dropdown UI states
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [examSearchQuery, setExamSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Optional Date of Birth state (clean date string YYYY-MM-DD)
  const [dob, setDob] = useState<string>(profile?.date_of_birth || '');

  // Optional Gender state
  const [gender, setGender] = useState<UserGender | ''>(
    (profile?.gender as UserGender) || ''
  );

  // Data fetching states
  const [exams, setExams] = useState<Exam[]>([]);
  const [categories, setCategories] = useState<ExamCategory[]>([]);

  // Submission & Error states
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch active exams and categories from database when open
  useEffect(() => {
    if (!isOpen) return;

    const loadExamsAndCategories = async () => {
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

        // Preselect existing preference if user has one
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
            setSelectedExamName('Other');
            setIsOtherSelected(true);
            setCustomExamName(firstTarget);
          }
        }
      } catch (err) {
        console.error('Error fetching onboarding exams in modal:', err);
      }
    };

    loadExamsAndCategories();
  }, [isOpen, profile?.id]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!isOpen) return null;

  // Filtered exams for dropdown
  const allAvailableExams = exams.length > 0 ? exams : FALLBACK_POPULAR_EXAMS;
  const filteredExams = allAvailableExams.filter((exam) => {
    if (!examSearchQuery.trim()) return true;
    const q = examSearchQuery.toLowerCase();
    const nameMatch = exam.name.toLowerCase().includes(q);
    const catMatch = (exam as any).category?.name?.toLowerCase().includes(q) || (exam as any).categoryName?.toLowerCase().includes(q);
    return nameMatch || catMatch;
  });

  const handleSelectExam = (id: string, name: string) => {
    if (id === 'other') {
      setSelectedExamId('other');
      setSelectedExamName('Other');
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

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
      setErrorMsg('Please select your target exam to proceed.');
      return;
    }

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
        setErrorMsg(res.error.message || 'Failed to update preferences.');
        setSubmitting(false);
      } else {
        onClose();
        if (onCompleted) onCompleted();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'An error occurred while saving.');
      setSubmitting(false);
    }
  };

  const isFormValid = isOtherSelected ? customExamName.trim().length > 0 : Boolean(selectedExamId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="space-y-1.5 pr-8">
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-[11px] font-bold tracking-wide uppercase">
            <Sparkles className="w-3 h-3 text-brand-600" />
            <span>Personalization</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Personalize Your Preparation
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Tell us a little about yourself so we can customize your mock tests and study material.
          </p>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-5">
          
          {/* Target Exam Dropdown */}
          <div className="space-y-1.5" ref={dropdownRef}>
            <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider">
              Which exam are you preparing for? <span className="text-brand-600">*</span>
            </label>

            <div className="relative">
              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between transition-all text-left bg-slate-50/70 hover:bg-slate-50 ${
                  isDropdownOpen 
                    ? 'border-brand-500 ring-2 ring-brand-500/20 bg-white' 
                    : selectedExamName 
                      ? 'border-slate-300 text-slate-900 font-semibold' 
                      : 'border-slate-200 text-slate-400'
                }`}
              >
                <span className="truncate">
                  {selectedExamName ? selectedExamName : 'Select your target exam...'}
                </span>
                <div className="flex items-center space-x-1 shrink-0 ml-2 text-slate-400">
                  {isDropdownOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>

              {isDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden">
                  <div className="p-2 border-b border-slate-100 bg-slate-50/50">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                      <input
                        type="text"
                        autoFocus
                        value={examSearchQuery}
                        onChange={(e) => setExamSearchQuery(e.target.value)}
                        placeholder="Search exam..."
                        className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 text-slate-900 placeholder:text-slate-400"
                      />
                    </div>
                  </div>

                  <div className="max-h-48 overflow-y-auto p-1 divide-y divide-slate-100/60">
                    {filteredExams.map((exam) => {
                      const isSelected = selectedExamId === exam.id;
                      return (
                        <button
                          key={exam.id}
                          type="button"
                          onClick={() => handleSelectExam(exam.id, exam.name)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between transition-colors ${
                            isSelected ? 'bg-brand-50 text-brand-700 font-bold' : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <span className="truncate pr-2">{exam.name}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-brand-600 shrink-0" />}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => handleSelectExam('other', 'Other')}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between transition-colors ${
                        selectedExamId === 'other' ? 'bg-brand-50 text-brand-700 font-bold' : 'hover:bg-slate-50 text-brand-600 font-semibold'
                      }`}
                    >
                      <span>Other (Not listed above)</span>
                      {selectedExamId === 'other' && <Check className="w-3.5 h-3.5 text-brand-600 shrink-0" />}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {isOtherSelected && (
              <div className="pt-1.5">
                <input
                  type="text"
                  required
                  value={customExamName}
                  onChange={(e) => {
                    setCustomExamName(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Enter exam name (e.g. GATE, State PCS, CLAT)"
                  className="w-full px-3.5 py-2 rounded-xl border border-brand-300 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white text-slate-900 font-medium"
                />
              </div>
            )}
          </div>

          {/* Date of Birth (Optional) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider">
                Date of Birth (Optional)
              </label>
              <span className="text-[11px] text-slate-400 font-medium">Optional</span>
            </div>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="date"
                max={new Date().toISOString().split('T')[0]}
                value={dob}
                onChange={(e) => {
                  setDob(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 text-slate-900 font-medium"
              />
            </div>
            <p className="text-[10px] text-slate-400">
              Optional — helps us personalize age-based eligibility information.
            </p>
          </div>

          {/* Gender (Optional) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider">
              Gender <span className="text-slate-400 font-normal lowercase">(optional)</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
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
                    className={`py-2 px-2.5 rounded-lg text-xs font-bold border transition-all text-center cursor-pointer ${
                      isSelected
                        ? 'bg-brand-50 border-brand-500 text-brand-700'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* CTA */}
          <button
            type="submit"
            disabled={submitting || !isFormValid}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-xs shadow-md shadow-brand-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer"
          >
            {submitting ? (
              <>
                <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                <span>Saving Preferences...</span>
              </>
            ) : (
              <>
                <span>Save Preferences</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>

        </form>

      </div>
    </div>
  );
}
