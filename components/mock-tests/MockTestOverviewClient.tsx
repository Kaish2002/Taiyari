'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Clock, 
  Award, 
  ShieldCheck, 
  ArrowLeft, 
  ArrowRight, 
  AlertTriangle, 
  Info 
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { MockTest } from '@/lib/types';
import { GuestStartDialog } from '@/components/guest/GuestStartDialog';
import { forgetGuest, guestName, isGuest } from '@/lib/guest/guestClient';
import { useAuth } from '@/lib/context/AuthContext';

export function MockTestOverviewClient({ testId, initialTest }: { testId: string; initialTest?: MockTest | null }) {
  const router = useRouter();
  const { user, profile, openAuthModal } = useAuth();

  const [test, setTest] = useState<MockTest | null>(initialTest || null);
  const [agreed, setAgreed] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('English');
  const [loading, setLoading] = useState(!initialTest);
  const [isGuestDialogOpen, setIsGuestDialogOpen] = useState(false);
  // Read after loading: the server does not know it
  const [continuingAs, setContinuingAs] = useState<string | null>(null);
  useEffect(() => setContinuingAs(guestName()), []);

  const isAuthenticated = Boolean(user?.id || profile?.id);

  useEffect(() => {
    if (initialTest) {
      setTest(initialTest);
      setLoading(false);
      return;
    }
    const fetchTestInfo = async () => {
      if (!testId) return;
      try {
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(testId);
        let query = supabase.from('mock_tests').select('*, exam:exams(*)');
        if (isUUID) {
          query = query.eq('id', testId);
        } else {
          query = query.eq('slug', testId);
        }
        const { data } = await query.maybeSingle();
        if (data) setTest(data);
      } finally {
        setLoading(false);
      }
    };
    fetchTestInfo();
  }, [testId, initialTest]);

  if (loading) {
    return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-slate-400 text-sm">Loading test instructions...</div>;
  }

  if (!test) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Mock test not found</h2>
        <Link href="/mock-tests" className="inline-block px-5 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-bold">
          Back to Tests Catalog
        </Link>
      </div>
    );
  }

  const handleStartAttempt = () => {
    if (!agreed) return;
    if (!isAuthenticated && !isGuest()) {
      setIsGuestDialogOpen(true);
      return;
    }
    if (profile && !profile.onboarding_completed) {
      router.push(`/onboarding?redirect=${encodeURIComponent(`/mock-tests/${test.id}`)}`);
      return;
    }
    router.push(`/mock-tests/${test.id}/attempt?lang=${selectedLanguage}`);
  };

  const attemptUrl = `/mock-tests/${test.id}/attempt?lang=${selectedLanguage}`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <GuestStartDialog
        open={isGuestDialogOpen}
        title="Start the test"
        onClose={() => setIsGuestDialogOpen(false)}
        onStart={() => router.push(attemptUrl)}
        onSignIn={() => {
          setIsGuestDialogOpen(false);
          openAuthModal({ title: 'Sign in to start the test', subtitle: 'Your result is saved to your account.', redirectUrl: attemptUrl });
        }}
      />
      
      {/* Back Link */}
      <Link
        href="/mock-tests"
        className="inline-flex items-center space-x-2 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Mock Tests Catalog</span>
      </Link>

      {/* Header Info Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
        <div className="space-y-2">
          <div className="flex items-center space-x-2 text-xs">
            <span className="font-extrabold uppercase text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
              {test.test_type.replace('_', ' ')}
            </span>
            <span className="text-slate-400">•</span>
            <span className="font-bold text-slate-700">{test.exam?.name || 'All India Mock'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
            {test.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            {test.description}
          </p>
        </div>

        {/* Key Examination Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center">
            <Clock className="w-5 h-5 text-amber-500 mx-auto mb-1" />
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Duration</span>
            <span className="text-sm font-black text-slate-800">{test.duration_minutes} Minutes</span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center">
            <Award className="w-5 h-5 text-brand-600 mx-auto mb-1" />
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Marks</span>
            <span className="text-sm font-black text-slate-800">{test.total_marks} Marks</span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center">
            <ShieldCheck className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Correct Marks</span>
            <span className="text-sm font-black text-emerald-600">+{test.default_positive_marks} Marks</span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center">
            <AlertTriangle className="w-5 h-5 text-rose-500 mx-auto mb-1" />
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Negative Marking</span>
            <span className="text-sm font-black text-rose-600">-{test.default_negative_marks} Marks</span>
          </div>
        </div>

      </div>

      {/* Examination Instructions */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Info className="w-5 h-5 text-brand-600" />
          General Examination Instructions
        </h3>

        <div className="space-y-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
          <p>
            1. The clock will be set at the server. The countdown timer at the top right corner of the screen will display the remaining time available for you to complete the examination.
          </p>
          <p>
            2. When the timer reaches zero, the examination will end automatically. You will not be required to submit your examination manually.
          </p>
          <p>
            3. To answer a question, click on the option button (A, B, C, or D). To deselect your chosen answer, click on <strong>Clear Response</strong>. To save your answer, you MUST click on <strong>Save & Next</strong>.
          </p>
        </div>

        {test.sections_config && test.sections_config.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h4 className="text-sm font-bold text-slate-900">Configured Sections in this Test:</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {test.sections_config.map((sec, sidx) => (
                <div key={sidx} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{sec.name}</span>
                  <span className="font-bold text-brand-600">{sec.questions_count || 5} Questions</span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* Language & Agreement Card */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
              Choose your default language
            </label>
            <p className="text-xs text-slate-500">
              You can also switch language per question during the exam.
            </p>
          </div>
          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="English">English</option>
            <option value="Hindi">Hindi (हिंदी)</option>
          </select>
        </div>

        {!isAuthenticated ? (
          <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs font-medium flex items-start space-x-3">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Authentication Required</p>
              <p className="text-amber-800 text-[11px] mt-0.5">
                Sign in to create your official exam attempt, record your time per question, and receive detailed percentile rankings on your performance dashboard.
              </p>
            </div>
          </div>
        ) : (profile && !profile.onboarding_completed) ? (
          <div className="p-4 rounded-2xl bg-purple-50/80 border border-purple-200 text-purple-900 text-xs font-medium flex items-start space-x-3">
            <Info className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Three quick questions first</p>
              <p className="text-purple-800 text-[11px] mt-0.5">
                Tell us your exam, how far along you are and your language, then start the test.
              </p>
            </div>
          </div>
        ) : null}

        <label className="flex items-start space-x-3 cursor-pointer pt-2">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 mt-1 cursor-pointer"
          />
          <span className="text-xs text-slate-600 leading-relaxed select-none">
            I have read and understood all instructions. I declare that I will attempt this mock test with full academic integrity.
          </span>
        </label>

        {continuingAs && !isAuthenticated && (
          <p className="text-sm text-slate-600">
            You are continuing as <strong className="text-slate-900">{continuingAs}</strong>.{' '}
            <button
              type="button"
              onClick={() => {
                forgetGuest();
                setContinuingAs(null);
              }}
              className="font-semibold text-brand-700 underline"
            >
              Not you?
            </button>
          </p>
        )}

        <div className="pt-2 flex justify-end">
          <button
            onClick={handleStartAttempt}
            disabled={!agreed}
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-200 disabled:text-slate-400 text-slate-950 font-black text-sm shadow-md shadow-amber-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer"
          >
            <span>{(profile && !profile.onboarding_completed) ? 'Answer 3 questions to start' : 'I am Ready to Begin'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>

    </div>
  );
}

export default MockTestOverviewClient;
