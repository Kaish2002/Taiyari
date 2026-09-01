import React from "react";
import { View, ScrollView, TouchableOpacity, RefreshControl, Image } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Text } from "@/components/ui/Text";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/features/auth/AuthContext";
import { useExamNames } from "@/hooks/useExamNames";
import { supabase } from "@/lib/supabase";
import { calculateFormDeadline, formatIndianDate } from "@shared/utils/deadlineHelper";
import { MockTest, CurrentAffairsDay, LiveForm, PYQPaper } from "@shared/types";
import { 
  Sparkles, 
  Flame, 
  Play, 
  Zap, 
  Clock, 
  ArrowRight, 
  BookOpen, 
  CheckCircle2, 
  ShieldCheck, 
  FileText,
  ChevronRight,
  TrendingUp,
  Target
} from "lucide-react-native";

export default function HomeScreen() {
  const router = useRouter();
  const { profile, user } = useAuth();

  // 1. Fetch Today Current Affairs Capsule
  const { data: todayCA, isLoading: loadingCA, refetch: refetchCA } = useQuery<CurrentAffairsDay | null>({
    queryKey: ["homeTodayCA"],
    queryFn: async () => {
      const { data } = await supabase
        .from("current_affairs_days")
        .select("*")
        .eq("published", true)
        .order("date", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data as CurrentAffairsDay | null;
    }
  });

  // 2. Fetch Closing Soon Live Forms
  const { data: liveForms, isLoading: loadingForms, refetch: refetchForms } = useQuery<LiveForm[]>({
    queryKey: ["homeClosingForms"],
    queryFn: async () => {
      const { data } = await supabase
        .from("live_forms")
        .select("*")
        .eq("status", "published")
        .order("application_last_date", { ascending: true })
        .limit(3);
      return (data || []) as LiveForm[];
    }
  });

  // 3. Fetch Featured Mock Tests
  const { data: mockTests, isLoading: loadingTests, refetch: refetchTests } = useQuery<MockTest[]>({
    queryKey: ["homeMockTests"],
    queryFn: async () => {
      const { data } = await supabase
        .from("mock_tests")
        .select("*, exam:exams(*)")
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(4);
      return (data || []) as MockTest[];
    }
  });

  // 4. Fetch Latest PYQ Papers
  const { data: pyqPapers, isLoading: loadingPYQs, refetch: refetchPYQs } = useQuery<PYQPaper[]>({
    queryKey: ["homePYQPapers"],
    queryFn: async () => {
      const { data } = await supabase
        .from("pyq_papers")
        .select("*, exam:exams(*)")
        .order("year", { ascending: false })
        .limit(3);
      return (data || []) as PYQPaper[];
    }
  });

  const isRefreshing = loadingCA || loadingForms || loadingTests || loadingPYQs;
  const onRefresh = () => {
    refetchCA();
    refetchForms();
    refetchTests();
    refetchPYQs();
  };

  const { resolveOne } = useExamNames();
  const targetExam = resolveOne(profile?.target_exams?.[0] || "") || "All Exams";
  const streak = profile?.streak_count || 0;

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#4f46e5" />}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        {/* 1. TOP APP BAR */}
        <View className="px-5 pt-3 pb-4 bg-white border-b border-slate-200/80 flex-row items-center justify-between">
          <View className="flex-row items-center space-x-2.5">
            <View className="w-10 h-10 rounded-2xl bg-brand-600 items-center justify-center shadow-sm shadow-brand-500/30">
              <Sparkles size={20} color="#ffffff" />
            </View>
            <View>
              <Text variant="h3" className="text-slate-900 leading-tight">TaiyariBook</Text>
              <View className="flex-row items-center space-x-1">
                <Target size={12} color="#64748b" />
                <Text variant="caption" className="text-xs text-slate-500 font-semibold">{targetExam}</Text>
              </View>
            </View>
          </View>

          {/* Streak Pill */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => router.push("/(tabs)/profile")}
            className="flex-row items-center bg-amber-50 border border-amber-200/80 px-3 py-1.5 rounded-full space-x-1"
          >
            <Flame size={16} color="#d97706" />
            <Text variant="bodyStrong" className="text-xs text-amber-900">{streak} Days</Text>
          </TouchableOpacity>
        </View>

        <View className="px-5 pt-5 space-y-6">

          {/* 2. DAILY CURRENT AFFAIRS HERO CARD */}
          <View className="space-y-2.5">
            <View className="flex-row items-center justify-between">
              <Text variant="h2" className="text-lg">Daily Current Affairs</Text>
              <TouchableOpacity onPress={() => router.push("/(tabs)/current-affairs")}>
                <Text variant="micro" className="text-brand-600 font-bold">Open Hub →</Text>
              </TouchableOpacity>
            </View>

            {loadingCA ? (
              <Skeleton height={170} borderRadius={24} />
            ) : todayCA ? (
              <Card variant="elevated" className="space-y-3.5 bg-white border-brand-100">
                <View className="flex-row items-center justify-between">
                  <Badge label="Today&apos;s Edition" variant="brand" dot />
                  <Text variant="caption" className="text-xs text-slate-400 font-medium">
                    {formatIndianDate(todayCA.date)}
                  </Text>
                </View>

                <View className="space-y-1">
                  <Text variant="h3" className="text-base text-slate-900" numberOfLines={2}>
                    {todayCA.title}
                  </Text>
                  <Text variant="caption" className="text-xs text-slate-500" numberOfLines={2}>
                    {todayCA.description || "Watch editorial breakdown and take the daily 10-Q retention drill."}
                  </Text>
                </View>

                <View className="flex-row items-center space-x-2 pt-1">
                  <View className="flex-1">
                    <Button
                      variant="amber"
                      size="sm"
                      title="10-Q Daily Quiz"
                      icon={<Zap size={14} color="#020617" />}
                      onPress={() => router.push(`/current-affairs/quiz/${todayCA.date}`)}
                    />
                  </View>
                  <View className="flex-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      title="Read Articles"
                      icon={<BookOpen size={14} color="#4f46e5" />}
                      onPress={() => router.push("/(tabs)/current-affairs")}
                    />
                  </View>
                </View>
              </Card>
            ) : null}
          </View>

          {/* 3. DON&apos;T MISS THESE CLOSING FORMS */}
          <View className="space-y-2.5">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center space-x-1.5">
                <Clock size={18} color="#e11d48" />
                <Text variant="h2" className="text-lg">Don&apos;t Miss These</Text>
              </View>
              <TouchableOpacity onPress={() => router.push("/(tabs)/live-forms")}>
                <Text variant="micro" className="text-brand-600 font-bold">All Forms →</Text>
              </TouchableOpacity>
            </View>

            {loadingForms ? (
              <View className="space-y-2.5">
                <Skeleton height={90} borderRadius={20} />
                <Skeleton height={90} borderRadius={20} />
              </View>
            ) : liveForms && liveForms.length > 0 ? (
              <View className="space-y-2.5">
                {liveForms.map((form) => {
                  const deadline = calculateFormDeadline(form.application_start_date, form.application_last_date);
                  return (
                    <TouchableOpacity
                      key={form.id}
                      activeOpacity={0.7}
                      onPress={() => router.push(`/live-forms/${form.slug}`)}
                    >
                      <Card className="flex-row items-center justify-between p-4 bg-white border-slate-200">
                        <View className="flex-1 pr-3 space-y-1">
                          <View className="flex-row items-center space-x-2">
                            <Badge label={form.category} variant="brand" />
                            {deadline.isUrgent && (
                              <Badge label={deadline.timeRemainingText} variant="rose" dot />
                            )}
                          </View>
                          <Text variant="bodyStrong" className="text-sm text-slate-900" numberOfLines={1}>
                            {form.title}
                          </Text>
                          <Text variant="caption" className="text-xs text-slate-500">
                            {form.vacancies || "Official Posts"} • Closes {formatIndianDate(form.application_last_date)}
                          </Text>
                        </View>
                        <ChevronRight size={18} color="#94a3b8" />
                      </Card>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}
          </View>

          {/* 4. RECOMMENDED FULL MOCK TESTS */}
          <View className="space-y-2.5">
            <View className="flex-row items-center justify-between">
              <Text variant="h2" className="text-lg">Real Exam Mock Tests</Text>
              <TouchableOpacity onPress={() => router.push("/(tabs)/practice")}>
                <Text variant="micro" className="text-brand-600 font-bold">View Catalog →</Text>
              </TouchableOpacity>
            </View>

            {loadingTests ? (
              <View className="space-y-2.5">
                <Skeleton height={110} borderRadius={24} />
                <Skeleton height={110} borderRadius={24} />
              </View>
            ) : mockTests && mockTests.length > 0 ? (
              <View className="space-y-3">
                {mockTests.map((test) => (
                  <Card key={test.id} variant="elevated" className="space-y-3 p-4 bg-white">
                    <View className="flex-row items-center justify-between">
                      <Badge label={test.exam?.name || "Exam Test"} variant="indigo" />
                      <Text variant="micro" className="text-slate-400 font-bold">
                        {test.duration_minutes} Mins • {test.total_marks} Marks
                      </Text>
                    </View>

                    <View className="space-y-0.5">
                      <Text variant="h3" className="text-base text-slate-900" numberOfLines={1}>
                        {test.title}
                      </Text>
                      <Text variant="caption" className="text-xs text-slate-500" numberOfLines={1}>
                        Strict CBT interface with real marking scheme (+{test.default_positive_marks || 2}, -{test.default_negative_marks || 0.5})
                      </Text>
                    </View>

                    <Button
                      variant="primary"
                      size="sm"
                      title="Start CBT Mock Test"
                      onPress={() => router.push(`/mock-tests/${test.id}`)}
                      iconRight={<ArrowRight size={14} color="#ffffff" />}
                    />
                  </Card>
                ))}
              </View>
            ) : null}
          </View>

          {/* 5. PREVIOUS YEAR SHIFT PAPERS */}
          <View className="space-y-2.5">
            <View className="flex-row items-center justify-between">
              <Text variant="h2" className="text-lg">Previous Year Papers</Text>
              <TouchableOpacity onPress={() => router.push("/(tabs)/practice")}>
                <Text variant="micro" className="text-brand-600 font-bold">All Shifts →</Text>
              </TouchableOpacity>
            </View>

            {loadingPYQs ? (
              <Skeleton height={100} borderRadius={20} />
            ) : pyqPapers && pyqPapers.length > 0 ? (
              <View className="space-y-2.5">
                {pyqPapers.map((paper) => (
                  <TouchableOpacity
                    key={paper.id}
                    activeOpacity={0.7}
                    onPress={() => router.push(`/pyqs/${paper.id}`)}
                  >
                    <Card className="p-4 bg-white border-slate-200 flex-row items-center justify-between">
                      <View className="flex-1 pr-3 space-y-1">
                        <View className="flex-row items-center space-x-1.5">
                          <Badge label={`${paper.year}`} variant="slate" />
                          <Badge label={paper.shift || "Official Shift"} variant="emerald" />
                        </View>
                        <Text variant="bodyStrong" className="text-sm text-slate-900" numberOfLines={1}>
                          {paper.title}
                        </Text>
                        <Text variant="caption" className="text-xs text-slate-400">
                          {paper.subject || "Full Question Paper"} • Answer Key Included
                        </Text>
                      </View>
                      <ChevronRight size={18} color="#94a3b8" />
                    </Card>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
          </View>

        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
