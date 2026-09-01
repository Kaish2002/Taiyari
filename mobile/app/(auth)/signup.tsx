import React, { useState } from "react";
import { View, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { useRouter, Link } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Text";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/features/auth/AuthContext";
import { User, Lock, Mail, ArrowRight, Sparkles, CheckCircle2 } from "lucide-react-native";

export default function SignupScreen() {
  const router = useRouter();
  const { signUpWithEmail, signInWithGoogle } = useAuth();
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

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSignup = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setErrorMsg("Please fill in all fields.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const { error } = await signUpWithEmail(email, password, name);
      if (error) {
        setErrorMsg(error.message || "Failed to create account.");
      } else {
        router.replace("/(onboarding)/target-exams");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred.");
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
          {/* Header */}
          <View className="mb-6 space-y-1">
            <View className="inline-flex flex-row items-center px-3 py-1 rounded-full bg-brand-50 border border-brand-200 self-start mb-2">
              <Sparkles size={14} color="#4f46e5" />
              <Text variant="micro" className="text-brand-700 ml-1.5">Free Aspirant Account</Text>
            </View>
            <Text variant="h1" className="text-2xl">Create Your Account</Text>
            <Text variant="caption">Join thousands of aspirants preparing with verified CBT tests</Text>
          </View>

          {errorMsg && (
            <View className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 mb-4">
              <Text variant="caption" className="text-rose-700 font-bold text-xs">
                {errorMsg}
              </Text>
            </View>
          )}

          {/* Form */}
          <View className="space-y-4">
            {/* Name */}
            <View className="space-y-1.5">
              <Text variant="micro" className="text-slate-600">Full Name</Text>
              <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-3 focus:border-brand-500">
                <User size={18} color="#64748b" />
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Rahul Sharma"
                  placeholderTextColor="#94a3b8"
                  className="flex-1 text-sm text-slate-900 font-medium ml-2"
                />
              </View>
            </View>

            {/* Email */}
            <View className="space-y-1.5">
              <Text variant="micro" className="text-slate-600">Email Address</Text>
              <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-3 focus:border-brand-500">
                <Mail size={18} color="#64748b" />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="aspirant@example.com"
                  placeholderTextColor="#94a3b8"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  className="flex-1 text-sm text-slate-900 font-medium ml-2"
                />
              </View>
            </View>

            {/* Password */}
            <View className="space-y-1.5">
              <Text variant="micro" className="text-slate-600">Create Password (min 6 chars)</Text>
              <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-3 focus:border-brand-500">
                <Lock size={18} color="#64748b" />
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

            {/* Features Checklist */}
            <View className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1.5">
              <View className="flex-row items-center space-x-2">
                <CheckCircle2 size={14} color="#10b981" />
                <Text variant="caption" className="text-xs text-slate-700 font-medium ml-1">
                  100% Free full-length mock tests & PYQ shifts
                </Text>
              </View>
              <View className="flex-row items-center space-x-2">
                <CheckCircle2 size={14} color="#10b981" />
                <Text variant="caption" className="text-xs text-slate-700 font-medium ml-1">
                  Server-scored scorecard with All India ranking
                </Text>
              </View>
            </View>

            {/* Submit */}
            <View className="pt-2 space-y-2.5">
              <Button
                variant="primary"
                size="lg"
                title="Create Account with Email"
                loading={loading}
                onPress={handleSignup}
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

            {/* Footer */}
            <View className="flex-row items-center justify-center space-x-1 pt-4 border-t border-slate-100">
              <Text variant="caption">Already have an account?</Text>
              <Link href="/(auth)/login" asChild>
                <TouchableOpacity>
                  <Text variant="caption" className="text-brand-600 font-bold ml-1">
                    Sign In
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
