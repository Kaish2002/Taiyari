import React, { useState } from "react";
import { View, ScrollView, TouchableOpacity, Switch } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Text";
import { Card } from "@/components/ui/Card";
import { ChevronLeft, Bell } from "lucide-react-native";

export default function NotificationSettingsScreen() {
  const router = useRouter();

  const [deadlines, setDeadlines] = useState(true);
  const [dailyCA, setDailyCA] = useState(true);
  const [newTests, setNewTests] = useState(true);
  const [streakAlert, setStreakAlert] = useState(true);

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <View className="px-5 py-3 bg-white border-b border-slate-200/80 flex-row items-center space-x-3">
        <TouchableOpacity onPress={() => router.back()} className="p-1 -ml-1">
          <ChevronLeft size={24} color="#334155" />
        </TouchableOpacity>
        <Text variant="h2" className="text-lg">Notification Preferences</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Card className="p-4 bg-white border-slate-200 space-y-4">
          <View className="flex-row items-center justify-between py-2 border-b border-slate-100">
            <View className="flex-1 pr-3">
              <Text variant="bodyStrong" className="text-sm text-slate-900">Form Deadline Alerts</Text>
              <Text variant="caption" className="text-xs text-slate-500">
                Reminders at T-7, T-3, and T-1 days before application closes
              </Text>
            </View>
            <Switch value={deadlines} onValueChange={setDeadlines} trackColor={{ true: "#4f46e5" }} />
          </View>

          <View className="flex-row items-center justify-between py-2 border-b border-slate-100">
            <View className="flex-1 pr-3">
              <Text variant="bodyStrong" className="text-sm text-slate-900">Daily Current Affairs</Text>
              <Text variant="caption" className="text-xs text-slate-500">
                Morning capsule and daily 10-Q drill notification
              </Text>
            </View>
            <Switch value={dailyCA} onValueChange={setDailyCA} trackColor={{ true: "#4f46e5" }} />
          </View>

          <View className="flex-row items-center justify-between py-2 border-b border-slate-100">
            <View className="flex-1 pr-3">
              <Text variant="bodyStrong" className="text-sm text-slate-900">New Mock Tests</Text>
              <Text variant="caption" className="text-xs text-slate-500">
                When new full-length tests matching your target exams are added
              </Text>
            </View>
            <Switch value={newTests} onValueChange={setNewTests} trackColor={{ true: "#4f46e5" }} />
          </View>

          <View className="flex-row items-center justify-between py-2">
            <View className="flex-1 pr-3">
              <Text variant="bodyStrong" className="text-sm text-slate-900">Practice Streak Nudges</Text>
              <Text variant="caption" className="text-xs text-slate-500">
                Evening reminder if daily test drill is pending
              </Text>
            </View>
            <Switch value={streakAlert} onValueChange={setStreakAlert} trackColor={{ true: "#4f46e5" }} />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
