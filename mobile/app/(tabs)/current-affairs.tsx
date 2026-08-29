import React, { useState, useMemo } from "react";
import { View, ScrollView, TouchableOpacity, TextInput, RefreshControl, Image } from "react-native";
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
import { formatIndianDate } from "@shared/utils/deadlineHelper";
import { CurrentAffairsDay, CurrentAffairsItem } from "@shared/types";
import { CURRENT_AFFAIRS_CATEGORIES } from "@shared/constants";
import { 
  Sparkles, 
  Play, 
  Zap, 
  FileText, 
  Bookmark, 
  Search, 
  Calendar, 
  ArrowRight, 
  CheckCircle2,
  ChevronLeft,
  ChevronRight
} from "lucide-react-native";

export default function CurrentAffairsScreen() {
  const router = useRouter();

  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // 1. Fetch available Current Affairs Days
  const { data: daysList, isLoading: loadingDays, refetch: refetchDays } = useQuery<CurrentAffairsDay[]>({
    queryKey: ["caDaysList"],
    queryFn: async () => {
      const { data } = await supabase
        .from("current_affairs_days")
        .select("*")
        .eq("published", true)
        .order("date", { ascending: false });
      return (data || []) as CurrentAffairsDay[];
    }
  });

  // Active day metadata
  const activeDay = useMemo(() => {
    if (!daysList || daysList.length === 0) return null;
    return daysList.find((d) => d.date === selectedDate) || daysList[0];
  }, [daysList, selectedDate]);

  const activeDateStr = activeDay?.date || selectedDate;

  // 2. Fetch Articles for the Active Date
  const { data: articles, isLoading: loadingArticles, refetch: refetchArticles } = useQuery<CurrentAffairsItem[]>({
    queryKey: ["caArticlesForDate", activeDateStr],
    queryFn: async () => {
      const { data } = await supabase
        .from("current_affairs")
        .select("*")
        .eq("published_date", activeDateStr)
        .eq("status", "published")
        .order("created_at", { ascending: true });
      return (data || []) as CurrentAffairsItem[];
    }
  });

  const isRefreshing = loadingDays || loadingArticles;
  const onRefresh = () => {
    refetchDays();
    refetchArticles();
  };

  const filteredArticles = (articles || []).filter((art) => {
    const matchCat = selectedCategory === "All" || art.category.toLowerCase().includes(selectedCategory.toLowerCase());
    const matchSearch = !searchQuery || 
      art.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (art.summary || "").toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      
      {/* 1. Top Header */}
      <View className="px-5 pt-3 pb-3 bg-white border-b border-slate-200/80 space-y-3">
        <View className="flex-row items-center justify-between">
          <View>
            <Text variant="h1" className="text-2xl">Daily Current Affairs</Text>
            <Text variant="caption">Editorial Masterclass, News Capsules & Retention Quizzes</Text>
          </View>
        </View>

        {/* Date Selector Carousel */}
        {daysList && daysList.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="flex-row space-x-2 py-1"
          >
            {daysList.slice(0, 10).map((day) => {
              const isSelected = activeDateStr === day.date;
              return (
                <TouchableOpacity
                  key={day.date}
                  activeOpacity={0.7}
                  onPress={() => setSelectedDate(day.date)}
                  className={`px-3.5 py-2 rounded-2xl border mr-2 items-center justify-center ${
                    isSelected
                      ? "bg-brand-600 border-brand-600 shadow-2xs"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <Text
                    variant="micro"
                    className={`text-[10px] font-extrabold ${isSelected ? "text-amber-300" : "text-slate-400"}`}
                  >
                    {day.date === todayStr ? "TODAY" : day.date.slice(5)}
                  </Text>
                  <Text
                    variant="bodyStrong"
                    className={`text-xs ${isSelected ? "text-white" : "text-slate-700"}`}
                  >
                    {formatIndianDate(day.date).replace(/\s\d{4}$/, "")}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Category Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="flex-row space-x-2"
        >
          {CURRENT_AFFAIRS_CATEGORIES.map((cat) => {
            const isCatSelected = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                activeOpacity={0.7}
                onPress={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl border mr-1.5 ${
                  isCatSelected ? "bg-slate-900 border-slate-900" : "bg-slate-100 border-transparent"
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
      </View>

      {/* 2. Scrollable Body */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#4f46e5" />}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        <View className="space-y-5">
          
          {/* Day Capsule Hero Banner */}
          {activeDay && (
            <Card variant="highlight" className="space-y-3.5 bg-brand-50 border-brand-200">
              <View className="flex-row items-center justify-between">
                <Badge label="Daily Date Package" variant="brand" dot />
                <Text variant="micro" className="text-brand-900 font-bold">
                  {formatIndianDate(activeDay.date)}
                </Text>
              </View>

              <View className="space-y-1">
                <Text variant="h2" className="text-lg text-slate-900">
                  {activeDay.title}
                </Text>
                <Text variant="caption" className="text-xs text-slate-600 leading-relaxed">
                  {activeDay.description || "Verified editorial coverage across national, international, and economy developments."}
                </Text>
              </View>

              {/* Action Buttons: 10-Q Quiz + Video */}
              <View className="space-y-2 pt-1">
                <Button
                  variant="amber"
                  size="md"
                  title="Attempt Today&apos;s 10-Q Retention Quiz"
                  icon={<Zap size={16} color="#020617" />}
                  onPress={() => router.push(`/current-affairs/quiz/${activeDay.date}`)}
                />
              </View>
            </Card>
          )}

          {/* Highlights List if present */}
          {activeDay?.highlights && activeDay.highlights.length > 0 && (
            <Card className="p-4 bg-white border-slate-200 space-y-2.5">
              <Text variant="h3" className="text-sm text-slate-900 flex-row items-center">
                ✨ Key Editorial Takeaways ({activeDay.highlights.length})
              </Text>
              <View className="space-y-1.5">
                {activeDay.highlights.map((hl, idx) => (
                  <View key={idx} className="flex-row items-start space-x-2 py-1 border-b border-slate-100 last:border-0">
                    <Text variant="micro" className="text-brand-600 font-bold mr-1.5">0{idx + 1}</Text>
                    <Text variant="caption" className="text-xs text-slate-800 flex-1 leading-relaxed font-medium">
                      {hl.replace(/^\d+\.\s*/, "")}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          )}

          {/* Articles Feed */}
          <View className="space-y-3">
            <Text variant="h2" className="text-lg">Detailed Event Analyses</Text>

            {loadingArticles ? (
              <View className="space-y-3">
                <Skeleton height={140} borderRadius={20} />
                <Skeleton height={140} borderRadius={20} />
              </View>
            ) : filteredArticles.length > 0 ? (
              <View className="space-y-3.5">
                {filteredArticles.map((art) => (
                  <TouchableOpacity
                    key={art.id}
                    activeOpacity={0.8}
                    onPress={() => router.push(`/current-affairs/${art.slug}`)}
                  >
                    <Card className="p-5 bg-white border-slate-200/90 space-y-3">
                      <View className="flex-row items-center justify-between">
                        <Badge label={art.category} variant="brand" />
                        <Text variant="caption" className="text-[11px] text-slate-400">
                          {art.source || "PIB / The Hindu"}
                        </Text>
                      </View>

                      <Text variant="h3" className="text-base text-slate-900 leading-snug">
                        {art.title}
                      </Text>

                      <Text variant="body" className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {art.summary || art.content}
                      </Text>

                      {art.importance && (
                        <View className="p-2.5 rounded-xl bg-amber-50 border border-amber-200/70">
                          <Text variant="caption" className="text-[11px] text-amber-950 font-medium">
                            🎯 <Text variant="caption" className="font-bold text-[11px] text-amber-950">Exam Context:</Text> {art.importance}
                          </Text>
                        </View>
                      )}

                      <View className="flex-row items-center justify-between pt-1 border-t border-slate-100">
                        <View className="flex-row items-center space-x-1">
                          {art.exam_tags?.slice(0, 3).map((tag) => (
                            <Badge key={tag} label={tag} variant="slate" className="mr-1" />
                          ))}
                        </View>
                        <Text variant="caption" className="text-xs font-bold text-brand-600">
                          Read Full Breakdown →
                        </Text>
                      </View>
                    </Card>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <EmptyState
                icon={<Sparkles size={40} color="#cbd5e1" />}
                title="No Articles for Selected Category"
                description="Try switching your category filter or choosing another archive date."
                actionTitle="Reset Category"
                onAction={() => setSelectedCategory("All")}
              />
            )}
          </View>

        </View>
      </ScrollView>

    </SafeAreaView>
  );
}
