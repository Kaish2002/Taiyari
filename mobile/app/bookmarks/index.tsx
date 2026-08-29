import React from "react";
import { View, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Text } from "@/components/ui/Text";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/features/auth/AuthContext";
import { supabase } from "@/lib/supabase";
import { Bookmark, ChevronLeft, FileText, Sparkles } from "lucide-react-native";

export default function BookmarksScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const { data: bookmarks, isLoading } = useQuery({
    queryKey: ["userBookmarks", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("bookmarks")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      return data || [];
    }
  });

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <View className="px-5 py-3 bg-white border-b border-slate-200/80 flex-row items-center space-x-3">
        <TouchableOpacity onPress={() => router.back()} className="p-1 -ml-1">
          <ChevronLeft size={24} color="#334155" />
        </TouchableOpacity>
        <Text variant="h2" className="text-lg">Saved Bookmarks Hub</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        {bookmarks && bookmarks.length > 0 ? (
          <View className="space-y-3">
            {bookmarks.map((bm: any) => (
              <Card key={bm.id} className="p-4 bg-white border-slate-200 space-y-1">
                <Badge label={bm.content_type} variant="brand" />
                <Text variant="bodyStrong" className="text-sm text-slate-800">
                  {bm.metadata?.title || `Saved ${bm.content_type}`}
                </Text>
              </Card>
            ))}
          </View>
        ) : (
          <EmptyState
            icon={<Bookmark size={40} color="#cbd5e1" />}
            title="No Bookmarks Saved Yet"
            description="Tap the bookmark icon on questions, current affairs articles, or live forms to save them here for quick revision."
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
