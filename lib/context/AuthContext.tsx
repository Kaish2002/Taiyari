'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { UserProfile } from '@/lib/types';

interface AuthContextType {
  user: any | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isOnboardingModalOpen: boolean;
  setIsOnboardingModalOpen: (open: boolean) => void;
  isProfileModalOpen: boolean;
  setIsProfileModalOpen: (open: boolean) => void;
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
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Canonical origin helper for deterministic OAuth redirect resolution
// Rules:
// 1. Localhost -> use localhost origin
// 2. Vercel preview deployments -> preserve preview origin for PR testing
// 3. Production web -> ALWAYS https://taiyari.in
// (Never derive production redirectTo from window.location.origin, x-forwarded-host, or NEXT_PUBLIC_VERCEL_URL)
export const getCanonicalOrigin = (): string => {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    const isLocal =
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.endsWith('.localhost');

    if (isLocal) {
      return window.location.origin;
    }

    const isPreview =
      process.env.NEXT_PUBLIC_VERCEL_ENV === 'preview' ||
      (hostname.endsWith('.vercel.app') &&
        !hostname.includes('taiyari-kaish2002s-projects') &&
        !hostname.includes('taiyari-production'));

    if (isPreview) {
      return window.location.origin;
    }

    // Production web: ALWAYS https://taiyari.in
    return 'https://taiyari.in';
  }

  // SSR / Server fallback
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (siteUrl && (siteUrl.includes('localhost') || siteUrl.includes('127.0.0.1'))) {
    return siteUrl.replace(/\/$/, '');
  }

  if (process.env.NEXT_PUBLIC_VERCEL_ENV === 'preview' && process.env.NEXT_PUBLIC_VERCEL_URL) {
    return `https://${process.env.NEXT_PUBLIC_VERCEL_URL.replace(/\/$/, '')}`;
  }

  return 'https://taiyari.in';
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOnboardingModalOpen, setIsOnboardingModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Fetch user profile from public.profiles
  const fetchProfile = async (userId: string, email?: string): Promise<UserProfile | null> => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (process.env.NODE_ENV === 'development') {
        console.log('[PROFILE DIAGNOSTIC]', {
          queriedUserId: userId,
          dbProfileId: data?.id || null,
          dbProfileEmail: data?.email || null,
          dbProfileName: data?.name || null,
          dbProfileRole: data?.role || null,
        });
      }

      if (data) {
        setProfile(data as UserProfile);
        return data as UserProfile;
      }

