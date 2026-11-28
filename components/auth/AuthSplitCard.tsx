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
  KeyRound
} from 'lucide-react';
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
      const targetDestination =
        typeof redirectParam === 'string' && isSafeInternalRedirect(redirectParam)
          ? redirectParam
          : '/dashboard';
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

  return (
    <div className="w-full flex items-center justify-center p-3 sm:p-6 lg:p-8 select-none">
      
      {/* Outer Card Container */}
      <div className="relative w-full max-w-[1000px] min-h-[620px] bg-white rounded-3xl md:rounded-[2.25rem] shadow-2xl shadow-indigo-950/10 border border-slate-200/80 overflow-hidden">
        
        {/* ========================================================================= */}
        {/* DESKTOP / TABLET SLIDING SPLIT-PANEL (md and above) */}
        {/* ========================================================================= */}
        <div className="hidden md:block w-full h-full min-h-[620px] relative">

          {/* ----------------------------------------------------------------------- */}
          {/* FORM 1: SIGN IN (Left 50%) */}
          {/* ----------------------------------------------------------------------- */}
          <div 
            className={`absolute top-0 left-0 w-1/2 h-full flex flex-col justify-center px-8 lg:px-12 py-8 z-10 transition-all duration-700 ease-in-out ${
              isSignUp 
                ? 'opacity-0 pointer-events-none translate-x-10 scale-95' 
                : 'opacity-100 pointer-events-auto translate-x-0 scale-100'
            }`}
          >
            {isForgotPassword ? (
              /* Forgot Password Inline View */
              <div className="space-y-4 max-w-sm mx-auto w-full animate-in fade-in slide-in-from-left-2 duration-200">
                <button
                  type="button"
                  onClick={() => setIsForgotPassword(false)}
                  className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-brand-600 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </button>

                <div className="text-center space-y-1.5">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mx-auto text-brand-600 shadow-xs">
                    <KeyRound className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-black text-slate-900 tracking-tight">Reset Password</h3>
                  <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
                    Enter your registered email to receive instructions to reset your password.
                  </p>
                </div>

                {forgotError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start space-x-2 animate-in fade-in duration-200">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{forgotError}</span>
                  </div>
                )}

                {forgotSuccess && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start space-x-2 animate-in fade-in duration-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{forgotSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleForgotPasswordSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="email"
                        required
                        disabled={forgotLoading}
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="aspirant@example.com"
                        className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 transition-all text-slate-900 font-medium disabled:opacity-60"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-[0.99] disabled:bg-slate-300 text-white font-bold text-sm shadow-md shadow-brand-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    {forgotLoading ? (
                      <>
                        <RotateCcw className="w-4 h-4 animate-spin" />
                        <span>Sending Link...</span>
                      </>
                    ) : (
                      <>
                        <span>Send Reset Link</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            ) : (
              /* Standard Sign In Form */
              <div className="space-y-4 max-w-sm mx-auto w-full">
                
                {/* Official Brand Logo & Header */}
                <div className="text-center space-y-1.5">
                  <div className="flex items-center justify-center space-x-2 mb-1">
                    <div className="w-10 h-10 rounded-full overflow-hidden shadow-sm shadow-brand-500/20 border border-slate-100 bg-white flex items-center justify-center shrink-0">
                      <img 
                        src="/logo.png" 
                        alt="TaiyariBook Official Logo" 
                        className="w-full h-full object-cover" 
                      />
                    </div>
                    <span className="text-xl font-black tracking-tight text-slate-900 leading-none">
                      Taiyari <span className="text-brand-600">Book</span>
                    </span>
                  </div>
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">Welcome Back</h2>
                  <p className="text-xs text-slate-500">Log in to track your preparation streak and test scores</p>
                </div>

                {/* Error Banner */}
                {loginErrorMsg && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start space-x-2 animate-in fade-in duration-200">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{loginErrorMsg}</span>
                  </div>
                )}

                {/* Google Sign In Button */}
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loginLoading || loginGoogleLoading}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 font-bold text-sm shadow-2xs hover:shadow-xs transition-all flex items-center justify-center space-x-3 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loginGoogleLoading ? (
                    <>
                      <RotateCcw className="w-4 h-4 animate-spin text-slate-500" />
                      <span>Connecting to Google...</span>
                    </>
                  ) : (
                    <>
                      <GoogleIcon className="w-4 h-4 shrink-0" />
                      <span>Continue with Google</span>
                    </>
                  )}
                </button>

                {/* Divider */}
                <div className="relative my-2">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200" />
                  </div>
                  <div className="relative flex justify-center text-[10px] uppercase">
                    <span className="bg-white px-3 text-slate-400 font-bold tracking-wider">
                      Or sign in with email
                    </span>
                  </div>
                </div>

                {/* Form Fields */}
                <form onSubmit={handleLoginSubmit} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="email"
                        required
                        disabled={loginLoading || loginGoogleLoading}
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="aspirant@example.com"
                        className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 transition-all text-slate-900 font-medium disabled:opacity-60"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotEmail(loginEmail);
                          setIsForgotPassword(true);
                        }}
                        className="text-[11px] font-semibold text-brand-600 hover:text-brand-700 transition-colors cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type={showLoginPassword ? 'text' : 'password'}
                        required
                        disabled={loginLoading || loginGoogleLoading}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-12 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 transition-all text-slate-900 font-medium disabled:opacity-60"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-2 text-slate-400 hover:text-slate-700 p-1 transition-colors cursor-pointer"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loginLoading || loginGoogleLoading}
                    className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-[0.99] disabled:bg-slate-300 text-white font-bold text-sm shadow-md shadow-brand-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer mt-1"
                  >
                    {loginLoading ? (
                      <>
                        <RotateCcw className="w-4 h-4 animate-spin" />
                        <span>Authenticating...</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In with Email</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>

              </div>
            )}
          </div>

          {/* ----------------------------------------------------------------------- */}
          {/* FORM 2: SIGN UP (Right 50%) */}
          {/* ----------------------------------------------------------------------- */}
          <div 
            className={`absolute top-0 right-0 w-1/2 h-full flex flex-col justify-center px-8 lg:px-12 py-8 z-10 transition-all duration-700 ease-in-out ${
              isSignUp 
                ? 'opacity-100 pointer-events-auto translate-x-0 scale-100' 
                : 'opacity-0 pointer-events-none -translate-x-10 scale-95'
            }`}
          >
            <div className="space-y-4 max-w-sm mx-auto w-full">
              
              {/* Official Brand Logo & Header */}
              <div className="text-center space-y-1.5">
                <div className="flex items-center justify-center space-x-2 mb-1">
                  <div className="w-10 h-10 rounded-full overflow-hidden shadow-sm shadow-brand-500/20 border border-slate-100 bg-white flex items-center justify-center shrink-0">
                    <img 
                      src="/logo.png" 
                      alt="TaiyariBook Official Logo" 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                  <span className="text-xl font-black tracking-tight text-slate-900 leading-none">
                    Taiyari <span className="text-brand-600">Book</span>
                  </span>
                </div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Create Free Account</h2>
                <p className="text-xs text-slate-500">Join thousands of aspirants preparing on Taiyari Book</p>
              </div>

              {/* Alerts */}
              {signupErrorMsg && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start space-x-2 animate-in fade-in duration-200">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{signupErrorMsg}</span>
                </div>
              )}

              {signupSuccessMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start space-x-2 animate-in fade-in duration-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{signupSuccessMsg}</span>
                </div>
              )}

              {/* Google Sign Up Button */}
              <button
                type="button"
                onClick={handleGoogleSignup}
                disabled={signupLoading || signupGoogleLoading}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 font-bold text-sm shadow-2xs hover:shadow-xs transition-all flex items-center justify-center space-x-3 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {signupGoogleLoading ? (
                  <>
                    <RotateCcw className="w-4 h-4 animate-spin text-slate-500" />
                    <span>Connecting to Google...</span>
                  </>
                ) : (
                  <>
                    <GoogleIcon className="w-4 h-4 shrink-0" />
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              {/* Divider */}
              <div className="relative my-2">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-[10px] uppercase">
                  <span className="bg-white px-3 text-slate-400 font-bold tracking-wider">
                    Or register with email
                  </span>
                </div>
              </div>

              {/* Form Fields */}
              <form onSubmit={handleSignupSubmit} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      disabled={signupLoading || signupGoogleLoading}
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      placeholder="Aman Sharma"
                      className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 transition-all text-slate-900 font-medium disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      required
                      disabled={signupLoading || signupGoogleLoading}
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="aspirant@example.com"
                      className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 transition-all text-slate-900 font-medium disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Create Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type={showSignupPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      disabled={signupLoading || signupGoogleLoading}
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full pl-10 pr-12 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 transition-all text-slate-900 font-medium disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPassword(!showSignupPassword)}
                      aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-2 text-slate-400 hover:text-slate-700 p-1 transition-colors cursor-pointer"
                    >
                      {showSignupPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={signupLoading || signupGoogleLoading}
                  className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-[0.99] disabled:bg-slate-300 text-white font-bold text-sm shadow-md shadow-brand-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer mt-1"
                >
                  {signupLoading ? (
                    <>
                      <RotateCcw className="w-4 h-4 animate-spin" />
                      <span>Creating account...</span>
                    </>
                  ) : (
                    <>
                      <span>Start Free Preparation</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

            </div>
          </div>

          {/* ----------------------------------------------------------------------- */}
          {/* SLIDING OVERLAY CONTAINER (50% width, translates across card) */}
          {/* ----------------------------------------------------------------------- */}
          <div 
            className={`absolute top-0 left-0 w-1/2 h-full z-20 overflow-hidden transition-all duration-700 ease-in-out shadow-2xl ${
              isSignUp 
                ? 'translate-x-0 rounded-r-[80px] lg:rounded-r-[100px] rounded-l-none' 
                : 'translate-x-full rounded-l-[80px] lg:rounded-l-[100px] rounded-r-none'
            }`}
          >
            {/* Double-width gradient canvas that counter-translates */}
            <div 
              className={`relative -left-full w-[200%] h-full bg-gradient-to-br from-[#3730a3] via-[#4f46e5] to-[#1e1b4b] text-white transition-transform duration-700 ease-in-out flex ${
                isSignUp ? 'translate-x-1/2' : 'translate-x-0'
              }`}
            >
              {/* Subtle ambient decorative shapes inside gradient with cyan & indigo glow */}
              <div className="absolute -top-24 -left-24 w-96 h-96 bg-cyan-400/15 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-indigo-400/20 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.08)_0%,transparent_70%)] pointer-events-none" />

              {/* OVERLAY PANEL 1 (Shown during SIGN UP state, positioned on left of card) */}
              <div 
                className={`w-1/2 h-full flex flex-col items-center justify-center px-10 text-center transition-all duration-700 ease-in-out ${
                  isSignUp ? 'opacity-100 scale-100 translate-x-0' : 'opacity-0 scale-90 -translate-x-8 pointer-events-none'
                }`}
              >
                <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-indigo-100 text-[11px] font-bold tracking-wide uppercase mb-5 shadow-xs">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                  <span>TaiyariBook Aspirant Hub</span>
                </div>

                <h2 className="text-3xl lg:text-4xl font-black tracking-tight text-white mb-3">
                  Welcome Back!
                </h2>

                <p className="text-sm text-indigo-100/90 leading-relaxed max-w-xs mb-7 font-medium">
                  Enter your personal details to use all of site features and resume your learning streak.
                </p>

                <button
                  type="button"
                  onClick={() => handleToggleMode(false)}
                  className="px-9 py-2.5 rounded-full border-2 border-white text-white font-black text-xs tracking-widest uppercase hover:bg-white hover:text-brand-700 active:scale-95 transition-all duration-300 shadow-lg shadow-black/10 cursor-pointer"
                >
                  SIGN IN
                </button>
              </div>

              {/* OVERLAY PANEL 2 (Shown during SIGN IN state, positioned on right of card) */}
              <div 
                className={`w-1/2 h-full flex flex-col items-center justify-center px-10 text-center transition-all duration-700 ease-in-out ${
                  !isSignUp ? 'opacity-100 scale-100 translate-x-0' : 'opacity-0 scale-90 translate-x-8 pointer-events-none'
                }`}
              >
                <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-indigo-100 text-[11px] font-bold tracking-wide uppercase mb-5 shadow-xs">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Start Your Journey</span>
                </div>

                <h2 className="text-3xl lg:text-4xl font-black tracking-tight text-white mb-3">
                  Hello, Friend!
                </h2>

                <p className="text-sm text-indigo-100/90 leading-relaxed max-w-xs mb-7 font-medium">
                  Register with your personal details to use all of site features and achieve exam success.
                </p>

                <button
                  type="button"
                  onClick={() => handleToggleMode(true)}
                  className="px-9 py-2.5 rounded-full border-2 border-white text-white font-black text-xs tracking-widest uppercase hover:bg-white hover:text-brand-700 active:scale-95 transition-all duration-300 shadow-lg shadow-black/10 cursor-pointer"
                >
                  SIGN UP
                </button>
              </div>

            </div>
          </div>

        </div>


        {/* ========================================================================= */}
        {/* MOBILE RESPONSIVE LAYOUT (< md) */}
        {/* ========================================================================= */}
        <div className="block md:hidden p-6 sm:p-8 space-y-5">

          {/* Top Brand Banner with Official Logo */}
          <div className="text-center space-y-1.5">
            <div className="flex items-center justify-center space-x-2 mb-1">
              <div className="w-10 h-10 rounded-full overflow-hidden shadow-sm shadow-brand-500/20 border border-slate-100 bg-white flex items-center justify-center shrink-0">
                <img 
                  src="/logo.png" 
                  alt="TaiyariBook Official Logo" 
                  className="w-full h-full object-cover" 
                />
              </div>
              <span className="text-xl font-black tracking-tight text-slate-900 leading-none">
                Taiyari <span className="text-brand-600">Book</span>
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              {isSignUp ? 'Create Free Account' : 'Welcome to Taiyari Book'}
            </h2>
            <p className="text-xs text-slate-500">
              {isSignUp 
                ? 'Join thousands of aspirants preparing on Taiyari Book' 
                : 'Log in to track your preparation streak and test scores'}
            </p>
          </div>

          {/* Mobile Segmented Toggle Control */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => handleToggleMode(false)}
              className={`py-2 rounded-lg text-xs font-bold transition-all text-center cursor-pointer ${
                !isSignUp 
                  ? 'bg-white text-brand-700 shadow-xs' 
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleToggleMode(true)}
              className={`py-2 rounded-lg text-xs font-bold transition-all text-center cursor-pointer ${
                isSignUp 
                  ? 'bg-white text-brand-700 shadow-xs' 
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Sign Up
            </button>
          </div>

          {/* MOBILE: SIGN IN FORM */}
          {!isSignUp && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {isForgotPassword ? (
                /* Mobile Forgot Password View */
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setIsForgotPassword(false)}
                    className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-brand-600 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Sign In</span>
                  </button>

                  <div className="text-center space-y-1">
                    <h3 className="text-lg font-black text-slate-900">Reset Password</h3>
                    <p className="text-xs text-slate-500">
                      Enter your email to receive a password reset link.
                    </p>
                  </div>

                  {forgotError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start space-x-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span>{forgotError}</span>
                    </div>
                  )}

                  {forgotSuccess && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start space-x-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{forgotSuccess}</span>
                    </div>
                  )}

                  <form onSubmit={handleForgotPasswordSubmit} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          type="email"
                          required
                          disabled={forgotLoading}
                          value={forgotEmail}
                          onChange={(e) => setForgotEmail(e.target.value)}
                          placeholder="aspirant@example.com"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 text-slate-900 font-medium"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={forgotLoading}
                      className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md shadow-brand-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer"
                    >
                      {forgotLoading ? (
                        <>
                          <RotateCcw className="w-4 h-4 animate-spin" />
                          <span>Sending Link...</span>
                        </>
                      ) : (
                        <>
                          <span>Send Reset Link</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                </div>
              ) : (
                /* Mobile Standard Sign In */
                <>
                  {loginErrorMsg && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start space-x-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span>{loginErrorMsg}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={loginLoading || loginGoogleLoading}
                    className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm shadow-2xs transition-all flex items-center justify-center space-x-3 cursor-pointer"
                  >
                    {loginGoogleLoading ? (
                      <>
                        <RotateCcw className="w-4 h-4 animate-spin text-slate-500" />
                        <span>Connecting to Google...</span>
                      </>
                    ) : (
                      <>
                        <GoogleIcon className="w-4 h-4 shrink-0" />
                        <span>Continue with Google</span>
                      </>
                    )}
                  </button>

                  <div className="relative my-2">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200" />
                    </div>
                    <div className="relative flex justify-center text-[10px] uppercase">
                      <span className="bg-white px-3 text-slate-400 font-bold tracking-wider">
                        Or sign in with email
                      </span>
                    </div>
                  </div>

                  <form onSubmit={handleLoginSubmit} className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          type="email"
                          required
                          disabled={loginLoading || loginGoogleLoading}
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          placeholder="aspirant@example.com"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 text-slate-900 font-medium"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Password
                        </label>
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
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          type={showLoginPassword ? 'text' : 'password'}
                          required
                          disabled={loginLoading || loginGoogleLoading}
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full pl-10 pr-12 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 text-slate-900 font-medium"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPassword(!showLoginPassword)}
                          aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                        >
                          {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loginLoading || loginGoogleLoading}
                      className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md shadow-brand-500/20 transition-all flex items-center justify-center space-x-2 mt-2 cursor-pointer"
                    >
                      {loginLoading ? (
                        <>
                          <RotateCcw className="w-4 h-4 animate-spin" />
                          <span>Authenticating...</span>
                        </>
                      ) : (
                        <>
                          <span>Sign In with Email</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                </>
              )}
            </div>
          )}

          {/* MOBILE: SIGN UP FORM */}
          {isSignUp && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {signupErrorMsg && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{signupErrorMsg}</span>
                </div>
              )}

              {signupSuccessMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{signupSuccessMsg}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleSignup}
                disabled={signupLoading || signupGoogleLoading}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm shadow-2xs transition-all flex items-center justify-center space-x-3 cursor-pointer"
              >
                {signupGoogleLoading ? (
                  <>
                    <RotateCcw className="w-4 h-4 animate-spin text-slate-500" />
                    <span>Connecting to Google...</span>
                  </>
                ) : (
                  <>
                    <GoogleIcon className="w-4 h-4 shrink-0" />
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              <div className="relative my-2">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-[10px] uppercase">
                  <span className="bg-white px-3 text-slate-400 font-bold tracking-wider">
                    Or register with email
                  </span>
                </div>
              </div>

              <form onSubmit={handleSignupSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type="text"
                      required
                      disabled={signupLoading || signupGoogleLoading}
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      placeholder="Aman Sharma"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 text-slate-900 font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type="email"
                      required
                      disabled={signupLoading || signupGoogleLoading}
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="aspirant@example.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 text-slate-900 font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Create Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type={showSignupPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      disabled={signupLoading || signupGoogleLoading}
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full pl-10 pr-12 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 text-slate-900 font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPassword(!showSignupPassword)}
                      aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                    >
                      {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={signupLoading || signupGoogleLoading}
                  className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md shadow-brand-500/20 transition-all flex items-center justify-center space-x-2 mt-2 cursor-pointer"
                >
                  {signupLoading ? (
                    <>
                      <RotateCcw className="w-4 h-4 animate-spin" />
                      <span>Creating account...</span>
                    </>
                  ) : (
                    <>
                      <span>Start Free Preparation</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
