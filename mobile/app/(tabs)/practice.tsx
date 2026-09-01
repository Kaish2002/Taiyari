import React, { useState, useMemo } from "react";
import { View, ScrollView, TouchableOpacity, TextInput, RefreshControl } from "react-native";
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
import { PYQPaper, PracticeSet } from "@shared/types";
import {
  Search,
  BookOpen,
  Layers,
  Zap,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  Bookmark,
  Target,
  FileText
} from "lucide-react-native";

export default function PracticeScreen() {
  const router = useRouter();
  const { profile } = useAuth();

  const [activeSegment, setActiveSegment] = useState<"drills" | "pyqs">("drills");
  const [searchQuery, setSearchQuery] = useState("");

  // 1. Resolve All Active Exams for exact target filtering
  const { data: allExams, isLoading: loadingExams, refetch: refetchExams } = useQuery({
    queryKey: ["practiceAllExams"],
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

  const isRelevant = useMemo(() => {
    return (item?: { exam_id?: string | null; exam?: { id?: string; slug?: string; name?: string } | null } | null) => {
      if (!item || targetExamIdentifierSet.size === 0) return false;
      const examId = item.exam_id ? item.exam_id.toLowerCase() : null;
      const examSlug = item.exam?.slug ? item.exam.slug.toLowerCase() : null;
      const examName = item.exam?.name ? item.exam.name.toLowerCase() : null;
      return (
        (!!examId && targetExamIdentifierSet.has(examId)) ||
        (!!examSlug && targetExamIdentifierSet.has(examSlug)) ||
        (!!examName && targetExamIdentifierSet.has(examName))
      );
    };
  }, [targetExamIdentifierSet]);

  // 2. Practice Sets / Topic Drills Query
  const { data: allPracticeSets, isLoading: loadingSets, refetch: refetchSets } = useQuery<PracticeSet[]>({
    queryKey: ["practiceSetsCatalog"],
    queryFn: async () => {
      const { data } = await supabase
        .from("practice_sets")
        .select("*, exam:exams(*), subject:subjects(*)")
        .eq("status", "published")
        .order("created_at", { ascending: false });
      return (data || []) as PracticeSet[];
    }
  });

  // 3. PYQ Papers Query
  const { data: allPYQs, isLoading: loadingPYQs, refetch: refetchPYQs } = useQuery<PYQPaper[]>({
    queryKey: ["practicePYQsCatalog"],
    queryFn: async () => {
      const { data } = await supabase
        .from("pyq_papers")
        .select("*, exam:exams(*)")
        .order("year", { ascending: false });
      return (data || []) as PYQPaper[];
    }
  });

  const isRefreshing = loadingExams || loadingSets || loadingPYQs;
  const onRefresh = () => {
    refetchExams();
    refetchSets();
    refetchPYQs();
  };

  // Target-matched Drills
  const targetDrills = useMemo(() => {
    if (!allPracticeSets) return [];
    if (targetExamIdentifierSet.size === 0) return allPracticeSets;
    return allPracticeSets.filter(isRelevant);
  }, [allPracticeSets, targetExamIdentifierSet, isRelevant]);

  // Target-matched PYQs
  const targetPYQs = useMemo(() => {
    if (!allPYQs) return [];
    if (targetExamIdentifierSet.size === 0) return allPYQs;
    return allPYQs.filter(isRelevant);
  }, [allPYQs, targetExamIdentifierSet, isRelevant]);

  // Search filtered lists
  const filteredDrills = useMemo(() => {
    if (!searchQuery.trim()) return targetDrills;
    const q = searchQuery.toLowerCase();
    return targetDrills.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        (s.subject?.name || "").toLowerCase().includes(q) ||
        (s.exam?.name || "").toLowerCase().includes(q)
    );
  }, [targetDrills, searchQuery]);

  const filteredPYQs = useMemo(() => {
    if (!searchQuery.trim()) return targetPYQs;
    const q = searchQuery.toLowerCase();
    return targetPYQs.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        String(p.year).includes(q) ||
        (p.shift || "").toLowerCase().includes(q) ||
        (p.exam?.name || "").toLowerCase().includes(q)
    );
  }, [targetPYQs, searchQuery]);

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      {/* 1. Header with Target Scope */}
      <View className="px-5 pt-3 pb-3 bg-white border-b border-slate-100 space-y-2.5">
        <View className="flex-row items-center justify-between">
          <View>
            <Text variant="h1" className="text-2xl font-bold text-slate-900">
              Practice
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
            <BookOpen size={18} color="#4f46e5" />
          </View>
        </View>

        {/* Search Bar */}
        <View className="flex-row items-center bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
          <Search size={15} color="#94a3b8" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={activeSegment === "drills" ? "Search topic or subject..." : "Search PYQ shift or year..."}
            placeholderTextColor="#94a3b8"
            className="flex-1 text-xs text-slate-900 font-medium ml-2 py-0"
          />
        </View>

        {/* Segment Tabs */}
        <View className="flex-row bg-slate-100 p-1 rounded-xl">
          {([
            { id: "drills", label: `Topic Drills (${targetDrills.length})`, icon: Layers },
            { id: "pyqs", label: `PYQ Shifts (${targetPYQs.length})`, icon: BookOpen }
          ] as const).map((seg) => {
            const isActive = activeSegment === seg.id;
            const Icon = seg.icon;
            return (
              <TouchableOpacity
                key={seg.id}
                onPress={() => setActiveSegment(seg.id)}
                activeOpacity={0.7}
                className={`flex-1 flex-row items-center justify-center py-2 rounded-lg space-x-1.5 ${
                  isActive ? "bg-white shadow-xs" : "bg-transparent"
                }`}
              >
                <Icon size={14} color={isActive ? "#4f46e5" : "#64748b"} />
                <Text
                  variant="bodyStrong"
                  className={`text-xs ${isActive ? "text-brand-700 font-bold" : "text-slate-600"}`}
                >
                  {seg.label}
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
          {/* Quick Study Navigation Strip */}
          <View className="flex-row space-x-2.5">
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.push("/bookmarks")}
              className="flex-1 bg-white p-3 rounded-2xl border border-slate-100 flex-row items-center space-x-2.5"
            >
              <View className="w-8 h-8 rounded-xl bg-brand-50 items-center justify-center">
                <Bookmark size={15} color="#4f46e5" />
              </View>
              <View className="flex-1">
                <Text variant="bodyStrong" className="text-xs text-slate-900 font-semibold">
                  Saved Hub
                </Text>
                <Text variant="caption" className="text-[10px] text-slate-400">
                  Bookmarks
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.push("/(tabs)/current-affairs")}
              className="flex-1 bg-white p-3 rounded-2xl border border-slate-100 flex-row items-center space-x-2.5"
            >
              <View className="w-8 h-8 rounded-xl bg-amber-50 items-center justify-center">
                <Zap size={15} color="#d97706" />
              </View>
              <View className="flex-1">
                <Text variant="bodyStrong" className="text-xs text-slate-900 font-semibold">
                  Daily CA
                </Text>
                <Text variant="caption" className="text-[10px] text-slate-400">
                  10-Q Drill
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.push("/(tabs)/mock-tests")}
              className="flex-1 bg-white p-3 rounded-2xl border border-slate-100 flex-row items-center space-x-2.5"
            >
              <View className="w-8 h-8 rounded-xl bg-indigo-50 items-center justify-center">
                <Layers size={15} color="#6366f1" />
              </View>
              <View className="flex-1">
                <Text variant="bodyStrong" className="text-xs text-slate-900 font-semibold">
                  Full Mocks
                </Text>
                <Text variant="caption" className="text-[10px] text-slate-400">
                  CBT Tests
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* =====================================================================
              TOPIC DRILLS SEGMENT
             ===================================================================== */}
          {activeSegment === "drills" && (
            <View className="space-y-3">
              <View className="flex-row items-center justify-between">
                <Text variant="micro" className="text-[11px] font-bold text-slate-400 tracking-wider">
                  SYLLABUS TOPIC DRILLS
                </Text>
                <Text variant="micro" className="text-slate-400 font-medium">
                  {filteredDrills.length} set{filteredDrills.length !== 1 ? "s" : ""}
                </Text>
              </View>

              {loadingSets ? (
                <View className="space-y-3">
                  <Skeleton height={100} borderRadius={20} />
                  <Skeleton height={100} borderRadius={20} />
                </View>
              ) : filteredDrills.length > 0 ? (
                <View className="space-y-3">
                  {filteredDrills.map((set) => (
                    <Card key={set.id} className="p-4 bg-white border-slate-100 space-y-2.5">
                      <View className="flex-row items-center justify-between">
                        <Badge label={set.subject?.name || set.exam?.name || "Topic Drill"} variant="indigo" />
                        <Text variant="caption" className="text-xs text-slate-400">
                          {set.total_questions} MCQs • {set.duration_minutes} Mins
                        </Text>
                      </View>
                      <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold">
                        {set.title}
                      </Text>
                      <Button
                        variant="secondary"
                        size="sm"
                        title="Start Topic Drill"
                        onPress={() => router.push(`/mock-tests/${set.id}`)}
                        iconRight={<ArrowRight size={14} color="#4f46e5" />}
                      />
                    </Card>
                  ))}
                </View>
              ) : (
                <EmptyState
                  icon={<Layers size={36} color="#94a3b8" />}
                  title="No Topic Drills Found"
                  description={
                    targetDrills.length === 0
                      ? `Curated topic drills for ${targetExamName} will appear here. In the meantime, explore full mock tests and PYQ shifts.`
                      : "No drills match your search query."
                  }
                  actionTitle={targetDrills.length === 0 ? "View Full Mocks →" : "Clear Search"}
                  onAction={
                    targetDrills.length === 0
                      ? () => router.push("/(tabs)/mock-tests")
                      : () => setSearchQuery("")
                  }
                />
              )}
            </View>
          )}

          {/* =====================================================================
              PREVIOUS YEAR PAPERS (PYQS) SEGMENT
             ===================================================================== */}
          {activeSegment === "pyqs" && (
            <View className="space-y-3">
              <View className="flex-row items-center justify-between">
                <Text variant="micro" className="text-[11px] font-bold text-slate-400 tracking-wider">
                  VERIFIED PREVIOUS YEAR PAPERS
                </Text>
                <Text variant="micro" className="text-slate-400 font-medium">
                  {filteredPYQs.length} paper{filteredPYQs.length !== 1 ? "s" : ""}
                </Text>
              </View>

              {loadingPYQs ? (
                <View className="space-y-3">
                  <Skeleton height={110} borderRadius={20} />
                  <Skeleton height={110} borderRadius={20} />
                </View>
              ) : filteredPYQs.length > 0 ? (
                <View className="space-y-3">
                  {filteredPYQs.map((paper) => (
                    <TouchableOpacity
                      key={paper.id}
                      activeOpacity={0.7}
                      onPress={() => router.push(`/pyqs/${paper.id}`)}
                    >
                      <Card className="p-4 bg-white border-slate-100 space-y-2">
                        <View className="flex-row items-center justify-between">
                          <View className="flex-row items-center space-x-1.5">
                            <Badge label={`${paper.year}`} variant="slate" />
                            <Badge label={paper.shift || "Official Shift"} variant="emerald" />
                          </View>
                          <View className="flex-row items-center space-x-1">
                            <ShieldCheck size={13} color="#059669" />
                            <Text variant="micro" className="text-emerald-700 font-bold">
                              Verified Key
                            </Text>
                          </View>
                        </View>

                        <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold">
                          {paper.title}
                        </Text>

                        <View className="flex-row items-center justify-between pt-1 border-t border-slate-100">
                          <Text variant="caption" className="text-xs text-slate-500">
                            {paper.exam?.name || "Official Paper"} • {paper.language || "Bilingual"}
                          </Text>
                          <Text variant="caption" className="text-xs font-bold text-brand-600">
                            Open Paper →
                          </Text>
                        </View>
                      </Card>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <EmptyState
                  icon={<BookOpen size={36} color="#94a3b8" />}
                  title="No PYQ Papers Found"
                  description={
                    targetPYQs.length === 0
                      ? `Previous year question papers for ${targetExamName} are being digitized and verified with official answer keys.`
                      : "No papers match your search."
                  }
                  actionTitle={targetPYQs.length === 0 ? "View Available Mocks →" : "Clear Search"}
                  onAction={
                    targetPYQs.length === 0
                      ? () => router.push("/(tabs)/mock-tests")
                      : () => setSearchQuery("")
                  }
                />
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
