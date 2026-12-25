'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase/client';
import { UserProfile, AdminUser, AdminPermissionId } from '@/lib/types';
import { getAdminAccess, hasPermission } from '@/lib/admin/rbac';
import { getAdminMfaStatus } from '@/lib/admin/mfa';
import { hasVerifiedClerkSecondFactor } from '@/lib/admin/clerkMfa';
import type { OnboardingAnswers } from '@/lib/onboarding/questions';
import { markQuestionsSkipped } from '@/lib/onboarding/skipped';
import {
  useAuth as useClerkAuth,
  useUser as useClerkUser,
  useSession as useClerkSession,
  useClerk,
  useSignIn,
  useSignUp
} from '@clerk/nextjs';

interface AuthContextType {
  user: any | null;
  profile: UserProfile | null;
  adminUser: AdminUser | null;
  adminPermissions: AdminPermissionId[];
  loading: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isModerator: boolean;
  can: (permission: AdminPermissionId) => boolean;
  isOnboardingModalOpen: boolean;
  setIsOnboardingModalOpen: (open: boolean) => void;
  isProfileModalOpen: boolean;
  setIsProfileModalOpen: (open: boolean) => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  authModalConfig: { title?: string; subtitle?: string; redirectUrl?: string } | null;
  openAuthModal: (config?: { title?: string; subtitle?: string; redirectUrl?: string }) => void;
  closeAuthModal: () => void;
  loginWithEmail: (email: string, pass: string) => Promise<{ error: any; profile?: UserProfile | null }>;
  signInWithEmail: (email: string, pass: string) => Promise<{ error: any; profile?: UserProfile | null }>;
  /** `needsVerification`: Clerk wants the code it emails before the account exists. */
  signupWithEmail: (email: string, pass: string, name: string) => Promise<{ error: any; needsVerification?: boolean }>;
  signUpWithEmail: (email: string, pass: string, name: string) => Promise<{ error: any; needsVerification?: boolean }>;
  loginWithGoogle: (redirectPath?: string) => Promise<{ error: any } | { error: null }>;
  signInWithGoogle: (redirectPath?: string) => Promise<{ error: any } | { error: null }>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  saveOnboardingProfile: (dob: string | null, gender: string | null, examIds: string[]) => Promise<{ error: any; data?: any }>;
  /** Saves the three personalisation answers. `error` is a sentence for the student, or null. */
  completeOnboarding: (answers: OnboardingAnswers) => Promise<{ error: string | null }>;
  saveProfile: (changes: Partial<UserProfile>) => Promise<{ error: string | null }>;
  skipOnboarding: () => Promise<void>;
  incrementStreak: () => Promise<void>;
  refreshSession: () => Promise<void>;
  mfaLevel: 'aal1' | 'aal2' | null;
  isMfaEnrolled: boolean;
  refreshMfa: () => Promise<{ currentLevel: 'aal1' | 'aal2' | null; isEnrolled: boolean }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Canonical origin helper for deterministic OAuth redirect resolution
export const getCanonicalOrigin = (): string => {
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (siteUrl) {
    return siteUrl.replace(/\/$/, '');
  }

  const isPreview =
    process.env.NEXT_PUBLIC_VERCEL_ENV === 'preview' ||
    process.env.VERCEL_ENV === 'preview';

  if (isPreview && process.env.NEXT_PUBLIC_VERCEL_URL) {
    return `https://${process.env.NEXT_PUBLIC_VERCEL_URL.replace(/\/$/, '')}`;
  }

  return 'https://www.taiyaribook.com';
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Clerk authentication state
  const { isLoaded: clerkLoaded, userId } = useClerkAuth();
  const { isLoaded: userLoaded, user: clerkUser } = useClerkUser();
  const { session: clerkSession } = useClerkSession();
  const clerk = useClerk();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();

  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [adminPermissions, setAdminPermissions] = useState<AdminPermissionId[]>([]);
  const [isSuperAdminState, setIsSuperAdminState] = useState(false);
  const [isAdminState, setIsAdminState] = useState(false);
  const [isModeratorState, setIsModeratorState] = useState(false);
  const [mfaLevel, setMfaLevel] = useState<'aal1' | 'aal2' | null>(null);
  const [isMfaEnrolled, setIsMfaEnrolled] = useState(false);
  const [signedOutSettled, setSignedOutSettled] = useState(false);
  // Clerk id whose profile and roles are in state. Until it matches the signed-in id we are
  // still loading; otherwise pages see "no user" for the seconds after a sign-in and leave.
  const [syncedUserId, setSyncedUserId] = useState<string | null>(null);
  const loading = !clerkLoaded || !userLoaded || (userId ? syncedUserId !== userId : !signedOutSettled);
  const isSecondFactorVerified = hasVerifiedClerkSecondFactor(clerkSession?.factorVerificationAge);
  // The parts of the Clerk user that are used below, so that nothing else reloads the profile
  const clerkIdentity = clerkUser && [
    clerkUser.id,
    clerkUser.primaryEmailAddress?.emailAddress,
    clerkUser.primaryEmailAddress?.verification?.status,
    clerkUser.fullName,
    clerkUser.imageUrl,
    clerkUser.twoFactorEnabled,
  ].join('|');
  const [isOnboardingModalOpen, setIsOnboardingModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalConfig, setAuthModalConfig] = useState<{ title?: string; subtitle?: string; redirectUrl?: string } | null>(null);

  const openAuthModal = (config?: { title?: string; subtitle?: string; redirectUrl?: string }) => {
    setAuthModalConfig(config || null);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setAuthModalConfig(null);
  };

  const resolveMfaStatus = async () => {
    try {
      if (clerkUser) {
        const isVerified = hasVerifiedClerkSecondFactor(clerkSession?.factorVerificationAge);
        const isEnrolled = clerkUser.twoFactorEnabled === true;
        const currentLevel: 'aal1' | 'aal2' = isVerified ? 'aal2' : 'aal1';
        setMfaLevel(currentLevel);
        setIsMfaEnrolled(isEnrolled);
        return { currentLevel, isEnrolled };
      }

      const { data } = await getAdminMfaStatus(supabase);
      if (data) {
        setMfaLevel(data.currentLevel);
        setIsMfaEnrolled(data.isEnrolled);
        return { currentLevel: data.currentLevel, isEnrolled: data.isEnrolled };
      }
    } catch (err) {
      console.error('Error resolving MFA status:', err);
    }
    return { currentLevel: null, isEnrolled: false };
  };

  const resolveAdminData = async (userId: string, email?: string | null) => {
    try {
      const adminInfo = await getAdminAccess(userId, email);
      if (adminInfo.isAdmin || adminInfo.isSuperAdmin || adminInfo.adminUser) {
        setAdminUser(adminInfo.adminUser);
        setAdminPermissions(adminInfo.permissions);
        setIsSuperAdminState(adminInfo.isSuperAdmin);
        setIsAdminState(adminInfo.isAdmin);
        setIsModeratorState(adminInfo.isModerator);
      }
    } catch (err) {
      console.warn('Error resolving client admin data:', err);
    }
  };

  const clearAdminData = () => {
    setAdminUser(null);
    setAdminPermissions([]);
    setIsSuperAdminState(false);
    setIsAdminState(false);
    setIsModeratorState(false);
    setMfaLevel(null);
    setIsMfaEnrolled(false);
  };

  // Resolve or link profile via authoritative server endpoint with safe identity fallback.
  // `hasRoles` is true when that endpoint also returned the admin roles.
  const resolveProfile = useCallback(async (cUser: any): Promise<{ profile: UserProfile; hasRoles: boolean }> => {
    const primaryEmail = cUser.primaryEmailAddress?.emailAddress || '';
    const fallbackName = cUser.fullName || cUser.firstName || cUser.username || (primaryEmail ? primaryEmail.split('@')[0] : 'Aspirant');

    // Synthetic baseline profile ensuring identity is never blank during loading
    // id is deliberately empty (not the Clerk user_... ID): profiles.id is a UUID,
    // and every write path checks `profile?.id` first, so nothing is saved under a
    // non-UUID until the real profile has been resolved (see retry below).
    const baselineProfile: UserProfile = {
      id: '',
      clerk_user_id: cUser.id,
      email: primaryEmail,
      name: fallbackName,
      avatar_url: cUser.imageUrl || null,
      role: 'user',
      preferred_language: 'en',
      target_exams: [],
      preparation_level: 'beginner',
      streak_count: 0,
      longest_streak: 0,
      last_active_date: '',
      date_of_birth: null,
      gender: null,
      onboarding_completed: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    try {
      // 1. Authoritative resolution via server profile route
      const res = await fetch('/api/user/profile', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success && json.profile) {
          const hasRoles = json.adminUser !== undefined || json.isAdmin !== undefined;
          if (hasRoles) {
            setAdminUser(json.adminUser || null);
            setAdminPermissions(json.permissions || []);
            setIsSuperAdminState(Boolean(json.isSuperAdmin));
            setIsAdminState(Boolean(json.isAdmin));
            setIsModeratorState(Boolean(json.isModerator));
          }
          return { profile: json.profile as UserProfile, hasRoles };
        }
      }
    } catch (apiErr) {
      console.warn('[AuthContext] Server profile endpoint unreachable, falling back to direct bridge:', apiErr);
    }

    try {
      // 2. Direct client-side bridge fallback
      const { data: byClerkId } = await supabase
        .from('profiles')
        .select('*')
        .eq('clerk_user_id', cUser.id)
        .maybeSingle();

      if (byClerkId) {
        return { profile: byClerkId as UserProfile, hasRoles: false };
      }

      const isEmailVerified = cUser.primaryEmailAddress?.verification?.status === 'verified';
      if (primaryEmail && isEmailVerified) {
        const { data: byEmail } = await supabase
          .from('profiles')
          .select('*')
          .eq('email', primaryEmail)
          .is('clerk_user_id', null)
          .maybeSingle();

        if (byEmail) {
          const { data: linked } = await supabase
            .from('profiles')
            .update({ clerk_user_id: cUser.id })
            .eq('id', byEmail.id)
            .is('clerk_user_id', null)
            .select('*')
            .maybeSingle();

          if (linked) {
            return { profile: linked as UserProfile, hasRoles: false };
          }
        }
      }
    } catch (directErr) {
      console.warn('[AuthContext] Direct bridge query error:', directErr);
    }

    return { profile: baselineProfile, hasRoles: false };
  }, []);

  // Synchronize Clerk authentication with AuthContext state
  useEffect(() => {
    let isMounted = true;

    if (!clerkLoaded || !userLoaded) {
      return;
    }

    const syncAuthState = async () => {
      if (userId && clerkUser) {
        const primaryEmail = clerkUser.primaryEmailAddress?.emailAddress || '';
        const mappedUser = {
          id: clerkUser.id,
          email: primaryEmail,
          user_metadata: {
            name: clerkUser.fullName || clerkUser.firstName || clerkUser.username || 'Aspirant',
            full_name: clerkUser.fullName || '',
            avatar_url: clerkUser.imageUrl || '',
          },
          clerkUser,
        };

        // The name and photo can show right away; `loading` stays true until the profile is in.
        setUser(mappedUser);

        const { profile: resolvedP, hasRoles } = await resolveProfile(clerkUser);

        await Promise.all([
          hasRoles ? null : resolveAdminData(resolvedP.id || clerkUser.id, primaryEmail).catch(() => null),
          resolveMfaStatus().catch(() => null),
        ]);

        if (isMounted) {
          setProfile(resolvedP);
          setSyncedUserId(clerkUser.id);
        }

        // The real profile could not be resolved (e.g. a transient network error or
        // the server creating it for a brand-new account): retry a few times.
        if (!resolvedP.id) {
          for (const delayMs of [2000, 5000, 10000]) {
            await new Promise((r) => setTimeout(r, delayMs));
            if (!isMounted) return;
            const { profile: retried } = await resolveProfile(clerkUser);
            if (retried.id) {
              if (isMounted) setProfile(retried);
              break;
            }
          }
        }
      } else {
        if (isMounted) {
          setUser(null);
          setProfile(null);
          clearAdminData();
          setSyncedUserId(null);
          setSignedOutSettled(true);
        }
      }
    };

    syncAuthState();

    return () => {
      isMounted = false;
    };
    // Clerk hands out new user and session objects on every token refresh. Depending on what
    // changed inside them keeps one sign-in to one profile request.
  }, [clerkLoaded, userLoaded, userId, clerkIdentity, isSecondFactorVerified, resolveProfile]);

  const refreshSession = async () => {
    try {
      if (clerkUser) {
        const primaryEmail = clerkUser.primaryEmailAddress?.emailAddress || '';
        const { profile: p, hasRoles } = await resolveProfile(clerkUser);
        setProfile(p);
        if (!hasRoles) await resolveAdminData(p.id || clerkUser.id, primaryEmail);
        await resolveMfaStatus();
      } else {
        setUser(null);
        setProfile(null);
        clearAdminData();
      }
    } catch (err) {
      console.error('Error refreshing session:', err);
    }
  };

  const withAuthTimeout = <T,>(
    promise: Promise<T>,
    timeoutMs = 10000,
    timeoutMessage = 'Authentication request timed out. Please check your connection and try again.'
  ): Promise<T> => {
    return Promise.race([
      promise,
      new Promise<T>((_, reject) => setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs)),
    ]);
  };

