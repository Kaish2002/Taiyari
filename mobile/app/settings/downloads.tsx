import React from "react";
import { View, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Text";
import { EmptyState } from "@/components/ui/EmptyState";
import { ChevronLeft, FileDown } from "lucide-react-native";

export default function DownloadsScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <View className="px-5 py-3 bg-white border-b border-slate-200/80 flex-row items-center space-x-3">
        <TouchableOpacity onPress={() => router.back()} className="p-1 -ml-1">
          <ChevronLeft size={24} color="#334155" />
        </TouchableOpacity>
        <Text variant="h2" className="text-lg">Downloaded Papers</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <EmptyState
          icon={<FileDown size={40} color="#cbd5e1" />}
          title="No Offline Papers Downloaded"
          description="PYQ shift papers downloaded for offline revision will appear here."
        />
      </ScrollView>
    </SafeAreaView>
  );
}
