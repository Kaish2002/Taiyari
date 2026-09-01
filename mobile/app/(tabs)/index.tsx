import React, { useMemo, useState } from "react";
import { View, ScrollView, TouchableOpacity, RefreshControl, Modal } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Text } from "@/components/ui/Text";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/features/auth/AuthContext";
import { supabase } from "@/lib/supabase";
import { calculateFormDeadline, formatIndianDate } from "@shared/utils/deadlineHelper";
import {
  MockTest,
  CurrentAffairsDay,
  LiveForm,
  TestAttempt,
  UserPerformanceSummary,
  LiveFormCategory
} from "@shared/types";
import {
  Sparkles,
  Flame,
  ChevronRight,
  Target,
  Bell,
  CheckCircle2,
  ArrowUpRight,
  ChevronDown,
  X,
  Check,
  Award,
  Zap
} from "lucide-react-native";

const EXAM_SLUG_TO_FORM_CATEGORIES: Record<string, LiveFormCategory[]> = {
  upsc: ["UPSC"],
  "upsc-cse": ["UPSC"],
  "ssc-cgl": ["SSC"],
  "ssc-chsl": ["SSC"],
  ssc: ["SSC"],
  "ibps-po": ["Banking"],
  "sbi-po": ["Banking"],
  "rrb-ntpc": ["Railways"],
  neet: ["NEET"],
  cuet: ["CUET"],
  ctet: ["Teaching"],
  "state-govt": ["State Government"],
  bpsc: ["State Government"]
};

const EXAM_CAT_TO_FORM_CATEGORIES: Record<string, LiveFormCategory[]> = {
  "civil-services": ["UPSC"],
  "civil services": ["UPSC"],
  "ssc-exams": ["SSC"],
  "ssc exams": ["SSC"],
  "banking-insurance": ["Banking"],
  "banking & insurance": ["Banking"],
  "railways-rrb": ["Railways"],
  "railways (rrb)": ["Railways"],
  "state-govt-exams": ["State Government"],
  "state govt exams": ["State Government"],
  "teaching-exams": ["Teaching"],
  "teaching exams": ["Teaching"],
  "medical-entrance-exams": ["NEET"],
  "medical entrance exams": ["NEET"],
  "university-entrances": ["CUET"],
  "university entrances": ["CUET"],
  "defence-police": ["Defence", "Police"],
  "defence & police": ["Defence", "Police"]
};

