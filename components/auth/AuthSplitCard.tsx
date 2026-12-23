'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Mail, 
  Lock, 
  User, 
  ArrowRight, 
  RotateCcw, 
  AlertCircle, 
  CheckCircle2, 
  ArrowLeft, 
  Eye, 
  EyeOff,
  KeyRound,
  BadgeCheck,
  BellRing,
  Flame,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/lib/context/AuthContext';
import { useSignIn, useSignUp } from '@clerk/nextjs';
import { AdmitCard, Barcode, CardScreenLogo } from '@/components/auth/AdmitCard';
import { isSafeInternalRedirect } from '@/lib/security/redirectValidation';

function GoogleIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

/** Where to go after signing in. Read when needed, so the page itself can be served ready-made. */
function readRedirect(): string | null {
  const params = new URLSearchParams(window.location.search);
  const target = params.get('redirect') || params.get('next');
  return target && isSafeInternalRedirect(target) ? target : null;
}

interface AuthSplitCardProps {
  initialMode?: 'signin' | 'signup';
}

export function AuthSplitCard({ initialMode = 'signin' }: AuthSplitCardProps) {
  const router = useRouter();
  const { profile, user, isAdmin, loading: authLoading, loginWithEmail, signupWithEmail, loginWithGoogle } = useAuth();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();

  // Authentication mode: false = Sign In, true = Sign Up
  const [isSignUp, setIsSignUp] = useState<boolean>(initialMode === 'signup');

  // Forgot Password inline view state
  const [isForgotPassword, setIsForgotPassword] = useState<boolean>(false);
  // Phones start with two buttons; "Use email" opens the form in a sheet
  const [isEmailOpen, setIsEmailOpen] = useState(false);

  // The 6-digit code Clerk emails for a new account or a forgotten password
  const [codeFor, setCodeFor] = useState<'signup' | 'reset' | null>(null);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [codeError, setCodeError] = useState('');
  const [codeLoading, setCodeLoading] = useState(false);

  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');

  // Sign In Form States
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginGoogleLoading, setLoginGoogleLoading] = useState(false);

  // Sign Up Form States
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [signupLoading, setSignupLoading] = useState(false);
  const [signupGoogleLoading, setSignupGoogleLoading] = useState(false);

  // Bounded timeouts for Google OAuth redirection
  const googleLoginTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const googleSignupTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (googleLoginTimeoutRef.current) clearTimeout(googleLoginTimeoutRef.current);
      if (googleSignupTimeoutRef.current) clearTimeout(googleSignupTimeoutRef.current);
    };
  }, []);

  // Error Messages
  const [loginErrorMsg, setLoginErrorMsg] = useState('');
  const [signupErrorMsg, setSignupErrorMsg] = useState('');

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('error') === 'unauthorized') {
      setLoginErrorMsg('You do not have administrative privileges to access that area.');
    }
  }, []);

  // Leave once sign-in has finished and the profile is known. Students stay inside the app
  // (no page reload), so the next screen opens straight away.
  useEffect(() => {
    if (authLoading || !user || !profile) return;
    const target = readRedirect();

    if (isAdmin) {
      window.location.href = target?.startsWith('/admin') ? target : '/admin';
    } else if (!profile.onboarding_completed) {
      router.replace('/onboarding');
    } else {
      const isStudentPage = target && !target.startsWith('/onboarding') && !target.startsWith('/admin');
      router.replace(isStudentPage ? target : '/dashboard');
    }
  }, [user, profile, isAdmin, authLoading, router]);

  // Mode switcher with shallow URL update (no page reload)
  const handleToggleMode = (signUpState: boolean) => {
    setIsSignUp(signUpState);
    setIsForgotPassword(false);
    setLoginErrorMsg('');
    setSignupErrorMsg('');
    setCodeFor(null);

    // Update URL query/path without refreshing
    const targetPath = signUpState ? '/auth/signup' : '/auth/login';
    window.history.replaceState(null, '', targetPath + window.location.search);
  };

  // Login with Email
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginLoading || loginGoogleLoading) return;
    setLoginLoading(true);
    setLoginErrorMsg('');

    try {
      const res = await loginWithEmail(loginEmail, loginPassword);
      if (res?.error) {
        setLoginErrorMsg(res.error.userMessage || res.error.message || 'Login failed. Please check your credentials.');
        setLoginLoading(false);
      }
      // On success the button keeps its "Signing in…" state until the redirect above runs
    } catch (err: any) {
      setLoginErrorMsg(err?.message || 'Login failed. Please try again.');
      setLoginLoading(false);
    }
  };

  // Login with Google
  const handleGoogleLogin = async () => {
    if (loginLoading || loginGoogleLoading) return;
    setLoginGoogleLoading(true);
    setLoginErrorMsg('');

    try {
      const res = await loginWithGoogle(readRedirect() ?? '/dashboard');

      if (res?.error) {
        setLoginErrorMsg(res.error.userMessage || res.error.message || 'Unable to connect to Google Sign-In.');
        setLoginGoogleLoading(false);
      } else {
        if (googleLoginTimeoutRef.current) clearTimeout(googleLoginTimeoutRef.current);
        googleLoginTimeoutRef.current = setTimeout(() => {
          setLoginGoogleLoading(false);
          setLoginErrorMsg('Redirection to Google took longer than expected. Please try again.');
        }, 8000);
      }
    } catch (err: any) {
      setLoginErrorMsg(err?.message || 'Unable to connect to Google Sign-In.');
      setLoginGoogleLoading(false);
    }
  };

  const openCodeStep = (purpose: 'signup' | 'reset') => {
    setCode('');
    setNewPassword('');
    setCodeError('');
    setCodeFor(purpose);
  };

  // Email code: finishes a new account, or sets a new password
  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (codeLoading) return;
    setCodeLoading(true);
    setCodeError('');

    try {
      const digits = code.trim();
      let result;
      if (codeFor === 'signup') {
        result = await signUp.verifications.verifyEmailCode({ code: digits });
        if (!result.error) result = await signUp.finalize();
      } else {
        // The code works once, so a rejected password must not send it again
        result = signIn.status === 'needs_new_password' ? { error: null } : await signIn.resetPasswordEmailCode.verifyCode({ code: digits });
        if (!result.error) result = await signIn.resetPasswordEmailCode.submitPassword({ password: newPassword });
        if (!result.error) result = await signIn.finalize();
      }
      if (result.error) {
        setCodeError(result.error.message || 'That code did not work. Check it and try again.');
        setCodeLoading(false);
      }
    } catch (err: any) {
      setCodeError(err?.message || 'Something went wrong. Check your internet and try again.');
      setCodeLoading(false);
    }
  };

  // Signup with Email
  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signupLoading || signupGoogleLoading) return;
    setSignupLoading(true);
    setSignupErrorMsg('');

    try {
      const res = await signupWithEmail(signupEmail, signupPassword, signupName);
      if (res.error) {
        setSignupErrorMsg(res.error.userMessage || res.error.message || 'Registration failed. Please try again.');
        setSignupLoading(false);
      } else if (res.needsVerification) {
        const sent = await signUp.verifications.sendEmailCode();
        setSignupLoading(false);
        if (sent.error) setSignupErrorMsg(sent.error.message || 'We could not send the code. Please try again.');
        else openCodeStep('signup');
      }
      // Otherwise the account is ready and the redirect above runs
    } catch (err: any) {
      setSignupErrorMsg(err?.message || 'Registration failed. Please try again.');
      setSignupLoading(false);
    }
  };

  // Signup with Google
  const handleGoogleSignup = async () => {
    if (signupLoading || signupGoogleLoading) return;
    setSignupGoogleLoading(true);
    setSignupErrorMsg('');

    try {
      const res = await loginWithGoogle('/onboarding');
      if (res?.error) {
        setSignupErrorMsg(res.error.userMessage || res.error.message || 'Unable to connect to Google Sign-Up.');
        setSignupGoogleLoading(false);
      } else {
        if (googleSignupTimeoutRef.current) clearTimeout(googleSignupTimeoutRef.current);
        googleSignupTimeoutRef.current = setTimeout(() => {
          setSignupGoogleLoading(false);
          setSignupErrorMsg('Redirection to Google took longer than expected. Please try again.');
        }, 8000);
      }
    } catch (err: any) {
      setSignupErrorMsg(err?.message || 'Unable to connect to Google Sign-Up.');
      setSignupGoogleLoading(false);
    }
  };

  // Forgot Password submission
  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotLoading) return;
    setForgotLoading(true);
    setForgotError('');

    try {
      if (!signIn) {
        setForgotError('Authentication service is initializing. Please try again.');
        return;
      }

      const createRes = await signIn.create({
        identifier: forgotEmail.trim(),
      });

      if (createRes.error) {
        setForgotError(createRes.error.message || 'Unable to locate account with that email address.');
        return;
      }

      const resetRes = await signIn.resetPasswordEmailCode.sendCode();
      if (resetRes.error) {
        setForgotError(resetRes.error.message || 'Failed to send password reset code. Please try again.');
        return;
      }

      openCodeStep('reset');
    } catch (err: any) {
      const clerkErr = err?.errors?.[0];
      setForgotError(clerkErr?.longMessage || clerkErr?.message || err?.message || 'Something went wrong. Please check your network connection.');
    } finally {
      setForgotLoading(false);
    }
  };

  const busyIn = loginLoading || loginGoogleLoading;
  const busyUp = signupLoading || signupGoogleLoading;

  // A tap before Clerk has loaded is kept and runs as soon as it is ready
  const [isGoogleQueued, setIsGoogleQueued] = useState(false);
  const startGoogle = isSignUp ? handleGoogleSignup : handleGoogleLogin;
  useEffect(() => {
    if (!isGoogleQueued || authLoading) return;
    setIsGoogleQueued(false);
    if (!user) startGoogle();
    // Runs only when Clerk becomes ready or the button is tapped
  }, [isGoogleQueued, authLoading]);
  const isGoogleBusy = isGoogleQueued || loginGoogleLoading || signupGoogleLoading;

  const inputCls =
    'w-full pl-11 pr-4 py-2.5 sm:py-3 rounded-xl border border-slate-300 md:border-slate-200 bg-slate-50/60 text-base md:text-sm text-slate-900 font-medium placeholder:text-slate-500 md:placeholder:text-slate-400 outline-none focus:outline-none focus-visible:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:bg-white transition-all disabled:opacity-60';
  const labelCls = 'block text-xs font-bold text-slate-700 mb-1 sm:mb-1.5';
  const primaryBtn =
    'w-full h-[52px] md:h-auto md:py-3 rounded-[14px] md:rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-[0.99] disabled:bg-slate-500 md:disabled:bg-slate-300 text-white font-bold text-base md:text-sm shadow-lg shadow-brand-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer';
  const googleBtn =
    'w-full py-2.5 sm:py-3 px-4 rounded-xl ring-1 ring-slate-200 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-800 font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-3 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer';

  const Alert = ({ tone, children }: { tone: 'error' | 'success'; children: React.ReactNode }) => (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`p-3 rounded-xl text-xs font-semibold flex items-start gap-2 ring-1 ${
        tone === 'error' ? 'bg-rose-50 ring-rose-200 text-rose-800' : 'bg-emerald-50 ring-emerald-200 text-emerald-800'
      }`}
    >
      {tone === 'error' ? (
        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
      ) : (
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
      )}
      <span>{children}</span>
    </div>
  );

  const Divider = ({ label }: { label: string }) => (
    <div className="relative py-1 max-md:hidden">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-slate-200" />
      </div>
      <div className="relative flex justify-center">
        <span className="bg-white px-3 text-[11px] text-slate-400 font-semibold">{label}</span>
      </div>
    </div>
  );

  const slides = [
    { accent: 'Verified', rest: 'shift-wise PYQs', desc: 'Real exam questions with official answers and clear explanations', art: 'pyq' },
    { accent: 'Never miss', rest: 'a form', desc: 'Start date, last date and fee for every live government form', art: 'form' },
    { accent: 'Practise', rest: 'like the real exam', desc: 'CBT mocks with the same timer, palette and marking scheme', art: 'mock' },
    { accent: 'Track', rest: 'your progress', desc: 'Accuracy, speed, weak topics and your daily streak', art: 'stats' },
  ] as const;
  const [slide, setSlide] = useState(0);
  const [slidePaused, setSlidePaused] = useState(false);
  useEffect(() => {
    // The slides show from tablet size up
    if (slidePaused || !window.matchMedia('(min-width: 768px)').matches) return;
    const t = setInterval(() => setSlide((i) => (i + 1) % 4), 3500);
    return () => clearInterval(t);
  }, [slidePaused]);

  const SlideArt = ({ art }: { art: string }) => {
    if (art === 'pyq')
      return (
        <div className="w-[270px] rounded-2xl bg-white p-4 shadow-xl shadow-brand-900/10 ring-1 ring-slate-200">
          <div className="flex items-center justify-between text-[10px] font-semibold">
            <span className="text-slate-500">SSC CGL · Tier 1 · Shift 2</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"><BadgeCheck className="w-3 h-3" /> Verified</span>
          </div>
          <p className="mt-2.5 text-[13px] font-semibold text-slate-900 leading-snug">Who is known as the Father of the Indian Constitution?</p>
          <div className="mt-2.5 space-y-1.5 text-[11px] font-medium">
            <span className="block px-3 py-1.5 rounded-lg ring-1 ring-slate-200 text-slate-600">A. Jawaharlal Nehru</span>
            <span className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-emerald-50 ring-1 ring-emerald-300 text-emerald-800">B. B. R. Ambedkar <CheckCircle2 className="w-3.5 h-3.5" /></span>
            <span className="block px-3 py-1.5 rounded-lg ring-1 ring-slate-200 text-slate-600">C. Sardar Patel</span>
          </div>
        </div>
      );
    if (art === 'form')
      return (
        <div className="w-[260px] space-y-2.5">
          {[
            { t: 'RRB NTPC 2026', d: '20 Jan', f: '₹500', c: 'bg-rose-50 text-rose-600' },
            { t: 'SSC CGL 2026', d: '02 Feb', f: '₹100', c: 'bg-indigo-50 text-indigo-600' },
            { t: 'IBPS PO 2026', d: '14 Feb', f: '₹850', c: 'bg-sky-50 text-sky-600' },
          ].map((x, i) => (
            <div key={x.t} className={`flex items-center gap-3 rounded-2xl bg-white p-3 shadow-lg shadow-brand-900/10 ring-1 ring-slate-200 ${i === 1 ? 'ml-6' : ''}`}>
              <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${x.c}`}><BellRing className="w-4 h-4" /></span>
              <span className="flex-1 min-w-0">
                <span className="block text-xs font-bold text-slate-900 truncate">{x.t}</span>
                <span className="block text-[10px] text-slate-500">Last date {x.d} · Fee {x.f}</span>
              </span>
            </div>
          ))}
        </div>
      );
    if (art === 'mock')
      return (
        <div className="w-[280px] rounded-2xl bg-white shadow-xl shadow-brand-900/10 ring-1 ring-slate-200 overflow-hidden">
          <div className="flex items-center justify-between bg-brand-950 text-white px-3 py-2 text-[10px] font-semibold">
            <span>Mock Test · Quant</span>
            <span className="px-2 py-0.5 rounded bg-white/10">⏱ 42:18</span>
          </div>
          <div className="p-3 flex gap-3">
            <div className="flex-1 space-y-1.5">
              <span className="block h-2 rounded bg-slate-200 w-full" />
              <span className="block h-2 rounded bg-slate-200 w-4/5" />
              <span className="block mt-2 h-5 rounded-md ring-1 ring-slate-200" />
              <span className="block h-5 rounded-md bg-brand-50 ring-1 ring-brand-300" />
              <span className="block h-5 rounded-md ring-1 ring-slate-200" />
            </div>
            <div className="grid grid-cols-4 gap-1 content-start">
              {Array.from({ length: 16 }).map((_, i) => (
                <span key={i} className={`w-4 h-4 rounded text-[8px] ${[0, 1, 2, 4, 5, 8].includes(i) ? 'bg-emerald-500' : i === 6 ? 'bg-violet-500' : i === 3 ? 'bg-rose-400' : 'bg-slate-200'}`} />
              ))}
            </div>
          </div>
        </div>
      );
    return (
      <div className="w-[260px] rounded-2xl bg-white p-4 shadow-xl shadow-brand-900/10 ring-1 ring-slate-200">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Your week</span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 text-[10px] font-bold"><Flame className="w-3 h-3" /> 12-day streak</span>
        </div>
        <div className="mt-3 flex items-end gap-1.5 h-16">
          {[40, 65, 50, 80, 70, 95, 75].map((h, i) => (
            <span key={i} className={`flex-1 rounded-md ${i === 5 ? 'bg-gradient-to-t from-brand-600 to-fuchsia-500' : 'bg-brand-100'}`} style={{ height: `${h}%` }} />
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
          <div className="rounded-lg bg-slate-50 px-2.5 py-1.5"><span className="block text-slate-400">Accuracy</span><span className="font-bold text-emerald-600 text-xs">78%</span></div>
          <div className="rounded-lg bg-slate-50 px-2.5 py-1.5"><span className="block text-slate-400">Mocks taken</span><span className="font-bold text-slate-900 text-xs">14</span></div>
        </div>
      </div>
    );
  };

  const Dots = () => (
    <div className="flex items-center justify-center gap-1.5">
      {slides.map((sl, i) => (
        <button
          key={sl.accent}
          type="button"
          onClick={() => setSlide(i)}
          aria-label={`Show slide ${i + 1}`}
          className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${i === slide ? 'w-6 bg-brand-600' : 'w-1.5 bg-slate-300 hover:bg-slate-400'}`}
        />
      ))}
    </div>
  );

  const phoneTitle = codeFor ? 'One last step' : isForgotPassword ? 'Forgot your password?' : isSignUp ? 'Put your name on this admit card.' : 'Welcome back. Your card is waiting.';
  const phoneError = isSignUp ? signupErrorMsg : loginErrorMsg;

  // The arrow on phones: one step back inside the form, then back to the two buttons
  const handlePhoneBack = () => {
    if (codeFor) setCodeFor(null);
    else if (isForgotPassword) setIsForgotPassword(false);
    else setIsEmailOpen(false);
  };

  return (
    <div className="relative -mb-16 flex min-h-dvh w-full justify-center bg-brand-950 md:mb-0 md:min-h-[calc(100vh-4rem)] md:items-center md:bg-transparent md:bg-gradient-to-br md:from-slate-50 md:via-indigo-50/60 md:to-slate-100 md:p-6 lg:min-h-[calc(100vh-5rem)] lg:p-10">
      <div className="relative flex w-full max-w-md flex-col md:block md:max-w-[1000px] md:overflow-hidden md:rounded-3xl md:bg-white md:shadow-2xl md:shadow-indigo-950/10 md:ring-1 md:ring-slate-200/80">
        {/* ============ PHONE: ADMIT CARD ============ */}
        <div className="shrink-0 text-white md:hidden">
          <div className="flex h-[60px] items-center justify-between pl-5 pr-2">
            <CardScreenLogo />
            {isEmailOpen ? (
              <button type="button" onClick={handlePhoneBack} className="flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-brand-200 active:text-white">
                <ArrowLeft aria-hidden className="h-4 w-4" /> Back
              </button>
            ) : (
              <Link href="/" aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-xl text-brand-200 active:text-white">
                <X aria-hidden className="h-[22px] w-[22px]" />
              </Link>
            )}
          </div>

          {!isEmailOpen || !isSignUp || codeFor ? (
            <h1 className={`px-5 font-display font-extrabold tracking-tight ${isEmailOpen ? 'pb-6 pt-1 text-2xl' : 'pt-2.5 text-[30px] leading-[37px]'}`}>{phoneTitle}</h1>
          ) : (
            <div className="px-5 pb-6 pt-1.5">
              <h1 className="sr-only">Create your free account</h1>
              <AdmitCard name={signupName.trim()} active="name" />
            </div>
          )}

          {!isEmailOpen && (
            <div className="mx-7 mt-9 -rotate-[2.5deg]">
              <div className="relative">
                <div aria-hidden className="absolute inset-0 translate-y-1 rotate-[5deg] rounded-[18px] bg-saffron-400" />
                <AdmitCard
                  biteClass="bg-saffron-400"
                  stub={<><span>PYQs, mock tests and<br />form alerts included</span><Barcode /></>}
                />
              </div>
            </div>
          )}
        </div>

        {!isEmailOpen && (
          <div className="mt-auto flex flex-col gap-3 px-5 pb-[max(1.125rem,env(safe-area-inset-bottom))] pt-10 text-center md:hidden">
            {phoneError && <div className="text-left"><Alert tone="error">{phoneError}</Alert></div>}
            <button type="button" onClick={() => setIsGoogleQueued(true)} disabled={isGoogleBusy} className="flex h-[54px] items-center justify-center gap-3 rounded-[14px] bg-white text-base font-bold text-slate-900 active:bg-brand-50">
              {isGoogleBusy ? (
                <><RotateCcw aria-hidden className="h-5 w-5 animate-spin text-brand-600" /> Opening Google…</>
              ) : (
                <><GoogleIcon className="h-5 w-5 shrink-0" /> Continue with Google</>
              )}
            </button>
            <button type="button" onClick={() => setIsEmailOpen(true)} disabled={isGoogleBusy} className="flex h-[54px] items-center justify-center gap-3 rounded-[14px] border-2 border-brand-500 text-base font-bold text-white active:bg-white/10">
              <Mail aria-hidden className="h-5 w-5" /> Use email
            </button>
            <p className="text-[15px] leading-6 text-brand-100">
              {isSignUp ? 'Been here before?' : 'New to TaiyariBook?'}{' '}
              <button type="button" onClick={() => handleToggleMode(!isSignUp)} className="-my-2.5 py-2.5 font-bold text-saffron-300 underline underline-offset-2">
                {isSignUp ? 'Sign in' : 'Create a free account'}
              </button>
            </p>
            <p className="-mx-3 text-xs leading-[18px] text-brand-200">
              By continuing you agree to our <Link href="/terms" className="underline">Terms</Link> and{' '}
              <Link href="/privacy-policy" className="underline">Privacy Policy</Link>.
            </p>
          </div>
        )}

        <div className="hidden text-center md:block md:px-5 md:pt-9">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900">
            Welcome to Taiyari<span className="text-brand-600">Book</span>
          </h1>
        </div>

        <div className={`md:grid md:grid-cols-2 md:divide-x md:divide-slate-100 md:pb-6 ${isEmailOpen ? 'flex flex-1 flex-col' : 'hidden'}`}>
        {/* ============ ROTATING SHOWCASE (tablet and up) ============ */}
        <aside
          className="relative hidden px-6 md:flex md:flex-col md:justify-center md:py-6 lg:px-10"
          onMouseEnter={() => setSlidePaused(true)}
          onMouseLeave={() => setSlidePaused(false)}
        >
          {/* Desktop: illustration carousel */}
          <div>
            <div className="relative h-[175px] md:h-[290px] flex items-center justify-center">
              <div aria-hidden className="absolute w-40 h-40 md:w-64 md:h-64 rounded-full bg-gradient-to-br from-brand-100 via-indigo-50 to-saffron-100 blur-[2px]" />
              <div aria-hidden className="absolute w-52 h-52 md:w-80 md:h-80 rounded-full border border-dashed border-brand-200" />
              {slides.map((sl, i) => (
                <div
                  key={sl.accent}
                  className={`absolute inset-0 flex items-center justify-center transition-all duration-700 ease-out ${
                    i === slide ? 'opacity-100 translate-x-0 scale-100' : 'opacity-0 translate-x-8 scale-95 pointer-events-none'
                  }`}
                >
                  <div className="scale-[0.68] md:scale-100"><SlideArt art={sl.art} /></div>
                </div>
              ))}
            </div>
            <div className="relative h-[64px] md:h-[84px] md:mt-4">
              {slides.map((sl, i) => (
                <div key={sl.accent} className={`absolute inset-0 text-center transition-all duration-500 ${i === slide ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'}`}>
                  <p className="font-display text-lg md:text-2xl font-extrabold text-slate-900">
                    <span className="text-brand-600">{sl.accent}</span> {sl.rest}
                  </p>
                  <p className="mt-0.5 md:mt-2 text-xs md:text-sm text-slate-500 max-w-xs mx-auto">{sl.desc}</p>
                </div>
              ))}
            </div>
            <div className="mt-1.5 md:mt-4"><Dots /></div>
          </div>

        </aside>

        {/* ============ FORM ============ */}
        <section className="flex flex-1 flex-col rounded-t-[26px] bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-6 md:justify-center md:rounded-none md:px-10 md:py-6 lg:px-12">
          <div>
          <div className="w-full max-w-sm mx-auto">
            {codeFor ? (
              <form onSubmit={handleCodeSubmit} className="space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">Enter your code</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    We sent a code to <strong className="break-all font-semibold text-slate-900">{codeFor === 'signup' ? signupEmail : forgotEmail}</strong>. Look in spam too.
                  </p>
                </div>
                {codeError && <Alert tone="error">{codeError}</Alert>}
                <div>
                  <label htmlFor="email-code" className={labelCls}>Code</label>
                  <input
                    id="email-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    autoFocus
                    maxLength={8}
                    disabled={codeLoading}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    className={`${inputCls} !pl-4 text-center font-display !text-2xl !font-extrabold tracking-[0.35em]`}
                  />
                </div>
                {codeFor === 'reset' && (
                  <div>
                    <label htmlFor="new-password" className={labelCls}>New password</label>
                    <input
                      id="new-password"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      disabled={codeLoading}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className={`${inputCls} !pl-4`}
                    />
                  </div>
                )}
                <button type="submit" disabled={codeLoading} className={primaryBtn}>
                  {codeLoading ? <><RotateCcw className="w-4 h-4 animate-spin" /> Checking…</> : <>Continue <ArrowRight className="w-4 h-4" /></>}
                </button>
                <button type="button" onClick={() => setCodeFor(null)} className="mx-auto hidden text-xs font-bold text-slate-500 hover:text-brand-600 md:block">Back</button>
              </form>
            ) : isForgotPassword && !isSignUp ? (
              <div className="space-y-3 sm:space-y-5">
                <button
                  type="button"
                  onClick={() => setIsForgotPassword(false)}
                  className="hidden md:inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-brand-600 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
                </button>
                <div>
                  <span className="w-12 h-12 rounded-2xl bg-brand-50 ring-1 ring-brand-100 flex items-center justify-center text-brand-600">
                    <KeyRound className="w-6 h-6" />
                  </span>
                  <h2 className="mt-4 font-display text-2xl font-extrabold text-slate-900 tracking-tight">Reset your password</h2>
                  <p className="mt-1 text-sm text-slate-500">Enter your registered email and we’ll send you a reset code.</p>
                </div>

                {forgotError && <Alert tone="error">{forgotError}</Alert>}

                <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="forgot-email" className={labelCls}>Email address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        id="forgot-email"
                        type="email"
                        required
                        autoComplete="email"
                        disabled={forgotLoading}
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="you@example.com"
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <button type="submit" disabled={forgotLoading} className={primaryBtn}>
                    {forgotLoading ? (
                      <><RotateCcw className="w-4 h-4 animate-spin" /> Sending code…</>
                    ) : (
                      <>Send reset code <ArrowRight className="w-4 h-4" /></>
                    )}
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-3 sm:space-y-5">
                {/* Mode toggle */}
                <div className="hidden md:grid grid-cols-2 p-1 rounded-xl bg-slate-100 text-sm font-bold" role="tablist" aria-label="Sign in or create account">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={!isSignUp}
                    onClick={() => handleToggleMode(false)}
                    className={`py-2 rounded-lg transition-all cursor-pointer ${!isSignUp ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isSignUp}
                    onClick={() => handleToggleMode(true)}
                    className={`py-2 rounded-lg transition-all cursor-pointer ${isSignUp ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    Create account
                  </button>
                </div>

                <div className="max-md:!mt-0">
                  <h2 className="font-display text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight">
                    {isSignUp ? 'Create your free account' : 'Sign in to continue'}
                  </h2>
                  <p className="mt-1 hidden text-sm text-slate-500 md:block">
                    {isSignUp ? 'Takes less than a minute.' : 'Good to see you again.'}
                  </p>
                </div>

                {!isSignUp ? (
                  <>
                    {loginErrorMsg && <Alert tone="error">{loginErrorMsg}</Alert>}

                    <button type="button" onClick={() => setIsGoogleQueued(true)} disabled={busyIn || isGoogleBusy} className={`${googleBtn} max-md:hidden`}>
                      {isGoogleBusy ? (
                        <><RotateCcw className="w-4 h-4 animate-spin text-slate-500" /> Connecting to Google…</>
                      ) : (
                        <><GoogleIcon className="w-5 h-5 shrink-0" /> Continue with Google</>
                      )}
                    </button>

                    <Divider label="or sign in with email" />

                    <form onSubmit={handleLoginSubmit} className="space-y-3 sm:space-y-4">
                      <div>
                        <label htmlFor="login-email" className={labelCls}>Email address</label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                          <input
                            id="login-email"
                            type="email"
                            required
                            autoComplete="email"
                            disabled={busyIn}
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            placeholder="you@example.com"
                            className={inputCls}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1 sm:mb-1.5">
                          <label htmlFor="login-password" className="text-xs font-bold text-slate-700">Password</label>
                          <button
                            type="button"
                            onClick={() => {
                              setForgotEmail(loginEmail);
                              setIsForgotPassword(true);
                            }}
                            className="text-xs font-semibold text-brand-600 hover:text-brand-700 cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                          <input
                            id="login-password"
                            type={showLoginPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            disabled={busyIn}
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder="Your password"
                            className={`${inputCls} pr-12`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowLoginPassword(!showLoginPassword)}
                            aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <button type="submit" disabled={busyIn} className={primaryBtn}>
                        {loginLoading ? (
                          <><RotateCcw className="w-4 h-4 animate-spin" /> Signing in…</>
                        ) : (
                          <>Sign in <ArrowRight className="w-4 h-4" /></>
                        )}
                      </button>
                    </form>

                    <p className="text-center text-sm text-slate-500">
                      New to TaiyariBook?{' '}
                      <button type="button" onClick={() => handleToggleMode(true)} className="font-bold text-brand-600 hover:text-brand-700 cursor-pointer">
                        Create a free account
                      </button>
                    </p>
                  </>
                ) : (
                  <>
                    {signupErrorMsg && <Alert tone="error">{signupErrorMsg}</Alert>}

                    <button type="button" onClick={() => setIsGoogleQueued(true)} disabled={busyUp || isGoogleBusy} className={`${googleBtn} max-md:hidden`}>
                      {isGoogleBusy ? (
                        <><RotateCcw className="w-4 h-4 animate-spin text-slate-500" /> Connecting to Google…</>
                      ) : (
                        <><GoogleIcon className="w-5 h-5 shrink-0" /> Sign up with Google</>
                      )}
                    </button>

                    <Divider label="or sign up with email" />

                    <form onSubmit={handleSignupSubmit} className="space-y-3 sm:space-y-4">
                      <div>
                        <label htmlFor="signup-name" className={labelCls}>Full name</label>
                        <div className="relative">
                          <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                          <input
                            id="signup-name"
                            type="text"
                            required
                            autoComplete="name"
                            disabled={busyUp}
                            value={signupName}
                            onChange={(e) => setSignupName(e.target.value)}
                            placeholder="Aman Sharma"
                            className={inputCls}
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="signup-email" className={labelCls}>Email address</label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                          <input
                            id="signup-email"
                            type="email"
                            required
                            autoComplete="email"
                            disabled={busyUp}
                            value={signupEmail}
                            onChange={(e) => setSignupEmail(e.target.value)}
                            placeholder="you@example.com"
                            className={inputCls}
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="signup-password" className={labelCls}>Create password</label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                          <input
                            id="signup-password"
                            type={showSignupPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            autoComplete="new-password"
                            disabled={busyUp}
                            value={signupPassword}
                            onChange={(e) => setSignupPassword(e.target.value)}
                            placeholder="At least 6 characters"
                            className={`${inputCls} pr-12`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowSignupPassword(!showSignupPassword)}
                            aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {signupPassword.length > 0 && (
                          <div className="mt-2 flex items-center gap-2">
                            <div className="flex-1 grid grid-cols-3 gap-1">
                              {[0, 1, 2].map((i) => {
                                const score = signupPassword.length >= 12 ? 3 : signupPassword.length >= 8 ? 2 : signupPassword.length >= 6 ? 1 : 0;
                                const color = score === 3 ? 'bg-emerald-500' : score === 2 ? 'bg-amber-400' : 'bg-rose-400';
                                return <span key={i} className={`h-1 rounded-full ${i < score ? color : 'bg-slate-200'}`} />;
                              })}
                            </div>
                            <span className="text-[11px] font-semibold text-slate-500 w-14 text-right">
                              {signupPassword.length >= 12 ? 'Strong' : signupPassword.length >= 8 ? 'Good' : signupPassword.length >= 6 ? 'Okay' : 'Too short'}
                            </span>
                          </div>
                        )}
                      </div>

                      <button type="submit" disabled={busyUp} className={primaryBtn}>
                        {signupLoading ? (
                          <><RotateCcw className="w-4 h-4 animate-spin" /> Creating account…</>
                        ) : (
                          <>Start free preparation <ArrowRight className="w-4 h-4" /></>
                        )}
                      </button>
                    </form>

                    <p className="text-center text-sm text-slate-500">
                      Already have an account?{' '}
                      <button type="button" onClick={() => handleToggleMode(false)} className="font-bold text-brand-600 hover:text-brand-700 cursor-pointer">
                        Sign in
                      </button>
                    </p>
                  </>
                )}

                <p className="text-center text-[11px] text-slate-400 leading-relaxed">
                  By continuing you agree to our{' '}
                  <Link href="/terms" className="underline hover:text-slate-600">Terms</Link> and{' '}
                  <Link href="/privacy-policy" className="underline hover:text-slate-600">Privacy Policy</Link>.
                </p>
              </div>
            )}
          </div>
          </div>
        </section>
        </div>
      </div>
    </div>
  );
}
