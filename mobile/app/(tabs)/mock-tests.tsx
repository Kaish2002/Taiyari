import React, { useMemo, useState } from "react";
import { View, ScrollView, TouchableOpacity, RefreshControl, TextInput } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Text } from "@/components/ui/Text";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/features/auth/AuthContext";
import { supabase } from "@/lib/supabase";
import { formatIndianDate } from "@shared/utils/deadlineHelper";
import { MockTest, TestAttempt } from "@shared/types";
import {
  Layers,
  Search,
  Clock,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  Target,
  Sparkles,
  BarChart3
} from "lucide-react-native";

export default function MockTestsScreen() {
  const router = useRouter();
  const { profile, user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "unattempted" | "completed">("all");

  // 1. Fetch All Active Exams for canonical resolution
  const { data: allExams, isLoading: loadingExams, refetch: refetchExams } = useQuery({
    queryKey: ["mockTestsAllExams"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("exams")
        .select("id, name, slug")
        .eq("active", true);
      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 10
  });

  // -------------------------------------------------------------------------
  // TARGET EXAM RESOLUTION (Exact matching: ID -> Slug -> Name)
  // -------------------------------------------------------------------------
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

  const primaryExam = resolvedTargetExams[0] || null;
  const targetExamName = primaryExam?.name || rawTargetExams[0] || "Target Exams";
  const additionalCount = Math.max(0, resolvedTargetExams.length - 1);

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

  // -------------------------------------------------------------------------
  // 2. FETCH PUBLISHED MOCK TESTS (Filtered strictly by target exams)
  // -------------------------------------------------------------------------
  const { data: allMockTests, isLoading: loadingTests, refetch: refetchTests } = useQuery<MockTest[]>({
    queryKey: ["mockTestsCatalog"],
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

  // -------------------------------------------------------------------------
  // 3. COMPLETED TEST ATTEMPTS (For target tests only)
  // -------------------------------------------------------------------------
  const { data: completedAttempts, isLoading: loadingCompleted, refetch: refetchCompleted } = useQuery<TestAttempt[]>({
    queryKey: ["mockTestsCompletedAttempts", user?.id, targetMockTestIds.sort().join(",")],
    enabled: !!user?.id && targetMockTestIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("test_attempts")
        .select("*, mock_test:mock_tests(*, exam:exams(*))")
        .eq("user_id", user!.id)
        .in("status", ["submitted", "timed_out"])
        .in("test_id", targetMockTestIds)
        .order("created_at", { ascending: false });
      if (error) return [];
      return (data || []) as TestAttempt[];
    }
  });

  const completedTestIdSet = useMemo(() => {
    return new Set((completedAttempts || []).map((a) => a.test_id));
  }, [completedAttempts]);

  // -------------------------------------------------------------------------
  // 4. IN-PROGRESS ATTEMPT (For target tests only)
  // -------------------------------------------------------------------------
  const { data: inProgressAttempts, isLoading: loadingInProgress, refetch: refetchInProgress } = useQuery<TestAttempt[]>({
    queryKey: ["mockTestsInProgressAttempt", user?.id, targetMockTestIds.sort().join(",")],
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

  const activeAttempt = inProgressAttempts?.[0] || null;

  const isRefreshing = loadingExams || loadingTests || loadingCompleted || loadingInProgress;
  const onRefresh = () => {
    refetchExams();
    refetchTests();
    refetchCompleted();
    refetchInProgress();
  };

  // Filtered tests by search & segment
  const displayTests = useMemo(() => {
    let list = targetMatchedTests;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((t) => t.title.toLowerCase().includes(q) || (t.exam?.name || "").toLowerCase().includes(q));
    }
    if (activeFilter === "unattempted") {
      list = list.filter((t) => !completedTestIdSet.has(t.id));
    } else if (activeFilter === "completed") {
      list = list.filter((t) => completedTestIdSet.has(t.id));
    }
    return list;
  }, [targetMatchedTests, searchQuery, activeFilter, completedTestIdSet]);

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      {/* 1. Header with Target Exam Scope */}
      <View className="px-5 pt-3 pb-3 bg-white border-b border-slate-100 space-y-2.5">
        <View className="flex-row items-center justify-between">
          <View>
            <Text variant="h1" className="text-2xl font-bold text-slate-900">
              Mock Tests
            </Text>
            <View className="flex-row items-center space-x-1.5 mt-0.5">
              <Target size={13} color="#4f46e5" />
              <Text variant="caption" className="text-xs font-semibold text-slate-600" numberOfLines={1}>
                {targetExamName}
              </Text>
              {additionalCount > 0 && (
                <View className="bg-slate-100 px-2 py-0.5 rounded-full ml-1">
                  <Text variant="micro" className="text-[10px] text-slate-600 font-bold">
                    +{additionalCount} more
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View className="w-9 h-9 rounded-xl bg-brand-50 items-center justify-center">
            <Layers size={18} color="#4f46e5" />
          </View>
        </View>

        {/* Search Bar */}
        <View className="flex-row items-center bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
          <Search size={15} color="#94a3b8" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search mock test title..."
            placeholderTextColor="#94a3b8"
            className="flex-1 text-xs text-slate-900 font-medium ml-2 py-0"
          />
        </View>

        {/* Filter Pills */}
        <View className="flex-row space-x-2 pt-0.5">
          {(["all", "unattempted", "completed"] as const).map((filter) => {
            const isActive = activeFilter === filter;
            const label =
              filter === "all"
                ? `All (${targetMatchedTests.length})`
                : filter === "unattempted"
                ? `Unattempted (${targetMatchedTests.filter((t) => !completedTestIdSet.has(t.id)).length})`
                : `Completed (${completedTestIdSet.size})`;
            return (
              <TouchableOpacity
                key={filter}
                onPress={() => setActiveFilter(filter)}
                activeOpacity={0.7}
                className={`px-3 py-1.5 rounded-full border ${
                  isActive ? "bg-brand-50 border-brand-200" : "bg-white border-slate-200/70"
                }`}
              >
                <Text
                  variant="micro"
                  className={`text-[11px] ${isActive ? "text-brand-700 font-bold" : "text-slate-600 font-medium"}`}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#4f46e5" />}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        <View className="space-y-6">
          {/* =====================================================================
              2. IN-PROGRESS RESUME BANNER (If Active Session Exists)
             ===================================================================== */}
          {activeAttempt && (
            <View className="space-y-2">
              <Text variant="micro" className="text-[11px] font-bold text-brand-600 tracking-wider">
                ACTIVE CBT SESSION
              </Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() =>
                  router.push({
                    pathname: "/mock-tests/[testId]/attempt",
                    params: { testId: activeAttempt.test_id, attemptId: activeAttempt.id }
                  })
                }
                className="bg-white rounded-2xl p-4 border border-brand-200 flex-row items-center justify-between"
              >
                <View className="flex-1 pr-3 space-y-1">
                  <View className="flex-row items-center space-x-1.5">
                    <Clock size={13} color="#4f46e5" />
                    <Text variant="micro" className="text-brand-600 font-bold">
                      Session In Progress
                    </Text>
                  </View>
                  <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold" numberOfLines={1}>
                    {activeAttempt.mock_test?.title || "Active Examination Session"}
                  </Text>
                  <Text variant="caption" className="text-xs text-slate-400">
                    Started {formatIndianDate(activeAttempt.started_at)} • Tap to resume test
                  </Text>
                </View>
                <View className="bg-brand-600 px-3 py-1.5 rounded-xl">
                  <Text variant="micro" className="text-white font-bold">
                    Resume →
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          )}

          {/* =====================================================================
              3. MOCK TESTS LIST (Strictly Target-Exam Filtered)
             ===================================================================== */}
          <View className="space-y-3">
            <View className="flex-row items-center justify-between">
              <Text variant="micro" className="text-[11px] font-bold text-slate-400 tracking-wider">
                EXAMINATION CATALOG
              </Text>
              <Text variant="micro" className="text-slate-400 font-medium">
                {displayTests.length} test{displayTests.length !== 1 ? "s" : ""}
              </Text>
            </View>

            {loadingTests ? (
              <View className="space-y-3">
                <Skeleton height={120} borderRadius={20} />
                <Skeleton height={120} borderRadius={20} />
              </View>
            ) : displayTests.length > 0 ? (
              <View className="space-y-3">
                {displayTests.map((test) => {
                  const isCompleted = completedTestIdSet.has(test.id);
                  return (
                    <Card key={test.id} className="p-4 bg-white border-slate-100 space-y-3">
                      <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center space-x-1.5">
                          <Badge label={test.exam?.name || targetExamName} variant="brand" />
                          <Badge label={test.difficulty || "Moderate"} variant="slate" />
                        </View>
                        {isCompleted && (
                          <View className="flex-row items-center space-x-1">
                            <CheckCircle2 size={13} color="#059669" />
                            <Text variant="micro" className="text-emerald-700 font-bold">
                              Attempted
                            </Text>
                          </View>
                        )}
                      </View>

                      <View className="space-y-1">
                        <Text variant="bodyStrong" className="text-base text-slate-900 font-bold leading-snug">
                          {test.title}
                        </Text>
                        <Text variant="caption" className="text-xs text-slate-500">
                          {test.duration_minutes} Mins • {test.total_marks} Marks • Marking: +
                          {test.default_positive_marks || 2} / -{test.default_negative_marks || 0.5}
                        </Text>
                      </View>

                      <Button
                        variant={isCompleted ? "secondary" : "primary"}
                        size="md"
                        title={isCompleted ? "Retake CBT Mock Test" : "Start CBT Mock Test"}
                        onPress={() => router.push(`/mock-tests/${test.id}`)}
                        iconRight={<ArrowRight size={14} color={isCompleted ? "#4f46e5" : "#ffffff"} />}
                      />
                    </Card>
                  );
                })}
              </View>
            ) : (
              <EmptyState
                icon={<Layers size={36} color="#94a3b8" />}
                title="No Mock Tests Available"
                description={
                  rawTargetExams.length === 0
                    ? "Select your target exams in Profile to unlock full-length CBT tests."
                    : `No mock tests found matching your filter for ${targetExamName}.`
                }
                actionTitle={rawTargetExams.length === 0 ? "Set Target Exams" : undefined}
                onAction={rawTargetExams.length === 0 ? () => router.push("/(onboarding)/target-exams") : undefined}
              />
            )}
          </View>

          {/* =====================================================================
              4. MY PAST TEST ATTEMPTS & SCORECARDS
             ===================================================================== */}
          {completedAttempts && completedAttempts.length > 0 && (
            <View className="space-y-3 pt-2">
              <View className="flex-row items-center justify-between">
                <Text variant="micro" className="text-[11px] font-bold text-slate-400 tracking-wider">
                  RECENT SCORECARDS ({completedAttempts.length})
                </Text>
              </View>

              <View className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
                {completedAttempts.slice(0, 5).map((att) => (
                  <TouchableOpacity
                    key={att.id}
                    activeOpacity={0.7}
                    onPress={() => router.push(`/mock-tests/${att.test_id}/result/${att.id}`)}
                    className="p-4 flex-row items-center justify-between"
                  >
                    <View className="flex-1 pr-3 space-y-1">
                      <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold" numberOfLines={1}>
                        {att.mock_test?.title || "CBT Examination Session"}
                      </Text>
                      <View className="flex-row items-center space-x-2">
                        <Text variant="caption" className="text-xs text-slate-400">
                          {formatIndianDate(att.created_at)}
                        </Text>
                        <Text variant="caption" className="text-xs text-slate-300">
                          •
                        </Text>
                        <Text variant="caption" className="text-xs font-semibold text-slate-700">
                          Score: {att.score} pts
                        </Text>
                        <Text variant="caption" className="text-xs text-slate-300">
                          •
                        </Text>
                        <Text variant="caption" className="text-xs font-semibold text-emerald-600">
                          {att.accuracy}% acc
                        </Text>
                      </View>
                    </View>
                    <ChevronRight size={16} color="#94a3b8" />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