export default function HomeScreen() {
  const router = useRouter();
  const { profile, user } = useAuth();
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [showExamModal, setShowExamModal] = useState(false);

  // 1. Resolve All Active Exams
  const { data: allExams, isLoading: loadingExams, refetch: refetchExams } = useQuery({
    queryKey: ["homeAllExams"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("exams")
        .select("id, name, slug, category_id, category:exam_categories(name, slug)")
        .eq("active", true);
      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 10
  });

  const rawTargetExams = useMemo(() => {
    const list = profile?.target_exams || [];
    return Array.from(new Set(list.map((s: string) => s.trim()).filter(Boolean)));
  }, [profile?.target_exams]);

  const resolvedTargetExams = useMemo(() => {
    if (!allExams || allExams.length === 0 || rawTargetExams.length === 0) return [];
    const resolved: any[] = [];
    const seenIds = new Set<string>();

    for (const tid of rawTargetExams) {
      const normalized = tid.toLowerCase();
      let matched = allExams.find((e: any) => e.id.toLowerCase() === normalized);
      if (!matched) matched = allExams.find((e: any) => e.slug?.toLowerCase() === normalized);
      if (!matched) matched = allExams.find((e: any) => e.name?.toLowerCase() === normalized);

      if (matched && !seenIds.has(matched.id)) {
        seenIds.add(matched.id);
        resolved.push(matched);
      }
    }
    return resolved;
  }, [allExams, rawTargetExams]);

  const activeExam = useMemo(() => {
    if (resolvedTargetExams.length === 0) return null;
    if (selectedExamId) {
      const found = resolvedTargetExams.find((e) => e.id === selectedExamId);
      if (found) return found;
    }
    return resolvedTargetExams[0];
  }, [resolvedTargetExams, selectedExamId]);

  const targetExamName = activeExam?.name || rawTargetExams[0] || "All Exams";
  const additionalExamsCount = Math.max(0, resolvedTargetExams.length - 1);

  const targetExamIdentifierSet = useMemo(() => {
    const set = new Set<string>();
    resolvedTargetExams.forEach((e: any) => {
      if (e.id) set.add(e.id.toLowerCase());
      if (e.slug) set.add(e.slug.toLowerCase());
      if (e.name) set.add(e.name.toLowerCase());
    });
    return set;
  }, [resolvedTargetExams]);

  const isTestRelevant = useMemo(() => {
    return (test?: MockTest | null): boolean => {
      if (!test || targetExamIdentifierSet.size === 0) return false;
      const examId = test.exam_id?.toLowerCase();
      const examSlug = (test as any).exam?.slug?.toLowerCase();
      const examName = (test as any).exam?.name?.toLowerCase();
      return (
        (!!examId && targetExamIdentifierSet.has(examId)) ||
        (!!examSlug && targetExamIdentifierSet.has(examSlug)) ||
        (!!examName && targetExamIdentifierSet.has(examName))
      );
    };
  }, [targetExamIdentifierSet]);

  // 2. Published Mock Tests
  const { data: allMockTests, isLoading: loadingTests, refetch: refetchTests } = useQuery<MockTest[]>({
    queryKey: ["homeMockTests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mock_tests")
        .select("*, exam:exams(*)")
        .eq("status", "published")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as MockTest[];
    }
  });

  const targetMatchedTests = useMemo(() => {
    if (!allMockTests || allMockTests.length === 0 || targetExamIdentifierSet.size === 0) return [];
    return allMockTests.filter(isTestRelevant);
  }, [allMockTests, isTestRelevant, targetExamIdentifierSet]);

  const targetMockTestIds = useMemo(() => {
    return targetMatchedTests.map((t) => t.id);
  }, [targetMatchedTests]);

  // 3. Completed Test IDs
  const { data: completedAttempts, refetch: refetchCompleted } = useQuery<{ test_id: string }[]>({
    queryKey: ["homeCompletedTargetTestIds", user?.id, targetMockTestIds.sort().join(",")],
    enabled: !!user?.id && targetMockTestIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("test_attempts")
        .select("test_id")
        .eq("user_id", user!.id)
        .in("status", ["submitted", "timed_out"])
        .in("test_id", targetMockTestIds);
      if (error) return [];
      return (data || []) as { test_id: string }[];
    }
  });

  const completedTestIds = useMemo(() => {
    return new Set((completedAttempts || []).map((a) => a.test_id));
  }, [completedAttempts]);

  // 4. In-Progress Attempt
  const { data: inProgressAttempts, isLoading: loadingInProgress, refetch: refetchInProgress } = useQuery<TestAttempt[]>({
    queryKey: ["homeInProgressTargetAttempt", user?.id, targetMockTestIds.sort().join(",")],
    enabled: !!user?.id && targetMockTestIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("test_attempts")
        .select("*, mock_test:mock_tests(*, exam:exams(*))")
        .eq("user_id", user!.id)
        .eq("status", "in_progress")
        .in("test_id", targetMockTestIds)
        .order("created_at", { ascending: false })
        .limit(1);
      if (error) return [];
      return (data || []) as TestAttempt[];
    }
  });

  const relevantInProgressAttempt = inProgressAttempts?.[0] || null;

  // 5. Latest Completed Attempt
  const { data: latestCompletedAttempt, isLoading: loadingCompleted, refetch: refetchLatestCompleted } = useQuery<TestAttempt | null>({
    queryKey: ["homeLatestCompletedTargetAttempt", user?.id, targetMockTestIds.sort().join(",")],
    enabled: !!user?.id && targetMockTestIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("test_attempts")
        .select("*, mock_test:mock_tests(*, exam:exams(*))")
        .eq("user_id", user!.id)
        .in("status", ["submitted", "timed_out"])
        .in("test_id", targetMockTestIds)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) return null;
      return (data as TestAttempt) || null;
    }
  });

  // 6. User Performance Summary
  const { data: perfSummary, isLoading: loadingPerf, refetch: refetchPerf } = useQuery<UserPerformanceSummary | null>({
    queryKey: ["homePerformanceSummary", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_performance_summary")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) return null;
      return data as UserPerformanceSummary | null;
    }
  });

  // Recommended Tests: Active exam first, unattempted first
  const recommendedTests = useMemo(() => {
    if (targetMatchedTests.length === 0) return [];
    return [...targetMatchedTests]
      .sort((a, b) => {
        const aActive = activeExam && (a.exam_id === activeExam.id || a.exam?.slug === activeExam.slug);
        const bActive = activeExam && (b.exam_id === activeExam.id || b.exam?.slug === activeExam.slug);
        if (aActive && !bActive) return -1;
        if (!aActive && bActive) return 1;

        const aAttempted = completedTestIds.has(a.id);
        const bAttempted = completedTestIds.has(b.id);
        if (!aAttempted && bAttempted) return -1;
        if (aAttempted && !bAttempted) return 1;
        return 0;
      })
      .slice(0, 3);
  }, [targetMatchedTests, activeExam, completedTestIds]);

  // 7. Live Forms
  const matchedLiveFormCategories = useMemo(() => {
    const cats = new Set<LiveFormCategory>();
    for (const e of resolvedTargetExams) {
      const slug = e.slug?.toLowerCase() || "";
      const rawCat: any = e.category;
      const catSlug = (Array.isArray(rawCat) ? rawCat[0]?.slug : rawCat?.slug)?.toLowerCase() || "";
      const catName = (Array.isArray(rawCat) ? rawCat[0]?.name : rawCat?.name)?.toLowerCase() || "";

      const mappedBySlug = EXAM_SLUG_TO_FORM_CATEGORIES[slug];
      if (mappedBySlug) mappedBySlug.forEach((c) => cats.add(c));

      const mappedByCatSlug = EXAM_CAT_TO_FORM_CATEGORIES[catSlug];
      if (mappedByCatSlug) mappedByCatSlug.forEach((c) => cats.add(c));

      const mappedByCatName = EXAM_CAT_TO_FORM_CATEGORIES[catName];
      if (mappedByCatName) mappedByCatName.forEach((c) => cats.add(c));
    }
    return Array.from(cats);
  }, [resolvedTargetExams]);

  const { data: targetLiveForms, isLoading: loadingForms, refetch: refetchForms } = useQuery<LiveForm[]>({
    queryKey: ["homeTargetLiveForms", matchedLiveFormCategories.sort().join(",")],
    enabled: matchedLiveFormCategories.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("live_forms")
        .select("*")
        .eq("status", "published")
        .in("category", matchedLiveFormCategories)
        .gte("application_last_date", new Date().toISOString())
        .order("application_last_date", { ascending: true })
        .limit(6);
      if (error) return [];
      return (data || []) as LiveForm[];
    }
  });

  const relevantLiveForms = targetLiveForms || [];

  // 8. Daily Current Affairs
  const { data: todayCA, isLoading: loadingCA, refetch: refetchCA } = useQuery<CurrentAffairsDay | null>({
    queryKey: ["homeTodayCA"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("current_affairs_days")
        .select("*")
        .eq("published", true)
        .order("date", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) return null;
      return data as CurrentAffairsDay | null;
    }
  });

  const isRefreshing =
    loadingExams ||
    loadingInProgress ||
    loadingCompleted ||
    loadingPerf ||
    loadingTests ||
    loadingForms ||
    loadingCA;

  const onRefresh = () => {
    refetchExams();
    refetchCompleted();
    refetchInProgress();
    refetchLatestCompleted();
    refetchPerf();
    refetchTests();
    refetchForms();
    refetchCA();
  };

  const hasActivity =
    (perfSummary?.total_tests_completed || 0) > 0 ||
    (perfSummary?.total_questions_attempted || 0) > 0 ||
    !!relevantInProgressAttempt ||
    !!latestCompletedAttempt;

  // 9. Focus Item Resolution
  const focusItem = useMemo(() => {
    if (relevantInProgressAttempt) {
      return {
        title: relevantInProgressAttempt.mock_test?.title || "Active Examination Session",
        examName: (relevantInProgressAttempt.mock_test as any)?.exam?.name || targetExamName,
        subtitle: "In-progress test session • Tap to resume where you left off",
        badge: "In Progress",
        actionTitle: "Resume Test Session →",
        onPress: () => {
          router.push({
            pathname: "/mock-tests/[testId]/attempt",
            params: { testId: relevantInProgressAttempt.test_id, attemptId: relevantInProgressAttempt.id }
          });
        }
      };
    }

    const unattemptedTest = targetMatchedTests.find((t) => !completedTestIds.has(t.id));
    if (unattemptedTest) {
      return {
        title: unattemptedTest.title,
        examName: unattemptedTest.exam?.name || targetExamName,
        subtitle: unattemptedTest.duration_minutes + " mins · " + unattemptedTest.total_marks + " marks · Official CBT pattern",
        badge: hasActivity ? "Daily Target" : "Start Strong",
        actionTitle: "Start CBT Mock Test →",
        onPress: () => {
          router.push("/mock-tests/" + unattemptedTest.id);
        }
      };
    }

    return {
      title: targetExamName + " Practice Hub",
      examName: targetExamName,
      subtitle: "Explore all CBT mock tests, previous year papers, and question drills",
      badge: hasActivity ? "Revision" : "Get Started",
      actionTitle: "Explore Practice Hub →",
      onPress: () => {
        router.push("/(tabs)/practice");
      }
    };
  }, [
    relevantInProgressAttempt,
    targetMatchedTests,
    completedTestIds,
    targetExamName,
    hasActivity,
    router
  ]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const formattedName = useMemo(() => {
    const raw = profile?.name || user?.email?.split("@")[0] || "Aspirant";
    return raw
      .trim()
      .split(" ")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
  }, [profile?.name, user?.email]);

  const streak = profile?.streak_count || 0;

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#4f46e5" />
        }
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* 1. App Bar */}
        <View className="px-6 pt-3 pb-2 flex-row items-center justify-between">
          <View className="flex-row items-center space-x-2">
            <View className="w-8 h-8 rounded-xl bg-brand-50 items-center justify-center">
              <Sparkles size={16} color="#4f46e5" />
            </View>
            <Text variant="h3" className="text-base font-bold tracking-tight text-slate-900">
              TaiyariBook
            </Text>
          </View>

          <View className="flex-row items-center space-x-2.5">
            {streak > 0 && (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/(tabs)/profile")}
                className="flex-row items-center bg-amber-50/80 px-2.5 py-1 rounded-full space-x-1"
              >
                <Flame size={13} color="#d97706" />
                <Text variant="bodyStrong" className="text-xs text-amber-900 font-bold">
                  {streak}d
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.push("/settings/notifications")}
              className="w-9 h-9 rounded-full bg-slate-50 items-center justify-center"
            >
              <Bell size={16} color="#475569" />
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Personalized Greeting & Target Exam Switcher */}
        <View className="px-6 pt-3 pb-5">
          <Text variant="caption" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {greeting}
          </Text>
          <Text variant="display" className="text-2xl font-bold tracking-tight text-slate-900 mt-0.5" numberOfLines={1}>
            {formattedName}
          </Text>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              if (resolvedTargetExams.length > 1) {
                setShowExamModal(true);
              } else {
                router.push("/(onboarding)/target-exams");
              }
            }}
            className="flex-row items-center space-x-1.5 mt-2 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200/80 self-start"
          >
            <Target size={13} color="#4f46e5" />
            <Text variant="caption" className="text-xs font-semibold text-slate-800" numberOfLines={1}>
              {targetExamName}
            </Text>
            {additionalExamsCount > 0 ? (
              <View className="flex-row items-center space-x-0.5 ml-0.5">
                <Text variant="micro" className="text-[10px] text-slate-500 font-bold">
                  +{additionalExamsCount}
                </Text>
                <ChevronDown size={12} color="#64748b" />
              </View>
            ) : (
              <ChevronRight size={12} color="#94a3b8" />
            )}
          </TouchableOpacity>
        </View>

        <View className="h-[1px] bg-slate-100 mx-6 mb-6" />

        <View className="px-6 space-y-7">
          {/* 3. Today Focus */}
          <View className="space-y-3">
            <View className="flex-row items-center justify-between">
              <Text variant="micro" className="text-[11px] font-bold text-brand-600 tracking-wider">
                YOUR FOCUS TODAY
              </Text>
              <Text variant="micro" className="text-slate-400 font-medium">
                {new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
              </Text>
            </View>

            {loadingTests || loadingExams ? (
              <Skeleton height={140} borderRadius={20} />
            ) : (
              <View className="bg-slate-50/70 rounded-2xl p-5 border border-slate-100/90 space-y-4">
                <View className="space-y-1">
                  <View className="flex-row items-center justify-between">
                    <Text variant="caption" className="text-xs font-semibold text-brand-700">
                      {focusItem.examName}
                    </Text>
                    <Badge label={focusItem.badge} variant="brand" />
                  </View>

                  <Text variant="h2" className="text-lg font-bold text-slate-900 leading-snug">
                    {focusItem.title}
                  </Text>

                  <Text variant="caption" className="text-xs text-slate-500 leading-relaxed">
                    {focusItem.subtitle}
                  </Text>
                </View>

                <Button
                  variant="primary"
                  size="md"
                  title={focusItem.actionTitle}
                  onPress={focusItem.onPress}
                />
              </View>
            )}
          </View>

          {/* 4. Your Preparation */}
          <View className="space-y-2.5">
            <Text variant="micro" className="text-[11px] font-bold text-slate-400 tracking-wider">
              YOUR PREPARATION
            </Text>

            {hasActivity ? (
              <View className="bg-white rounded-2xl p-4 border border-slate-100 flex-row justify-between">
                <View className="items-center flex-1">
                  <Text variant="caption" className="text-[11px] text-slate-400">
                    Tests Done
                  </Text>
                  <Text variant="display" className="text-xl font-bold text-slate-900 mt-1">
                    {perfSummary?.total_tests_completed || (latestCompletedAttempt ? 1 : 0)}
                  </Text>
                </View>
                <View className="items-center flex-1 border-x border-slate-100">
                  <Text variant="caption" className="text-[11px] text-slate-400">
                    Accuracy
                  </Text>
                  <Text variant="display" className="text-xl font-bold text-emerald-600 mt-1">
                    {perfSummary?.overall_accuracy
                      ? perfSummary.overall_accuracy + "%"
                      : latestCompletedAttempt?.accuracy
                      ? latestCompletedAttempt.accuracy + "%"
                      : "—"}
                  </Text>
                </View>
                <View className="items-center flex-1">
                  <Text variant="caption" className="text-[11px] text-slate-400">
                    Streak
                  </Text>
                  <Text variant="display" className="text-xl font-bold text-amber-600 mt-1">
                    {streak}d
                  </Text>
                </View>
              </View>
            ) : (
              <View className="bg-slate-50/60 rounded-2xl p-4 border border-slate-100 flex-row items-center space-x-3">
                <View className="w-9 h-9 rounded-xl bg-brand-50 items-center justify-center">
                  <Award size={18} color="#4f46e5" />
                </View>
                <View className="flex-1 space-y-0.5">
                  <Text variant="bodyStrong" className="text-xs font-semibold text-slate-900">
                    Your preparation starts today.
                  </Text>
                  <Text variant="caption" className="text-[11px] text-slate-500 leading-snug">
                    Take your first mock test to unlock accuracy insights, score trends, and personalized recommendations.
                  </Text>
                </View>
              </View>
            )}
          </View>

          {/* 5. Continue Studying */}
          {latestCompletedAttempt && !relevantInProgressAttempt && (
            <View className="space-y-2.5">
              <Text variant="micro" className="text-[11px] font-bold text-slate-400 tracking-wider">
                CONTINUE STUDYING
              </Text>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() =>
                  router.push("/mock-tests/" + latestCompletedAttempt.test_id + "/result/" + latestCompletedAttempt.id)
                }
                className="bg-white rounded-2xl p-4 border border-slate-100 flex-row items-center justify-between"
              >
                <View className="flex-1 pr-3 space-y-1">
                  <View className="flex-row items-center space-x-1.5">
                    <CheckCircle2 size={12} color="#059669" />
                    <Text variant="micro" className="text-emerald-700 font-bold">
                      Completed Attempt
                    </Text>
                  </View>
                  <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold" numberOfLines={1}>
                    {latestCompletedAttempt.mock_test?.title || "Recent CBT Attempt"}
                  </Text>
                  <Text variant="caption" className="text-xs text-slate-400">
                    Score: {latestCompletedAttempt.score} marks • Accuracy: {latestCompletedAttempt.accuracy}%
                  </Text>
                </View>
                <ChevronRight size={18} color="#94a3b8" />
              </TouchableOpacity>
            </View>
          )}

          {/* 6. Recommended For You */}
          <View className="space-y-3">
            <View className="flex-row items-center justify-between">
              <Text variant="micro" className="text-[11px] font-bold text-slate-400 tracking-wider">
                RECOMMENDED FOR YOU
              </Text>
              <TouchableOpacity onPress={() => router.push("/(tabs)/mock-tests")}>
                <Text variant="micro" className="text-brand-600 font-bold">
                  All Mocks →
                </Text>
              </TouchableOpacity>
            </View>

            {loadingTests ? (
              <View className="space-y-2">
                <Skeleton height={60} borderRadius={16} />
                <Skeleton height={60} borderRadius={16} />
              </View>
            ) : recommendedTests.length > 0 ? (
              <View className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
                {recommendedTests.map((test) => (
                  <TouchableOpacity
                    key={test.id}
                    activeOpacity={0.7}
                    onPress={() => router.push("/mock-tests/" + test.id)}
                    className="p-4 flex-row items-center justify-between"
                  >
                    <View className="flex-1 pr-3 space-y-1">
                      <View className="flex-row items-center space-x-1.5">
                        <Badge label={test.exam?.name || targetExamName} variant="brand" />
                        <Text variant="caption" className="text-[11px] text-slate-400">
                          {test.duration_minutes} mins • {test.total_marks} marks
                        </Text>
                      </View>
                      <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold" numberOfLines={1}>
                        {test.title}
                      </Text>
                    </View>
                    <ChevronRight size={16} color="#94a3b8" />
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View className="bg-slate-50/70 rounded-2xl p-4 border border-slate-100 items-center space-y-1">
                <Text variant="caption" className="text-xs text-slate-600 text-center font-medium">
                  No mock tests available yet for your selected exams.
                </Text>
                <TouchableOpacity onPress={() => router.push("/(tabs)/practice")}>
                  <Text variant="micro" className="text-brand-600 font-bold">
                    Explore Practice Hub →
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* 7. Daily Current Affairs */}
          {todayCA && (
            <View className="space-y-2.5">
              <View className="flex-row items-center justify-between">
                <Text variant="micro" className="text-[11px] font-bold text-slate-400 tracking-wider">
                  DAILY CURRENT AFFAIRS
                </Text>
                <TouchableOpacity onPress={() => router.push("/(tabs)/current-affairs")}>
                  <Text variant="micro" className="text-brand-600 font-bold">
                    Open Hub →
                  </Text>
                </TouchableOpacity>
              </View>

              <View className="bg-white rounded-2xl p-4 border border-slate-100 flex-row items-center justify-between">
                <View className="flex-1 pr-3 space-y-1">
                  <Text variant="caption" className="text-[11px] font-medium text-slate-400">
                    Edition: {formatIndianDate(todayCA.date)}
                  </Text>
                  <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold" numberOfLines={2}>
                    {todayCA.title}
                  </Text>
                </View>

                {todayCA.quiz_available && (
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => router.push("/current-affairs/quiz/" + todayCA.date)}
                    className="bg-brand-50 px-3 py-2 rounded-xl flex-row items-center space-x-1 border border-brand-100"
                  >
                    <Zap size={13} color="#4f46e5" />
                    <Text variant="bodyStrong" className="text-xs text-brand-700 font-bold">
                      10-Q Drill
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* 8. Upcoming & Deadlines */}
          <View className="space-y-3">
            <View className="flex-row items-center justify-between">
              <Text variant="micro" className="text-[11px] font-bold text-slate-400 tracking-wider">
                UPCOMING & DEADLINES
              </Text>
              <TouchableOpacity onPress={() => router.push("/(tabs)/live-forms")}>
                <Text variant="micro" className="text-brand-600 font-bold">
                  All Forms →
                </Text>
              </TouchableOpacity>
            </View>

            {loadingForms ? (
              <Skeleton height={70} borderRadius={16} />
            ) : relevantLiveForms.length > 0 ? (
              <View className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
                {relevantLiveForms.map((form) => {
                  const deadline = calculateFormDeadline(form.application_start_date, form.application_last_date);
                  return (
                    <TouchableOpacity
                      key={form.id}
                      activeOpacity={0.7}
                      onPress={() => router.push("/live-forms/" + form.slug)}
                      className="p-4 flex-row items-center justify-between"
                    >
                      <View className="flex-1 pr-3 space-y-1">
                        <View className="flex-row items-center space-x-1.5">
                          <Badge label={form.category} variant="slate" />
                          {deadline.isUrgent && (
                            <Badge label={deadline.timeRemainingText} variant="rose" dot />
                          )}
                        </View>
                        <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold" numberOfLines={1}>
                          {form.title}
                        </Text>
                        <Text variant="caption" className="text-xs text-slate-400">
                          {form.vacancies || "Official Posts"} • Closes {formatIndianDate(form.application_last_date)}
                        </Text>
                      </View>
                      <ArrowUpRight size={16} color="#94a3b8" />
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <View className="bg-slate-50/70 rounded-2xl p-4 border border-slate-100 items-center">
                <Text variant="caption" className="text-xs text-slate-500 text-center">
                  No upcoming deadlines for your selected exams.
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Multi-Exam Switcher Modal */}
      {showExamModal && (
        <Modal
          visible={showExamModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowExamModal(false)}
        >
          <View className="flex-1 bg-slate-900/40 justify-end">
            <View className="bg-white rounded-t-3xl p-6 space-y-4">
              <View className="flex-row items-center justify-between">
                <View>
                  <Text variant="h2" className="text-lg font-bold text-slate-900">
                    Switch Active Target Exam
                  </Text>
                  <Text variant="caption" className="text-xs text-slate-500">
                    Choose which exam to feature on your Home dashboard
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setShowExamModal(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center"
                >
                  <X size={16} color="#64748b" />
                </TouchableOpacity>
              </View>

              <View className="space-y-2">
                {resolvedTargetExams.map((exam) => {
                  const isCurrent = activeExam?.id === exam.id;
                  return (
                    <TouchableOpacity
                      key={exam.id}
                      activeOpacity={0.7}
                      onPress={() => {
                        setSelectedExamId(exam.id);
                        setShowExamModal(false);
                      }}
                      className={"p-3.5 rounded-2xl border flex-row items-center justify-between " + (
                        isCurrent ? "bg-brand-50/70 border-brand-200" : "bg-white border-slate-100"
                      )}
                    >
                      <View className="flex-row items-center space-x-2.5">
                        <Target size={16} color={isCurrent ? "#4f46e5" : "#64748b"} />
                        <Text
                          variant="bodyStrong"
                          className={"text-sm " + (isCurrent ? "text-brand-900 font-bold" : "text-slate-800 font-semibold")}
                        >
                          {exam.name}
                        </Text>
                      </View>
                      {isCurrent && <Check size={16} color="#4f46e5" />}
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Button
                variant="secondary"
                size="md"
                title="Manage Target Exams →"
                onPress={() => {
                  setShowExamModal(false);
                  router.push("/(onboarding)/target-exams");
                }}
              />
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}
