'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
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
  Sparkles,
  KeyRound,
  BadgeCheck,
  BellRing,
  Flame,
  LineChart,
} from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/lib/context/AuthContext';
import { useSignIn } from '@clerk/nextjs';
import { isSafeInternalRedirect, getSafeRedirect } from '@/lib/security/redirectValidation';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/rbac';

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

interface AuthSplitCardProps {
  initialMode?: 'signin' | 'signup';
}

export function AuthSplitCard({ initialMode = 'signin' }: AuthSplitCardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get('redirect') || searchParams.get('next');
  const errorParam = searchParams.get('error');

  const { profile, user, isAdmin, loading: authLoading, loginWithEmail, signupWithEmail, loginWithGoogle, logout } = useAuth();
  const { signIn } = useSignIn();

  // Authentication mode: false = Sign In, true = Sign Up
  const [isSignUp, setIsSignUp] = useState<boolean>(initialMode === 'signup');

  // Forgot Password inline view state
  const [isForgotPassword, setIsForgotPassword] = useState<boolean>(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState('');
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
  const [signupSuccessMsg, setSignupSuccessMsg] = useState('');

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
  const getInitialError = () => {
    if (errorParam === 'unauthorized') {
      return 'You do not have administrative privileges to access that area.';
    }
    return '';
  };
  const [loginErrorMsg, setLoginErrorMsg] = useState(getInitialError());
  const [signupErrorMsg, setSignupErrorMsg] = useState('');

  // If user is already authenticated, route away from auth cards immediately once auth & profile are settled
  useEffect(() => {
    if (!authLoading && user) {
      if (!profile) return; // Wait until profile state has genuinely resolved

      const isOnboarded = profile.onboarding_completed === true;
      const isUserAdmin = user.email?.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase() || isAdmin;
      const safeRedirect = isSafeInternalRedirect(redirectParam) ? redirectParam : null;

      if (!isOnboarded && !isUserAdmin) {
        window.location.href = '/onboarding';
      } else if (isUserAdmin) {
        window.location.href = safeRedirect && safeRedirect.startsWith('/admin') ? safeRedirect : '/admin';
      } else if (safeRedirect && !safeRedirect.startsWith('/onboarding') && !safeRedirect.startsWith('/admin')) {
        window.location.href = safeRedirect;
      } else {
        window.location.href = '/dashboard';
      }
    }
  }, [user, profile, isAdmin, authLoading, redirectParam]);

  // Mode switcher with shallow URL update (no page reload)
  const handleToggleMode = (signUpState: boolean) => {
    setIsSignUp(signUpState);
    setIsForgotPassword(false);
    setLoginErrorMsg('');
    setSignupErrorMsg('');
    setSignupSuccessMsg('');

    // Update URL query/path without refreshing
    const targetPath = signUpState ? '/auth/signup' : '/auth/login';
    const params = searchParams.toString();
    const newUrl = params ? `${targetPath}?${params}` : targetPath;
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', newUrl);
    }
  };

  // Redirect handler for successful login
  const handleSuccessfulLogin = (profileData?: any) => {
    const isUserAdmin = loginEmail.trim().toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase() || isAdmin;
    const isOnboarded = profileData?.onboarding_completed === true;

    if (!isOnboarded && !isUserAdmin) {
      window.location.href = '/onboarding';
      return;
    }

    const safeRedirect = isSafeInternalRedirect(redirectParam) ? redirectParam : null;
    const destination = (safeRedirect && (safeRedirect.startsWith('/admin') ? isUserAdmin : true))
      ? (safeRedirect.startsWith('/admin') && !isUserAdmin ? '/dashboard' : safeRedirect)
      : (isUserAdmin ? '/admin' : '/dashboard');
    window.location.href = destination;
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
      } else {
        handleSuccessfulLogin(res?.profile);
      }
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
      const targetDestination = redirectParam && isSafeInternalRedirect(redirectParam) ? redirectParam : '/dashboard';
      const res = await loginWithGoogle(targetDestination);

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

  // Signup with Email
  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signupLoading || signupGoogleLoading) return;
    setSignupLoading(true);
    setSignupErrorMsg('');
    setSignupSuccessMsg('');

    try {
      const res = await signupWithEmail(signupEmail, signupPassword, signupName);
      if (res?.error) {
        setSignupErrorMsg(res.error.userMessage || res.error.message || 'Registration failed. Please try again.');
        setSignupLoading(false);
      } else {
        setSignupSuccessMsg('Account created successfully! Directing to onboarding setup...');
        window.location.href = '/onboarding';
      }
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
    setSignupSuccessMsg('');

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
    setForgotSuccess('');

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

      setForgotSuccess('A password reset code has been sent to your email address.');
    } catch (err: any) {
      const clerkErr = err?.errors?.[0];
      setForgotError(clerkErr?.longMessage || clerkErr?.message || err?.message || 'Something went wrong. Please check your network connection.');
    } finally {
      setForgotLoading(false);
    }
  };

  const busyIn = loginLoading || loginGoogleLoading;
  const busyUp = signupLoading || signupGoogleLoading;

  const inputCls =
    'w-full pl-11 pr-4 py-2.5 sm:py-3 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-slate-900 font-medium placeholder:text-slate-400 outline-none focus:outline-none focus-visible:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:bg-white transition-all disabled:opacity-60';
  const labelCls = 'block text-xs font-bold text-slate-700 mb-1 sm:mb-1.5';
  const primaryBtn =
    'w-full py-2.5 sm:py-3 rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-[0.99] disabled:bg-slate-300 text-white font-bold text-sm shadow-lg shadow-brand-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer';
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
    <div className="relative sm:py-1">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-slate-200" />
      </div>
      <div className="relative flex justify-center">
        <span className="bg-white px-3 text-[11px] text-slate-400 font-semibold">{label}</span>
      </div>
    </div>
  );

  const benefits = [
    { icon: BadgeCheck, title: 'Verified shift-wise PYQs', desc: 'Official answers with clear explanations' },
    { icon: LineChart, title: 'Track scores and streaks', desc: 'See accuracy, speed and weak topics' },
    { icon: BellRing, title: 'Live form alerts', desc: 'Never miss a last date or fee deadline' },
  ];

  return (
    <div className="relative w-full min-h-[calc(100vh-3.5rem)] sm:min-h-[calc(100vh-4rem)] lg:min-h-[calc(100vh-5rem)] overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-800 text-white flex items-stretch lg:items-center">
      <div aria-hidden className="pointer-events-none absolute -top-32 -right-32 w-[34rem] h-[34rem] rounded-full bg-saffron-400/20 blur-3xl tb-drift" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-32 w-[30rem] h-[30rem] rounded-full bg-fuchsia-500/20 blur-3xl tb-drift" />
      <div aria-hidden className="pointer-events-none absolute top-1/3 left-1/2 w-[28rem] h-[28rem] rounded-full bg-indigo-400/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_75%)]" />

      <div className="relative w-full max-w-6xl mx-auto sm:px-6 lg:px-8 pt-5 [@media(min-height:780px)]:pt-7 sm:py-12 lg:py-16 flex flex-col sm:grid lg:grid-cols-[1.05fr_0.95fr] gap-5 sm:gap-8 lg:gap-14 sm:items-center">

        {/* ============ BRAND SIDE ============ */}
        <aside className="min-w-0 px-5 sm:px-0">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 ring-1 ring-white/15 text-xs font-semibold backdrop-blur">
            <Sparkles className="w-3.5 h-3.5 text-saffron-300" /> {isSignUp ? 'Free account · takes 1 minute' : 'Welcome back, aspirant'}
          </span>
          <h1 className="sm:mt-4 font-display text-[24px] sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.05]">
            {isSignUp ? (
              <>Your selection <br className="hidden sm:block" />starts <span className="bg-gradient-to-r from-saffron-300 via-amber-200 to-orange-300 bg-clip-text text-transparent">right here.</span></>
            ) : (
              <>Pick up right <br className="hidden sm:block" />where <span className="bg-gradient-to-r from-saffron-300 via-amber-200 to-orange-300 bg-clip-text text-transparent">you left off.</span></>
            )}
          </h1>
          <p className="sm:hidden mt-1.5 text-[13px] text-white/65">
            {isSignUp ? 'Save questions, track mocks, get form alerts.' : 'Your saved questions, scores and streak are waiting.'}
          </p>
          <div className="sm:hidden hidden [@media(min-height:780px)]:flex mt-4 gap-2">
            {[['50+', 'Exams'], ['15K+', 'Verified PYQs'], ['₹0', 'To start']].map(([v, l]) => (
              <span key={l} className="flex-1 rounded-xl bg-white/[0.08] ring-1 ring-white/15 px-3 py-2">
                <span className="block font-display text-base font-extrabold leading-none">{v}</span>
                <span className="block mt-1 text-[10px] text-white/60">{l}</span>
              </span>
            ))}
          </div>
          <p className="mt-4 text-sm sm:text-lg text-white/70 max-w-lg hidden sm:block">
            {isSignUp
              ? 'Save tough questions, track every mock and get alerts the day a new government form opens.'
              : 'Your saved questions, mock scores and streak are exactly where you left them.'}
          </p>

          <div className="mt-5 hidden sm:flex flex-wrap gap-2">
            {benefits.map((b) => {
              const Icon = b.icon;
              return (
                <span key={b.title} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.08] ring-1 ring-white/15 text-xs font-semibold text-white/90">
                  <Icon className="w-3.5 h-3.5 text-saffron-300" /> {b.title}
                </span>
              );
            })}
          </div>

          {/* Floating product stage */}
          <div className="relative mt-10 h-[250px] hidden lg:block">
            <div className="absolute left-0 top-4 w-[290px] rounded-2xl bg-white text-slate-900 p-4 shadow-2xl shadow-black/40 -rotate-3 tb-float">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-slate-500">SSC CGL · Tier 1 · Shift 2</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
                  <BadgeCheck className="w-3 h-3" /> Verified
                </span>
              </div>
              <p className="mt-2.5 text-sm font-semibold leading-snug">Who is known as the “Father of the Indian Constitution”?</p>
              <div className="mt-2.5 space-y-1.5 text-xs font-medium">
                <span className="block px-3 py-1.5 rounded-lg ring-1 ring-slate-200 text-slate-600">A. Jawaharlal Nehru</span>
                <span className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-emerald-50 ring-1 ring-emerald-300 text-emerald-800">B. B. R. Ambedkar <CheckCircle2 className="w-3.5 h-3.5" /></span>
              </div>
            </div>
            <div className="absolute left-[318px] top-0 w-[230px] rounded-2xl bg-white text-slate-900 p-4 shadow-2xl shadow-black/40 rotate-3 tb-float" style={{ animationDelay: '1.4s' }}>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Your week</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 text-[11px] font-bold">
                  <Flame className="w-3 h-3" /> 12 days
                </span>
              </div>
              <div className="mt-3 flex items-end gap-1.5 h-14">
                {[40, 65, 50, 80, 70, 95, 75].map((h, i) => (
                  <span key={i} className={`flex-1 rounded-md ${i === 5 ? 'bg-gradient-to-t from-brand-600 to-fuchsia-500' : 'bg-brand-100'}`} style={{ height: `${h}%` }} />
                ))}
              </div>
              <div className="mt-2 flex justify-between text-[11px]"><span className="text-slate-400">Accuracy</span><span className="font-bold text-emerald-600">78%</span></div>
            </div>
            <div className="absolute left-[170px] top-[178px] inline-flex items-center gap-2.5 rounded-2xl bg-brand-950/80 ring-1 ring-white/15 backdrop-blur px-4 py-3 shadow-2xl tb-float" style={{ animationDelay: '0.7s' }}>
              <span className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-300 flex items-center justify-center"><BellRing className="w-4 h-4" /></span>
              <span>
                <span className="block text-[11px] text-white/60">New live form</span>
                <span className="block text-sm font-bold">RRB NTPC · last date 20 Jan</span>
              </span>
            </div>
          </div>

          <div className="mt-6 hidden sm:flex items-center gap-6 text-sm">
            {[['50+', 'exams'], ['15K+', 'verified questions'], ['₹0', 'to start']].map(([v, l]) => (
              <span key={l} className="text-white/60"><span className="font-display text-xl font-extrabold text-white mr-1">{v}</span>{l}</span>
            ))}
          </div>
        </aside>

        {/* ============ FORM CARD ============ */}
        <section className="relative w-full sm:max-w-md sm:mx-auto lg:mr-0 lg:ml-auto flex-1 sm:flex-none flex flex-col">
          <div aria-hidden className="hidden sm:block absolute -inset-[3px] rounded-[30px] bg-gradient-to-br from-saffron-300 via-fuchsia-500 to-brand-500 opacity-80 blur-[2px]" />
          <div aria-hidden className="hidden sm:block absolute -inset-6 rounded-[40px] bg-gradient-to-br from-saffron-400/30 via-fuchsia-500/30 to-brand-500/30 blur-2xl" />
          <div className="relative flex-1 sm:flex-none rounded-t-[28px] sm:rounded-[28px] bg-white text-slate-900 px-5 pt-3 pb-6 sm:px-8 sm:py-9 shadow-[0_-12px_40px_rgba(0,0,0,0.25)] sm:shadow-2xl sm:shadow-black/40">
            <span aria-hidden className="sm:hidden block mx-auto mb-4 w-10 h-1 rounded-full bg-slate-200" />
          <div className="w-full max-w-sm mx-auto">
            {isForgotPassword && !isSignUp ? (
              <div className="space-y-3 sm:space-y-5">
                <button
                  type="button"
                  onClick={() => setIsForgotPassword(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-brand-600 transition-colors cursor-pointer"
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
                {forgotSuccess && <Alert tone="success">{forgotSuccess}</Alert>}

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
                <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 text-sm font-bold" role="tablist" aria-label="Sign in or create account">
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

                <div className="hidden sm:block">
                  <h2 className="font-display text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight">
                    {isSignUp ? 'Create your free account' : 'Sign in to TaiyariBook'}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {isSignUp ? 'Takes less than a minute.' : 'Good to see you again.'}
                  </p>
                </div>

                {!isSignUp ? (
                  <>
                    {loginErrorMsg && <Alert tone="error">{loginErrorMsg}</Alert>}

                    <button type="button" onClick={handleGoogleLogin} disabled={busyIn} className={googleBtn}>
                      {loginGoogleLoading ? (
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
                    {signupSuccessMsg && <Alert tone="success">{signupSuccessMsg}</Alert>}

                    <button type="button" onClick={handleGoogleSignup} disabled={busyUp} className={googleBtn}>
                      {signupGoogleLoading ? (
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
  );
}
