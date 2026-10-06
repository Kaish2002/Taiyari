'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ShieldCheck,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  LogOut,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';
import { supabase } from '@/lib/supabase/client';
import { verifyAdminTotpCode, getAdminMfaStatus, getSafeAdminRedirect } from '@/lib/admin/mfa';

export function AdminMfaVerifyClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = getSafeAdminRedirect(searchParams.get('redirect'));

  const { user, isAdmin, isSuperAdmin, loading: authLoading, logout, refreshMfa, refreshSession } = useAuth();

  const [factorId, setFactorId] = useState<string | null>(null);
  const [initLoading, setInitLoading] = useState(true);
  const [initError, setInitError] = useState('');

  const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [verifySuccess, setVerifySuccess] = useState(false);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Check user status and retrieve active TOTP factor
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      const loginUrl = `/auth/login?redirect=${encodeURIComponent('/admin/mfa-verify')}`;
      router.replace(loginUrl);
      return;
    }

    if (!isAdmin && !isSuperAdmin) {
      router.replace('/dashboard?error=unauthorized');
      return;
    }

    const checkMfaFactor = async () => {
      setInitLoading(true);
      setInitError('');

      try {
        const { data: status, error: statusErr } = await getAdminMfaStatus(supabase);
        if (statusErr) throw statusErr;

        // If user already achieved AAL2, forward them immediately
        if (status?.currentLevel === 'aal2') {
          router.replace(redirectParam);
          return;
        }

        // If user has not enrolled any TOTP factor, route to setup
        if (!status?.isEnrolled || !status.verifiedFactorId) {
          const setupUrl = `/admin/mfa-setup?redirect=${encodeURIComponent(redirectParam)}`;
          router.replace(setupUrl);
          return;
        }

        setFactorId(status.verifiedFactorId);
      } catch (err: any) {
        setInitError(err?.message || 'Failed to check Multi-Factor Authentication status.');
      } finally {
        setInitLoading(false);
      }
    };

    checkMfaFactor();
  }, [user, isAdmin, authLoading, redirectParam, router]);

  // Handle digit inputs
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

  // Submit code to Supabase Auth challengeAndVerify
  const handleVerifyCode = async (codeToVerify?: string) => {
    const code = (codeToVerify || otpCode.join('')).trim();
    if (code.length !== 6 || !factorId) {
      setVerifyError('Please enter the complete 6-digit code from Google Authenticator.');
      return;
    }

    setVerifyLoading(true);
    setVerifyError('');

    try {
      const res = await verifyAdminTotpCode(supabase, factorId, code);
      if (res.error) {
        setVerifyError(res.error.message || 'Invalid verification code. Please check your authenticator app.');
        setVerifyLoading(false);
      } else {
        setVerifySuccess(true);
        await refreshMfa();
        await refreshSession();

        setTimeout(() => {
          window.location.href = redirectParam;
        }, 800);
      }
    } catch (err: any) {
      setVerifyError(err?.message || 'Verification failed. Please try again.');
      setVerifyLoading(false);
    }
  };

  if (authLoading || initLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Verifying Admin Security Level...
          </p>
        </div>
      </div>
    );
  }

  if (initError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-black text-white">MFA Challenge Error</h2>
            <p className="text-xs text-slate-400">{initError}</p>
          </div>
          <div className="pt-2 space-y-2">
            <button
              onClick={() => window.location.reload()}
              className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center space-x-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry</span>
            </button>
            <button
              onClick={() => logout()}
              className="w-full py-2.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 font-bold text-xs transition-all cursor-pointer flex items-center justify-center space-x-2"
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
      {/* Ambient background glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.12)_0%,transparent_60%)] pointer-events-none" />

      {/* Verification Card */}
      <div className="relative w-full max-w-md bg-slate-900 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden p-6 sm:p-8 space-y-6 z-10">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-brand-500/10 border border-brand-500/30 text-brand-400 flex items-center justify-center mx-auto shadow-md">
            <KeyRound className="w-7 h-7" />
          </div>

          <h1 className="text-2xl font-black text-white tracking-tight">
            Two-Step Verification
          </h1>

          <p className="text-xs sm:text-sm text-slate-400">
            Enter the 6-digit verification code generated by your <strong>Google Authenticator</strong> app.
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
              <div className="font-bold text-sm text-emerald-200">Identity Verified!</div>
              <div>Upgrading session to AAL2 and entering admin dashboard...</div>
            </div>
          </div>
        )}

        {/* 6-box OTP Input */}
        <div className="space-y-4">
          <div className="flex justify-center items-center gap-2 sm:gap-2.5">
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
                className="w-12 h-14 sm:w-13 sm:h-15 text-center text-2xl sm:text-3xl font-black bg-slate-950 border-2 border-slate-700 rounded-xl text-white focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-all disabled:opacity-50"
                autoFocus={idx === 0}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => handleVerifyCode()}
            disabled={verifyLoading || verifySuccess || otpCode.join('').length !== 6}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-500 active:scale-[0.99] disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold text-sm shadow-lg shadow-brand-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer"
          >
            {verifyLoading ? (
              <>
                <RotateCcw className="w-4 h-4 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <span>Verify & Continue</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

        {/* User Account / Exit */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span className="truncate max-w-[200px]" title={user?.email || ''}>
            Admin: <strong>{user?.email}</strong>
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
