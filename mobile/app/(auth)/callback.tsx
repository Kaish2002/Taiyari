import React, { useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";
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
          } else if (data?.session) {
            console.log("[AUTH DEBUG] exchangeCodeForSession succeeded, session established");
            await refreshProfile();
            router.replace("/(tabs)");
          } else {
            console.log("[AUTH DEBUG] exchangeCodeForSession returned without session");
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
        console.log("[AUTH DEBUG] No code or error in callback params, checking session");
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          console.log("[AUTH DEBUG] Existing session found, navigating to tabs");
          router.replace("/(tabs)");
        } else {
          console.log("[AUTH DEBUG] No existing session found, redirecting to login");
          router.replace("/(auth)/login");
        }
      }
    }

    handleAuth();
  }, [params.code, params.error]);

  return (
    <View className="flex-1 items-center justify-center bg-white space-y-3 px-6">
      {errorMsg ? (
        <View className="items-center space-y-2">
          <Text variant="h3" className="text-rose-600">Sign-In Error</Text>
          <Text variant="caption" className="text-center text-slate-600">{errorMsg}</Text>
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