  // On a slow phone a student can tap before Clerk has loaded. The tap waits for it; only a
  // connection that never delivers Clerk ends in an error. A session found meanwhile needs no sign-in.
  const clerkNotReady = async (): Promise<{ error: any } | null> => {
    for (let waited = 0; !clerk.loaded && waited < 15000; waited += 100) {
      await new Promise((r) => setTimeout(r, 100));
    }
    if (clerk.loaded) return clerk.user ? { error: null } : null;
    const message = 'Sign-in could not load. Check your internet and try again.';
    return { error: { message, userMessage: message } };
  };

  const loginWithEmail = async (email: string, pass: string) => {
    try {
      const notReady = await clerkNotReady();
      if (notReady) return notReady;

      const res = await withAuthTimeout(
        signIn.create({
          identifier: email.trim(),
          password: pass,
        })
      );

      if (res.error) {
        return {
          error: {
            message: res.error.message,
            userMessage: res.error.message || 'Invalid email or password.',
          },
        };
      }

      if (signIn.status === 'complete') {
        await withAuthTimeout(signIn.finalize());
        return { error: null };
      }

      return {
        error: {
          message: `Verification step required: ${signIn.status}`,
          userMessage: 'Additional verification step required to complete sign in.',
        },
      };
    } catch (err: any) {
      const clerkErr = err.errors?.[0];
      const userMessage = clerkErr?.longMessage || clerkErr?.message || err.message || 'Invalid email or password.';
      return {
        error: {
          message: clerkErr?.message || err.message,
          userMessage,
        },
      };
    }
  };

