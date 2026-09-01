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
  refreshProfile: () => Promise<void>;
  updateTargetExams: (exams: string[]) => Promise<void>;
  touchStreak: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (error) {
        console.warn("fetchProfile error:", error.message);
        return;
      }
      if (data) {
        setProfile(data as UserProfile);
      }
    } catch (err) {
      console.warn("Error fetching profile:", err);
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

    // Listen for incoming deep link URLs during OAuth redirect
    const handleDeepLink = async ({ url }: { url: string }) => {
      if (!url) return;
      try {
        const parsed = Linking.parse(url);
        console.log("[TAIYARI DEEPLINK] OAuth callback listener received URL");
        console.log("[TAIYARI DEEPLINK] Scheme:", parsed.scheme);
        console.log("[TAIYARI DEEPLINK] Host:", parsed.hostname);
        console.log("[TAIYARI DEEPLINK] Pathname:", parsed.path);
        const hasCode = !!(parsed.queryParams?.code || url.includes("code="));
        console.log("[TAIYARI DEEPLINK] Has 'code' parameter:", hasCode);

        if (url.includes("auth/callback") || hasCode) {
          const code = (parsed.queryParams?.code as string) || (url.match(/[?&]code=([^&#]+)/)?.[1]);
          if (code) {
            console.log("[TAIYARI DEEPLINK] Exchanging code for session (code value redacted)");
            const { data, error } = await supabase.auth.exchangeCodeForSession(code);
            if (error) {
              console.log("[TAIYARI DEEPLINK] exchangeCodeForSession FAILURE:", error.message);
            } else if (data?.session) {
              console.log("[TAIYARI DEEPLINK] exchangeCodeForSession SUCCESS, session created");
              console.log("[TAIYARI DEEPLINK] Navigation target: /(tabs)");
              setSession(data.session);
              if (data.session.user) {
                await fetchProfile(data.session.user.id);
              }
            }
          }
        }
      } catch (err: any) {
        console.log("[TAIYARI DEEPLINK] Exception in handleDeepLink:", err.message);
      }
    };

    const linkSub = Linking.addEventListener("url", handleDeepLink);

    // Also check if app was launched directly from an initial deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        handleDeepLink({ url });
      }
    });

    return () => {
      subscription.unsubscribe();
      linkSub.remove();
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
      console.log("[TAIYARI OAUTH] USING MOBILE REDIRECT:", redirectUrl);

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
        console.log("[TAIYARI OAUTH] RETURNED SUPABASE URL:", sanitizedUrl);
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

  const refreshProfile = async () => {
    if (session?.user) {
      await fetchProfile(session.user.id);
    }
  };

  const updateTargetExams = async (exams: string[]) => {
    if (!session?.user) return;
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ target_exams: exams })
        .eq("id", session.user.id);

      if (!error) {
        setProfile((prev) => prev ? { ...prev, target_exams: exams } : null);
      }
    } catch (err) {
      console.warn("updateTargetExams error:", err);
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
