'use client';

import React, { useState, useEffect } from 'react';
import { 
  User, 
  Calendar, 
  Sparkles, 
  Check, 
  X, 
  Search, 
  CheckCircle2, 
  RotateCcw, 
  AlertCircle,
  Award
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/context/AuthContext';
import { Exam, ExamCategory, UserGender, UserProfile } from '@/lib/types';
import { LANGUAGE_CHOICES, STAGE_CHOICES } from '@/lib/onboarding/questions';
import { calculateAge } from '@/lib/utils/personalization';
import { isLaunchedExam } from '@/lib/exams/launchedExams';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfileSettingsModal({ isOpen, onClose }: ProfileSettingsModalProps) {
  const { profile, user, saveOnboardingProfile, updateProfile } = useAuth();

  const [activeTab, setActiveTab] = useState<'profile' | 'exams'>('profile');
  const initialName = profile?.name || (user?.user_metadata?.full_name as string) || (user?.user_metadata?.name as string) || '';
  const [name, setName] = useState(initialName);
  const [dob, setDob] = useState<string>(profile?.date_of_birth || '');
  const [gender, setGender] = useState<UserGender>((profile?.gender as UserGender) || 'prefer_not_to_say');
  const [stage, setStage] = useState<UserProfile['preparation_level']>(profile?.preparation_level || 'beginner');
  const [language, setLanguage] = useState<UserProfile['preferred_language']>(profile?.preferred_language || 'en');
  const [selectedExamIds, setSelectedExamIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [exams, setExams] = useState<Exam[]>([]);
  const [categories, setCategories] = useState<ExamCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (profile) {
      setName(profile.name || (user?.user_metadata?.full_name as string) || (user?.user_metadata?.name as string) || '');
      setDob(profile.date_of_birth || '');
      setGender((profile.gender as UserGender) || 'prefer_not_to_say');
      setStage(profile.preparation_level || 'beginner');
      setLanguage(profile.preferred_language || 'en');
    } else if (user) {
      setName((user?.user_metadata?.full_name as string) || (user?.user_metadata?.name as string) || '');
    }
  }, [profile, user]);

  useEffect(() => {
    if (!isOpen) return;

    const loadData = async () => {
      setFetchingData(true);
      try {
        const [catsRes, examsRes, userPrefsRes] = await Promise.all([
          supabase.from('exam_categories').select('*').eq('active', true).order('display_order', { ascending: true }),
          supabase.from('exams').select('*, category:exam_categories(*)').eq('active', true).order('name', { ascending: true }),
          profile?.id ? supabase.from('user_exam_preferences').select('exam_id').eq('user_id', profile.id) : Promise.resolve({ data: null }),
        ]);

        // Launched exams only, plus any exam the user already targets so it is not dropped on save.
        const targets = new Set(
          [...(profile?.target_exams ?? []), ...((userPrefsRes?.data ?? []) as { exam_id: string }[]).map((p) => p.exam_id)]
            .filter(Boolean)
            .map((t) => String(t).toLowerCase())
        );
        const visible = (examsRes.data ?? []).filter(
          (e) => isLaunchedExam(e) || targets.has(e.id.toLowerCase()) || targets.has(e.slug.toLowerCase())
        );
        const visibleCats = new Set(visible.map((e) => e.category_id));
        if (catsRes.data) setCategories(catsRes.data.filter((c) => visibleCats.has(c.id)));
        setExams(visible);

        if (userPrefsRes?.data && userPrefsRes.data.length > 0) {
          setSelectedExamIds(userPrefsRes.data.map((p: any) => p.exam_id));
        } else if (profile?.target_exams && profile.target_exams.length > 0 && examsRes.data) {
          const matchedIds = examsRes.data
            .filter((e) => profile.target_exams.some((t) => e.id === t || e.slug === t || e.name.toLowerCase().includes(t.toLowerCase()) || t.toLowerCase().includes(e.name.toLowerCase())))
            .map((e) => e.id);
          if (matchedIds.length > 0) setSelectedExamIds(matchedIds);
        }
      } catch (err) {
        console.error('Error loading profile settings data:', err);
      } finally {
        setFetchingData(false);
      }
    };

    loadData();
  }, [isOpen, profile?.id, profile?.target_exams]);

  if (!isOpen) return null;

  const dynamicAge = calculateAge(dob);

  const toggleExamSelection = (id: string) => {
    setSelectedExamIds((prev) =>
      prev.includes(id) ? prev.filter((eid) => eid !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    if (dob) {
      const birthDate = new Date(dob);
      if (birthDate > new Date()) {
        setErrorMsg('Date of birth cannot be in the future.');
        setLoading(false);
        return;
      }
    }

    try {
      // 1. Update basic profile info (name, preparation stage, question language)
      if (name !== profile?.name || stage !== profile?.preparation_level || language !== profile?.preferred_language) {
        await updateProfile({ name: name.trim(), preparation_level: stage, preferred_language: language });
      }

      // 2. Save DOB, gender & multi-exam preferences atomically via RPC
      const res = await saveOnboardingProfile(dob || null, gender, selectedExamIds);
      if (res.error) throw res.error;

      setSuccessMsg('Profile & exam preferences updated successfully!');
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update profile settings.');
    } finally {
      setLoading(false);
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="clay-card relative w-full max-w-2xl max-h-[90vh] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shadow-inner">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 leading-tight">
                Profile & Personalization Settings
              </h2>
              <p className="text-xs text-slate-500">
                Manage your demographic details and targeted exam preferences.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 sm:px-8 border-b border-slate-200 flex items-center space-x-4 bg-slate-50/50">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-3 text-xs sm:text-sm font-bold border-b-2 transition-all ${
              activeTab === 'profile'
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Personal Details
          </button>
          <button
            onClick={() => setActiveTab('exams')}
            className={`py-3 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center space-x-2 ${
              activeTab === 'exams'
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <span>Target Exams</span>
            <span className="px-2 py-0.5 rounded-full bg-brand-100 text-brand-700 text-[10px] font-black">
              {selectedExamIds.length}
            </span>
          </button>
        </div>

        {errorMsg && (
          <div className="mx-6 sm:mx-8 mt-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center space-x-2 shrink-0">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mx-6 sm:mx-8 mt-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center space-x-2 shrink-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          
          {activeTab === 'profile' && (
            <form onSubmit={handleSave} id="profile-settings-form" className="space-y-6">
              
              {/* Full Name */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all outline-none"
                  />
                </div>
              </div>

              {/* Email (Read Only) */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Email Address
                </label>
                <input
                  type="email"
                  value={profile?.email || user?.email || ''}
                  disabled
                  className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-500 cursor-not-allowed outline-none"
                />
              </div>

              {/* The other two answers from the personalisation questions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="settings-stage" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Preparation stage
                  </label>
                  <select
                    id="settings-stage"
                    value={stage}
                    onChange={(e) => setStage(e.target.value as UserProfile['preparation_level'])}
                    className="w-full px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all outline-none"
                  >
                    {STAGE_CHOICES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label htmlFor="settings-language" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Question language
                  </label>
                  <select
                    id="settings-language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as UserProfile['preferred_language'])}
                    className="w-full px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all outline-none"
                  >
                    {LANGUAGE_CHOICES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
              </div>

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
                    <span>Calculated Age: <strong>{dynamicAge} Years</strong> (Updated dynamically)</span>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    Age is calculated dynamically to verify recruitment criteria without manual updates.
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

          {activeTab === 'exams' && (
            <div className="space-y-5">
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

              {fetchingData ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs">Loading exams...</p>
                </div>
              ) : filteredExams.length === 0 ? (
                <div className="py-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs">
                  No exams found matching &quot;{searchQuery}&quot;.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[40vh] overflow-y-auto pr-1">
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
        <div className="px-6 sm:px-8 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end space-x-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all"
          >
            Cancel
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
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}

export default ProfileSettingsModal;
