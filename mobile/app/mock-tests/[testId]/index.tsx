import React, { useState } from "react";
import { View, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Text } from "@/components/ui/Text";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/features/auth/AuthContext";
import { supabase } from "@/lib/supabase";
import { MockTest } from "@shared/types";
import { 
  ChevronLeft, 
  Clock, 
  Award, 
  ShieldCheck, 
  AlertCircle, 
  CheckCircle2, 
  ArrowRight,
  Layers
} from "lucide-react-native";

export default function TestInstructionsScreen() {
  const router = useRouter();
  const { testId } = useLocalSearchParams<{ testId: string }>();
  const { user } = useAuth();

  const [agreed, setAgreed] = useState(false);
  const [starting, setStarting] = useState(false);

  // Fetch test details
  const { data: test, isLoading } = useQuery<MockTest | null>({
    queryKey: ["mockTestDetail", testId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mock_tests")
        .select("*, exam:exams(*)")
        .eq("id", testId)
        .single();
      if (error) throw error;
      return data as MockTest;
    }
  });

  const handleStartTest = async () => {
    if (!agreed) {
      Alert.alert("Agreement Required", "Please check the box confirming you have read all exam instructions.");
      return;
    }
    if (!user) {
      Alert.alert("Authentication Required", "Please sign in to take this mock test so your answers and score can be verified.", [
        { text: "Cancel", style: "cancel" },
        { text: "Sign In", onPress: () => router.push("/(auth)/login") }
      ]);
      return;
    }

    setStarting(true);
    try {
      // Call server RPC start_test_attempt
      const { data, error } = await supabase.rpc("start_test_attempt", {
        p_test_id: testId
      });

      if (error) {
        Alert.alert("Could Not Start Test", error.message);
        return;
      }

      const rpcData = data as { attempt_id?: string; id?: string } | null;
      const attemptId = rpcData?.attempt_id || rpcData?.id;
      router.replace({
        pathname: "/mock-tests/[testId]/attempt",
        params: { testId, attemptId }
      });
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to initialize test attempt.");
    } finally {
      setStarting(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white p-6 justify-center items-center">
        <ActivityIndicator size="large" color="#4f46e5" />
      </SafeAreaView>
    );
  }

  if (!test) {
    return (
      <SafeAreaView className="flex-1 bg-white p-6 justify-center items-center space-y-4">
        <AlertCircle size={48} color="#ef4444" />
        <Text variant="h2">Test Not Found</Text>
        <Button variant="primary" title="Back to Practice" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      
      {/* Header */}
      <View className="px-5 pt-3 pb-3 bg-white border-b border-slate-200/80 flex-row items-center space-x-3">
        <TouchableOpacity onPress={() => router.back()} className="p-1 -ml-1">
          <ChevronLeft size={24} color="#334155" />
        </TouchableOpacity>
        <Text variant="h2" className="text-lg flex-1" numberOfLines={1}>Test Instructions</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        <View className="space-y-5">
          
          {/* Test Overview Card */}
          <Card variant="elevated" className="p-5 bg-white space-y-3.5">
            <View className="flex-row items-center justify-between">
              <Badge label={test.exam?.name || "Exam Test"} variant="brand" />
              <Badge label={test.difficulty || "Moderate"} variant="amber" />
            </View>

            <Text variant="h1" className="text-xl text-slate-900 leading-snug">
              {test.title}
            </Text>

            <View className="grid grid-cols-2 gap-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-100 flex-row justify-between">
              <View className="items-center flex-1">
                <Clock size={16} color="#4f46e5" />
                <Text variant="micro" className="text-[10px] text-slate-400 mt-1">Duration</Text>
                <Text variant="bodyStrong" className="text-sm text-slate-900 font-bold">{test.duration_minutes} Mins</Text>
              </View>
              <View className="items-center flex-1 border-x border-slate-200">
                <Award size={16} color="#059669" />
                <Text variant="micro" className="text-[10px] text-slate-400 mt-1">Total Marks</Text>
                <Text variant="bodyStrong" className="text-sm text-slate-900 font-bold">{test.total_marks}</Text>
              </View>
              <View className="items-center flex-1">
                <ShieldCheck size={16} color="#e11d48" />
                <Text variant="micro" className="text-[10px] text-slate-400 mt-1">Marking</Text>
                <Text variant="bodyStrong" className="text-sm text-slate-900 font-bold">+{test.default_positive_marks || 2} / -{test.default_negative_marks || 0.5}</Text>
              </View>
            </View>
          </Card>

          {/* Sections Breakdown */}
          {test.sections_config && test.sections_config.length > 0 && (
            <Card className="p-4 bg-white border-slate-200 space-y-2.5">
              <View className="flex-row items-center space-x-1.5">
                <Layers size={16} color="#4f46e5" />
                <Text variant="h3" className="text-sm text-slate-900">Exam Pattern & Sections</Text>
              </View>
              <View className="space-y-1.5">
                {test.sections_config.map((sec, idx) => (
                  <View key={idx} className="flex-row items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
                    <Text variant="caption" className="text-xs text-slate-800 font-semibold">{sec.name}</Text>
                    <Text variant="caption" className="text-xs text-slate-500 font-medium">
                      {sec.questions_count ? `${sec.questions_count} Questions` : "Section MCQs"} • {sec.marks || 50} Marks
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          )}

          {/* Important Rules */}
          <Card className="p-4 bg-white border-slate-200 space-y-2.5">
            <Text variant="h3" className="text-sm text-slate-900">Important CBT Guidelines</Text>
            <View className="space-y-2">
              <View className="flex-row items-start space-x-2">
                <Text variant="caption" className="text-xs text-slate-500 font-bold">1.</Text>
                <Text variant="caption" className="text-xs text-slate-700 flex-1 leading-relaxed">
                  The countdown timer in the top header indicates remaining test duration. The test will auto-submit upon timer expiration.
                </Text>
              </View>
              <View className="flex-row items-start space-x-2">
                <Text variant="caption" className="text-xs text-slate-500 font-bold">2.</Text>
                <Text variant="caption" className="text-xs text-slate-700 flex-1 leading-relaxed">
                  You can mark questions for review and jump across sections using the Question Palette drawer.
                </Text>
              </View>
              <View className="flex-row items-start space-x-2">
                <Text variant="caption" className="text-xs text-slate-500 font-bold">3.</Text>
                <Text variant="caption" className="text-xs text-slate-700 flex-1 leading-relaxed">
                  Scoring and ranking are evaluated server-side to guarantee official percentile accuracy.
                </Text>
              </View>
            </View>
          </Card>

          {/* Agreement Checkbox */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setAgreed(!agreed)}
            className={`p-4 rounded-2xl border flex-row items-center space-x-3 ${
              agreed ? "bg-brand-50/70 border-brand-500" : "bg-white border-slate-200"
            }`}
          >
            <View className={`w-6 h-6 rounded-lg items-center justify-center border ${
              agreed ? "bg-brand-600 border-brand-600" : "bg-white border-slate-300"
            }`}>
              {agreed && <CheckCircle2 size={16} color="#ffffff" />}
            </View>
            <Text variant="caption" className="text-xs text-slate-800 flex-1 font-medium leading-snug">
              I have read and understood all exam guidelines and instructions.
            </Text>
          </TouchableOpacity>

          {/* Launch CTA */}
          <Button
            variant="primary"
            size="lg"
            title="Start Mock Test Now"
            disabled={!agreed}
            loading={starting}
            onPress={handleStartTest}
            iconRight={<ArrowRight size={18} color="#ffffff" />}
          />

        </View>
      </ScrollView>

    </SafeAreaView>
  );
}
