import React, { useState } from "react";
import { View, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Text } from "@/components/ui/Text";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MathRenderer } from "@/components/ui/MathRenderer";
import { supabase } from "@/lib/supabase";
import { formatTimeFriendly } from "@shared/utils/formatters";
import { randomizeQuestionOptions } from "@shared/utils/randomizeOptions";
import { TestAttempt } from "@shared/types";
import { 
  Award, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  BarChart3, 
  ArrowRight, 
  Home, 
  RotateCcw,
  Sparkles,
  ShieldCheck,
  ChevronDown,
  ChevronUp
} from "lucide-react-native";

export default function TestResultScreen() {
  const router = useRouter();
  const { testId, attemptId } = useLocalSearchParams<{ testId: string; attemptId: string }>();

  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});

  // 1. Fetch Attempt Summary
  const { data: attempt, isLoading } = useQuery<TestAttempt | null>({
    queryKey: ["testAttemptResult", attemptId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("test_attempts")
        .select("*, mock_test:mock_tests(*)")
        .eq("id", attemptId)
        .single();
      if (error) throw error;
      return data as TestAttempt;
    }
  });

  // 2. Fetch User Answers & Questions
  const { data: answerList, isLoading: loadingAnswers } = useQuery({
    queryKey: ["testAttemptAnswers", attemptId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("test_answers")
        .select(`
          id,
          attempt_id,
          question_id,
          selected_option,
          is_correct,
          time_spent_seconds,
          marked_for_review,
          created_at,
          question:questions(
            id,
            question_number,
            question_text,
            question_text_hi,
            question_image,
            explanation,
            explanation_hi,
            explanation_image_path,
            correct_option,
            difficulty,
            marks,
            negative_marks,
            language,
            options:question_options(id, option_key, option_text, option_text_hi, option_image)
          )
        `)
        .eq("attempt_id", attemptId);
      if (error) throw error;
      return (data || []).map((ans: any) => ({
        ...ans,
        question: ans.question ? randomizeQuestionOptions(ans.question, attemptId) : ans.question,
      }));
    }
  });

  const toggleExpand = (id: string) => {
    setExpandedQuestions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (isLoading || !attempt) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center space-y-3">
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text variant="caption">Calculating official scorecard...</Text>
      </SafeAreaView>
    );
  }

  const summary = attempt.summary || {
    totalQuestions: answerList?.length || 0,
    attempted: 0,
    correct: 0,
    incorrect: 0,
    unattempted: 0,
    maxMarks: attempt.mock_test?.total_marks || 100
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      
      {/* Top Header */}
      <View className="px-5 pt-3 pb-3 bg-white border-b border-slate-200/80 flex-row items-center justify-between">
        <View>
          <Text variant="h2" className="text-lg">Scorecard & Solutions</Text>
          <Text variant="caption" className="text-xs text-slate-500">{attempt.mock_test?.title || "Mock Test"}</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.replace("/(tabs)")}
          className="p-2 rounded-xl bg-slate-100 border border-slate-200"
        >
          <Home size={18} color="#334155" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        <View className="space-y-5">
          
          {/* 1. HERO SCORECARD BANNER */}
          <Card variant="elevated" className="p-6 bg-brand-600 border-brand-700 space-y-4">
            <View className="flex-row items-center justify-between">
              <Badge label="Official Server Score" variant="brand" className="bg-white/20 border-white/30" />
              <View className="flex-row items-center space-x-1">
                <ShieldCheck size={14} color="#a5b4fc" />
                <Text variant="micro" className="text-indigo-200">Verified</Text>
              </View>
            </View>

            <View className="flex-row items-baseline space-x-2">
              <Text variant="display" className="text-4xl text-white font-black">
                {attempt.score.toFixed(1)}
              </Text>
              <Text variant="body" className="text-indigo-200 font-semibold">
                / {summary.maxMarks || 100} Marks
              </Text>
            </View>

            {/* Metric Strip */}
            <View className="grid grid-cols-3 gap-2 bg-brand-700/60 p-3 rounded-2xl border border-brand-500/40 flex-row justify-between">
              <View className="items-center flex-1">
                <Text variant="micro" className="text-indigo-200">Accuracy</Text>
                <Text variant="bodyStrong" className="text-white text-sm font-bold">{attempt.accuracy || 0}%</Text>
              </View>
              <View className="items-center flex-1 border-x border-brand-500/40">
                <Text variant="micro" className="text-indigo-200">Time Taken</Text>
                <Text variant="bodyStrong" className="text-white text-sm font-bold">{formatSecondsToTime(attempt.time_taken_seconds || 0)}</Text>
              </View>
              <View className="items-center flex-1">
                <Text variant="micro" className="text-indigo-200">Percentile</Text>
                <Text variant="bodyStrong" className="text-amber-300 text-sm font-bold">
                  {summary.percentile ? `${summary.percentile}th` : "—"}
                </Text>
              </View>
            </View>
          </Card>

          {/* 2. ATTEMPT BREAKDOWN 4-GRID */}
          <View className="grid grid-cols-2 gap-3 flex-row flex-wrap">
            <Card className="p-3.5 bg-emerald-50 border-emerald-200 flex-1 min-w-[140px] space-y-1">
              <View className="flex-row items-center justify-between">
                <Text variant="micro" className="text-emerald-700">Correct</Text>
                <CheckCircle2 size={16} color="#059669" />
              </View>
              <Text variant="display" className="text-2xl text-emerald-950">{summary.correct || 0}</Text>
            </Card>

            <Card className="p-3.5 bg-rose-50 border-rose-200 flex-1 min-w-[140px] space-y-1">
              <View className="flex-row items-center justify-between">
                <Text variant="micro" className="text-rose-700">Incorrect</Text>
                <XCircle size={16} color="#e11d48" />
              </View>
              <Text variant="display" className="text-2xl text-rose-950">{summary.incorrect || 0}</Text>
            </Card>

            <Card className="p-3.5 bg-slate-100 border-slate-200 flex-1 min-w-[140px] space-y-1">
              <View className="flex-row items-center justify-between">
                <Text variant="micro" className="text-slate-600">Unattempted</Text>
                <Clock size={16} color="#64748b" />
              </View>
              <Text variant="display" className="text-2xl text-slate-800">{summary.unattempted || 0}</Text>
            </Card>

            <Card className="p-3.5 bg-indigo-50 border-indigo-200 flex-1 min-w-[140px] space-y-1">
              <View className="flex-row items-center justify-between">
                <Text variant="micro" className="text-indigo-700">Total MCQs</Text>
                <BarChart3 size={16} color="#4f46e5" />
              </View>
              <Text variant="display" className="text-2xl text-indigo-950">{summary.totalQuestions || 0}</Text>
            </Card>
          </View>

          {/* 3. STEP-BY-STEP QUESTION SOLUTIONS */}
          <View className="space-y-3">
            <Text variant="h2" className="text-lg">Detailed Solutions & Explanations</Text>

            {answerList && answerList.map((ansRow: any, idx: number) => {
              const q = ansRow.question;
              if (!q) return null;

              const isCorrect = ansRow.is_correct;
              const isUnattempted = !ansRow.selected_option;
              const isExpanded = !!expandedQuestions[q.id];

              return (
                <Card key={q.id} className="p-4 bg-white border-slate-200 space-y-3">
                  <View className="flex-row items-center justify-between">
                    <Text variant="bodyStrong" className="text-xs text-slate-600 font-bold">
                      Question {idx + 1}
                    </Text>
                    <Badge
                      label={isCorrect ? "Correct (+2)" : isUnattempted ? "Unattempted (0)" : "Incorrect (-0.5)"}
                      variant={isCorrect ? "emerald" : isUnattempted ? "slate" : "rose"}
                    />
                  </View>

                  <Text variant="body" className="text-sm text-slate-900 leading-relaxed font-medium">
                    <MathRenderer content={q.question_text} />
                  </Text>

                  {/* Options Comparison */}
                  <View className="space-y-1.5 pt-1">
                    {q.options?.map((opt: any) => {
                      const canonicalKey = opt.canonical_key || opt.option_key;
                      const displayLabel = opt.display_label || opt.option_key;
                      const optText = opt.option_text || `Option ${displayLabel}`;
                      const isOptionCorrect = q.correct_option === canonicalKey;
                      const isOptionSelected = ansRow.selected_option === canonicalKey;

                      let rowStyle = "bg-slate-50 border-slate-200";
                      if (isOptionCorrect) {
                        rowStyle = "bg-emerald-50 border-emerald-500";
                      } else if (isOptionSelected && !isOptionCorrect) {
                        rowStyle = "bg-rose-50 border-rose-500";
                      }

                      return (
                        <View
                          key={opt.id || canonicalKey}
                          className={`p-3 rounded-xl border flex-row items-center space-x-2.5 ${rowStyle}`}
                        >
                          <Text variant="bodyStrong" className="text-xs font-bold w-5">{displayLabel}.</Text>
                          <Text variant="body" className="flex-1 text-xs text-slate-800">
                            <MathRenderer content={optText} />
                          </Text>
                          {isOptionCorrect && <CheckCircle2 size={16} color="#059669" />}
                          {isOptionSelected && !isOptionCorrect && <XCircle size={16} color="#e11d48" />}
                        </View>
                      );
                    })}
                  </View>

                  {/* Explanation Toggle */}
                  {q.explanation && (
                    <View className="pt-2 border-t border-slate-100">
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => toggleExpand(q.id)}
                        className="flex-row items-center justify-between py-1"
                      >
                        <Text variant="bodyStrong" className="text-xs text-brand-600 font-bold">
                          {isExpanded ? "Hide Step-by-Step Explanation" : "View Step-by-Step Explanation"}
                        </Text>
                        {isExpanded ? <ChevronUp size={16} color="#4f46e5" /> : <ChevronDown size={16} color="#4f46e5" />}
                      </TouchableOpacity>

                      {isExpanded && (
                        <View className="p-3 bg-brand-50/60 rounded-2xl border border-brand-100 mt-2 space-y-1">
                          <Text variant="caption" className="text-xs text-brand-950 font-bold">Explanation:</Text>
                          <Text variant="body" className="text-xs text-slate-700 leading-relaxed">
                            <MathRenderer content={q.explanation} />
                          </Text>
                        </View>
                      )}
                    </View>
                  )}
                </Card>
              );
            })}
          </View>

          {/* 4. Action Buttons */}
          <View className="space-y-2 pt-2">
            <Button
              variant="primary"
              size="lg"
              title="Practice Another Test"
              onPress={() => router.replace("/(tabs)/practice")}
              iconRight={<ArrowRight size={18} color="#ffffff" />}
            />
            <Button
              variant="outline"
              size="md"
              title="Return to Home Dashboard"
              onPress={() => router.replace("/(tabs)")}
            />
          </View>

        </View>
      </ScrollView>

    </SafeAreaView>
  );
}
