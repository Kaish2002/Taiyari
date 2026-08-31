import React, { useState } from "react";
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
import { supabase } from "@/lib/supabase";
import { MockTest, PYQPaper, PracticeSet } from "@shared/types";
import { Search, BookOpen, Layers, Zap, ArrowRight, ShieldCheck, ChevronRight, FileText } from "lucide-react-native";

export default function PracticeScreen() {
  const router = useRouter();
  const [activeSegment, setActiveSegment] = useState<"mock_tests" | "pyqs" | "drills">("mock_tests");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedExamFilter, setSelectedExamFilter] = useState("All");

  // 1. Mock Tests Query
  const { data: mockTests, isLoading: loadingTests, refetch: refetchTests } = useQuery<MockTest[]>({
    queryKey: ["practiceMockTests"],
    queryFn: async () => {
      const { data } = await supabase
        .from("mock_tests")
        .select("*, exam:exams(*)")
        .eq("status", "published")
        .order("created_at", { ascending: false });
      return (data || []) as MockTest[];
    }
  });

  // 2. PYQ Papers Query
  const { data: pyqPapers, isLoading: loadingPYQs, refetch: refetchPYQs } = useQuery<PYQPaper[]>({
    queryKey: ["practicePYQPapers"],
    queryFn: async () => {
      const { data } = await supabase
        .from("pyq_papers")
        .select("*, exam:exams(*)")
        .order("year", { ascending: false });
      return (data || []) as PYQPaper[];
    }
  });

  // 3. Practice Sets / Drills Query
  const { data: practiceSets, isLoading: loadingSets, refetch: refetchSets } = useQuery<PracticeSet[]>({
    queryKey: ["practiceSets"],
    queryFn: async () => {
      const { data } = await supabase
        .from("practice_sets")
        .select("*, exam:exams(*), subject:subjects(*)")
        .eq("status", "published")
        .order("created_at", { ascending: false });
      return (data || []) as PracticeSet[];
    }
  });

  const isRefreshing = loadingTests || loadingPYQs || loadingSets;
  const onRefresh = () => {
    refetchTests();
    refetchPYQs();
    refetchSets();
  };

  const filteredTests = (mockTests || []).filter((t) => {
    const matchSearch = !searchQuery || t.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchExam = selectedExamFilter === "All" || (t.exam?.name || "").toLowerCase().includes(selectedExamFilter.toLowerCase());
    return matchSearch && matchExam;
  });

  const filteredPYQs = (pyqPapers || []).filter((p) => {
    const matchSearch = !searchQuery || p.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchExam = selectedExamFilter === "All" || (p.exam?.name || "").toLowerCase().includes(selectedExamFilter.toLowerCase());
    return matchSearch && matchExam;
  });

  const filteredDrills = (practiceSets || []).filter((s) => {
    const matchSearch = !searchQuery || s.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSearch;
  });

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      
      {/* 1. Header & Segment Tabs */}
      <View className="px-5 pt-3 pb-3 bg-white border-b border-slate-200/80 space-y-3">
        <View className="flex-row items-center justify-between">
          <View>
            <Text variant="h1" className="text-2xl">Practice Hub</Text>
            <Text variant="caption">CBT Mock Tests, PYQ Papers & Topic Drills</Text>
          </View>
        </View>

        {/* Segmented Switcher */}
        <View className="flex-row bg-slate-100 p-1 rounded-2xl">
          {([
            { id: "mock_tests", label: "Mock Tests", icon: Zap },
            { id: "pyqs", label: "PYQ Shifts", icon: BookOpen },
            { id: "drills", label: "Topic Drills", icon: Layers }
          ] as const).map((seg) => {
            const isActive = activeSegment === seg.id;
            const Icon = seg.icon;
            return (
              <TouchableOpacity
                key={seg.id}
                onPress={() => setActiveSegment(seg.id)}
                activeOpacity={0.7}
                className={`flex-1 flex-row items-center justify-center py-2.5 rounded-xl space-x-1.5 ${
                  isActive ? "bg-white shadow-2xs" : "bg-transparent"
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

        {/* Search Bar */}
        <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5">
          <Search size={16} color="#94a3b8" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search test name, shift, or topic..."
            placeholderTextColor="#94a3b8"
            className="flex-1 text-xs text-slate-900 font-medium ml-2"
          />
        </View>
      </View>

      {/* 2. Main List Area */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#4f46e5" />}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        {activeSegment === "mock_tests" && (
          loadingTests ? (
            <View className="space-y-3">
              <Skeleton height={140} borderRadius={24} />
              <Skeleton height={140} borderRadius={24} />
            </View>
          ) : filteredTests.length > 0 ? (
            <View className="space-y-3.5">
              {filteredTests.map((test) => (
                <Card key={test.id} variant="elevated" className="space-y-3 p-4 bg-white">
                  <View className="flex-row items-center justify-between">
                    <Badge label={test.exam?.name || "Target Exam"} variant="brand" />
                    <Badge label={test.difficulty || "Moderate"} variant="amber" />
                  </View>

                  <View className="space-y-1">
                    <Text variant="h3" className="text-base text-slate-900 leading-snug">
                      {test.title}
                    </Text>
                    <Text variant="caption" className="text-xs text-slate-500">
                      {test.duration_minutes} Mins • {test.total_marks} Marks • Marking: +{test.default_positive_marks || 2} / -{test.default_negative_marks || 0.5}
                    </Text>
                  </View>

                  <Button
                    variant="primary"
                    size="md"
                    title="Attempt Full Mock Test"
                    onPress={() => router.push(`/mock-tests/${test.id}`)}
                    iconRight={<ArrowRight size={14} color="#ffffff" />}
                  />
                </Card>
              ))}
            </View>
          ) : (
            <EmptyState
              icon={<Zap size={40} color="#cbd5e1" />}
              title="No Mock Tests Found"
              description="Try adjusting your search keywords."
              actionTitle="Reset Search"
              onAction={() => setSearchQuery("")}
            />
          )
        )}

        {activeSegment === "pyqs" && (
          loadingPYQs ? (
            <View className="space-y-3">
              <Skeleton height={120} borderRadius={20} />
              <Skeleton height={120} borderRadius={20} />
            </View>
          ) : filteredPYQs.length > 0 ? (
            <View className="space-y-3">
              {filteredPYQs.map((paper) => (
                <TouchableOpacity
                  key={paper.id}
                  activeOpacity={0.7}
                  onPress={() => router.push(`/pyqs/${paper.id}`)}
                >
                  <Card className="p-4 bg-white border-slate-200 space-y-2.5">
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center space-x-1.5">
                        <Badge label={`${paper.year}`} variant="slate" />
                        <Badge label={paper.shift || "Shift Paper"} variant="emerald" />
                      </View>
                      <View className="flex-row items-center space-x-1">
                        <ShieldCheck size={14} color="#059669" />
                        <Text variant="micro" className="text-emerald-700 font-bold">Verified</Text>
                      </View>
                    </View>

                    <Text variant="bodyStrong" className="text-sm text-slate-900">
                      {paper.title}
                    </Text>

                    <View className="flex-row items-center justify-between pt-1 border-t border-slate-100">
                      <Text variant="caption" className="text-xs text-slate-500">
                        {paper.exam?.name || "Official Paper"} • {paper.language || "English & Hindi"}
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
              icon={<BookOpen size={40} color="#cbd5e1" />}
              title="No PYQ Papers Found"
              description="No previous year question shifts match your query."
              actionTitle="Reset Search"
              onAction={() => setSearchQuery("")}
            />
          )
        )}

        {activeSegment === "drills" && (
          loadingSets ? (
            <View className="space-y-3">
              <Skeleton height={100} borderRadius={20} />
            </View>
          ) : filteredDrills.length > 0 ? (
            <View className="space-y-3">
              {filteredDrills.map((set) => (
                <Card key={set.id} className="p-4 bg-white border-slate-200 space-y-2">
                  <View className="flex-row items-center justify-between">
                    <Badge label={set.subject?.name || "Subject Drill"} variant="indigo" />
                    <Text variant="micro" className="text-slate-400 font-bold">
                      {set.total_questions} MCQs • {set.duration_minutes} Mins
                    </Text>
                  </View>
                  <Text variant="bodyStrong" className="text-sm text-slate-900">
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
              icon={<Layers size={40} color="#cbd5e1" />}
              title="Drill Sets Available Soon"
              description="Explore full mock tests and previous year shifts in the meantime."
            />
          )
        )}
      </ScrollView>

    </SafeAreaView>
  );
}
