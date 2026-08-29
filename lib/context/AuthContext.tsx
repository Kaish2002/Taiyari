'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { UserProfile } from '@/lib/types';

interface AuthContextType {
  user: any | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  loginWithEmail: (email: string, pass: string) => Promise<{ error: any; profile?: UserProfile | null }>;
  signupWithEmail: (email: string, pass: string, name: string) => Promise<{ error: any }>;
  loginWithGoogle: () => Promise<void>;
  loginAsDemoUser: (role?: 'user' | 'admin') => Promise<{ error: any; profile?: UserProfile | null }>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  incrementStreak: () => void;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Real development credentials configured on Supabase Auth
export const DEMO_CREDENTIALS = {
  admin: {
    email: 'admin@taiyaribook.com',
    password: 'Admin@Taiyari2026!',
  },
  user: {
    email: 'aspirant@taiyaribook.com',
    password: 'Aspirant@Taiyari2026!',
  },
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch or ensure user profile in public.profiles
  const fetchProfile = async (userId: string, email?: string): Promise<UserProfile | null> => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (data) {
        setProfile(data as UserProfile);
        return data as UserProfile;
      }

      // If profile record is missing, auto-create it securely
      const newProfile: UserProfile = {
        id: userId,
        name: email?.split('@')[0] || 'Aspirant',
        email: email || '',
        avatar_url: null,
        role: (email && (email.toLowerCase().includes('admin') || email === 'admin@taiyaribook.com')) ? 'admin' : 'user',
        preferred_language: 'en',
        target_exams: ['SSC CGL'],
        preparation_level: 'intermediate',
        streak_count: 1,
        last_active_date: new Date().toISOString().split('T')[0],
        created_at: new Date().toISOString(),
      };

      const { data: created, error: insertErr } = await supabase
        .from('profiles')
        .upsert(newProfile)
        .select()
        .single();

      const resolved = created || newProfile;
      setProfile(resolved as UserProfile);
      return resolved as UserProfile;
    } catch (e) {
      console.error('Error in fetchProfile:', e);
      return null;
    }
  };

  const refreshSession = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        await fetchProfile(session.user.id, session.user.email);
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

  // Initialize auth session on mount & subscribe to changes
  useEffect(() => {
    refreshSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setUser(session.user);
        await fetchProfile(session.user.id, session.user.email);
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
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
        setUser(res.data.user);
        const p = await fetchProfile(res.data.user.id, res.data.user.email);
        return { error: null, profile: p };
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
            role: email.toLowerCase().includes('admin') ? 'admin' : 'user',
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
        setUser(res.data.user);
        await fetchProfile(res.data.user.id, res.data.user.email);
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

  const loginWithGoogle = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

  const loginAsDemoUser = async (role: 'user' | 'admin' = 'user') => {
    const creds = role === 'admin' ? DEMO_CREDENTIALS.admin : DEMO_CREDENTIALS.user;
    return await loginWithEmail(creds.email, creds.password);
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!profile) return;
    const updated = { ...profile, ...data };
    setProfile(updated);
    await supabase.from('profiles').update(data).eq('id', profile.id);
  };

  const incrementStreak = () => {
    if (!profile) return;
    const today = new Date().toISOString().split('T')[0];
    if (profile.last_active_date !== today) {
      const newStreak = (profile.streak_count || 0) + 1;
      updateProfile({
        streak_count: newStreak,
        last_active_date: today,
      });
    }
  };

  const isAdmin = profile?.role === 'admin' || user?.email?.includes('admin');

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        loginWithEmail,
        signupWithEmail,
        loginWithGoogle,
        loginAsDemoUser,
        logout,
        updateProfile,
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

