import React, { useState } from "react";
import { View, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Text";
import { Button } from "@/components/ui/Button";
import { useSignIn, isClerkAPIResponseError } from "@clerk/clerk-expo";
import { Mail, Lock, ChevronLeft, KeyRound, ArrowRight, RefreshCw } from "lucide-react-native";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { isLoaded, signIn, setActive } = useSignIn();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Step 2 state: Reset code and new password
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resendingCode, setResendingCode] = useState(false);

  const handleRequestReset = async () => {
    if (!email.trim()) {
      setErrorMsg("Please enter your registered email address.");
      return;
    }

    if (!isLoaded || !signIn) {
      setErrorMsg("Authentication service is loading. Please try again.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await signIn.create({
        strategy: "reset_password_email_code",
        identifier: email.trim(),
      });
      setCodeSent(true);
      setSuccessMsg(`We sent a 6-digit password reset code to ${email.trim()}`);
    } catch (err: any) {
      console.warn("[ForgotPasswordScreen] handleRequestReset error:", err);
      if (isClerkAPIResponseError(err)) {
        const firstError = err.errors?.[0];
        setErrorMsg(firstError?.longMessage || firstError?.message || "Failed to send reset code.");
      } else {
        setErrorMsg(err.message || "Failed to send password reset code.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!code.trim() || !newPassword || !confirmPassword) {
      setErrorMsg("Please fill in the verification code and new password.");
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    if (!isLoaded || !signIn) {
      setErrorMsg("Authentication service is loading. Please try again.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const result = await signIn.attemptFirstFactor({
        strategy: "reset_password_email_code",
        code: code.trim(),
        password: newPassword,
      });

      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        router.replace("/(tabs)");
      } else {
        console.warn("[ForgotPasswordScreen] Incomplete reset status:", result.status);
        setErrorMsg(`Password reset status: ${result.status}. Additional steps may be required.`);
      }
    } catch (err: any) {
      console.warn("[ForgotPasswordScreen] handleResetPassword error:", err);
      if (isClerkAPIResponseError(err)) {
        const firstError = err.errors?.[0];
        setErrorMsg(firstError?.longMessage || firstError?.message || "Invalid or expired reset code.");
      } else {
        setErrorMsg(err.message || "Failed to reset password.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!isLoaded || !signIn) return;
    setResendingCode(true);
    setErrorMsg(null);
    try {
      await signIn.create({
        strategy: "reset_password_email_code",
        identifier: email.trim(),
      });
      setSuccessMsg("A new password reset code has been sent to your email.");
    } catch (err: any) {
      if (isClerkAPIResponseError(err)) {
        const firstError = err.errors?.[0];
        setErrorMsg(firstError?.longMessage || firstError?.message || "Failed to resend code.");
      } else {
        setErrorMsg(err.message || "Failed to resend password reset code.");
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
          contentContainerStyle={{ flexGrow: 1, padding: 24, justifyContent: "space-between" }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="space-y-6">
            <TouchableOpacity
              onPress={() => router.back()}
              className="flex-row items-center self-start p-1 -ml-1 text-slate-600"
            >
              <ChevronLeft size={20} color="#334155" />
              <Text variant="caption" className="font-bold ml-1">Back</Text>
            </TouchableOpacity>

            <View className="space-y-1">
              <Text variant="h1">{codeSent ? "Set New Password" : "Reset Password"}</Text>
              <Text variant="caption">
                {codeSent
                  ? "Enter the 6-digit code sent to your email along with your new password."
                  : "Enter your registered email address to receive password reset instructions."}
              </Text>
            </View>

            {successMsg && (
              <View className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                <Text variant="caption" className="text-emerald-800 font-medium text-xs">
                  {successMsg}
                </Text>
              </View>
            )}

            {errorMsg && (
              <View className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200">
                <Text variant="caption" className="text-rose-700 font-bold text-xs">
                  {errorMsg}
                </Text>
              </View>
            )}

            {codeSent ? (
              /* Step 2: Verification Code + New Password */
              <View className="space-y-4">
                {/* 6-Digit Code */}
                <View className="space-y-1.5">
                  <Text variant="micro" className="text-slate-600">6-Digit Reset Code</Text>
                  <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-3 focus:border-brand-500">
                    <KeyRound size={18} color="#64748b" />
                    <TextInput
                      value={code}
                      onChangeText={setCode}
                      placeholder="123456"
                      placeholderTextColor="#94a3b8"
                      keyboardType="number-pad"
                      maxLength={6}
                      className="flex-1 text-sm text-slate-900 font-semibold tracking-widest ml-2"
                    />
                  </View>
                </View>

                {/* New Password */}
                <View className="space-y-1.5">
                  <Text variant="micro" className="text-slate-600">New Password (min 6 chars)</Text>
                  <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-3 focus:border-brand-500">
                    <Lock size={18} color="#64748b" />
                    <TextInput
                      value={newPassword}
                      onChangeText={setNewPassword}
                      placeholder="••••••••"
                      placeholderTextColor="#94a3b8"
                      secureTextEntry
                      className="flex-1 text-sm text-slate-900 font-medium ml-2"
                    />
                  </View>
                </View>

                {/* Confirm New Password */}
                <View className="space-y-1.5">
                  <Text variant="micro" className="text-slate-600">Confirm New Password</Text>
                  <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-3 focus:border-brand-500">
                    <Lock size={18} color="#64748b" />
                    <TextInput
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      placeholder="••••••••"
                      placeholderTextColor="#94a3b8"
                      secureTextEntry
                      className="flex-1 text-sm text-slate-900 font-medium ml-2"
                    />
                  </View>
                </View>

                <View className="pt-2 space-y-2.5">
                  <Button
                    variant="primary"
                    size="lg"
                    title="Update Password & Sign In"
                    loading={loading}
                    onPress={handleResetPassword}
                    iconRight={<ArrowRight size={18} color="#ffffff" />}
                  />

                  <TouchableOpacity
                    onPress={handleResendCode}
                    disabled={resendingCode}
                    className="py-2.5 flex-row items-center justify-center space-x-1.5"
                  >
                    <RefreshCw size={14} color="#4f46e5" />
                    <Text variant="caption" className="text-brand-600 font-semibold text-xs ml-1">
                      {resendingCode ? "Sending new code..." : "Resend Reset Code"}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      setCodeSent(false);
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className="py-2 items-center justify-center flex-row space-x-1"
                  >
                    <ChevronLeft size={16} color="#64748b" />
                    <Text variant="caption" className="text-slate-600 font-medium text-xs ml-0.5">
                      Back to Change Email
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              /* Step 1: Email Form */
              <View className="space-y-4">
                <View className="space-y-1.5">
                  <Text variant="micro" className="text-slate-600">Email Address</Text>
                  <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-3">
                    <Mail size={18} color="#64748b" />
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="aspirant@example.com"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      className="flex-1 text-sm text-slate-900 font-medium ml-2"
                    />
                  </View>
                </View>

                <Button
                  variant="primary"
                  size="lg"
                  title="Send Password Reset Code"
                  loading={loading}
                  onPress={handleRequestReset}
                  iconRight={<ArrowRight size={18} color="#ffffff" />}
                />

                <TouchableOpacity
                  onPress={() => router.replace("/(auth)/login")}
                  className="py-3 items-center justify-center"
                >
                  <Text variant="caption" className="text-brand-600 font-semibold text-xs">
                    Return to Student Sign In
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