  const signupWithEmail = async (email: string, pass: string, name: string) => {
    try {
      const notReady = await clerkNotReady();
      if (notReady) return notReady;

      const parts = name.trim().split(' ');
      const firstName = parts[0] || 'Aspirant';
      const lastName = parts.slice(1).join(' ') || undefined;

      const res = await withAuthTimeout(
        signUp.create({
          emailAddress: email.trim(),
          password: pass,
          firstName,
          lastName,
        })
      );

      if (res.error) {
        return {
          error: {
            message: res.error.message,
            userMessage: res.error.message || 'Registration failed. Please check details.',
          },
        };
      }

      if (signUp.status === 'complete') {
        await withAuthTimeout(signUp.finalize());
        return { error: null };
      }

      return { error: null, needsVerification: true };
    } catch (err: any) {
      const clerkErr = err.errors?.[0];
      const userMessage = clerkErr?.longMessage || clerkErr?.message || err.message || 'Registration failed. Please check details.';
      return {
        error: {
          message: clerkErr?.message || err.message,
          userMessage,
        },
      };
    }
  };

  const loginWithGoogle = async (redirectPath?: string) => {
    try {
      const target = redirectPath && redirectPath.startsWith('/') && !redirectPath.startsWith('//') ? redirectPath : '/dashboard';

      const notReady = await clerkNotReady();
      if (notReady) return notReady;

      const authSignIn: any = clerk.client?.signIn || signIn;
      await withAuthTimeout(
        authSignIn.authenticateWithRedirect({
          strategy: 'oauth_google',
          redirectUrl: '/sso-callback',
          redirectUrlComplete: target,
        })
      );

      return { error: null };
    } catch (err: any) {
      const clerkErr = err.errors?.[0];
      const userMessage = clerkErr?.longMessage || clerkErr?.message || err.message || 'Google sign-in failed. Please try again.';
      return {
        error: {
          message: clerkErr?.message || err.message,
          userMessage,
        },
      };
    }
  };