      // If no profile row is found in the database yet, clear the profile state
      // so stale profile data from a previous account does not persist in memory
      setProfile(null);
      return null;
    } catch (e) {
      console.error('Error in fetchProfile:', e);
      setProfile(null);
      return null;
    }
  };

  const refreshSession = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const p = await fetchProfile(session.user.id, session.user.email);
        setUser(session.user);
        setProfile(p);
      } else {
        setUser(null);
        setProfile(null);
      }
    } catch (err) {
      console.error('Error refreshing session:', err);
    } finally {
      setLoading(false);
    }
  };

  // Initialize auth session on mount & subscribe to changes atomically
  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const p = await fetchProfile(session.user.id, session.user.email);
          if (isMounted) {
            setUser(session.user);
            setProfile(p);
          }
        } else {
          if (isMounted) {
            setUser(null);
            setProfile(null);
          }
        }
      } catch (err) {
        console.error('Error initializing auth session:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      // Ignore INITIAL_SESSION because initializeAuth handles the initial resolution atomically
      if (event === 'INITIAL_SESSION') return;

      if (event === 'SIGNED_OUT') {
        if (isMounted) {
          setUser(null);
          setProfile(null);
          setLoading(false);
        }
        return;
      }

      if (session?.user) {
        const p = await fetchProfile(session.user.id, session.user.email);
        if (isMounted) {
          setUser(session.user);
          setProfile(p);
          setLoading(false);
        }
      } else {
        if (isMounted) {
          setUser(null);
          setProfile(null);
          setLoading(false);
        }
      }
    });

    return () => {
      isMounted = false;
      authListener?.subscription.unsubscribe();
    };
  }, []);

  const mapAuthError = (err: any): string => {
    if (!err) return '';
    const msg = (err.message || '').toLowerCase();
    if (msg.includes('invalid login credentials') || msg.includes('invalid_credentials')) {
      return 'Email or password is incorrect. Please verify your credentials.';
    }
    if (msg.includes('email not confirmed')) {
      return 'Email confirmation is required before signing in. Please check your inbox.';
    }
    if (msg.includes('user already registered') || msg.includes('already exists')) {
      return 'An account with this email address already exists. Please sign in instead.';
    }
    if (msg.includes('password') && msg.includes('least')) {
      return 'Password must be at least 6 characters long.';
    }
    if (msg.includes('rate limit') || msg.includes('too many requests')) {
      return 'Too many attempts. Please wait a moment and try again.';
    }
    if (msg.includes('oauth') || msg.includes('google') || msg.includes('provider is not enabled') || msg.includes('unsupported provider')) {
      return 'Google Sign-In is temporarily unavailable. Please verify provider settings or sign in with email.';
    }
    if (msg.includes('fetch') || msg.includes('network') || msg.includes('failed to fetch')) {
      return 'Unable to reach the authentication service. Please check your internet connection.';
    }
    return err.message || 'Authentication error. Please try again.';
  };

  const loginWithEmail = async (email: string, pass: string) => {
    try {
      const res = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: pass,
      });

      if (res.error) {
        return {
          error: {
            ...res.error,
            userMessage: mapAuthError(res.error),
          },
        };
      }

      if (res.data?.user) {
        const p = await fetchProfile(res.data.user.id, res.data.user.email);
        setUser(res.data.user);
        setProfile(p);
        return { error: null, profile: p, user: res.data.user };
      }
      return { error: null };
    } catch (err: any) {
      return {
        error: {
          message: err.message,
          userMessage: mapAuthError(err),
        },
      };
    }
  };

  const signupWithEmail = async (email: string, pass: string, name: string) => {
    try {
      const res = await supabase.auth.signUp({
        email: email.trim(),
        password: pass,
        options: {
          data: {
            name: name.trim(),
          },
        },
      });

      if (res.error) {
        return {
          error: {
            ...res.error,
            userMessage: mapAuthError(res.error),
          },
        };
      }

      if (res.data?.user) {
        const p = await fetchProfile(res.data.user.id, res.data.user.email);
        setUser(res.data.user);
        setProfile(p);
        return { error: null, profile: p, user: res.data.user };
      }
      return { error: null };
    } catch (err: any) {
      return {
        error: {
          message: err.message,
          userMessage: mapAuthError(err),
        },
      };
    }
  };

  const loginWithGoogle = async (redirectPath?: string) => {
    try {
      const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
      const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
      const origin = getCanonicalOrigin();
      const target = redirectPath && redirectPath.startsWith('/') && !redirectPath.startsWith('//') ? redirectPath : '/dashboard';
      const callbackUrl = `${origin}/auth/callback?redirect=${encodeURIComponent(target)}`;

      if (process.env.NODE_ENV === 'development') {
        console.log('[OAUTH REDIRECT]', {
          currentOrigin,
          redirectTo: callbackUrl,
          hostname,
        });
      }

      const res = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callbackUrl,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });

      if (res.error) {
        return {
          error: {
            ...res.error,
            userMessage: mapAuthError(res.error),
          },
        };
      }
      return { error: null };
    } catch (err: any) {
      return {
        error: {
          message: err.message,
          userMessage: mapAuthError(err),
        },
      };
    }
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('SignOut error:', err);
    } finally {
      setUser(null);
      setProfile(null);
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

      if (user?.id) {
        await fetchProfile(user.id, user.email);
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

  const isAdmin = profile?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        isOnboardingModalOpen,
        setIsOnboardingModalOpen,
        isProfileModalOpen,
        setIsProfileModalOpen,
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
