import React, { createContext, useContext, useEffect, useState, useMemo } from "react";
import { Session, User } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import { supabase } from "@/lib/supabase";
import { UserProfile } from "@shared/types";

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signInWithEmail: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUpWithEmail: (email: string, password: string, name: string) => Promise<{ error: Error | null }>;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: (userId?: string) => Promise<UserProfile | null>;
  updateTargetExams: (exams: string[]) => Promise<boolean>;
  touchStreak: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchProfile = async (userId: string): Promise<UserProfile | null> => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (error) {
        console.warn("fetchProfile error:", error.message);
        return null;
      }
      if (data) {
        const userProfile = data as UserProfile;
        setProfile(userProfile);
        return userProfile;
      }
      return null;
    } catch (err) {
      console.warn("Error fetching profile:", err);
      return null;
    }
  };

  useEffect(() => {
    // Initial session retrieval
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        fetchProfile(session.user.id);
      }
      setLoading(false);
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      if (session?.user) {
        await fetchProfile(session.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });
      if (error) return { error };
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const signUpWithEmail = async (email: string, password: string, name: string) => {
    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            name: name.trim()
          }
        }
      });
      if (error) return { error };
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const signInWithGoogle = async () => {
    try {
      const redirectUrl = "taiyaribook://auth/callback";

      if (__DEV__) {
        console.log("[OAUTH REDIRECT]", {
          platform: "native",
          redirectTo: redirectUrl,
        });
      }

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          skipBrowserRedirect: true
        }
      });

      if (error) {
        console.log("[TAIYARI OAUTH] signInWithOAuth ERROR:", error.message);
        return { error };
      }

      if (data?.url) {
        const sanitizedUrl = data.url
          .replace(/code_challenge=[^&]+/, "code_challenge=REDACTED")
          .replace(/state=[^&]+/, "state=REDACTED");
        if (__DEV__) {
          console.log("[TAIYARI OAUTH] RETURNED SUPABASE URL:", sanitizedUrl);
        }
        await Linking.openURL(data.url);
      }
      return { error: null };
    } catch (err: any) {
      console.log("[TAIYARI OAUTH] signInWithGoogle EXCEPTION:", err.message);
      return { error: err };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  };

  const refreshProfile = async (userId?: string): Promise<UserProfile | null> => {
    const id = userId || session?.user?.id;
    if (id) {
      return await fetchProfile(id);
    }
    return null;
  };

  const updateTargetExams = async (exams: string[]): Promise<boolean> => {
    if (!session?.user) return false;
    try {
      const { error } = await supabase.rpc("save_user_onboarding_profile", {
        p_gender: null,
        p_exam_ids: exams && exams.length > 0 ? exams : null,
      });

      if (error) {
        console.warn("updateTargetExams RPC error:", error.message);
        return false;
      }

      await refreshProfile();
      return true;
    } catch (err) {
      console.warn("updateTargetExams error:", err);
      return false;
    }
  };

  const touchStreak = async () => {
    if (!session?.user) return;
    try {
      await supabase.rpc("touch_streak");
      await refreshProfile();
    } catch (err) {
      console.warn("touchStreak error:", err);
    }
  };

  const value = useMemo(() => ({
    session,
    user: session?.user || null,
    profile,
    loading,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signOut,
    refreshProfile,
    updateTargetExams,
    touchStreak
  }), [session, profile, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
