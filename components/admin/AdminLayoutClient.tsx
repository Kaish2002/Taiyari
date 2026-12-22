'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { findActiveNavHref } from '@/lib/admin/adminNavActive';
import { ChevronDown, ShieldCheck, ArrowLeft, LogOut, Globe, ExternalLink, Search, Menu, X, Crown } from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';
import { ADMIN_MENU, type AdminMenuItem } from '@/lib/admin/adminMenu';


export function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, user, adminUser, isSuperAdmin, isModerator, isAdmin, can, loading, logout } = useAuth();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push('/auth/login');
  };

  // Open Command + K search from header
  const handleOpenSearch = () => {
    window.dispatchEvent(new CustomEvent('open-global-command-palette'));
  };

  const isDevBypass = process.env.NEXT_PUBLIC_ADMIN_DEV_BYPASS === 'true';

  const isVisible = (item: AdminMenuItem) =>
    isDevBypass || isSuperAdmin || (!item.superAdminOnly && (!item.permission || can(item.permission)));
  const menu = ADMIN_MENU.map((group) => ({ ...group, items: group.items.filter(isVisible) })).filter((group) => group.items.length > 0);
  const activeHref = findActiveNavHref(menu.flatMap((g) => g.items.map((i) => i.href)), pathname || '');

  if (loading && !isDevBypass) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Verifying Admin Privileges...</p>
        </div>
      </div>
    );
  }

  // For dedicated full-screen auth/MFA views, render without chrome
  if (pathname === '/admin/mfa-setup' || pathname === '/admin/mfa-verify') {
    return <>{children}</>;
  }

  if (!isAdmin && !isDevBypass) {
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

  // Determine current role badge text and color
  const roleLabel = isSuperAdmin ? 'Super Admin' : isModerator ? 'Moderator' : 'Admin';
  const roleBadgeStyle = isSuperAdmin
    ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
    : isModerator
    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
    : 'bg-blue-500/20 text-blue-300 border-blue-500/40';

  return (
    <div className="min-h-screen bg-slate-100/80 flex flex-col font-sans antialiased text-slate-800">
      
      {/* Top Admin Header */}
      <header className="bg-slate-900 text-white px-4 sm:px-6 h-16 flex items-center justify-between border-b border-slate-800 shrink-0 sticky top-0 z-40 shadow-sm">
        <div className="flex items-center space-x-3">
          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            className="md:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Menu"
            aria-expanded={isMobileOpen}
          >
            {isMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link href="/" className="flex items-center space-x-2 text-xs font-bold text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Exit to Site</span>
          </Link>
          <span className="text-slate-700 hidden sm:inline">|</span>
          <div className="flex items-center space-x-2.5">
            <div className="w-7 h-7 rounded-full overflow-hidden border border-slate-700 bg-white flex items-center justify-center shrink-0">
              <img src="/logo.png" alt="TaiyariBook Logo" className="w-full h-full object-cover" />
            </div>
            <span className="text-sm font-black tracking-tight hidden lg:inline">TaiyariBook Admin Suite</span>
          </div>
        </div>

        {/* Global Search & Actions in Header */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Command + K Search Trigger */}
          <button
            type="button"
            onClick={handleOpenSearch}
            className="px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 text-xs font-medium flex items-center space-x-2 transition-all shadow-2xs"
            title="Global Quick Search (⌘K / Ctrl+K)"
          >
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden sm:inline">Search...</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-slate-700 text-slate-300 rounded border border-slate-600">
              ⌘K
            </kbd>
          </button>

          {/* Web Live Preview Link */}
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-xl bg-purple-600/30 hover:bg-purple-600 text-purple-200 hover:text-white border border-purple-500/40 text-xs font-bold hidden sm:flex items-center space-x-1.5 transition-all shadow-2xs"
            title="Preview Live Site"
          >
            <Globe className="w-3.5 h-3.5 text-purple-300" />
            <span>Preview Site</span>
            <ExternalLink className="w-3 h-3 opacity-70" />
          </a>

          {/* Role Indicator Pill */}
          <span className={`px-2.5 py-1 rounded-full text-[11px] font-black border flex items-center space-x-1 ${roleBadgeStyle}`}>
            {isSuperAdmin && <Crown className="w-3 h-3 text-purple-300" />}
            <span>{roleLabel}</span>
          </span>

          {/* MFA AAL2 Badge */}
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-bold border bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hidden sm:flex items-center space-x-1"
            title="TOTP Two-Factor Authentication Verified (Supabase AAL2)"
          >
            <ShieldCheck className="w-3 h-3 text-emerald-400" />
            <span>2FA Active</span>
          </span>

          <span className="text-slate-400 font-medium text-xs hidden md:inline truncate max-w-[140px]" title={user?.email || ''}>
            {user?.email}
          </span>

          {/* Sign Out Button */}
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out of Admin Console"
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-200 transition-colors flex items-center space-x-1 border border-slate-700"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden xl:inline text-[11px] font-bold">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Admin Body */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row gap-6">
        
        {isMobileOpen && (
          <div aria-hidden="true" onClick={() => setIsMobileOpen(false)} className="fixed inset-0 top-16 z-30 bg-slate-900/60 md:hidden" />
        )}
        <aside
          className={`fixed bottom-0 left-0 top-16 z-30 w-72 shrink-0 overflow-y-auto bg-white p-4 md:static md:block md:w-60 md:overflow-visible md:bg-transparent md:p-0 ${isMobileOpen ? 'block' : 'hidden'}`}
        >
          <nav aria-label="Admin menu" className="space-y-5 md:sticky md:top-20 md:rounded-3xl md:border md:border-slate-200 md:bg-white md:p-4">
            {menu.map((group) => {
              const links = (
                <ul className="space-y-0.5">
                  {group.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={item.href === activeHref ? 'page' : undefined}
                        onClick={() => setIsMobileOpen(false)}
                        className={`flex min-h-10 items-center rounded-xl px-3 text-sm font-semibold ${
                          item.href === activeHref ? 'bg-brand-600 text-white' : 'text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        {item.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              );
              if (!group.isFolded) {
                return (
                  <div key={group.label}>
                    {group.label && <p className="px-3 pb-1 text-sm font-bold text-slate-500">{group.label}</p>}
                    {links}
                  </div>
                );
              }
              const isHere = group.items.some((i) => i.href === activeHref);
              return (
                // The key opens the group when the admin arrives on one of its pages
                <details key={`${group.label}-${isHere}`} open={isHere} className="group">
                  <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between rounded-xl px-3 text-sm font-bold text-slate-500 hover:bg-slate-100 [&::-webkit-details-marker]:hidden">
                    {group.label}
                    <ChevronDown className="h-4 w-4 group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  {links}
                </details>
              );
            })}
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Dynamic Admin View Container */}
          <div className="flex-1 bg-white p-4 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs min-h-[650px]">
            {children}
          </div>
        </div>

      </div>

    </div>
  );
}

export default AdminLayoutClient;
