import React, { useState } from "react";
import { View, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { useRouter, Link } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Text";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/features/auth/AuthContext";
import { useSignUp, isClerkAPIResponseError } from "@clerk/clerk-expo";
import { User, Lock, Mail, ArrowRight, Sparkles, CheckCircle2, KeyRound, ChevronLeft, RefreshCw } from "lucide-react-native";

export default function SignupScreen() {
  const router = useRouter();
  const { signInWithGoogle } = useAuth();
  const { isLoaded, signUp, setActive } = useSignUp();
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

  // Email verification state
  const [pendingVerification, setPendingVerification] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [resendingCode, setResendingCode] = useState(false);
  const [codeSuccessMsg, setCodeSuccessMsg] = useState<string | null>(null);

  const handleSignup = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setErrorMsg("Please fill in all fields.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    if (!isLoaded || !signUp) {
      setErrorMsg("Authentication service is loading. Please try again in a moment.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setCodeSuccessMsg(null);

    const parts = name.trim().split(/\s+/);
    const firstName = parts[0] || "Student";
    const lastName = parts.slice(1).join(" ") || undefined;

    try {
      await signUp.create({
        emailAddress: email.trim(),
        password,
        firstName,
        lastName,
      });

      // Prepare email verification code
      await signUp.prepareEmailAddressVerification({
        strategy: "email_code",
      });

      setPendingVerification(true);
      setCodeSuccessMsg(`We sent a 6-digit verification code to ${email.trim()}`);
    } catch (err: any) {
      console.warn("[SignupScreen] handleSignup error:", err);
      if (isClerkAPIResponseError(err)) {
        const firstError = err.errors?.[0];
        setErrorMsg(firstError?.longMessage || firstError?.message || "Failed to create account.");
      } else {
        setErrorMsg(err.message || "An unexpected error occurred.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!verificationCode.trim()) {
      setErrorMsg("Please enter the 6-digit verification code.");
      return;
    }

    if (!isLoaded || !signUp) {
      setErrorMsg("Authentication service is loading. Please try again.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const completeSignUp = await signUp.attemptEmailAddressVerification({
        code: verificationCode.trim(),
      });

      if (completeSignUp.status === "complete") {
        await setActive({ session: completeSignUp.createdSessionId });
        router.replace("/(onboarding)/target-exams");
      } else {
        console.warn("[SignupScreen] Verification status incomplete:", completeSignUp.status);
        setErrorMsg(`Signup status: ${completeSignUp.status}. Additional steps may be required.`);
      }
    } catch (err: any) {
      console.warn("[SignupScreen] handleVerifyCode error:", err);
      if (isClerkAPIResponseError(err)) {
        const firstError = err.errors?.[0];
        setErrorMsg(firstError?.longMessage || firstError?.message || "Invalid or expired verification code.");
      } else {
        setErrorMsg(err.message || "Failed to verify code.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!isLoaded || !signUp) return;
    setResendingCode(true);
    setErrorMsg(null);
    try {
      await signUp.prepareEmailAddressVerification({
        strategy: "email_code",
      });
      setCodeSuccessMsg("A new verification code has been dispatched to your email.");
    } catch (err: any) {
      if (isClerkAPIResponseError(err)) {
        const firstError = err.errors?.[0];
        setErrorMsg(firstError?.longMessage || firstError?.message || "Failed to resend code.");
      } else {
        setErrorMsg(err.message || "Failed to resend verification code.");
      }
    } finally {
      setResendingCode(false);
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
            <Text variant="h1" className="text-2xl">
              {pendingVerification ? "Verify Your Email" : "Create Your Account"}
            </Text>
            <Text variant="caption">
              {pendingVerification
                ? "Enter the 6-digit confirmation code sent to your inbox to activate your account."
                : "Join thousands of aspirants preparing with verified CBT tests"}
            </Text>
          </View>

          {codeSuccessMsg && (
            <View className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 mb-4">
              <Text variant="caption" className="text-emerald-800 font-medium text-xs">
                {codeSuccessMsg}
              </Text>
            </View>
          )}

          {errorMsg && (
            <View className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 mb-4">
              <Text variant="caption" className="text-rose-700 font-bold text-xs">
                {errorMsg}
              </Text>
            </View>
          )}

          {pendingVerification ? (
            /* Email Verification Step */
            <View className="space-y-4">
              <View className="space-y-1.5">
                <Text variant="micro" className="text-slate-600">6-Digit Verification Code</Text>
                <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-3 focus:border-brand-500">
                  <KeyRound size={18} color="#64748b" />
                  <TextInput
                    value={verificationCode}
                    onChangeText={setVerificationCode}
                    placeholder="123456"
                    placeholderTextColor="#94a3b8"
                    keyboardType="number-pad"
                    maxLength={6}
                    className="flex-1 text-sm text-slate-900 font-semibold tracking-widest ml-2"
                  />
                </View>
              </View>

              <View className="pt-2 space-y-2.5">
                <Button
                  variant="primary"
                  size="lg"
                  title="Verify & Complete Sign Up"
                  loading={loading}
                  onPress={handleVerifyCode}
                  iconRight={<ArrowRight size={18} color="#ffffff" />}
                />

                <TouchableOpacity
                  onPress={handleResendCode}
                  disabled={resendingCode}
                  className="py-2.5 flex-row items-center justify-center space-x-1.5"
                >
                  <RefreshCw size={14} color="#4f46e5" />
                  <Text variant="caption" className="text-brand-600 font-semibold text-xs ml-1">
                    {resendingCode ? "Sending new code..." : "Resend Verification Code"}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setPendingVerification(false);
                    setErrorMsg(null);
                    setCodeSuccessMsg(null);
                  }}
                  className="py-2 items-center justify-center flex-row space-x-1"
                >
                  <ChevronLeft size={16} color="#64748b" />
                  <Text variant="caption" className="text-slate-600 font-medium text-xs ml-0.5">
                    Back to Edit Details
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            /* Registration Form */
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
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
