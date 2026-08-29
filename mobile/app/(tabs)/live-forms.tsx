import React, { useState, useMemo } from "react";
import { View, ScrollView, TouchableOpacity, TextInput, RefreshControl, Linking } from "react-native";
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
import { calculateFormDeadline, formatIndianDate, isNewThisWeek } from "@shared/utils/deadlineHelper";
import { LiveForm, LiveFormCategory } from "@shared/types";
import { LIVE_FORM_CATEGORIES } from "@shared/constants";
import { 
  FileCheck, 
  Search, 
  Clock, 
  Calendar, 
  CheckCircle2, 
  ExternalLink, 
  Building2, 
  GraduationCap, 
  Bookmark, 
  ShieldCheck, 
  Sparkles,
  ChevronRight
} from "lucide-react-native";

export default function LiveFormsScreen() {
  const router = useRouter();

  const [selectedCategory, setSelectedCategory] = useState<"All" | LiveFormCategory>("All");
  const [selectedStatus, setSelectedStatus] = useState<"open" | "closing_soon" | "upcoming" | "all">("open");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // 1. Fetch Live Forms Query
  const { data: forms, isLoading, refetch } = useQuery<LiveForm[]>({
    queryKey: ["liveFormsCatalog"],
    queryFn: async () => {
      const { data } = await supabase
        .from("live_forms")
        .select("*")
        .eq("status", "published")
        .order("application_last_date", { ascending: true });
      return (data || []) as LiveForm[];
    }
  });

  // KPI Metrics calculation
  const kpi = useMemo(() => {
    let open = 0;
    let closing = 0;
    let upcoming = 0;
    let newThisWeek = 0;

    (forms || []).forEach((f) => {
      const d = calculateFormDeadline(f.application_start_date, f.application_last_date);
      if (d.isOpen && !d.isClosed) open++;
      if (d.isUrgent) closing++;
      if (d.isUpcoming) upcoming++;
      if (isNewThisWeek(f.created_at)) newThisWeek++;
    });

    return { open, closing, upcoming, newThisWeek };
  }, [forms]);

  // Filtered Forms List
  const filteredForms = useMemo(() => {
    return (forms || []).filter((form) => {
      const d = calculateFormDeadline(form.application_start_date, form.application_last_date);

      if (selectedCategory !== "All" && form.category !== selectedCategory) return false;

      if (selectedStatus === "open") {
        if (!d.isOpen || d.isClosed) return false;
      } else if (selectedStatus === "closing_soon") {
        if (!d.isUrgent) return false;
      } else if (selectedStatus === "upcoming") {
        if (!d.isUpcoming) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = form.title.toLowerCase().includes(q);
        const matchOrg = form.organization.toLowerCase().includes(q);
        const matchCat = form.category.toLowerCase().includes(q);
        if (!matchTitle && !matchOrg && !matchCat) return false;
      }

      return true;
    });
  }, [forms, selectedCategory, selectedStatus, searchQuery]);

  const handleOpenOfficialLink = (url?: string | null) => {
    if (url && (url.startsWith("http://") || url.startsWith("https://"))) {
      Linking.openURL(url).catch(() => {});
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      
      {/* 1. Header & KPI Counter Strip */}
      <View className="px-5 pt-3 pb-3 bg-white border-b border-slate-200/80 space-y-3">
        <View className="flex-row items-center justify-between">
          <View>
            <Text variant="h1" className="text-2xl">Live Government Forms</Text>
            <Text variant="caption">Active Recruitments, Deadlines & Application Portals</Text>
          </View>
        </View>

        {/* 4 Smart KPI Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="flex-row space-x-2 py-1"
        >
          <TouchableOpacity
            onPress={() => setSelectedStatus("open")}
            className={`px-3.5 py-2 rounded-2xl border mr-2 ${
              selectedStatus === "open" ? "bg-emerald-50 border-emerald-500" : "bg-slate-50 border-slate-200"
            }`}
          >
            <Text variant="micro" className="text-slate-400">Open Now</Text>
            <Text variant="bodyStrong" className="text-emerald-700 text-sm">{kpi.open} Active</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSelectedStatus("closing_soon")}
            className={`px-3.5 py-2 rounded-2xl border mr-2 ${
              selectedStatus === "closing_soon" ? "bg-rose-50 border-rose-500" : "bg-slate-50 border-slate-200"
            }`}
          >
            <Text variant="micro" className="text-slate-400">Closing Soon</Text>
            <Text variant="bodyStrong" className="text-rose-700 text-sm">{kpi.closing} ≤ 3 Days</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSelectedStatus("upcoming")}
            className={`px-3.5 py-2 rounded-2xl border mr-2 ${
              selectedStatus === "upcoming" ? "bg-indigo-50 border-indigo-500" : "bg-slate-50 border-slate-200"
            }`}
          >
            <Text variant="micro" className="text-slate-400">Upcoming</Text>
            <Text variant="bodyStrong" className="text-indigo-700 text-sm">{kpi.upcoming} Soon</Text>
          </TouchableOpacity>

          <View className="px-3.5 py-2 rounded-2xl bg-amber-50 border border-amber-200 mr-2">
            <Text variant="micro" className="text-slate-400">New This Week</Text>
            <Text variant="bodyStrong" className="text-amber-800 text-sm">{kpi.newThisWeek} Posted</Text>
          </View>
        </ScrollView>

        {/* Category Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="flex-row space-x-2"
        >
          {LIVE_FORM_CATEGORIES.map((cat) => {
            const isCatSelected = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                activeOpacity={0.7}
                onPress={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl border mr-1.5 ${
                  isCatSelected ? "bg-brand-600 border-brand-600" : "bg-slate-100 border-transparent"
                }`}
              >
                <Text
                  variant="micro"
                  className={`text-[11px] font-bold ${isCatSelected ? "text-white" : "text-slate-600"}`}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Search */}
        <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2">
          <Search size={16} color="#94a3b8" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search recruitment, commission or board..."
            placeholderTextColor="#94a3b8"
            className="flex-1 text-xs text-slate-900 font-medium ml-2"
          />
        </View>
      </View>

      {/* 2. Main List View */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#4f46e5" />}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        {isLoading ? (
          <View className="space-y-3">
            <Skeleton height={150} borderRadius={24} />
            <Skeleton height={150} borderRadius={24} />
          </View>
        ) : filteredForms.length > 0 ? (
          <View className="space-y-4">
            {filteredForms.map((form) => {
              const deadline = calculateFormDeadline(form.application_start_date, form.application_last_date);
              const isNew = isNewThisWeek(form.created_at);

              return (
                <Card key={form.id} variant="elevated" className="p-5 bg-white space-y-3.5">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center space-x-1.5">
                      <Badge label={form.category} variant="brand" />
                      {isNew && <Badge label="✨ NEW" variant="amber" />}
                    </View>
                    <Badge
                      label={deadline.timeRemainingText}
                      variant={deadline.isUrgent ? "rose" : deadline.isUpcoming ? "indigo" : "emerald"}
                      dot
                    />
                  </View>

                  <View className="space-y-1">
                    <Text variant="h3" className="text-base text-slate-900 leading-snug">
                      {form.title}
                    </Text>
                    <View className="flex-row items-center space-x-1">
                      <Building2 size={13} color="#64748b" />
                      <Text variant="caption" className="text-xs text-slate-500 font-medium">
                        {form.organization}
                      </Text>
                    </View>
                  </View>

                  {/* Summary Grid Matrix */}
                  <View className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100 flex-row justify-between">
                    <View className="flex-1">
                      <Text variant="micro" className="text-[10px] text-slate-400">Vacancies</Text>
                      <Text variant="bodyStrong" className="text-xs text-slate-900 font-bold" numberOfLines={1}>
                        {form.vacancies || "Official Posts"}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text variant="micro" className="text-[10px] text-slate-400">Age Limit</Text>
                      <Text variant="bodyStrong" className="text-xs text-slate-900 font-bold">
                        {form.age_min}–{form.age_max} Yrs
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text variant="micro" className="text-[10px] text-slate-400">Deadline</Text>
                      <Text
                        variant="bodyStrong"
                        className={`text-xs font-bold ${deadline.isUrgent ? "text-rose-600" : "text-slate-900"}`}
                      >
                        {formatIndianDate(form.application_last_date)}
                      </Text>
                    </View>
                  </View>

                  {/* Eligibility Snippet */}
                  <View className="flex-row items-start space-x-1.5">
                    <GraduationCap size={14} color="#64748b" className="mt-0.5" />
                    <Text variant="caption" className="text-xs text-slate-600 flex-1 leading-snug" numberOfLines={2}>
                      <Text variant="caption" className="font-bold text-slate-800 text-xs">Eligibility: </Text>
                      {form.eligibility || form.educational_qualification || "Graduation from recognized university."}
                    </Text>
                  </View>

                  {/* Action Buttons */}
                  <View className="flex-row items-center space-x-2 pt-1 border-t border-slate-100">
                    <View className="flex-1">
                      <Button
                        variant="outline"
                        size="sm"
                        title="View Details"
                        onPress={() => router.push(`/live-forms/${form.slug}`)}
                      />
                    </View>
                    <View className="flex-1">
                      <Button
                        variant="primary"
                        size="sm"
                        title="Apply Officially"
                        iconRight={<ExternalLink size={13} color="#ffffff" />}
                        onPress={() => handleOpenOfficialLink(form.official_application_url || form.apply_url)}
                      />
                    </View>
                  </View>

                </Card>
              );
            })}
          </View>
        ) : (
          <EmptyState
            icon={<FileCheck size={40} color="#cbd5e1" />}
            title="No Forms Found"
            description="No active recruitment forms match your current filters."
            actionTitle="Show All Forms"
            onAction={() => {
              setSelectedCategory("All");
              setSelectedStatus("all");
              setSearchQuery("");
            }}
          />
        )}
      </ScrollView>

    </SafeAreaView>
  );
}
