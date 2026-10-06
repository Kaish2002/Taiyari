'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ShieldCheck,
  Smartphone,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  RotateCcw,
  LogOut,
  ArrowRight,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';
import { supabase } from '@/lib/supabase/client';
import { enrollAdminTotp, verifyAdminTotpCode, TotpEnrollmentData, getAdminMfaStatus, getSafeAdminRedirect } from '@/lib/admin/mfa';

export function AdminMfaSetupClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = getSafeAdminRedirect(searchParams.get('redirect'));

  const { user, profile, isAdmin, isSuperAdmin, loading: authLoading, logout, refreshMfa, refreshSession } = useAuth();

  const [enrollment, setEnrollment] = useState<TotpEnrollmentData | null>(null);
  const [initLoading, setInitLoading] = useState(true);
  const [initError, setInitError] = useState('');

  const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [verifySuccess, setVerifySuccess] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Check user status and initiate native TOTP enrollment
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      const loginUrl = `/auth/login?redirect=${encodeURIComponent('/admin/mfa-setup')}`;
      router.replace(loginUrl);
      return;
    }

    if (!isAdmin && !isSuperAdmin) {
      router.replace('/dashboard?error=unauthorized');
      return;
    }

    // Check if user is already enrolled, verified, or at AAL2
    const checkExistingMfa = async () => {
      setInitLoading(true);
      setInitError('');

      try {
        const { data: status, error: statusErr } = await getAdminMfaStatus(supabase);
        if (statusErr) {
          setInitError(statusErr.message || 'Failed to check Multi-Factor Authentication status.');
          setInitLoading(false);
          return;
        }

        // 1. If already elevated to AAL2, forward immediately
        if (status?.currentLevel === 'aal2') {
          router.replace(redirectParam);
          return;
        }

        // 2. CASE A: If a verified factor already exists, route to verification challenge (do not attempt enrollment)
        if (status?.isEnrolled && status?.verifiedFactorId) {
          const verifyUrl = `/admin/mfa-verify?redirect=${encodeURIComponent(redirectParam)}`;
          router.replace(verifyUrl);
          return;
        }

        // 3. CASE B & C: Unverified factor or no factor -> enrollAdminTotp will safely clean up any unverified factor and enroll
        const res = await enrollAdminTotp(supabase, 'TaiyariBook Admin Authenticator', {
          userEmail: user.email || undefined,
        });
        if (res.error) {
          setInitError(res.error.message || 'Failed to initialize TOTP enrollment.');
        } else if (res.data) {
          setEnrollment(res.data);
        }
      } catch (err: any) {
        setInitError(err?.message || 'Error communicating with Supabase Auth.');
      } finally {
        setInitLoading(false);
      }
    };

    checkExistingMfa();
  }, [user, isAdmin, authLoading, redirectParam, router]);

  // Handle OTP digit changes
  const handleDigitChange = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, '');
    if (!cleaned && value !== '') return;

    const newCode = [...otpCode];

    if (cleaned.length > 1) {
      // Pasted multi-digit code
      const digits = cleaned.slice(0, 6).split('');
      for (let i = 0; i < 6; i++) {
        newCode[i] = digits[i] || '';
      }
      setOtpCode(newCode);
      const nextFocus = Math.min(digits.length, 5);
      inputRefs.current[nextFocus]?.focus();

      if (digits.length === 6) {
        handleVerifyCode(newCode.join(''));
      }
      return;
    }

    newCode[index] = cleaned;
    setOtpCode(newCode);

    if (cleaned && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto submit when all 6 digits entered
    const fullCode = newCode.join('');
    if (fullCode.length === 6) {
      handleVerifyCode(fullCode);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpCode[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;

    const newCode = [...otpCode];
    const digits = pasted.split('');
    for (let i = 0; i < 6; i++) {
      newCode[i] = digits[i] || '';
    }
    setOtpCode(newCode);
    const nextFocus = Math.min(digits.length, 5);
    inputRefs.current[nextFocus]?.focus();

    if (pasted.length === 6) {
      handleVerifyCode(pasted);
    }
  };

  // Copy secret key helper
  const handleCopySecret = () => {
    if (!enrollment?.secret) return;
    navigator.clipboard.writeText(enrollment.secret);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 3000);
  };

  // Submit code to Supabase Auth challengeAndVerify
  const handleVerifyCode = async (codeToVerify?: string) => {
    const code = (codeToVerify || otpCode.join('')).trim();
    if (code.length !== 6 || !enrollment?.factorId) {
      setVerifyError('Please enter the complete 6-digit code from Google Authenticator.');
      return;
    }

    setVerifyLoading(true);
    setVerifyError('');

    try {
      const res = await verifyAdminTotpCode(supabase, enrollment.factorId, code);
      if (res.error) {
        setVerifyError(res.error.message || 'Invalid 6-digit code. Please ensure your device clock is accurate.');
        setVerifyLoading(false);
      } else {
        setVerifySuccess(true);
        await refreshMfa();
        await refreshSession();

        setTimeout(() => {
          window.location.href = redirectParam;
        }, 1200);
      }
    } catch (err: any) {
      setVerifyError(err?.message || 'Verification failed. Please try again.');
      setVerifyLoading(false);
    }
  };

  if (authLoading || initLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 px-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-slate-800 border border-slate-700 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Initializing Mandatory Admin MFA...
          </p>
        </div>
      </div>
    );
  }

  if (initError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 px-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-slate-800 border border-slate-700 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-black text-white">MFA Setup Error</h2>
            <p className="text-xs text-slate-400">{initError}</p>
          </div>
          <div className="pt-2 space-y-2">
            <button
              onClick={() => window.location.reload()}
              className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center space-x-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry Setup</span>
            </button>
            <button
              onClick={() => logout()}
              className="w-full py-2.5 rounded-xl border border-slate-700 hover:bg-slate-700/50 text-slate-300 font-bold text-xs transition-all cursor-pointer flex items-center justify-center space-x-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center px-4 py-8 antialiased selection:bg-brand-500 selection:text-white">
      {/* Background radial glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.15)_0%,transparent_60%)] pointer-events-none" />

      {/* Main Container */}
      <div className="relative w-full max-w-xl bg-slate-900 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden p-6 sm:p-10 space-y-7 z-10">
        
        {/* Header with Brand & Shield */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/30 text-brand-300 text-[11px] font-bold tracking-wide uppercase shadow-xs">
            <ShieldCheck className="w-3.5 h-3.5 text-brand-400" />
            <span>Administrator Security Protocol</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Enable Two-Factor Authentication
          </h1>

          <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
            Mandatory TOTP Multi-Factor Authentication is required to protect the TaiyariBook Administrator Control Center.
          </p>
        </div>

        {/* Status Alerts */}
        {verifyError && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-start space-x-2.5 animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{verifyError}</span>
          </div>
        )}

        {verifySuccess && (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-start space-x-2.5 animate-in fade-in duration-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-sm text-emerald-200">TOTP Multi-Factor Enabled!</div>
              <div>Upgrading session to AAL2 and redirecting to admin dashboard...</div>
            </div>
          </div>
        )}

        {/* Steps Grid */}
        <div className="space-y-6">
          
          {/* Step 1: Download Authenticator */}
          <div className="flex items-start space-x-3.5 p-3.5 rounded-2xl bg-slate-800/60 border border-slate-800">
            <div className="w-7 h-7 rounded-xl bg-brand-500/20 text-brand-400 font-black text-xs flex items-center justify-center shrink-0 border border-brand-500/30">
              1
            </div>
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-slate-200 flex items-center space-x-1.5">
                <Smartphone className="w-3.5 h-3.5 text-brand-400" />
                <span>Open Authenticator App</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Use <strong>Google Authenticator</strong>, <strong>Microsoft Authenticator</strong>, or <strong>1Password</strong> on your mobile phone.
              </p>
            </div>
          </div>

          {/* Step 2: Scan QR Code & Secret */}
          <div className="flex flex-col items-center space-y-4 p-5 rounded-2xl bg-slate-800/60 border border-slate-800">
            <div className="w-full flex items-center justify-between text-xs font-bold text-slate-200">
              <div className="flex items-center space-x-2">
                <span className="w-6 h-6 rounded-lg bg-brand-500/20 text-brand-400 font-black text-[11px] flex items-center justify-center border border-brand-500/30">
                  2
                </span>
                <span>Scan QR Code with Authenticator</span>
              </div>
            </div>

            {/* QR Code Canvas */}
            {(enrollment?.qrCode || enrollment?.qrCodeSvg) && (
              <div className="p-3 bg-white rounded-2xl border border-slate-700 shadow-xl inline-flex items-center justify-center w-52 h-52 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={enrollment.qrCode || enrollment.qrCodeSvg}
                  alt="TaiyariBook Admin Google Authenticator QR Code"
                  width={192}
                  height={192}
                  className="w-full h-full object-contain select-none rounded-lg"
                />
              </div>
            )}

            {/* Secret key fallback */}
            {enrollment?.secret && (
              <div className="w-full space-y-1.5 text-center">
                <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  Or enter secret key manually
                </div>
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300">
                  <span className="truncate select-all">{enrollment.secret}</span>
                  <button
                    type="button"
                    onClick={handleCopySecret}
                    className="ml-2 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
                    title="Copy Secret Key"
                  >
                    {copiedSecret ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Step 3: Verify 6-digit Code */}
          <div className="space-y-3 p-5 rounded-2xl bg-slate-800/60 border border-slate-800">
            <div className="flex items-center space-x-2 text-xs font-bold text-slate-200">
              <span className="w-6 h-6 rounded-lg bg-brand-500/20 text-brand-400 font-black text-[11px] flex items-center justify-center border border-brand-500/30">
                3
              </span>
              <span>Enter 6-Digit Code to Confirm</span>
            </div>

            {/* 6-box Input */}
            <div className="flex justify-center items-center gap-2 sm:gap-3 pt-1">
              {otpCode.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  value={digit}
                  disabled={verifyLoading || verifySuccess}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  onPaste={handlePaste}
                  className="w-11 h-13 sm:w-13 sm:h-15 text-center text-xl sm:text-2xl font-black bg-slate-950 border-2 border-slate-700 rounded-xl text-white focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-all disabled:opacity-50"
                  autoFocus={idx === 0}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleVerifyCode()}
              disabled={verifyLoading || verifySuccess || otpCode.join('').length !== 6}
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-500 active:scale-[0.99] disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-brand-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer mt-2"
            >
              {verifyLoading ? (
                <>
                  <RotateCcw className="w-4 h-4 animate-spin" />
                  <span>Verifying Code...</span>
                </>
              ) : (
                <>
                  <span>Activate 2FA & Access Admin</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

        </div>

        {/* Footer info & Logout */}
        <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span className="truncate max-w-[220px]" title={user?.email || ''}>
            Signed in as <strong>{user?.email}</strong>
          </span>
          <button
            type="button"
            onClick={() => logout()}
            className="text-slate-400 hover:text-rose-400 transition-colors flex items-center space-x-1 cursor-pointer font-medium"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

      </div>

    </div>
  );
}
