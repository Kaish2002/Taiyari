'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, FileCheck, GraduationCap, BookOpen, User } from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';

export const MobileNav: React.FC = () => {
  const pathname = usePathname();
  const { profile } = useAuth();

  // Hide mobile bottom nav during test attempt, sign-in and dedicated onboarding
  if (pathname.includes('/attempt') || pathname === '/onboarding' || pathname === '/sso-callback' || pathname.startsWith('/auth/') || pathname.startsWith('/admin')) {
    return null;
  }
  // The signed-in home page has these places as icons, and the menu at the top
  if (pathname === '/' && profile) return null;

  const navItems = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'Live Forms', href: '/live-forms', icon: FileCheck, isLive: true },
    { name: 'Exams', href: '/exams', icon: GraduationCap },
    { name: 'PYQs', href: '/pyqs', icon: BookOpen },
    { name: 'Profile', href: profile ? '/dashboard' : '/auth/login', icon: User },
  ];

  return (
    <nav 
      aria-label="Mobile navigation" 
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-2 py-1 pb-[calc(0.35rem+env(safe-area-inset-bottom,0px))] shadow-lg"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.name}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center min-h-[48px] px-3.5 py-1 rounded-xl transition-all select-none ${
                isActive
                  ? 'text-brand-600 font-bold bg-brand-50/90 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900 font-medium hover:bg-slate-100/60'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5] text-brand-600' : 'stroke-2'}`} />
                {(item as any).isLive && (
                  <span className="absolute -top-1.5 -right-3 px-1 py-0.2 text-[8px] font-black uppercase tracking-wider bg-rose-500 text-white rounded-full leading-tight shadow-xs animate-pulse">
                    Live
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight font-semibold">{item.name}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileNav;
