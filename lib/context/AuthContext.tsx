'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase/client';
import { UserProfile, AdminUser, AdminPermissionId } from '@/lib/types';
import { getAdminAccess, hasPermission } from '@/lib/admin/rbac';
import { getAdminMfaStatus } from '@/lib/admin/mfa';
import { hasVerifiedClerkSecondFactor } from '@/lib/admin/clerkMfa';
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
  signupWithEmail: (email: string, pass: string, name: string) => Promise<{ error: any; user?: any }>;
  signUpWithEmail: (email: string, pass: string, name: string) => Promise<{ error: any; user?: any }>;
  loginWithGoogle: (redirectPath?: string) => Promise<{ error: any } | { error: null }>;
  signInWithGoogle: (redirectPath?: string) => Promise<{ error: any } | { error: null }>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  saveOnboardingProfile: (dob: string | null, gender: string | null, examIds: string[]) => Promise<{ error: any; data?: any }>;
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

  return 'https://www.taiyaribook.in';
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
  const [loading, setLoading] = useState(true);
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
      setAdminUser(adminInfo.adminUser);
      setAdminPermissions(adminInfo.permissions);
      setIsSuperAdminState(adminInfo.isSuperAdmin);
      setIsAdminState(adminInfo.isAdmin);
      setIsModeratorState(adminInfo.isModerator);
    } catch (err) {
      console.error('Error resolving admin data:', err);
      setAdminUser(null);
      setAdminPermissions([]);
      setIsSuperAdminState(false);
      setIsAdminState(false);
      setIsModeratorState(false);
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

  // Resolve or link profile via Phase 3 identity bridge (safe fallback during webhook rollout)
  const resolveProfile = useCallback(async (cUser: any): Promise<UserProfile | null> => {
    if (!cUser) return null;
    const primaryEmail = cUser.primaryEmailAddress?.emailAddress || '';

    try {
      // 1. Check for existing profile by clerk_user_id first
      const { data: byClerkId } = await supabase
        .from('profiles')
        .select('*')
        .eq('clerk_user_id', cUser.id)
        .maybeSingle();

      if (byClerkId) {
        return byClerkId as UserProfile;
      }

      // If missing initially, wait briefly (350ms) to allow webhook provisioning to settle
      await new Promise((res) => setTimeout(res, 350));

      const { data: byClerkIdRetry } = await supabase
        .from('profiles')
        .select('*')
        .eq('clerk_user_id', cUser.id)
        .maybeSingle();

      if (byClerkIdRetry) {
        return byClerkIdRetry as UserProfile;
      }

      // 2. Fallback: Query by verified email to link existing unlinked legacy profile to this Clerk user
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
            return linked as UserProfile;
          }
        }
      }

      // 3. Fallback: Create new profile for first-time student only if genuinely missing
      const newId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : undefined;
      const name = cUser.fullName || cUser.firstName || cUser.username || (primaryEmail ? primaryEmail.split('@')[0] : 'Aspirant');
      const avatar = cUser.imageUrl || null;

      const { data: created } = await supabase
        .from('profiles')
        .upsert(
          {
            id: newId,
            email: primaryEmail || null,
            name,
            avatar_url: avatar,
            role: 'user',
            clerk_user_id: cUser.id,
            onboarding_completed: false,
          },
          { onConflict: 'clerk_user_id' }
        )
        .select('*')
        .maybeSingle();

      return (created || null) as UserProfile | null;
    } catch (e) {
      console.error('Error resolving profile for Clerk user:', e);
      return null;
    }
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

        const resolvedP = await resolveProfile(clerkUser);
        const effectiveId = resolvedP?.id || clerkUser.id;

        await Promise.all([
          resolveAdminData(effectiveId, primaryEmail).catch(() => null),
          resolveMfaStatus().catch(() => null),
        ]);

        if (isMounted) {
          setUser(mappedUser);
          setProfile(resolvedP);
          setLoading(false);
        }
      } else {
        if (isMounted) {
          setUser(null);
          setProfile(null);
          clearAdminData();
          setLoading(false);
        }
      }
    };

    syncAuthState();

    return () => {
      isMounted = false;
    };
  }, [clerkLoaded, userLoaded, userId, clerkUser, clerkSession, resolveProfile]);

  const refreshSession = async () => {
    try {
      if (clerkUser) {
        const primaryEmail = clerkUser.primaryEmailAddress?.emailAddress || '';
        const p = await resolveProfile(clerkUser);
        setProfile(p);
        const effectiveId = p?.id || clerkUser.id;
        await resolveAdminData(effectiveId, primaryEmail);
        await resolveMfaStatus();
      } else {
        setUser(null);
        setProfile(null);
        clearAdminData();
      }
    } catch (err) {
      console.error('Error refreshing session:', err);
    } finally {
      setLoading(false);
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

  const loginWithEmail = async (email: string, pass: string) => {
    try {
      if (!clerkLoaded || !clerk?.loaded || !signIn) {
        return {
          error: {
            message: 'Authentication service is initializing. Please wait a moment and try again.',
            userMessage: 'Authentication service is initializing. Please wait a moment and try again.',
          },
        };
      }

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
      if (!clerkLoaded || !clerk?.loaded || !signUp) {
        return {
          error: {
            message: 'Authentication service is initializing. Please wait a moment and try again.',
            userMessage: 'Authentication service is initializing. Please wait a moment and try again.',
          },
        };
      }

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
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const target = redirectPath && redirectPath.startsWith('/') && !redirectPath.startsWith('//') ? redirectPath : '/dashboard';

      if (!clerkLoaded || !clerk?.loaded || !signIn) {
        return {
          error: {
            message: 'Authentication service is initializing. Please wait a moment and try again.',
            userMessage: 'Authentication service is initializing. Please wait a moment and try again.',
          },
        };
      }

      const res = await withAuthTimeout(
        signIn.sso({
          strategy: 'oauth_google',
          redirectUrl: `${origin}${target}`,
          redirectCallbackUrl: `${origin}/sso-callback`,
        })
      );

      if (res.error) {
        return {
          error: {
            message: res.error.message,
            userMessage: res.error.message || 'Google sign-in failed. Please try again.',
          },
        };
      }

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
      await clerk.signOut();
      await supabase.auth.signOut().catch(() => {});
    } catch (err) {
      console.error('SignOut error:', err);
    } finally {
      setUser(null);
      setProfile(null);
      clearAdminData();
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
    await supabase.from('profiles').update(data).eq('id', profile.id);
  };

  const saveOnboardingProfile = async (dob: string | null, gender: string | null, examIds: string[]) => {
    try {
      const { data, error } = await supabase.rpc('save_user_onboarding_profile', {
        p_date_of_birth: dob || null,
        p_gender: gender || null,
        p_exam_ids: examIds && examIds.length > 0 ? examIds : null,
      });

      if (error) {
        console.error('RPC save_user_onboarding_profile error:', error);
        return { error };
      }

      if (clerkUser) {
        await refreshSession();
      }
      setIsOnboardingModalOpen(false);
      return { error: null, data };
    } catch (err: any) {
      console.error('Error in saveOnboardingProfile:', err);
      return { error: err };
    }
  };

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