  const logout = async () => {
    try {
      // End the admin 2FA session (no-op for students)
      await fetch('/api/admin/mfa/verify', { method: 'DELETE' }).catch(() => null);
      await clerk.signOut();
      await supabase.auth.signOut().catch(() => {});
    } catch (err) {
      console.error('SignOut error:', err);
    } finally {
      setUser(null);
      setProfile(null);
      clearAdminData();
      markQuestionsSkipped(false);
      setIsOnboardingModalOpen(false);
      setIsProfileModalOpen(false);
      if (typeof window !== 'undefined') {
        window.location.href = '/auth/login';
      }
    }
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!profile) return;
    const updated = { ...profile, ...data };
    setProfile(updated);

    try {
      await fetch('/api/user/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    } catch (e) {
      console.warn('[AuthContext] Error updating profile via API:', e);
    }

    try {
      if (profile.id) await supabase.from('profiles').update(data).eq('id', profile.id);
    } catch {
      // Best-effort direct sync
    }
  };

  const saveOnboardingProfile = async (dob: string | null, gender: string | null, examIds: string[]) => {
    try {
      let savedProfile: any = null;

      // 1. Authoritative server update
      try {
        const res = await fetch('/api/user/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            date_of_birth: dob || null,
            gender: gender || null,
            target_exams: examIds && examIds.length > 0 ? examIds : [],
            onboarding_completed: true,
          }),
        });

