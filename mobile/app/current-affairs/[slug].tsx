import React from "react";
import { View, ScrollView, TouchableOpacity, Share } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Text } from "@/components/ui/Text";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { supabase } from "@/lib/supabase";
import { formatIndianDate } from "@shared/utils/deadlineHelper";
import { CurrentAffairsItem } from "@shared/types";
import { ChevronLeft, Share2, Bookmark, Sparkles, BookOpen } from "lucide-react-native";

export default function CADetailScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();

  const { data: article, isLoading } = useQuery<CurrentAffairsItem | null>({
    queryKey: ["caArticleDetail", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("current_affairs")
        .select("*")
        .eq("slug", slug)
        .single();
      if (error) throw error;
      return data as CurrentAffairsItem;
    }
  });

  const handleShare = () => {
    if (!article) return;
    Share.share({
      message: `${article.title} - Read daily current affairs on TaiyariBook!\nhttps://taiyaribook.com/current-affairs/${article.slug}`
    }).catch(() => {});
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Top Header */}
      <View className="px-5 py-3 border-b border-slate-100 flex-row items-center justify-between">
        <TouchableOpacity onPress={() => router.back()} className="p-1 -ml-1">
          <ChevronLeft size={24} color="#334155" />
        </TouchableOpacity>
        <View className="flex-row items-center space-x-2">
          <TouchableOpacity onPress={handleShare} className="p-2 rounded-xl bg-slate-100">
            <Share2 size={18} color="#475569" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 50 }}
      >
        {article && (
          <View className="space-y-4">
            <View className="flex-row items-center space-x-2">
              <Badge label={article.category} variant="brand" />
              <Text variant="caption" className="text-xs text-slate-400">
                {formatIndianDate(article.published_date)}
              </Text>
            </View>

            <Text variant="h1" className="text-2xl text-slate-900 leading-snug">
              {article.title}
            </Text>

            {article.importance && (
              <View className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
                <Text variant="micro" className="text-amber-800">🎯 Why This Matters For Your Exam</Text>
                <Text variant="body" className="text-xs text-amber-950 font-medium leading-relaxed">
                  {article.importance}
                </Text>
              </View>
            )}

            <View className="pt-2">
              <Text variant="body" className="text-base text-slate-800 leading-relaxed">
                {article.content}
              </Text>
            </View>

            {article.key_takeaways && article.key_takeaways.length > 0 && (
              <Card className="p-4 bg-slate-50 border-slate-200 space-y-2 mt-4">
                <Text variant="h3" className="text-sm">📌 Key Takeaways</Text>
                {article.key_takeaways.map((item, idx) => (
                  <View key={idx} className="flex-row items-start space-x-2">
                    <Text variant="caption" className="font-bold text-brand-600">•</Text>
                    <Text variant="caption" className="text-xs text-slate-700 flex-1 leading-relaxed">
                      {item}
                    </Text>
                  </View>
                ))}
              </Card>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
