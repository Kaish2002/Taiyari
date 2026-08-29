import React, { useState } from "react";
import { View, TextInput, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Text";
import { Button } from "@/components/ui/Button";
import { supabase } from "@/lib/supabase";
import { Mail, CheckCircle2, ChevronLeft } from "lucide-react-native";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleReset = async () => {
    if (!email.trim()) {
      setErrorMsg("Please enter your registered email address.");
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (error) {
        setErrorMsg(error.message);
      } else {
        setSubmitted(true);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to send reset link.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white p-6 justify-between">
      <View className="space-y-6">
        <TouchableOpacity
          onPress={() => router.back()}
          className="flex-row items-center self-start p-1 -ml-1 text-slate-600"
        >
          <ChevronLeft size={20} color="#334155" />
          <Text variant="caption" className="font-bold ml-1">Back</Text>
        </TouchableOpacity>

        <View className="space-y-1">
          <Text variant="h1">Reset Password</Text>
          <Text variant="caption">Enter your registered email address to receive password reset instructions.</Text>
        </View>

        {submitted ? (
          <View className="p-6 rounded-3xl bg-emerald-50 border border-emerald-200 items-center text-center space-y-3">
            <CheckCircle2 size={36} color="#059669" />
            <Text variant="h3" className="text-emerald-950 text-center">Reset Email Sent</Text>
            <Text variant="caption" className="text-emerald-800 text-center">
              Please check your inbox for instructions to reset your account password.
            </Text>
            <Button variant="outline" title="Return to Login" onPress={() => router.replace("/(auth)/login")} />
          </View>
        ) : (
          <View className="space-y-4">
            {errorMsg && (
              <View className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200">
                <Text variant="caption" className="text-rose-700 font-bold text-xs">{errorMsg}</Text>
              </View>
            )}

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
              title="Send Password Reset Email"
              loading={loading}
              onPress={handleReset}
            />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
