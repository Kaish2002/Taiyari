import React from "react";
import { View, ScrollView, TouchableOpacity, Linking, Share } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Text } from "@/components/ui/Text";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { supabase } from "@/lib/supabase";
import { calculateFormDeadline, formatIndianDate } from "@shared/utils/deadlineHelper";
import { LiveForm } from "@shared/types";
import { 
  ChevronLeft, 
  ExternalLink, 
  Share2, 
  Bookmark, 
  Building2, 
  Clock, 
  Award, 
  Calendar, 
  ShieldCheck 
} from "lucide-react-native";

export default function LiveFormDetailScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();

  const { data: form, isLoading } = useQuery<LiveForm | null>({
    queryKey: ["liveFormDetail", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("live_forms")
        .select("*")
        .eq("slug", slug)
        .single();
      if (error) throw error;
      return data as LiveForm;
    }
  });

  const handleApply = () => {
    if (!form) return;
    const url = form.official_application_url || form.apply_url;
    if (url) Linking.openURL(url).catch(() => {});
  };

  const deadline = form ? calculateFormDeadline(form.application_start_date, form.application_last_date) : null;

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-5 py-3 border-b border-slate-100 flex-row items-center justify-between">
        <TouchableOpacity onPress={() => router.back()} className="p-1 -ml-1">
          <ChevronLeft size={24} color="#334155" />
        </TouchableOpacity>
        <Text variant="h3" className="text-sm">Recruitment Overview</Text>
        <TouchableOpacity onPress={() => {}} className="p-1">
          <Bookmark size={20} color="#64748b" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 50 }}>
        {form && (
          <View className="space-y-5">
            <View className="space-y-2">
              <View className="flex-row items-center space-x-2">
                <Badge label={form.category} variant="brand" />
                {deadline && (
                  <Badge label={deadline.timeRemainingText} variant={deadline.isUrgent ? "rose" : "emerald"} dot />
                )}
              </View>
              <Text variant="h1" className="text-2xl text-slate-900 leading-snug">{form.title}</Text>
              <View className="flex-row items-center space-x-1.5">
                <Building2 size={15} color="#64748b" />
                <Text variant="caption" className="text-xs text-slate-600 font-semibold">{form.organization}</Text>
              </View>
            </View>

            {/* Matrix */}
            <Card className="p-4 bg-slate-50 border-slate-200 space-y-3">
              <View className="flex-row justify-between py-1 border-b border-slate-200/60">
                <Text variant="caption" className="text-slate-500">Total Vacancies</Text>
                <Text variant="bodyStrong" className="text-xs">{form.vacancies || "Official Posts"}</Text>
              </View>
              <View className="flex-row justify-between py-1 border-b border-slate-200/60">
                <Text variant="caption" className="text-slate-500">Age Eligibility</Text>
                <Text variant="bodyStrong" className="text-xs">{form.age_min}–{form.age_max} Years</Text>
              </View>
              <View className="flex-row justify-between py-1 border-b border-slate-200/60">
                <Text variant="caption" className="text-slate-500">Application Fee</Text>
                <Text variant="bodyStrong" className="text-xs">{form.application_fee || "₹ 100"}</Text>
              </View>
              <View className="flex-row justify-between py-1">
                <Text variant="caption" className="text-slate-500">Application Window</Text>
                <Text variant="bodyStrong" className="text-xs">
                  {formatIndianDate(form.application_start_date)} to {formatIndianDate(form.application_last_date)}
                </Text>
              </View>
            </Card>

            {/* Eligibility Details */}
            <Card className="p-4 bg-white border-slate-200 space-y-2">
              <Text variant="h3" className="text-sm">Educational Qualification</Text>
              <Text variant="body" className="text-xs text-slate-700 leading-relaxed">
                {form.eligibility || form.educational_qualification || "Graduation from recognized university."}
              </Text>
            </Card>

            {/* Apply Button */}
            <Button
              variant="primary"
              size="lg"
              title="Apply on Official Portal"
              iconRight={<ExternalLink size={18} color="#ffffff" />}
              onPress={handleApply}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
