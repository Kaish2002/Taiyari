'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { findActiveNavHref } from '@/lib/admin/adminNavActive';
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
  ExternalLink,
  Users,
  Shield,
  Sliders,
  History,
  LayoutTemplate,
  Search,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Crown,
  Lock,
  CheckSquare,
  FileText,
  Bell,
  Image as ImageIcon,
  LayoutGrid,
  Library,
  BookOpenCheck,
  Newspaper,
} from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';
import { AdminPermissionId } from '@/lib/types';

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  requiredPermission?: AdminPermissionId;
  superAdminOnly?: boolean;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

export function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { profile, user, adminUser, isSuperAdmin, isModerator, isAdmin, can, loading, logout } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const navGroups: NavGroup[] = [
    {
      label: 'Overview',
      items: [
        { name: 'Dashboard', href: '/admin', icon: BarChart3 },
      ],
    },
    {
      label: 'Exams',
      items: [
        { name: 'Exams & Taxonomy', href: '/admin/exams', icon: Layers, requiredPermission: 'manage_exams' },
        { name: 'Exam Content Hub', href: '/admin/content/exams', icon: LayoutGrid, requiredPermission: 'manage_content' },
        { name: 'Exam Guides', href: '/admin/exam-guides', icon: BookOpen, requiredPermission: 'manage_exams' },
      ],
    },
    {
      label: 'Questions',
      items: [
        { name: 'Question Bank', href: '/admin/content/exams?tab=questions', icon: FileQuestion, requiredPermission: 'manage_questions' },
        { name: 'Upload Questions', href: '/admin/questions/import', icon: UploadCloud, requiredPermission: 'manage_questions' },
        { name: 'Review Queue', href: '/admin/content/review', icon: CheckSquare, requiredPermission: 'manage_content' },
      ],
    },
    {
      label: 'Tests & PYQs',
      items: [
        { name: 'Mock Tests', href: '/admin/content/exams?tab=mocks', icon: Clock, requiredPermission: 'manage_content' },
        { name: 'Practice Sets', href: '/admin/content/exams?tab=practice', icon: FolderPlus, requiredPermission: 'manage_content' },
        { name: 'PYQ Papers & PDFs', href: '/admin/content/exams?tab=pyqs', icon: FileText, requiredPermission: 'manage_content' },
        { name: 'PYQ AI Import', href: '/admin/pyqs', icon: Sparkles, badge: 'AI', requiredPermission: 'manage_content' },
        { name: 'PYQ Library', href: '/admin/pyqs/manage', icon: Library, requiredPermission: 'manage_content' },
      ],
    },
    {
      label: 'Learning Content',
      items: [
        { name: 'Study Materials', href: '/admin/study-material', icon: BookOpenCheck, requiredPermission: 'manage_content' },
        { name: 'Current Affairs', href: '/admin/current-affairs', icon: Newspaper, requiredPermission: 'manage_content' },
      ],
    },
    {
      label: 'Recruitment',
      items: [
        { name: 'Live Govt Forms', href: '/admin/live-forms', icon: FileCheck, badge: 'Live', requiredPermission: 'manage_recruitments' },
      ],
    },
    {
      label: 'Website',
      items: [
        { name: 'Homepage Banners', href: '/admin/website/hero', icon: LayoutTemplate, requiredPermission: 'manage_hero' },
        { name: 'Notification Strip', href: '/admin/website/notifications', icon: Bell, requiredPermission: 'manage_hero' },
        { name: 'Media Library', href: '/admin/media', icon: ImageIcon, requiredPermission: 'manage_hero' },
        { name: 'Site Settings', href: '/admin/website/settings', icon: Sliders, requiredPermission: 'manage_settings' },
      ],
    },
    {
      label: 'People & Access',
      items: [
        { name: 'Students', href: '/admin/users', icon: Users, requiredPermission: 'manage_users' },
        { name: 'Admins & Moderators', href: '/admin/access/admins', icon: Shield, superAdminOnly: true },
        { name: 'Roles & Permissions', href: '/admin/access/roles', icon: Lock, superAdminOnly: true },
      ],
    },
    {
      label: 'Operations',
      items: [
        { name: 'Support & Reports', href: '/admin/support', icon: HelpCircle, requiredPermission: 'manage_support' },
        { name: 'Activity Log', href: '/admin/activity', icon: History, requiredPermission: 'view_analytics' },
      ],
    },
  ];

  const handleLogout = async () => {
    await logout();
    router.push('/auth/login');
  };

  // Open Command + K search from header
  const handleOpenSearch = () => {
    window.dispatchEvent(new CustomEvent('open-global-command-palette'));
  };

  const isDevBypass = process.env.NEXT_PUBLIC_ADMIN_DEV_BYPASS === 'true';

  // Filter navigation items by role and permissions
  const filteredNavGroups = navGroups.map((group) => {
    const visibleItems = group.items.filter((item) => {
      if (isDevBypass || isSuperAdmin) return true;
      if (item.superAdminOnly) return false;
      if (item.requiredPermission) {
        return can(item.requiredPermission);
      }
      return true;
    });
    return {
      ...group,
      items: visibleItems,
    };
  }).filter((group) => group.items.length > 0);

  // Exactly one highlighted link, including the hub's ?tab= links.
  const activeHref = findActiveNavHref(
    filteredNavGroups.flatMap((g) => g.items.map((i) => i.href)),
    pathname || '',
    searchParams?.get('tab') ?? null
  );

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

  // Compute breadcrumbs from pathname
  const pathSegments = pathname.split('/').filter(Boolean);
  const breadcrumbs = pathSegments.map((segment, idx) => {
    const href = '/' + pathSegments.slice(0, idx + 1).join('/');
    const title = segment.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
    return { title, href };
  });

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
            aria-label="Toggle Navigation Menu"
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
        
        {/* SIDEBAR NAVIGATION (Desktop + Mobile Drawer) */}
        <aside
          className={`
            fixed md:static inset-y-0 left-0 z-30
            ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
            transition-transform duration-300 ease-in-out
            w-72 ${isCollapsed ? 'md:w-20' : 'md:w-72'} shrink-0
            bg-slate-900 md:bg-transparent
            p-4 md:p-0 overflow-y-auto md:overflow-visible
          `}
        >
          {/* Mobile backdrop */}
          {isMobileOpen && (
            <div
              onClick={() => setIsMobileOpen(false)}
              className="fixed inset-0 bg-black/50 md:hidden -z-10"
            />
          )}

          <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs space-y-4 relative">
            
            {/* Collapse/Expand Toggle on Desktop */}
            <button
              type="button"
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="hidden md:flex absolute -right-3 top-6 w-6 h-6 rounded-full bg-white border border-slate-300 text-slate-600 hover:text-brand-600 items-center justify-center shadow-xs transition-transform hover:scale-110"
              title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
            </button>

            {/* Nav Groups */}
            {filteredNavGroups.map((group, gIdx) => (
              <div key={group.label} className="space-y-1">
                {!isCollapsed && (
                  <div className="px-3 pt-1 pb-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                    {group.label}
                  </div>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.href === activeHref;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setIsMobileOpen(false)}
                      title={isCollapsed ? item.name : undefined}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      } ${isCollapsed ? 'justify-center px-2' : ''}`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        {!isCollapsed && <span className="truncate">{item.name}</span>}
                      </div>
                      {!isCollapsed && item.badge && (
                        <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-extrabold ${
                          isActive ? 'bg-white/20 text-white' : 'bg-brand-50 text-brand-600'
                        }`}>
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
                {gIdx < filteredNavGroups.length - 1 && <div className="border-t border-slate-100 my-2 pt-1" />}
              </div>
            ))}

            {/* Quick Live Preview Box */}
            {!isCollapsed && (
              <div className="pt-2 border-t border-slate-100 space-y-1 text-xs">
                <div className="px-3 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Quick Live Links
                </div>
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-purple-50 hover:text-purple-700 transition-colors"
                >
                  <div className="flex items-center space-x-2">
                    <Globe className="w-3.5 h-3.5 text-purple-500" />
                    <span>Home Page</span>
                  </div>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
                <a
                  href="/live-forms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                >
                  <div className="flex items-center space-x-2">
                    <FileCheck className="w-3.5 h-3.5 text-blue-500" />
                    <span>Live Forms Portal</span>
                  </div>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              </div>
            )}

          </div>
        </aside>

        {/* WORKSPACE AREA WITH BREADCRUMBS */}
        <div className="flex-1 flex flex-col min-w-0 space-y-4">
          
          {/* Breadcrumb Navigation Bar */}
          <div className="flex items-center justify-between px-1 text-xs text-slate-500">
            <div className="flex items-center space-x-1.5 overflow-x-auto py-1">
              <Link href="/admin" className="hover:text-brand-600 font-bold">Admin</Link>
              {breadcrumbs.slice(1).map((b, idx) => (
                <React.Fragment key={b.href}>
                  <span className="text-slate-300">/</span>
                  {idx === breadcrumbs.length - 2 ? (
                    <span className="font-extrabold text-slate-900">{b.title}</span>
                  ) : (
                    <Link href={b.href} className="hover:text-brand-600 font-medium">
                      {b.title}
                    </Link>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Dynamic Admin View Container */}
          <main className="flex-1 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs min-h-[650px]">
            {children}
          </main>
        </div>

      </div>

    </div>
  );
}

export default AdminLayoutClient;
