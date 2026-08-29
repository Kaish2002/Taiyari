'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Mail, Lock, ArrowRight, RotateCcw, AlertCircle } from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get('redirect');
  const errorParam = searchParams.get('error');

  const { loginWithEmail } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState(
    errorParam === 'unauthorized' ? 'Access denied. Admin privileges are required to view that page.' : ''
  );
  const [loading, setLoading] = useState(false);

  const handleSuccessfulLogin = (profileRole?: string) => {
    const isUserAdmin = profileRole === 'admin';
    const destination = (redirectParam && (redirectParam.startsWith('/admin') ? isUserAdmin : true))
      ? redirectParam
      : (isUserAdmin ? '/admin' : '/dashboard');
    window.location.href = destination;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    const res = await loginWithEmail(email, password);
    if (res.error) {
      setErrorMsg(res.error.userMessage || res.error.message || 'Login failed. Please check your credentials.');
      setLoading(false);
    } else {
      handleSuccessfulLogin(res.profile?.role);
    }
  };

  return (
    <div className="clay-card max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl space-y-6">
      
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="w-14 h-14 rounded-full overflow-hidden shadow-md shadow-brand-500/20 mx-auto border border-slate-100 bg-white">
          <img src="/logo.png" alt="TaiyariBook Official Logo" className="w-full h-full object-cover" />
        </div>
        <h2 className="text-2xl font-black text-slate-900">Welcome to TaiyariBook</h2>
        <p className="text-xs text-slate-500">Log in to track your preparation streak and test scores</p>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aspirant@example.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 transition-all text-slate-900 font-medium"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Password
            </label>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-10 pr-12 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 transition-all text-slate-900 font-medium"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-700 font-semibold p-1"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:bg-slate-300 text-white font-bold text-sm shadow-md shadow-brand-500/20 transition-all flex items-center justify-center space-x-2"
        >
          {loading ? (
            <>
              <RotateCcw className="w-4 h-4 animate-spin" />
              <span>Authenticating...</span>
            </>
          ) : (
            <>
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Footer Link */}
      <p className="text-center text-xs text-slate-500">
        Don't have an account?{' '}
        <Link href="/auth/signup" className="text-brand-600 font-bold hover:underline">
          Register Free
        </Link>
      </p>

    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <Suspense fallback={<div className="p-8 text-center text-xs font-bold text-slate-400">Loading Login...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}

