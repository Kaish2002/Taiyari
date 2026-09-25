import React, { useState } from "react";
import { View, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { useRouter, Link } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Text";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/features/auth/AuthContext";
import { useSignIn, isClerkAPIResponseError } from "@clerk/clerk-expo";
import { Lock, Mail, ArrowRight, Sparkles } from "lucide-react-native";

export default function LoginScreen() {
  const router = useRouter();
  const { signInWithGoogle } = useAuth();
  const { isLoaded, signIn, setActive } = useSignIn();
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setErrorMsg(null);
    try {
      const { error } = await signInWithGoogle();
      if (error) {
        setErrorMsg(error.message || "Google Sign-In failed.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setErrorMsg("Please enter both email and password.");
      return;
    }

    if (!isLoaded || !signIn) {
      setErrorMsg("Authentication service is loading. Please try again in a moment.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const result = await signIn.create({
        identifier: email.trim(),
        password,
      });

      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        router.replace("/(tabs)");
      } else {
        console.warn("[LoginScreen] Sign-in status incomplete:", result.status);
        setErrorMsg(`Sign-in requires additional verification (${result.status}).`);
      }
    } catch (err: any) {
      console.warn("[LoginScreen] handleLogin error:", err);
      if (isClerkAPIResponseError(err)) {
        const firstError = err.errors?.[0];
        setErrorMsg(firstError?.longMessage || firstError?.message || "Invalid email or password.");
      } else {
        setErrorMsg(err.message || "An unexpected error occurred during sign-in.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingVertical: 20, justifyContent: "center" }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Brand Header */}
          <View className="items-center mb-8 space-y-2">
            <View className="w-14 h-14 rounded-2xl bg-brand-600 items-center justify-center shadow-lg shadow-brand-500/30 mb-2">
              <Sparkles size={28} color="#ffffff" />
            </View>
            <Text variant="display" className="text-2xl text-slate-900 tracking-tight">
              Taiyari Book
            </Text>
            <Text variant="caption" className="text-center text-slate-500">
              India&apos;s Dedicated Exam Preparation & CBT Practice Platform
            </Text>
          </View>

          {/* Form Card */}
          <View className="space-y-4">
            <View>
              <Text variant="h2" className="text-xl">Student Sign In</Text>
              <Text variant="caption">Access your saved tests, bookmarks, and performance history</Text>
            </View>

            {errorMsg && (
              <View className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200">
                <Text variant="caption" className="text-rose-700 font-bold text-xs">
                  {errorMsg}
                </Text>
              </View>
            )}

            {/* Email Input */}
            <View className="space-y-1.5">
              <Text variant="micro" className="text-slate-600">Email Address</Text>
              <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-3 focus:border-brand-500">
                <Mail size={18} color="#64748b" className="mr-2" />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="aspirant@example.com"
                  placeholderTextColor="#94a3b8"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  className="flex-1 text-sm text-slate-900 font-medium ml-2"
                />
              </View>
            </View>

            {/* Password Input */}
            <View className="space-y-1.5">
              <View className="flex-row justify-between items-center">
                <Text variant="micro" className="text-slate-600">Password</Text>
                <Link href="/(auth)/forgot-password" asChild>
                  <TouchableOpacity>
                    <Text variant="micro" className="text-brand-600 font-bold">Forgot?</Text>
                  </TouchableOpacity>
                </Link>
              </View>
              <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-3 focus:border-brand-500">
                <Lock size={18} color="#64748b" className="mr-2" />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor="#94a3b8"
                  secureTextEntry
                  className="flex-1 text-sm text-slate-900 font-medium ml-2"
                />
              </View>
            </View>

            {/* Submit Button */}
            <View className="pt-2 space-y-2.5">
              <Button
                variant="primary"
                size="lg"
                title="Sign In with Email"
                loading={loading}
                onPress={handleLogin}
                iconRight={<ArrowRight size={18} color="#ffffff" />}
              />

              <Button
                variant="secondary"
                size="lg"
                title="Continue with Google"
                loading={googleLoading}
                onPress={handleGoogleLogin}
              />
            </View>

            {/* Guest Browsing Link */}
            <TouchableOpacity
              onPress={() => router.replace("/(tabs)")}
              className="py-2.5 items-center justify-center"
            >
              <Text variant="caption" className="text-slate-600 font-semibold text-xs">
                Continue as Guest Aspirant →
              </Text>
            </TouchableOpacity>

            {/* Sign Up Footer */}
            <View className="flex-row items-center justify-center space-x-1 pt-4 border-t border-slate-100">
              <Text variant="caption">New to TaiyariBook?</Text>
              <Link href="/(auth)/signup" asChild>
                <TouchableOpacity>
                  <Text variant="caption" className="text-brand-600 font-bold ml-1">
                    Create Account
                  </Text>
                </TouchableOpacity>
              </Link>
            </View>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
