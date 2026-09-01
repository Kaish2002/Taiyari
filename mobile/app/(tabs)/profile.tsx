import React from "react";
import { View, ScrollView, TouchableOpacity, Alert } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Text } from "@/components/ui/Text";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/features/auth/AuthContext";
import { useExamNames } from "@/hooks/useExamNames";
import { supabase } from "@/lib/supabase";
import { UserPerformanceSummary } from "@shared/types";
import {
  User,
  Flame,
  Target,
  Bookmark,
  Bell,
  FileDown,
  LogOut,
  Award,
  BarChart3,
  ChevronRight,
  ShieldCheck,
  Zap,
  BookOpen,
  Layers,
  HelpCircle,
  Info,
  Compass
} from "lucide-react-native";

export default function ProfileScreen() {
  const router = useRouter();
  const { profile, user, signOut } = useAuth();

  // Fetch real UserPerformanceSummary
  const { data: performance } = useQuery<UserPerformanceSummary | null>({
    queryKey: ["userPerformanceSummary", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("user_performance_summary")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      return data as UserPerformanceSummary | null;
    }
  });

  const handleSignOut = () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out of your TaiyariBook account?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: async () => {
            await signOut();
            router.replace("/(auth)/login");
          }
        }
      ]
    );
  };

  const handleHelp = () => {
    Alert.alert(
      "Help & Support",
      "Need help with your preparation or technical support?\n\nReach our support desk at support@taiyaribook.com or visit our student portal.",
      [{ text: "OK" }]
    );
  };

  const handleAbout = () => {
    Alert.alert(
      "About TaiyariBook",
      "TaiyariBook Mobile v1.0.0\n\nA modern, distraction-free study companion designed to empower aspirants with authentic CBT mock tests, verified previous year papers, and daily current affairs.",
      [{ text: "Close" }]
    );
  };

  const streak = profile?.streak_count || 0;
  const targetExamIds = profile?.target_exams || [];
  const { resolve } = useExamNames();
  const targetExams = resolve(targetExamIds);

  const formattedName = (profile?.name || user?.email?.split("@")[0] || "Aspirant")
    .trim()
    .split(" ")
    .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      {/* 1. Header */}
      <View className="px-5 pt-3 pb-3 bg-white border-b border-slate-100 flex-row items-center justify-between">
        <View>
          <Text variant="h1" className="text-2xl font-bold text-slate-900">
            Profile
          </Text>
          <Text variant="caption" className="text-xs text-slate-500">
            Preparation Command Center
          </Text>
        </View>

        <View className="w-9 h-9 rounded-xl bg-brand-50 items-center justify-center">
          <User size={18} color="#4f46e5" />
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 50 }}
      >
        <View className="space-y-6">
          {/* =====================================================================
              2. STUDENT PROFILE HEADER CARD
             ===================================================================== */}
          {user ? (
            <Card className="p-5 bg-white border-slate-100 space-y-4">
              <View className="flex-row items-center space-x-3.5">
                <View className="w-13 h-13 rounded-2xl bg-brand-600 items-center justify-center shadow-xs">
                  <Text variant="h2" className="text-white text-lg font-bold">
                    {(formattedName || "A").slice(0, 1).toUpperCase()}
                  </Text>
                </View>

                <View className="flex-1 space-y-0.5">
                  <View className="flex-row items-center space-x-1.5">
                    <Text variant="bodyStrong" className="text-base text-slate-900 font-bold" numberOfLines={1}>
                      {formattedName}
                    </Text>
                    <ShieldCheck size={16} color="#4f46e5" />
                  </View>
                  <Text variant="caption" className="text-xs text-slate-500" numberOfLines={1}>
                    {user.email}
                  </Text>
                </View>
              </View>

              {/* Target Exams Pill Container */}
              <View className="pt-3 border-t border-slate-100 space-y-2">
                <View className="flex-row items-center justify-between">
                  <Text variant="micro" className="text-[11px] font-bold text-slate-400 tracking-wider">
                    TARGET EXAMS ({targetExams.length})
                  </Text>
                  <TouchableOpacity onPress={() => router.push("/(onboarding)/target-exams")}>
                    <Text variant="micro" className="text-brand-600 font-bold">
                      Edit Goals →
                    </Text>
                  </TouchableOpacity>
                </View>

                <View className="flex-row flex-wrap gap-1.5">
                  {targetExams.length > 0 ? (
                    targetExams.map((exam) => <Badge key={exam} label={exam} variant="brand" />)
                  ) : (
                    <TouchableOpacity onPress={() => router.push("/(onboarding)/target-exams")}>
                      <Badge label="Set Target Exams" variant="slate" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </Card>
          ) : (
            <Card className="p-5 bg-white border-slate-100 space-y-3 items-center text-center">
              <View className="w-12 h-12 rounded-2xl bg-brand-50 items-center justify-center">
                <User size={22} color="#4f46e5" />
              </View>
              <Text variant="h2" className="text-center font-bold text-base">
                Guest Mode
              </Text>
              <Text variant="caption" className="text-center text-xs text-slate-500 max-w-xs leading-relaxed">
                Sign in to synchronize your CBT attempts, track consecutive streaks, and preserve study bookmarks.
              </Text>
              <Button
                variant="primary"
                size="md"
                title="Sign In to TaiyariBook"
                onPress={() => router.push("/(auth)/login")}
              />
            </Card>
          )}

          {/* =====================================================================
              3. PREPARATION (METRICS GRID)
             ===================================================================== */}
          <View className="space-y-2.5">
            <Text variant="micro" className="text-[11px] font-bold text-slate-400 tracking-wider">
              PREPARATION PROGRESS
            </Text>

            <View className="flex-row space-x-2.5">
              {/* Tests Done */}
              <View className="flex-1 bg-white p-3.5 rounded-2xl border border-slate-100 space-y-1">
                <View className="flex-row items-center justify-between">
                  <Text variant="micro" className="text-slate-400">
                    Tests
                  </Text>
                  <BarChart3 size={14} color="#4f46e5" />
                </View>
                <Text variant="display" className="text-xl font-bold text-slate-900">
                  {performance?.total_tests_completed || 0}
                </Text>
                <Text variant="caption" className="text-[10px] text-slate-400">
                  CBT mocks
                </Text>
              </View>

              {/* Accuracy */}
              <View className="flex-1 bg-white p-3.5 rounded-2xl border border-slate-100 space-y-1">
                <View className="flex-row items-center justify-between">
                  <Text variant="micro" className="text-slate-400">
                    Accuracy
                  </Text>
                  <Award size={14} color="#059669" />
                </View>
                <Text variant="display" className="text-xl font-bold text-emerald-600">
                  {performance?.overall_accuracy ? `${performance.overall_accuracy}%` : "—"}
                </Text>
                <Text variant="caption" className="text-[10px] text-slate-400">
                  Overall
                </Text>
              </View>

              {/* Streak */}
              <View className="flex-1 bg-white p-3.5 rounded-2xl border border-slate-100 space-y-1">
                <View className="flex-row items-center justify-between">
                  <Text variant="micro" className="text-slate-400">
                    Streak
                  </Text>
                  <Flame size={14} color="#d97706" />
                </View>
                <Text variant="display" className="text-xl font-bold text-amber-600">
                  {streak}d
                </Text>
                <Text variant="caption" className="text-[10px] text-slate-400">
                  Days
                </Text>
              </View>

              {/* Questions */}
              <View className="flex-1 bg-white p-3.5 rounded-2xl border border-slate-100 space-y-1">
                <View className="flex-row items-center justify-between">
                  <Text variant="micro" className="text-slate-400">
                    MCQs
                  </Text>
                  <Zap size={14} color="#6366f1" />
                </View>
                <Text variant="display" className="text-xl font-bold text-indigo-600">
                  {performance?.total_questions_attempted || 0}
                </Text>
                <Text variant="caption" className="text-[10px] text-slate-400">
                  Solved
                </Text>
              </View>
            </View>
          </View>

          {/* =====================================================================
              4. STUDY LIBRARY
             ===================================================================== */}
          <View className="space-y-2.5">
            <Text variant="micro" className="text-[11px] font-bold text-slate-400 tracking-wider">
              STUDY LIBRARY
            </Text>

            <View className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
              {/* Previous Year Papers */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/(tabs)/practice")}
                className="p-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-xl bg-brand-50 items-center justify-center">
                    <BookOpen size={16} color="#4f46e5" />
                  </View>
                  <View>
                    <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold">
                      Previous Year Papers
                    </Text>
                    <Text variant="caption" className="text-[11px] text-slate-400">
                      Official solved exam shifts
                    </Text>
                  </View>
                </View>
                <ChevronRight size={16} color="#94a3b8" />
              </TouchableOpacity>

              {/* Full Mock Tests */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/(tabs)/mock-tests")}
                className="p-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-xl bg-indigo-50 items-center justify-center">
                    <Layers size={16} color="#6366f1" />
                  </View>
                  <View>
                    <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold">
                      CBT Mock Tests Hub
                    </Text>
                    <Text variant="caption" className="text-[11px] text-slate-400">
                      Full-length simulated test papers
                    </Text>
                  </View>
                </View>
                <ChevronRight size={16} color="#94a3b8" />
              </TouchableOpacity>

              {/* Daily Current Affairs */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/(tabs)/current-affairs")}
                className="p-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-xl bg-amber-50 items-center justify-center">
                    <Zap size={16} color="#d97706" />
                  </View>
                  <View>
                    <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold">
                      Daily Current Affairs
                    </Text>
                    <Text variant="caption" className="text-[11px] text-slate-400">
                      Editorial capsules & 10-Q drills
                    </Text>
                  </View>
                </View>
                <ChevronRight size={16} color="#94a3b8" />
              </TouchableOpacity>

              {/* Saved Bookmarks */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/bookmarks")}
                className="p-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-xl bg-emerald-50 items-center justify-center">
                    <Bookmark size={16} color="#059669" />
                  </View>
                  <View>
                    <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold">
                      Saved Bookmarks
                    </Text>
                    <Text variant="caption" className="text-[11px] text-slate-400">
                      Flagged questions & revision items
                    </Text>
                  </View>
                </View>
                <ChevronRight size={16} color="#94a3b8" />
              </TouchableOpacity>
            </View>
          </View>

          {/* =====================================================================
              5. TOOLS & NOTIFICATIONS
             ===================================================================== */}
          <View className="space-y-2.5">
            <Text variant="micro" className="text-[11px] font-bold text-slate-400 tracking-wider">
              TOOLS & PREFERENCES
            </Text>

            <View className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
              {/* Notifications */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/settings/notifications")}
                className="p-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-xl bg-slate-100 items-center justify-center">
                    <Bell size={16} color="#475569" />
                  </View>
                  <View>
                    <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold">
                      Notification Preferences
                    </Text>
                    <Text variant="caption" className="text-[11px] text-slate-400">
                      Deadlines, daily CA, streak nudges
                    </Text>
                  </View>
                </View>
                <ChevronRight size={16} color="#94a3b8" />
              </TouchableOpacity>

              {/* Downloads */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/settings/downloads")}
                className="p-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-xl bg-slate-100 items-center justify-center">
                    <FileDown size={16} color="#475569" />
                  </View>
                  <View>
                    <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold">
                      Offline Downloads
                    </Text>
                    <Text variant="caption" className="text-[11px] text-slate-400">
                      Downloaded PYQs and question papers
                    </Text>
                  </View>
                </View>
                <ChevronRight size={16} color="#94a3b8" />
              </TouchableOpacity>
            </View>
          </View>

          {/* =====================================================================
              6. ACCOUNT & SUPPORT
             ===================================================================== */}
          <View className="space-y-2.5">
            <Text variant="micro" className="text-[11px] font-bold text-slate-400 tracking-wider">
              ACCOUNT & SUPPORT
            </Text>

            <View className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
              {/* Help & Support */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleHelp}
                className="p-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-xl bg-slate-100 items-center justify-center">
                    <HelpCircle size={16} color="#475569" />
                  </View>
                  <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold">
                    Help & Student Support
                  </Text>
                </View>
                <ChevronRight size={16} color="#94a3b8" />
              </TouchableOpacity>

              {/* About TaiyariBook */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleAbout}
                className="p-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-xl bg-slate-100 items-center justify-center">
                    <Info size={16} color="#475569" />
                  </View>
                  <Text variant="bodyStrong" className="text-sm text-slate-900 font-semibold">
                    About TaiyariBook
                  </Text>
                </View>
                <ChevronRight size={16} color="#94a3b8" />
              </TouchableOpacity>
            </View>
          </View>

          {/* =====================================================================
              7. SIGN OUT ACTION
             ===================================================================== */}
          {user && (
            <View className="pt-2">
              <Button
                variant="danger"
                size="md"
                title="Sign Out"
                icon={<LogOut size={16} color="#be123c" />}
                onPress={handleSignOut}
              />
            </View>
          )}

          <Text variant="caption" className="text-center text-[11px] text-slate-400 pt-1">
            TaiyariBook Mobile v1.0.0 • Clean Architecture
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
