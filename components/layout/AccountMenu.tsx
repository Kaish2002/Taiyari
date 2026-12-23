'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { BarChart3, Bookmark, Flame, LogOut, Pencil, ShieldCheck } from 'lucide-react';
import { Barcode } from '@/components/auth/AdmitCard';
import { useExamRows } from '@/components/profile/useExamRows';
import { useAuth } from '@/lib/context/AuthContext';
import { STAGE_CHOICES } from '@/lib/onboarding/questions';
import { describeTargets, targetLabel } from '@/lib/onboarding/targets';

const rowCls = 'flex h-11 w-full items-center gap-3 px-4 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50';

interface AccountMenuProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/** The round picture in the header. It opens a small admit card with the links of the account. */
export function AccountMenu({ isOpen, onOpenChange }: AccountMenuProps) {
  const { profile, user, isAdmin, logout, setIsProfileModalOpen } = useAuth();
  const root = useRef<HTMLDivElement>(null);
  const examRows = useExamRows(isOpen ? profile?.target_exams : null);

  // A tap outside or Escape closes it
  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) onOpenChange(false); };
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onOpenChange(false); };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onOpenChange]);

  const name: string = profile?.name || user?.user_metadata?.full_name || user?.user_metadata?.name || 'Aspirant';
  const email = profile?.email || user?.email;
  const photoUrl: string | undefined = profile?.avatar_url || user?.user_metadata?.avatar_url || user?.user_metadata?.picture;
  const initial = (profile?.name || email || 'U').charAt(0).toUpperCase();
  const streak = profile?.streak_count ?? 0;
  const exam = targetLabel(describeTargets(profile?.target_exams ?? [], examRows ?? []), true);
  const stage = STAGE_CHOICES.find((choice) => choice.value === profile?.preparation_level)?.label;

  return (
    <div ref={root} className="relative shrink-0">
      <button type="button" onClick={() => onOpenChange(!isOpen)} aria-expanded={isOpen} aria-label="Your account" className="flex items-center rounded-full border border-slate-200 p-0.5 transition-colors hover:bg-slate-100">
        <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-brand-600 text-xs font-bold text-white">
          {photoUrl ? <img src={photoUrl} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : initial}
        </span>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-2.5 w-[min(300px,calc(100vw-4.5rem))] drop-shadow-[0_18px_28px_rgba(15,23,42,0.28)]">
          <div className="tb-menu-card overflow-hidden rounded-[18px] bg-white text-slate-900">
            <div className="flex h-10 items-center justify-between bg-brand-600 px-4 text-white">
              <span className="font-display text-[15px] font-extrabold">Admit card</span>
              <span className="flex items-center gap-1 text-[13px] font-semibold"><Flame aria-hidden className="h-4 w-4 fill-saffron-300 text-saffron-300" /> {streak} {streak === 1 ? 'day' : 'days'}</span>
            </div>
            <div className="flex items-center gap-3.5 px-4 py-3.5">
              <span className="flex h-[68px] w-[54px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-saffron-200 font-display text-3xl font-extrabold text-brand-700">
                {photoUrl ? <img src={photoUrl} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : <span aria-hidden>{initial}</span>}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-[17px] font-extrabold leading-6">{name}</p>
                <p className="truncate text-[13px] font-semibold leading-5 text-slate-700">{[exam, stage].filter(Boolean).join(', ')}</p>
                <p className="truncate text-xs leading-4 text-slate-600">{email}</p>
              </div>
            </div>

            <div className="border-t border-slate-200 py-1.5" onClick={() => onOpenChange(false)}>
              <button type="button" onClick={() => setIsProfileModalOpen(true)} className={rowCls}><Pencil aria-hidden className="h-[18px] w-[18px] text-brand-600" /> Edit card and exams</button>
              <Link href="/dashboard" className={rowCls}><BarChart3 aria-hidden className="h-[18px] w-[18px] text-emerald-700" /> My dashboard</Link>
              <Link href="/bookmarks" className={rowCls}><Bookmark aria-hidden className="h-[18px] w-[18px] text-rose-600" /> Saved questions and forms</Link>
              {isAdmin && <Link href="/admin" className={rowCls}><ShieldCheck aria-hidden className="h-[18px] w-[18px] text-violet-700" /> Admin panel</Link>}
            </div>

            <div className="mx-4 border-t-2 border-dashed border-slate-300" />
            <button type="button" onClick={() => { onOpenChange(false); logout(); }} className="flex h-[54px] w-full items-center justify-between px-4 text-sm font-bold text-rose-700 hover:bg-rose-50">
              <span className="flex items-center gap-3"><LogOut aria-hidden className="h-[18px] w-[18px]" /> Sign out</span>
              <Barcode />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
