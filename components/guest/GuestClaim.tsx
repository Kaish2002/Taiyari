'use client';

import { useEffect } from 'react';
import { useAuth } from '@/lib/context/AuthContext';
import { claimGuest, isGuest } from '@/lib/guest/guestClient';

/** When a guest signs in or creates an account, moves their results to it. Shows nothing. */
export function GuestClaim() {
  const { profile } = useAuth();
  const profileId = profile?.id;

  useEffect(() => {
    if (!profileId || !isGuest()) return;
    claimGuest().catch((err) => console.error('Guest results not moved yet:', err));
  }, [profileId]);

  return null;
}
