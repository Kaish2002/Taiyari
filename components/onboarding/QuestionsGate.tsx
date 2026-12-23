'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/context/AuthContext';
import { areQuestionsSkipped } from '@/lib/onboarding/skipped';

/** Where a sign-in ends. Other pages are left alone, so nobody is pulled out of a test or a form. */
const LANDING_PAGES = ['/', '/dashboard'];

/** Asks signed-in students the personalisation questions they have not answered yet. Shows nothing itself. */
export function QuestionsGate() {
  const { profile, loading, isAdmin } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const isDue = !loading && !isAdmin && Boolean(profile?.id) && !profile?.onboarding_completed && LANDING_PAGES.includes(pathname);

  useEffect(() => {
    if (isDue && !areQuestionsSkipped()) router.replace('/onboarding');
  }, [isDue, router]);

  return null;
}
