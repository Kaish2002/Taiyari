import React from "react";
import { View, ScrollView, TouchableOpacity, Alert } from "react-native";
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
import { UserPerformanceSummary } from "@shared/types";
import { 
  User, 
  Flame, 
  Target, 
  Bookmark, 
  Bell, 
  FileDown, 
  LifeBuoy, 
  LogOut, 
  Award, 
  BarChart3, 
  CheckCircle2, 
  ChevronRight,
  ShieldCheck,
  Zap
} from "lucide-react-native";

export default function ProfileScreen() {
  const router = useRouter();
  const { session, profile, user, signOut } = useAuth();

  // Fetch real UserPerformanceSummary row
  const { data: performance, isLoading: loadingPerf } = useQuery<UserPerformanceSummary | null>({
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

  const streak = profile?.streak_count || 0;
  const targetExamIds = profile?.target_exams || [];
  const { resolve } = useExamNames();
  const targetExams = resolve(targetExamIds);

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      
      {/* 1. Header */}
      <View className="px-5 pt-3 pb-3 bg-white border-b border-slate-200/80">
        <Text variant="h1" className="text-2xl">Aspirant Profile</Text>
        <Text variant="caption">Performance Summary, Bookmarks & Account Settings</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        <View className="space-y-5">
          
          {/* 2. User Info Card */}
          {user ? (
            <Card variant="elevated" className="p-5 bg-white space-y-4">
              <View className="flex-row items-center space-x-3.5">
                <View className="w-14 h-14 rounded-full bg-brand-600 items-center justify-center border-2 border-brand-100 shadow-xs">
                  <Text variant="h2" className="text-white text-xl">
                    {(profile?.name || user.email || "A").slice(0, 1).toUpperCase()}
                  </Text>
                </View>

                <View className="flex-1 space-y-0.5">
                  <View className="flex-row items-center space-x-1.5">
                    <Text variant="h2" className="text-base text-slate-900 font-bold" numberOfLines={1}>
                      {profile?.name || "Aspirant"}
                    </Text>
                    <ShieldCheck size={16} color="#4f46e5" />
                  </View>
                  <Text variant="caption" className="text-xs text-slate-500" numberOfLines={1}>
                    {user.email}
                  </Text>
                </View>
              </View>

              {/* Target Exams Pill Container */}
              <View className="pt-2 border-t border-slate-100 space-y-1.5">
                <View className="flex-row items-center justify-between">
                  <Text variant="micro" className="text-slate-400">Targeting Exams</Text>
                  <TouchableOpacity onPress={() => router.push("/(onboarding)/target-exams")}>
                    <Text variant="micro" className="text-brand-600 font-bold">Edit Exams →</Text>
                  </TouchableOpacity>
                </View>
                <View className="flex-row flex-wrap gap-1.5">
                  {targetExams.map((exam) => (
                    <Badge key={exam} label={exam} variant="brand" />
                  ))}
                </View>
              </View>
            </Card>
          ) : (
            <Card variant="elevated" className="p-5 bg-white space-y-3 items-center text-center">
              <View className="w-12 h-12 rounded-full bg-brand-50 items-center justify-center">
                <User size={24} color="#4f46e5" />
              </View>
              <Text variant="h3" className="text-center">Browsing as Guest</Text>
              <Text variant="caption" className="text-center max-w-xs text-xs">
                Sign in to save your mock test attempts, track your streaks, and receive deadline push notifications.
              </Text>
              <Button
                variant="primary"
                size="md"
                title="Sign In to TaiyariBook"
                onPress={() => router.push("/(auth)/login")}
              />
            </Card>
          )}

          {/* 3. Performance Metrics Grid */}
          <View className="space-y-2.5">
            <Text variant="h2" className="text-lg">Overall Performance</Text>
            
            <View className="grid grid-cols-2 gap-3 flex-row flex-wrap">
              
              {/* Metric 1: Tests Completed */}
              <Card className="p-4 bg-white flex-1 min-w-[140px] space-y-1">
                <View className="flex-row items-center justify-between mb-1">
                  <Text variant="micro" className="text-slate-400">Tests Done</Text>
                  <BarChart3 size={16} color="#4f46e5" />
                </View>
                <Text variant="display" className="text-2xl text-slate-900">
                  {performance?.total_tests_completed || 0}
                </Text>
                <Text variant="caption" className="text-[11px] text-slate-400">Full CBT mocks</Text>
              </Card>

              {/* Metric 2: Accuracy */}
              <Card className="p-4 bg-white flex-1 min-w-[140px] space-y-1">
                <View className="flex-row items-center justify-between mb-1">
                  <Text variant="micro" className="text-slate-400">Accuracy</Text>
                  <Award size={16} color="#059669" />
                </View>
                <Text variant="display" className="text-2xl text-emerald-600">
                  {performance?.overall_accuracy ? `${performance.overall_accuracy}%` : "—"}
                </Text>
                <Text variant="caption" className="text-[11px] text-slate-400">Correct answers</Text>
              </Card>

              {/* Metric 3: Streak */}
              <Card className="p-4 bg-white flex-1 min-w-[140px] space-y-1">
                <View className="flex-row items-center justify-between mb-1">
                  <Text variant="micro" className="text-slate-400">Streak</Text>
                  <Flame size={16} color="#d97706" />
                </View>
                <Text variant="display" className="text-2xl text-amber-600">
                  {streak} Days
                </Text>
                <Text variant="caption" className="text-[11px] text-slate-400">Consecutive days</Text>
              </Card>

              {/* Metric 4: MCQs Solved */}
              <Card className="p-4 bg-white flex-1 min-w-[140px] space-y-1">
                <View className="flex-row items-center justify-between mb-1">
                  <Text variant="micro" className="text-slate-400">MCQs Solved</Text>
                  <Zap size={16} color="#6366f1" />
                </View>
                <Text variant="display" className="text-2xl text-indigo-600">
                  {performance?.total_questions_attempted || 0}
                </Text>
                <Text variant="caption" className="text-[11px] text-slate-400">Total questions</Text>
              </Card>

            </View>
          </View>

          {/* 4. Action Menu List */}
          <View className="space-y-2">
            <Text variant="h2" className="text-lg">Quick Actions & Library</Text>

            <Card className="p-0 bg-white overflow-hidden divide-y divide-slate-100">
              
              {/* Bookmarks */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/bookmarks")}
                className="p-4 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-9 h-9 rounded-xl bg-brand-50 items-center justify-center">
                    <Bookmark size={18} color="#4f46e5" />
                  </View>
                  <Text variant="bodyStrong" className="text-sm text-slate-800">Saved Bookmarks Hub</Text>
                </View>
                <ChevronRight size={18} color="#94a3b8" />
              </TouchableOpacity>

              {/* Notifications */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/settings/notifications")}
                className="p-4 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-9 h-9 rounded-xl bg-amber-50 items-center justify-center">
                    <Bell size={18} color="#d97706" />
                  </View>
                  <Text variant="bodyStrong" className="text-sm text-slate-800">Push Notification Alerts</Text>
                </View>
                <ChevronRight size={18} color="#94a3b8" />
              </TouchableOpacity>

              {/* Offline Downloads */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push("/settings/downloads")}
                className="p-4 flex-row items-center justify-between"
              >
                <View className="flex-row items-center space-x-3">
                  <View className="w-9 h-9 rounded-xl bg-emerald-50 items-center justify-center">
                    <FileDown size={18} color="#059669" />
                  </View>
                  <Text variant="bodyStrong" className="text-sm text-slate-800">Downloaded PYQ Papers</Text>
                </View>
                <ChevronRight size={18} color="#94a3b8" />
              </TouchableOpacity>

            </Card>
          </View>

          {/* 5. Logout Button if logged in */}
          {user && (
            <View className="pt-2">
              <Button
                variant="danger"
                size="lg"
                title="Sign Out"
                icon={<LogOut size={18} color="#be123c" />}
                onPress={handleSignOut}
              />
            </View>
          )}

          {/* Version tag */}
          <Text variant="caption" className="text-center text-xs text-slate-400 pt-2">
            TaiyariBook Mobile v1.0.0 • Production Build
          </Text>

        </View>
      </ScrollView>

    </SafeAreaView>
  );
}
