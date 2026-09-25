import React, { useEffect } from "react";
import { View, ActivityIndicator, TouchableOpacity } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Text } from "@/components/ui/Text";
import { useAuth } from "@/features/auth/AuthContext";

/**
 * Minimal fallback callback screen for mobile deep-links.
 * Native Clerk OAuth completes via WebBrowser.openAuthSessionAsync in-place.
 * This route exists solely as a safe routing fallback if an external redirect URL lands here.
 */
export default function CallbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ error?: string; error_description?: string }>();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    if (params.error || params.error_description) {
      return;
    }

    if (isAuthenticated) {
      router.replace("/(tabs)");
    } else {
      router.replace("/(auth)/login");
    }
  }, [isAuthenticated, isLoading, params.error, params.error_description, router]);

  const errorMessage = params.error_description || params.error || null;

  return (
    <View className="flex-1 items-center justify-center bg-white space-y-4 px-6">
      {errorMessage ? (
        <View className="items-center space-y-3 w-full max-w-sm">
          <Text variant="h3" className="text-rose-600">Sign-In Error</Text>
          <Text variant="caption" className="text-center text-slate-600">{errorMessage}</Text>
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
          <Text variant="caption">Completing authentication...</Text>
        </>
      )}
    </View>
  );
}
