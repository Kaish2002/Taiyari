import React from "react";
import { View, ScrollView, TouchableOpacity, Alert } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Text } from "@/components/ui/Text";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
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
  Info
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
      "Help & Student Support",
      "Need help with your preparation or technical support?\n\nReach our student support desk at support@taiyaribook.com or visit our portal.",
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
          <Text variant="h1" className="text-2xl font-black text-slate-900 tracking-tight">
            Profile
          </Text>
          <Text variant="caption" className="text-xs font-semibold text-slate-500">
            Preparation Command Center
          </Text>
        </View>

        <View className="w-9 h-9 rounded-xl bg-brand-50 border border-brand-100/60 items-center justify-center shadow-2xs">
          <User size={18} color="#4f46e5" />
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 36 }}
      >
        <View className="space-y-4">
          {/* =====================================================================
              2. STUDENT PROFILE HERO CARD
             ===================================================================== */}
          {user ? (
            <Card className="p-4 bg-white border-slate-100 space-y-3.5 shadow-xs">
              <View className="flex-row items-center space-x-3.5">
                <View className="w-13 h-13 rounded-2xl bg-brand-600 items-center justify-center shadow-xs">
                  <Text variant="h2" className="text-white text-lg font-black">
                    {(formattedName || "A").slice(0, 1).toUpperCase()}
                  </Text>
                </View>

                <View className="flex-1 space-y-0.5">
                  <View className="flex-row items-center space-x-1.5">
                    <Text variant="bodyStrong" className="text-base text-slate-900 font-black" numberOfLines={1}>
                      {formattedName}
                    </Text>
                    <ShieldCheck size={15} color="#4f46e5" />
                  </View>
                  <Text variant="caption" className="text-xs text-slate-500 font-medium" numberOfLines={1}>
                    {user.email}
                  </Text>
                </View>
              </View>

              {/* Target Goals Container */}
              <View className="pt-3 border-t border-slate-100 space-y-1.5">
                <View className="flex-row items-center justify-between">
                  <Text variant="micro" className="text-[10px] font-black text-slate-400 tracking-wider uppercase">
                    TARGET EXAMS ({targetExams.length})
                  </Text>
                  <TouchableOpacity onPress={() => router.push("/(onboarding)/target-exams")}>
                    <Text variant="micro" className="text-[10px] text-brand-600 font-black tracking-wider uppercase">
                      EDIT GOALS →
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
            <Card className="p-4.5 bg-white border-slate-100 space-y-3 items-center text-center shadow-xs">
              <View className="w-11 h-11 rounded-2xl bg-brand-50 items-center justify-center">
                <User size={20} color="#4f46e5" />
              </View>
              <Text variant="h2" className="text-center font-bold text-base text-slate-900">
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
              3. PREPARATION PROGRESS (DASHBOARD TILES)
             ===================================================================== */}
          <View className="space-y-2">
            <SectionHeader title="PREPARATION PROGRESS" />

            <View className="flex-row space-x-2">
              {/* Tests Done */}
              <View className="flex-1 bg-slate-50/80 p-2.5 rounded-xl border border-slate-200/70 items-center space-y-0.5 shadow-2xs">
                <View className="w-6 h-6 rounded-md bg-brand-100/70 items-center justify-center mb-0.5">
                  <BarChart3 size={13} color="#4f46e5" />
                </View>
                <Text variant="display" className="text-base font-black text-slate-900 tracking-tight">
                  {performance?.total_tests_completed || 0}
                </Text>
                <Text variant="caption" className="text-[9.5px] text-slate-400 font-black uppercase tracking-widest">
                  Tests
                </Text>
              </View>

              {/* Accuracy */}
              <View className="flex-1 bg-slate-50/80 p-2.5 rounded-xl border border-slate-200/70 items-center space-y-0.5 shadow-2xs">
                <View className="w-6 h-6 rounded-md bg-emerald-100/70 items-center justify-center mb-0.5">
                  <Award size={13} color="#059669" />
                </View>
                <Text variant="display" className="text-base font-black text-emerald-600 tracking-tight">
                  {performance?.overall_accuracy ? `${performance.overall_accuracy}%` : "—"}
                </Text>
                <Text variant="caption" className="text-[9.5px] text-slate-400 font-black uppercase tracking-widest">
                  Accuracy
                </Text>
              </View>

              {/* Streak */}
              <View className="flex-1 bg-slate-50/80 p-2.5 rounded-xl border border-slate-200/70 items-center space-y-0.5 shadow-2xs">
                <View className="w-6 h-6 rounded-md bg-amber-100/70 items-center justify-center mb-0.5">
                  <Flame size={13} color="#d97706" />
                </View>
                <Text variant="display" className="text-base font-black text-amber-600 tracking-tight">
                  {streak}d
                </Text>
                <Text variant="caption" className="text-[9.5px] text-slate-400 font-black uppercase tracking-widest">
                  Streak
                </Text>
              </View>

              {/* MCQs */}
              <View className="flex-1 bg-slate-50/80 p-2.5 rounded-xl border border-slate-200/70 items-center space-y-0.5 shadow-2xs">
                <View className="w-6 h-6 rounded-md bg-indigo-100/70 items-center justify-center mb-0.5">
                  <Zap size={13} color="#6366f1" />
                </View>
                <Text variant="display" className="text-base font-black text-indigo-600 tracking-tight">
                  {performance?.total_questions_attempted || 0}
                </Text>
                <Text variant="caption" className="text-[9.5px] text-slate-400 font-black uppercase tracking-widest">
                  MCQs
                </Text>
              </View>
            </View>
          </View>

          {/* =====================================================================
              4. STUDY LIBRARY (GROUPED NAVIGATION CARD)
             ===================================================================== */}
          <View className="space-y-2">
            <SectionHeader title="STUDY LIBRARY" />

            <View className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100 overflow-hidden shadow-xs">
              {/* Previous Year Papers */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/(tabs)/practice")}
                className="py-2.5 px-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 items-center justify-center">
                    <BookOpen size={15} color="#2563eb" />
                  </View>
                  <View>
                    <Text variant="bodyStrong" className="text-[13px] text-slate-900 font-bold">
                      Previous Year Papers
                    </Text>
                    <Text variant="caption" className="text-[10.5px] text-slate-400 font-medium">
                      Official solved exam papers & shifts
                    </Text>
                  </View>
                </View>
                <ChevronRight size={15} color="#94a3b8" />
              </TouchableOpacity>

              {/* Full Mock Tests */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/(tabs)/mock-tests")}
                className="py-2.5 px-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 items-center justify-center">
                    <Layers size={15} color="#6366f1" />
                  </View>
                  <View>
                    <Text variant="bodyStrong" className="text-[13px] text-slate-900 font-bold">
                      CBT Mock Tests Hub
                    </Text>
                    <Text variant="caption" className="text-[10.5px] text-slate-400 font-medium">
                      Full-length simulated test papers
                    </Text>
                  </View>
                </View>
                <ChevronRight size={15} color="#94a3b8" />
              </TouchableOpacity>

              {/* Daily Current Affairs */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/(tabs)/current-affairs")}
                className="py-2.5 px-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-100 items-center justify-center">
                    <Zap size={15} color="#d97706" />
                  </View>
                  <View>
                    <Text variant="bodyStrong" className="text-[13px] text-slate-900 font-bold">
                      Daily Current Affairs
                    </Text>
                    <Text variant="caption" className="text-[10.5px] text-slate-400 font-medium">
                      Editorial capsules & 10-Q daily drills
                    </Text>
                  </View>
                </View>
                <ChevronRight size={15} color="#94a3b8" />
              </TouchableOpacity>

              {/* Saved Bookmarks */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/bookmarks")}
                className="py-2.5 px-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 items-center justify-center">
                    <Bookmark size={15} color="#059669" />
                  </View>
                  <View>
                    <Text variant="bodyStrong" className="text-[13px] text-slate-900 font-bold">
                      Saved Bookmarks
                    </Text>
                    <Text variant="caption" className="text-[10.5px] text-slate-400 font-medium">
                      Flagged questions & revision items
                    </Text>
                  </View>
                </View>
                <ChevronRight size={15} color="#94a3b8" />
              </TouchableOpacity>
            </View>
          </View>

          {/* =====================================================================
              5. TOOLS & PREFERENCES
             ===================================================================== */}
          <View className="space-y-2">
            <SectionHeader title="TOOLS & PREFERENCES" />

            <View className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100 overflow-hidden shadow-xs">
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/settings/notifications")}
                className="py-2.5 px-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-lg bg-slate-100 items-center justify-center">
                    <Bell size={15} color="#475569" />
                  </View>
                  <View>
                    <Text variant="bodyStrong" className="text-[13px] text-slate-900 font-bold">
                      Notification Preferences
                    </Text>
                    <Text variant="caption" className="text-[10.5px] text-slate-400 font-medium">
                      Deadlines, daily CA, streak nudges
                    </Text>
                  </View>
                </View>
                <ChevronRight size={15} color="#94a3b8" />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/settings/downloads")}
                className="py-2.5 px-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-lg bg-slate-100 items-center justify-center">
                    <FileDown size={15} color="#475569" />
                  </View>
                  <View>
                    <Text variant="bodyStrong" className="text-[13px] text-slate-900 font-bold">
                      Offline Downloads
                    </Text>
                    <Text variant="caption" className="text-[10.5px] text-slate-400 font-medium">
                      Downloaded PYQs and question papers
                    </Text>
                  </View>
                </View>
                <ChevronRight size={15} color="#94a3b8" />
              </TouchableOpacity>
            </View>
          </View>

          {/* =====================================================================
              6. ACCOUNT & SUPPORT
             ===================================================================== */}
          <View className="space-y-2">
            <SectionHeader title="ACCOUNT & SUPPORT" />

            <View className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100 overflow-hidden shadow-xs">
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleHelp}
                className="py-2.5 px-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-lg bg-slate-100 items-center justify-center">
                    <HelpCircle size={15} color="#475569" />
                  </View>
                  <Text variant="bodyStrong" className="text-[13px] text-slate-900 font-bold">
                    Help & Student Support
                  </Text>
                </View>
                <ChevronRight size={15} color="#94a3b8" />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleAbout}
                className="py-2.5 px-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-8 h-8 rounded-lg bg-slate-100 items-center justify-center">
                    <Info size={15} color="#475569" />
                  </View>
                  <Text variant="bodyStrong" className="text-[13px] text-slate-900 font-bold">
                    About TaiyariBook
                  </Text>
                </View>
                <ChevronRight size={15} color="#94a3b8" />
              </TouchableOpacity>
            </View>
          </View>

          {/* =====================================================================
              7. SIGN OUT (SEPARATED DESTRUCTIVE ACTION)
             ===================================================================== */}
          {user && (
            <View className="pt-1">
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleSignOut}
                className="p-3 rounded-xl bg-white border border-rose-200/80 flex-row items-center justify-center space-x-2 shadow-2xs"
              >
                <LogOut size={15} color="#e11d48" />
                <Text variant="bodyStrong" className="text-xs text-rose-600 font-black tracking-wide">
                  Sign Out of TaiyariBook
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <Text variant="caption" className="text-center text-[10.5px] text-slate-400 pt-0.5 font-medium">
            TaiyariBook Mobile v1.0.0 • Preparation Command Center
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