        if (res.ok) {
          const json = await res.json();
          if (json.profile) {
            savedProfile = json.profile;
            setProfile(json.profile);
          }
        }
      } catch (apiErr) {
        console.warn('[AuthContext] Server onboarding update error, attempting RPC:', apiErr);
      }

      // 2. Direct RPC fallback
      if (!savedProfile) {
        const { data, error } = await supabase.rpc('save_user_onboarding_profile', {
          p_date_of_birth: dob || null,
          p_gender: gender || null,
          p_exam_ids: examIds && examIds.length > 0 ? examIds : null,
        });

        if (error && !savedProfile) {
          console.error('RPC save_user_onboarding_profile error:', error);
          return { error };
        }
        // The server route returns the saved profile; only this fallback has to read it back.
        if (clerkUser) await refreshSession();
      }

      setIsOnboardingModalOpen(false);
      return { error: null, data: savedProfile };
    } catch (err: any) {
      console.error('Error in saveOnboardingProfile:', err);
      return { error: err };
    }
  };

  /** Saves changes to the profile in one request. Nothing on screen changes unless they were stored. */
  const saveProfile = async (changes: Partial<UserProfile>) => {
    const save = async (isRetry = false) => {
      // Clerk's session cookie lasts a minute and is not renewed while the phone is on another
      // app. This renews it when needed and costs nothing otherwise.
      await clerk.session?.getToken({ skipCache: isRetry });
      return fetch('/api/user/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changes),
      });
    };

    try {
      let res = await save();
      if (res.status === 401) res = await save(true);
      if (res.status === 404 && clerkUser) {
        // Brand-new account: reading the profile creates it
        await resolveProfile(clerkUser);
        res = await save();
      }
      const json = res.ok ? await res.json() : null;
      if (!json?.profile) return { error: 'Your answers were not saved. Please try again.' };
      setProfile(json.profile);
      return { error: null };
    } catch {
      return { error: 'Your answers were not saved. Check your internet and try again.' };
    }
  };

  const completeOnboarding = (answers: OnboardingAnswers) => saveProfile({ ...answers, onboarding_completed: true });

  const skipOnboarding = async () => {
    setIsOnboardingModalOpen(false);
    if (profile?.id && !profile.onboarding_completed) {
      await saveOnboardingProfile(
        profile.date_of_birth || null,
        profile.gender || null,
        profile.target_exams && profile.target_exams.length > 0 ? profile.target_exams : ['SSC CGL'],
      );
    }
  };

  const incrementStreak = async () => {
    if (!profile) return;
    try {
      const { data, error } = await supabase.rpc('touch_streak');
      if (data && !error) {
        setProfile((prev) => prev ? {
          ...prev,
          streak_count: data.streak_count,
          longest_streak: data.longest_streak,
          last_active_date: data.last_active_date,
        } : null);
      }
    } catch (e) {
      console.error('Error in incrementStreak:', e);
    }
  };

  const isAdmin = isSuperAdminState || isAdminState || isModeratorState;

  const can = (permission: AdminPermissionId): boolean => {
    return hasPermission(adminPermissions, permission, isSuperAdminState);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        adminUser,
        adminPermissions,
        loading,
        isAdmin,
        isSuperAdmin: isSuperAdminState,
        isModerator: isModeratorState,
        can,
        isOnboardingModalOpen,
        setIsOnboardingModalOpen,
        isProfileModalOpen,
        setIsProfileModalOpen,
        isAuthModalOpen,
        setIsAuthModalOpen,
        authModalConfig,
        openAuthModal,
        closeAuthModal,
        loginWithEmail,
        signInWithEmail: loginWithEmail,
        signupWithEmail,
        signUpWithEmail: signupWithEmail,
        loginWithGoogle,
        signInWithGoogle: loginWithGoogle,
        logout,
        updateProfile,
        saveOnboardingProfile,
        completeOnboarding,
        saveProfile,
        skipOnboarding,
        incrementStreak,
        refreshSession,
        mfaLevel,
        isMfaEnrolled,
        refreshMfa: resolveMfaStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
