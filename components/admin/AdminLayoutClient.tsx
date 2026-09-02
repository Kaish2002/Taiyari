'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  ShieldCheck, 
  BarChart3, 
  Layers, 
  FileQuestion, 
  Clock, 
  Sparkles, 
  BookOpen, 
  HelpCircle, 
  ArrowLeft,
  FolderPlus,
  UploadCloud,
  FileCheck,
  LogOut,
  Globe,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

export function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, user, isAdmin, loading, logout } = useAuth();
  const [devBypass, setDevBypass] = useState(false);

  const navGroups: NavGroup[] = [
    {
      label: 'Platform Core',
      items: [
        { name: 'Overview & KPIs', href: '/admin', icon: BarChart3 },
        { name: 'Exams & Categories', href: '/admin/exams', icon: Layers },
      ]
    },
    {
      label: 'Content Management',
      items: [
        { name: 'Practice Sets', href: '/admin/practice-sets', icon: FolderPlus, badge: 'New' },
        { name: 'Mock Tests', href: '/admin/mock-tests', icon: Clock },
        { name: 'Question Bank', href: '/admin/questions', icon: FileQuestion },
        { name: 'PYQ AI Processing', href: '/admin/pyqs', icon: Sparkles, badge: 'AI' },
        { name: 'Bulk Import Wizard', href: '/admin/questions/import', icon: UploadCloud },
      ]
    },
    {
      label: 'Resources & Services',
      items: [
        { name: 'Live Government Forms', href: '/admin/live-forms', icon: FileCheck },
        { name: 'Current Affairs & Videos', href: '/admin/current-affairs', icon: Sparkles },
        { name: 'Study Materials', href: '/admin/study-material', icon: BookOpen },
        { name: 'Support & Question Reports', href: '/admin/support', icon: HelpCircle },
      ]
    }
  ];

  const handleLogout = async () => {
    await logout();
    router.push('/auth/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Verifying Admin Privileges...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin && !devBypass) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-6 shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-900">Admin Privileges Required</h2>
            <p className="text-xs text-slate-500">
              {user ? (
                <>Signed in as <strong className="text-slate-700">{user.email}</strong>, which does not have administrator access.</>
              ) : (
                'You must be signed in with an administrator account to access this area.'
              )}
            </p>
          </div>

          <div className="space-y-2 pt-2">
            <Link
              href="/auth/login?redirect=/admin"
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center space-x-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Sign In with Admin Account</span>
            </Link>

            {process.env.NODE_ENV === 'development' && (
              <button
                type="button"
                onClick={() => setDevBypass(true)}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-sm transition-all"
              >
                Continue in Local Dev Mode (Bypass)
              </button>
            )}

            <Link
              href="/"
              className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs block hover:bg-slate-50"
            >
              Return to Homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/70 flex flex-col">
      
      {/* Top Admin Bar */}
      <header className="bg-slate-900 text-white px-6 h-16 flex items-center justify-between border-b border-slate-800 shrink-0 sticky top-0 z-30">
        <div className="flex items-center space-x-4">
          <Link href="/" className="flex items-center space-x-2 text-xs font-bold text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span>Exit to Site</span>
          </Link>
          <span className="text-slate-600">|</span>
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-700 bg-white flex items-center justify-center shrink-0">
              <img src="/logo.png" alt="TaiyariBook Logo" className="w-full h-full object-cover" />
            </div>
            <span className="text-sm font-black tracking-tight">TaiyariBook Content Administration</span>
          </div>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-xl bg-purple-600/30 hover:bg-purple-600 text-purple-200 hover:text-white border border-purple-500/40 text-xs font-bold flex items-center space-x-1.5 transition-all shadow-xs"
            title="Open Live Web in New Tab"
          >
            <Globe className="w-3.5 h-3.5 text-purple-300" />
            <span>Preview Web</span>
            <ExternalLink className="w-3 h-3 opacity-70" />
          </a>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold hidden sm:inline-flex">
            Live DB Connected
          </span>
          <span className="text-slate-400 font-medium hidden md:inline">{profile?.email || user?.email}</span>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-200 transition-colors flex items-center space-x-1"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden lg:inline text-[11px] font-bold">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main 2-Column Admin Shell */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row gap-8">
        
        {/* Sidebar Nav */}
        <aside className="w-full md:w-64 shrink-0 space-y-4">
          <div className="bg-white p-3.5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            {navGroups.map((group, gIdx) => (
              <div key={group.label} className="space-y-1">
                <div className="px-3 pt-1 pb-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  {group.label}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.name}</span>
                      </div>
                      {item.badge && (
                        <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-extrabold ${
                          isActive ? 'bg-white/20 text-white' : 'bg-brand-50 text-brand-600'
                        }`}>
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
                {gIdx < navGroups.length - 1 && <div className="border-t border-slate-100 my-2 pt-1" />}
              </div>
            ))}

            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <div className="px-3 text-[10px] font-black uppercase tracking-wider text-slate-400">
                Live Web Preview
              </div>
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-purple-50 hover:text-purple-700 transition-all group"
              >
                <div className="flex items-center space-x-2.5">
                  <Globe className="w-4 h-4 text-purple-500" />
                  <span>Homepage</span>
                </div>
                <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-purple-600" />
              </a>
              <a
                href="/current-affairs"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-purple-50 hover:text-purple-700 transition-all group"
              >
                <div className="flex items-center space-x-2.5">
                  <Sparkles className="w-4 h-4 text-purple-500" />
                  <span>Current Affairs</span>
                </div>
                <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-purple-600" />
              </a>
              <a
                href="/mock-tests"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-purple-50 hover:text-purple-700 transition-all group"
              >
                <div className="flex items-center space-x-2.5">
                  <Clock className="w-4 h-4 text-purple-500" />
                  <span>Mock Tests</span>
                </div>
                <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-purple-600" />
              </a>
            </div>

          </div>
        </aside>

        {/* Dynamic Admin Workspace */}
        <main className="flex-1 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm min-h-[600px]">
          {children}
        </main>

      </div>

    </div>
  );
}

export default AdminLayoutClient;
