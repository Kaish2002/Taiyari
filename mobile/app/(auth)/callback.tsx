import React, { useEffect, useState } from "react";
import { View, ActivityIndicator, TouchableOpacity } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Text } from "@/components/ui/Text";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";

export default function CallbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string; error?: string; error_description?: string }>();
  const { refreshProfile } = useAuth();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function handleAuth() {
      console.log("[AUTH DEBUG] callback.tsx mounted with params keys:", Object.keys(params));
      const code = params.code;
      if (code) {
        console.log("[AUTH DEBUG] Authorization code received in callback (length:", code.length, ")");
        try {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            console.log("[AUTH DEBUG] exchangeCodeForSession failed:", error.message);
            setErrorMsg(error.message || "Failed to exchange authorization code.");
          } else if (data?.session?.user) {
            console.log("[AUTH DEBUG] exchangeCodeForSession succeeded, session established for user:", data.session.user.id);
            const profile = await refreshProfile(data.session.user.id);
            const isOnboarded = profile?.onboarding_completed === true;
            console.log("[AUTH DEBUG] User onboarding_completed:", isOnboarded);
            if (isOnboarded) {
              router.replace("/(tabs)");
            } else {
              router.replace("/(onboarding)/target-exams");
            }
          } else {
            console.log("[AUTH DEBUG] exchangeCodeForSession returned without user session");
            router.replace("/(tabs)");
          }
        } catch (err: any) {
          console.log("[AUTH DEBUG] exchangeCodeForSession exception:", err.message);
          setErrorMsg(err.message || "Authentication error occurred.");
        }
      } else if (params.error) {
        console.log("[AUTH DEBUG] Callback received error param:", params.error, params.error_description);
        setErrorMsg(params.error_description || params.error || "Authentication was canceled.");
      } else {
        console.log("[AUTH DEBUG] No code or error in callback params, checking existing session");
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          console.log("[AUTH DEBUG] Existing session found for user:", session.user.id);
          const profile = await refreshProfile(session.user.id);
          const isOnboarded = profile?.onboarding_completed === true;
          if (isOnboarded) {
            router.replace("/(tabs)");
          } else {
            router.replace("/(onboarding)/target-exams");
          }
        } else {
          console.log("[AUTH DEBUG] No existing session found, redirecting to login");
          router.replace("/(auth)/login");
        }
      }
    }

    handleAuth();
  }, [params.code, params.error]);

  return (
    <View className="flex-1 items-center justify-center bg-white space-y-4 px-6">
      {errorMsg ? (
        <View className="items-center space-y-3 w-full max-w-sm">
          <Text variant="h3" className="text-rose-600">Sign-In Error</Text>
          <Text variant="caption" className="text-center text-slate-600">{errorMsg}</Text>
          <TouchableOpacity
            onPress={() => router.replace("/(auth)/login")}
            className="mt-3 px-5 py-2.5 rounded-xl bg-brand-600 active:bg-brand-700"
          >
            <Text variant="bodyStrong" className="text-white font-bold text-xs">
              Return to Sign In
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <ActivityIndicator size="large" color="#4f46e5" />
          <Text variant="caption">Authenticating your Taiyari session...</Text>
        </>
      )}
    </View>
  );
}
