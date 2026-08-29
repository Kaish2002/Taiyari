import React from "react";
import { View, ScrollView, TouchableOpacity, Linking } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Text } from "@/components/ui/Text";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { supabase } from "@/lib/supabase";
import { PYQPaper } from "@shared/types";
import { ChevronLeft, FileDown, ShieldCheck, BookOpen } from "lucide-react-native";

export default function PYQDetailScreen() {
  const router = useRouter();
  const { paperId } = useLocalSearchParams<{ paperId: string }>();

  const { data: paper, isLoading } = useQuery<PYQPaper | null>({
    queryKey: ["pyqPaperDetail", paperId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pyq_papers")
        .select("*, exam:exams(*)")
        .eq("id", paperId)
        .single();
      if (error) throw error;
      return data as PYQPaper;
    }
  });

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-5 py-3 border-b border-slate-100 flex-row items-center justify-between">
        <TouchableOpacity onPress={() => router.back()} className="p-1 -ml-1">
          <ChevronLeft size={24} color="#334155" />
        </TouchableOpacity>
        <Text variant="h3" className="text-sm">PYQ Shift Details</Text>
        <View className="w-6" />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 50 }}>
        {paper && (
          <View className="space-y-4">
            <View className="flex-row items-center space-x-2">
              <Badge label={`${paper.year}`} variant="slate" />
              <Badge label={paper.shift || "Shift 1"} variant="emerald" />
            </View>
            <Text variant="h1" className="text-2xl text-slate-900 leading-snug">{paper.title}</Text>
            <Text variant="caption">{paper.exam?.name || "Official Commission Paper"}</Text>

            <Card className="p-4 bg-slate-50 border-slate-200 space-y-2">
              <View className="flex-row items-center space-x-1.5">
                <ShieldCheck size={16} color="#059669" />
                <Text variant="bodyStrong" className="text-xs text-emerald-800">Verified Official Answer Key Included</Text>
              </View>
              <Text variant="caption" className="text-xs text-slate-600">
                Official shift conducted in {paper.year}. Complete questions with solution explanations.
              </Text>
            </Card>

            <Button
              variant="primary"
              size="lg"
              title="Practice Shift in CBT Mode"
              onPress={() => router.push(`/mock-tests/${paper.id}`)}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
