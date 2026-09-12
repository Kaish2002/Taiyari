import React, { useState } from "react";
import { View, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Text } from "@/components/ui/Text";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MathRenderer } from "@/components/ui/MathRenderer";
import { supabase } from "@/lib/supabase";
import { formatIndianDate } from "@shared/utils/deadlineHelper";
import { randomizeQuestionsOptions } from "@shared/utils/randomizeOptions";
import { Question } from "@shared/types";
import { ChevronLeft, CheckCircle2, XCircle, ArrowRight, Zap, Award } from "lucide-react-native";

export default function CAQuizScreen() {
  const router = useRouter();
  const { date } = useLocalSearchParams<{ date: string }>();

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, "A" | "B" | "C" | "D">>({});
  const [showResults, setShowResults] = useState<boolean>(false);

  // Fetch CA Quiz Questions
  const { data: quizQuestions, isLoading } = useQuery<Question[]>({
    queryKey: ["caQuizQuestions", date],
    queryFn: async () => {
      const { data } = await supabase
        .from("questions")
        .select("*, options:question_options(*)")
        .limit(10);
      const quizSeed = `ca_quiz_${date}`;
      return randomizeQuestionsOptions((data || []) as Question[], quizSeed) as Question[];
    }
  });

  const questions = quizQuestions || [];
  const currentQ = questions[currentIndex];

  const handleSelectOption = (key: "A" | "B" | "C" | "D") => {
    if (!currentQ || showResults) return;
    setSelectedAnswers((prev) => ({ ...prev, [currentQ.id]: key }));
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setShowResults(true);
    }
  };

  const score = questions.reduce((acc, q) => {
    return selectedAnswers[q.id] === q.correct_option ? acc + 1 : acc;
  }, 0);

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center space-y-3">
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text variant="caption">Loading 10-Question Daily Drill...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <View className="px-5 py-3 bg-white border-b border-slate-200/80 flex-row items-center justify-between">
        <TouchableOpacity onPress={() => router.back()} className="p-1 -ml-1">
          <ChevronLeft size={24} color="#334155" />
        </TouchableOpacity>
        <Text variant="h3" className="text-sm">Daily Retention Drill</Text>
        <Badge label={`${currentIndex + 1} / ${questions.length}`} variant="brand" />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 50 }}>
        {showResults ? (
          <Card variant="elevated" className="p-6 bg-white space-y-4 items-center text-center">
            <Award size={48} color="#f59e0b" />
            <Text variant="h1" className="text-2xl text-center">Drill Completed!</Text>
            <Text variant="caption" className="text-center">
              You scored {score} out of {questions.length} questions correctly.
            </Text>
            <Button
              variant="primary"
              size="lg"
              title="Return to Current Affairs"
              onPress={() => router.back()}
            />
          </Card>
        ) : currentQ ? (
          <View className="space-y-4">
            <Card className="p-5 bg-white space-y-3 border-slate-200">
              <Text variant="bodyStrong" className="text-base text-slate-900 leading-relaxed">
                <MathRenderer content={currentQ.question_text} />
              </Text>
            </Card>

            <View className="space-y-2.5">
              {currentQ.options?.map((opt: any) => {
                const canonicalKey = opt.canonical_key || opt.option_key;
                const displayLabel = opt.display_label || opt.option_key;
                const optText = opt.option_text || `Option ${displayLabel}`;
                const isSelected = selectedAnswers[currentQ.id] === canonicalKey;

                return (
                  <TouchableOpacity
                    key={opt.id || canonicalKey}
                    activeOpacity={0.7}
                    onPress={() => handleSelectOption(canonicalKey)}
                    className={`p-4 rounded-2xl border flex-row items-center space-x-3 ${
                      isSelected ? "bg-brand-50 border-brand-600" : "bg-white border-slate-200"
                    }`}
                  >
                    <Text variant="bodyStrong" className="text-xs">{displayLabel}.</Text>
                    <Text variant="body" className="flex-1 text-sm text-slate-800">
                      <MathRenderer content={optText} />
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View className="pt-4">
              <Button
                variant="primary"
                size="lg"
                title={currentIndex === questions.length - 1 ? "Finish Drill" : "Next Question"}
                onPress={handleNext}
                iconRight={<ArrowRight size={18} color="#ffffff" />}
              />
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
