import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react";
import { useAuth as useClerkAuth, useUser as useClerkUser } from "@clerk/clerk-expo";
import { supabase, setClerkTokenGetter } from "@/lib/supabase";
import { queryClient } from "@/lib/queryClient";
import { UserProfile } from "@shared/types";

export interface MobileAuthUser {
  id: string; // Database profile UUID (profiles.id)
  email?: string;
  name?: string;
  clerkId: string;
}

export interface MobileAuthSession {
  user: MobileAuthUser;
}

export interface AuthContextType {
  // Clerk-native state model
  isLoading: boolean;
  isAuthenticated: boolean;
  clerkUser: ReturnType<typeof useClerkUser>["user"];
  profile: UserProfile | null;
  profileId: string | null;

  // Backward-compatibility properties for existing screen consumers
  loading: boolean;
  session: MobileAuthSession | null;
  user: MobileAuthUser | null;
  signOut: () => Promise<void>;
  refreshProfile: (clerkId?: string) => Promise<UserProfile | null>;
  updateTargetExams: (exams: string[]) => Promise<boolean>;
  touchStreak: () => Promise<void>;

  // Compatibility stubs for screens to be migrated in Phase 4F-3 & 4F-4
  signInWithEmail: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUpWithEmail: (email: string, password: string, name: string) => Promise<{ error: Error | null }>;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Cache keys that contain authenticated user-specific data to be purged on sign-out/account switch
const USER_QUERY_KEYS = [
  "homeCompletedTargetTestIds",
  "homeInProgressTargetAttempt",
  "homeLatestCompletedTargetAttempt",
  "homePerformanceSummary",
  "mockTestsCompletedAttempts",
  "mockTestsInProgressAttempt",
  "userPerformanceSummary",
  "userBookmarks",
  "testAttemptResult",
  "testAttemptAnswers",
  "attemptQuestions",
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded: isAuthLoaded, isSignedIn, getToken, signOut: clerkSignOut } = useClerkAuth();
  const { isLoaded: isUserLoaded, user: clerkUser } = useClerkUser();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState<boolean>(false);

  // Wire Clerk session token to Supabase customFetch dynamically
  useEffect(() => {
    if (isSignedIn) {
      setClerkTokenGetter(() => getToken());
    } else {
      setClerkTokenGetter(null);
    }
    return () => {
      setClerkTokenGetter(null);
    };
  }, [isSignedIn, getToken]);

  // Profile resolution strictly by clerk_user_id (server-side webhook owns creation/linking)
  const fetchProfile = useCallback(async (clerkId: string): Promise<UserProfile | null> => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("clerk_user_id", clerkId)
        .maybeSingle();

      if (error) {
        console.warn("[AuthContext] fetchProfile error:", error.message);
        return null;
      }
      return (data as UserProfile) || null;
    } catch (err) {
      console.warn("[AuthContext] fetchProfile exception:", err);
      return null;
    }
  }, []);

  const refreshProfile = useCallback(
    async (targetClerkId?: string): Promise<UserProfile | null> => {
      const targetId = targetClerkId || clerkUser?.id;
      if (!targetId) {
        setProfile(null);
        return null;
      }
      const userProfile = await fetchProfile(targetId);
      setProfile(userProfile);
      return userProfile;
    },
    [clerkUser?.id, fetchProfile]
  );

  // Manage profile loading lifecycle and account-switch data isolation
  useEffect(() => {
    let isMounted = true;

    // Purge previous user's cached queries on user change or sign-out
    for (const key of USER_QUERY_KEYS) {
      queryClient.removeQueries({ queryKey: [key] });
    }

    if (!isAuthLoaded || !isUserLoaded) {
      return;
    }

    if (!isSignedIn || !clerkUser) {
      setProfile(null);
      setClerkTokenGetter(null);
      return;
    }

    setProfileLoading(true);
    fetchProfile(clerkUser.id)
      .then((resolvedProfile) => {
        if (isMounted) {
          setProfile(resolvedProfile);
          setProfileLoading(false);
        }
      })
      .catch((err) => {
        console.warn("[AuthContext] Error loading profile for Clerk user:", err);
        if (isMounted) {
          setProfile(null);
          setProfileLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isAuthLoaded, isUserLoaded, isSignedIn, clerkUser?.id, fetchProfile]);

  const isLoading = !isAuthLoaded || !isUserLoaded || (!!isSignedIn && profileLoading);
  const isAuthenticated = !!isSignedIn && !!clerkUser;
  const profileId = profile?.id ?? null;

  const signOut = useCallback(async () => {
    try {
      await clerkSignOut();
    } catch (err) {
      console.warn("[AuthContext] signOut error:", err);
    } finally {
      setProfile(null);
      setClerkTokenGetter(null);
      for (const key of USER_QUERY_KEYS) {
        queryClient.removeQueries({ queryKey: [key] });
      }
    }
  }, [clerkSignOut]);

  const updateTargetExams = useCallback(
    async (exams: string[]): Promise<boolean> => {
      if (!profileId) return false;
      try {
        const { error } = await supabase.rpc("save_user_onboarding_profile", {
          p_gender: null,
          p_exam_ids: exams && exams.length > 0 ? exams : null,
        });

        if (error) {
          console.warn("[AuthContext] updateTargetExams RPC error:", error.message);
          return false;
        }

        await refreshProfile();
        return true;
      } catch (err) {
        console.warn("[AuthContext] updateTargetExams error:", err);
        return false;
      }
    },
    [profileId, refreshProfile]
  );

  const touchStreak = useCallback(async () => {
    if (!profileId) return;
    try {
      await supabase.rpc("touch_streak");
      await refreshProfile();
    } catch (err) {
      console.warn("[AuthContext] touchStreak error:", err);
    }
  }, [profileId, refreshProfile]);

  // Compatibility adapters for consumers expecting user and session objects
  const authUser: MobileAuthUser | null = useMemo(() => {
    if (!isAuthenticated || !clerkUser) return null;
    const primaryEmail =
      clerkUser.primaryEmailAddress?.emailAddress ||
      clerkUser.emailAddresses?.[0]?.emailAddress ||
      undefined;
    return {
      id: profile?.id || "",
      email: primaryEmail,
      name: profile?.name || clerkUser.fullName || clerkUser.firstName || primaryEmail?.split("@")[0] || "Aspirant",
      clerkId: clerkUser.id,
    };
  }, [isAuthenticated, clerkUser, profile]);

  const authSession: MobileAuthSession | null = useMemo(() => {
    if (!isAuthenticated || !authUser || !profile) return null;
    return { user: authUser };
  }, [isAuthenticated, authUser, profile]);

  // Compatibility stubs for legacy auth screens pending Phase 4F-3 & 4F-4
  const signInWithEmail = useCallback(async () => {
    return {
      error: new Error("Email/password sign-in is migrating to Clerk in Phase 4F-4. Please sign in via the web platform."),
    };
  }, []);

  const signUpWithEmail = useCallback(async () => {
    return {
      error: new Error("Registration is migrating to Clerk in Phase 4F-4. Please sign up via the web platform."),
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    return {
      error: new Error("Google Sign-In is migrating to Clerk in Phase 4F-3."),
    };
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      isLoading,
      isAuthenticated,
      clerkUser,
      profile,
      profileId,

      loading: isLoading,
      session: authSession,
      user: authUser,
      signOut,
      refreshProfile,
      updateTargetExams,
      touchStreak,

      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
    }),
    [
      isLoading,
      isAuthenticated,
      clerkUser,
      profile,
      profileId,
      authSession,
      authUser,
      signOut,
      refreshProfile,
      updateTargetExams,
      touchStreak,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
