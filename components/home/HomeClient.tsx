'use client';

import { useEffect, useLayoutEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { GuestHome } from '@/components/home/guest/GuestHome';
import { MetroSkeleton } from '@/components/home/metro/MetroSkeleton';
import { LiveNotificationStrip } from '@/components/home/notifications/LiveNotificationStrip';
import { useAuth } from '@/lib/context/AuthContext';

// Visitors never download the signed-in page
const loadMetroHome = () => import('@/components/home/metro/MetroHome').then((page) => page.MetroHome);
const MetroHome = dynamic(loadMetroHome, { ssr: false, loading: () => <MetroSkeleton /> });

// useLayoutEffect warns during server rendering
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** The home page: public for visitors, the metro map for signed-in students. */
export function HomeClient() {
  const { profile, user, loading } = useAuth();

  // The server can't know who is visiting, so it renders the public page (that is what search engines read).
  // A browser holding a session cookie swaps to the skeleton once JavaScript runs, so a signed-in
  // visitor can glimpse the public page first.
  const [maybeSignedIn, setMaybeSignedIn] = useState(false);
  useIsomorphicLayoutEffect(() => {
    const isMember = /(?:^|; )(?:__client_uat(?:_[^=]+)?=[1-9]|sb-[^=]+-auth-token)/.test(document.cookie);
    setMaybeSignedIn(isMember);
    // On its way while the sign-in check still runs
    if (isMember) loadMetroHome().catch(() => {});
  }, []);

  // On a slow phone the sign-in check takes a few seconds. If it hangs, the public page comes back.
  const [hasWaited, setHasWaited] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setHasWaited(true), 5000);
    return () => clearTimeout(timer);
  }, []);

  // OAuth code exchange fail-safe: if Supabase ever redirects to '/?code=...', forward to '/auth/callback'
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('code')) {
      window.location.href = `/auth/callback${window.location.search}`;
    }
  }, []);

  if (!loading && user && profile) return <MetroHome key={profile.id} profile={profile} notificationSlot={<LiveNotificationStrip />} />;
  if (loading && maybeSignedIn && !hasWaited) return <MetroSkeleton />;
  return <GuestHome />;
}

export default HomeClient;
