import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { View, ScrollView, TouchableOpacity, BackHandler, Alert, Modal, ActivityIndicator } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Text } from "@/components/ui/Text";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { MathRenderer } from "@/components/ui/MathRenderer";
import { supabase } from "@/lib/supabase";
import { formatSecondsToTime } from "@shared/utils/formatters";
import { randomizeQuestionsOptions } from "@shared/utils/randomizeOptions";
import { Question, QuestionStatus } from "@shared/types";
import { CBT_STATUS_COLORS } from "@shared/constants";
import { 
  Clock, 
  Grid, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  Bookmark, 
  Flag, 
  RotateCcw,
  AlertTriangle
} from "lucide-react-native";

export default function AttemptRunnerScreen() {
  const router = useRouter();
  const { testId, attemptId } = useLocalSearchParams<{ testId: string; attemptId: string }>();

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [paletteVisible, setPaletteVisible] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Answers Map: questionId -> { selectedOption, markedForReview }
  const [answers, setAnswers] = useState<Record<string, { selectedOption: "A" | "B" | "C" | "D" | "E" | null; markedForReview: boolean }>>({});
  const [visited, setVisited] = useState<Record<string, boolean>>({});

  // 1. Fetch Attempt Questions via Secure RPC
  const { data: attemptData, isLoading } = useQuery({
    queryKey: ["attemptQuestions", attemptId],
    queryFn: async () => {
      // Call secure RPC get_attempt_questions
      const { data, error } = await supabase.rpc("get_attempt_questions", {
        p_attempt_id: attemptId
      });
      if (error) throw error;
      const rawData = data as {
        attempt_id: string;
        deadline_at: string;
        duration_minutes: number;
        test_title: string;
        questions: (Question & { section_name?: string })[];
      };
      return {
        ...rawData,
        questions: randomizeQuestionsOptions(rawData.questions || [], attemptId),
      };
    },
    staleTime: Infinity // Never refetch mid-attempt
  });

  const questions = attemptData?.questions || [];
  const currentQuestion = questions[currentIndex];

  // 2. Timer Hook anchored to deadline_at
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);

  useEffect(() => {
    if (!attemptData?.deadline_at) return;

    const computeRemaining = () => {
      const deadline = new Date(attemptData.deadline_at).getTime();
      const now = new Date().getTime();
      const diff = Math.max(0, Math.floor((deadline - now) / 1000));
      setRemainingSeconds(diff);
      if (diff <= 0) {
        handleAutoSubmit();
      }
    };

    computeRemaining();
    const interval = setInterval(computeRemaining, 1000);
    return () => clearInterval(interval);
  }, [attemptData?.deadline_at]);

  // Mark current question as visited
  useEffect(() => {
    if (currentQuestion?.id) {
      setVisited((prev) => ({ ...prev, [currentQuestion.id]: true }));
    }
  }, [currentQuestion?.id]);

  // Prevent accidental hardware back button on Android
  useEffect(() => {
    const onBackPress = () => {
      confirmExitTest();
      return true;
    };
    const backHandler = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => backHandler.remove();
  }, []);

  const confirmExitTest = () => {
    Alert.alert(
      "Exit Mock Test?",
      "Your progress is saved, but the timer will continue running. Are you sure you want to exit?",
      [
        { text: "Resume Test", style: "cancel" },
        { text: "Exit to Home", style: "destructive", onPress: () => router.replace("/(tabs)") }
      ]
    );
  };

  // Option selection
  const handleSelectOption = (key: "A" | "B" | "C" | "D" | "E") => {
    if (!currentQuestion) return;
    const current = answers[currentQuestion.id] || { selectedOption: null, markedForReview: false };
    const newOption = current.selectedOption === key ? null : key;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        ...current,
        selectedOption: newOption
      }
    }));
  };

  // Clear current response
  const handleClearResponse = () => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        selectedOption: null,
        markedForReview: false
      }
    }));
  };

  // Mark for review & next
  const handleMarkReviewAndNext = () => {
    if (!currentQuestion) return;
    const current = answers[currentQuestion.id] || { selectedOption: null, markedForReview: false };
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        ...current,
        markedForReview: !current.markedForReview
      }
    }));
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  // Save & next
  const handleSaveAndNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  // Compute question status
  const getQuestionStatus = (qId: string): QuestionStatus => {
    const isVis = visited[qId];
    const ans = answers[qId];
    const hasOption = ans?.selectedOption !== null && ans?.selectedOption !== undefined;
    const isMarked = !!ans?.markedForReview;

    if (!isVis && !hasOption) return "not_visited";
    if (hasOption && isMarked) return "answered_and_marked";
    if (isMarked) return "marked_for_review";
    if (hasOption) return "answered";
    return "not_answered";
  };

  // Submission handler
  const handleSubmitTest = async () => {
    Alert.alert(
      "Submit Test",
      "Are you sure you want to finish and submit your answers?",
      [
        { text: "Continue Testing", style: "cancel" },
        { text: "Submit Final", onPress: () => performSubmit() }
      ]
    );
  };

  const handleAutoSubmit = async () => {
    performSubmit();
  };

  const performSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      // Build answers payload for submit_test_attempt RPC
      const answersPayload = questions.map((q) => {
        const a = answers[q.id];
        return {
          question_id: q.id,
          selected_option: a?.selectedOption || null,
          marked_for_review: a?.markedForReview || false,
          time_spent_seconds: 60
        };
      });

      const { data, error } = await supabase.rpc("submit_test_attempt", {
        p_attempt_id: attemptId,
        p_answers: answersPayload
      });

      if (error) {
        Alert.alert("Submission Error", error.message);
        return;
      }

      // Navigate to results screen
      router.replace({
        pathname: "/mock-tests/[testId]/result/[attemptId]",
        params: { testId, attemptId }
      });
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to submit attempt.");
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading || !attemptData) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center space-y-3">
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text variant="caption">Loading CBT Assessment Engine...</Text>
      </SafeAreaView>
    );
  }

  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : null;

  return (
    <SafeAreaView className="flex-1 bg-slate-100">
      
      {/* 1. TOP ASSESSMENT HEADER */}
      <View className="px-4 py-3 bg-white border-b border-slate-200/90 flex-row items-center justify-between shadow-2xs">
        <View className="flex-1 pr-2">
          <Text variant="bodyStrong" className="text-xs text-slate-800" numberOfLines={1}>
            {attemptData.test_title || "CBT Mock Test"}
          </Text>
          <Text variant="caption" className="text-[11px] text-slate-400 font-bold">
            Question {currentIndex + 1} of {questions.length}
          </Text>
        </View>

        {/* Live Countdown Pill */}
        <View className="flex-row items-center bg-slate-900 px-3 py-1.5 rounded-xl space-x-1.5 mr-2">
          <Clock size={13} color="#fbbf24" />
          <Text variant="mono" className="text-xs text-white font-bold">
            {formatSecondsToTime(remainingSeconds)}
          </Text>
        </View>

        {/* Question Palette Toggle Button */}
        <TouchableOpacity
          onPress={() => setPaletteVisible(true)}
          className="p-2 rounded-xl bg-slate-100 border border-slate-200"
        >
          <Grid size={18} color="#334155" />
        </TouchableOpacity>
      </View>

      {/* 2. QUESTION STAGE */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
      >
        {currentQuestion && (
          <View className="space-y-4">
            
            {/* Question Details Header */}
            <View className="flex-row items-center justify-between bg-white px-4 py-2.5 rounded-2xl border border-slate-200">
              <Badge label={currentQuestion.section_name || "General Section"} variant="brand" />
              <Text variant="micro" className="text-slate-400 font-bold">
                +{currentQuestion.marks || 2} / -{currentQuestion.negative_marks || 0.5} Marks
              </Text>
            </View>

            {/* Question Card */}
            <View className="p-5 bg-white rounded-3xl border border-slate-200 space-y-3">
              <Text variant="bodyStrong" className="text-base text-slate-900 leading-relaxed">
                <MathRenderer content={currentQuestion.question_text} />
              </Text>
            </View>

            {/* Options List */}
            <View className="space-y-2.5">
              {currentQuestion.options?.map((opt: any) => {
                const canonicalKey = opt.canonical_key || opt.option_key;
                const displayLabel = opt.display_label || opt.option_key;
                const optText = opt.option_text || `Option ${displayLabel}`;
                const isSelected = currentAnswer?.selectedOption === canonicalKey;

                return (
                  <TouchableOpacity
                    key={opt.id || canonicalKey}
                    activeOpacity={0.7}
                    onPress={() => handleSelectOption(canonicalKey)}
                    className={`p-4 rounded-2xl border flex-row items-center space-x-3 transition-all ${
                      isSelected
                        ? "bg-brand-50 border-brand-600 shadow-2xs"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    <View className={`w-8 h-8 rounded-full items-center justify-center border font-bold ${
                      isSelected
                        ? "bg-brand-600 border-brand-600 text-white"
                        : "bg-slate-100 border-slate-300 text-slate-700"
                    }`}>
                      <Text
                        variant="bodyStrong"
                        className={`text-xs ${isSelected ? "text-white" : "text-slate-700"}`}
                      >
                        {displayLabel}
                      </Text>
                    </View>

                    <Text
                      variant="body"
                      className={`flex-1 text-sm leading-relaxed ${
                        isSelected ? "text-brand-950 font-semibold" : "text-slate-800"
                      }`}
                    >
                      <MathRenderer content={optText} />
                    </Text>

                    {isSelected && <CheckCircle2 size={18} color="#4f46e5" />}
                  </TouchableOpacity>
                );
              })}
            </View>

          </View>
        )}
      </ScrollView>

      {/* 3. BOTTOM CBT CONTROL BAR */}
      <View className="absolute bottom-0 left-0 right-0 p-3.5 bg-white border-t border-slate-200/90 flex-row items-center justify-between">
        
        {/* Clear Response */}
        <TouchableOpacity
          onPress={handleClearResponse}
          className="p-2.5 rounded-xl bg-slate-100 border border-slate-200"
        >
          <RotateCcw size={16} color="#64748b" />
        </TouchableOpacity>

        {/* Mark for Review */}
        <TouchableOpacity
          onPress={handleMarkReviewAndNext}
          className={`px-3 py-2.5 rounded-xl border flex-row items-center space-x-1 ${
            currentAnswer?.markedForReview ? "bg-purple-100 border-purple-300" : "bg-slate-50 border-slate-200"
          }`}
        >
          <Flag size={14} color={currentAnswer?.markedForReview ? "#7c3aed" : "#64748b"} />
          <Text variant="caption" className="text-xs font-bold text-slate-700 ml-1">
            {currentAnswer?.markedForReview ? "Marked" : "Review"}
          </Text>
        </TouchableOpacity>

        {/* Previous & Next */}
        <View className="flex-row items-center space-x-1.5">
          <Button
            variant="outline"
            size="sm"
            disabled={currentIndex === 0}
            onPress={() => setCurrentIndex(currentIndex - 1)}
            icon={<ChevronLeft size={16} color="#334155" />}
          />
          <Button
            variant="primary"
            size="sm"
            title={currentIndex === questions.length - 1 ? "Submit" : "Save & Next"}
            onPress={currentIndex === questions.length - 1 ? handleSubmitTest : handleSaveAndNext}
            iconRight={<ChevronRight size={16} color="#ffffff" />}
          />
        </View>

      </View>

      {/* 4. QUESTION PALETTE MODAL */}
      <Modal
        visible={paletteVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setPaletteVisible(false)}
      >
        <View className="flex-1 bg-slate-900/60 justify-end">
          <View className="bg-white rounded-t-3xl p-5 max-h-[80%] space-y-4">
            
            <View className="flex-row items-center justify-between pb-2 border-b border-slate-100">
              <Text variant="h2" className="text-lg">Question Palette</Text>
              <TouchableOpacity onPress={() => setPaletteVisible(false)} className="p-1">
                <X size={22} color="#64748b" />
              </TouchableOpacity>
            </View>

            {/* Legend */}
            <View className="flex-row flex-wrap gap-2 py-1">
              <Badge label="Answered" variant="emerald" />
              <Badge label="Marked" variant="brand" />
              <Badge label="Not Answered" variant="rose" />
              <Badge label="Not Visited" variant="slate" />
            </View>

            {/* Question Grid */}
            <ScrollView className="max-h-[300px]">
              <View className="flex-row flex-wrap gap-2.5 py-2">
                {questions.map((q, idx) => {
                  const status = getQuestionStatus(q.id);
                  const isCurrent = idx === currentIndex;
                  const cStyle = CBT_STATUS_COLORS[status];

                  return (
                    <TouchableOpacity
                      key={q.id}
                      activeOpacity={0.7}
                      onPress={() => {
                        setCurrentIndex(idx);
                        setPaletteVisible(false);
                      }}
                      style={{
                        backgroundColor: cStyle.bg,
                        borderColor: isCurrent ? "#4f46e5" : cStyle.border,
                        borderWidth: isCurrent ? 2 : 1
                      }}
                      className="w-11 h-11 rounded-xl items-center justify-center relative"
                    >
                      <Text
                        variant="bodyStrong"
                        style={{ color: cStyle.text }}
                        className="text-xs"
                      >
                        {idx + 1}
                      </Text>
                      {status === "answered_and_marked" && (
                        <View className="w-2 h-2 rounded-full bg-emerald-500 absolute top-1 right-1" />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            {/* Final Submit Button */}
            <Button
              variant="amber"
              size="lg"
              title="Submit Full Test"
              loading={submitting}
              onPress={() => {
                setPaletteVisible(false);
                handleSubmitTest();
              }}
            />

          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}
