import React, { useState } from "react";
import { View, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Text";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/features/auth/AuthContext";
import { CheckCircle2, ArrowRight, Sparkles } from "lucide-react-native";

const AVAILABLE_EXAMS = [
  { id: "SSC CGL", name: "SSC CGL", category: "Staff Selection Commission", icon: "🏛️" },
  { id: "SSC CHSL", name: "SSC CHSL", category: "Staff Selection Commission", icon: "📋" },
  { id: "UPSC CSE", name: "UPSC Civil Services", category: "Union Public Service", icon: "🇮🇳" },
  { id: "IBPS PO", name: "IBPS PO / Clerk", category: "Banking Sector", icon: "🏦" },
  { id: "SBI PO", name: "SBI PO / Clerk", category: "Banking Sector", icon: "💳" },
  { id: "RRB NTPC", name: "RRB NTPC & Group D", category: "Indian Railways", icon: "🚆" },
  { id: "CUET UG", name: "CUET UG / PG", category: "Central Universities", icon: "🎓" },
  { id: "NEET UG", name: "NEET UG", category: "Medical Entrance", icon: "🩺" },
  { id: "State PSC", name: "State PCS & Police", category: "State Government", icon: "⚖️" },
  { id: "NDA/CDS", name: "NDA & CDS", category: "Defence Services", icon: "🛡️" }
];

export default function TargetExamsScreen() {
  const router = useRouter();
  const { updateTargetExams, profile } = useAuth();

  const [selected, setSelected] = useState<string[]>(profile?.target_exams || ["SSC CGL"]);
  const [saving, setSaving] = useState(false);

  const toggleExam = (id: string) => {
    if (selected.includes(id)) {
      if (selected.length > 1) {
        setSelected(selected.filter((item) => item !== id));
      }
    } else {
      setSelected([...selected, id]);
    }
  };

  const handleContinue = async () => {
    setSaving(true);
    try {
      await updateTargetExams(selected);
      router.replace("/(tabs)");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-1 px-6 pt-6 justify-between">
        
        <View className="space-y-4">
          <View className="space-y-1">
            <View className="flex-row items-center space-x-1.5 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 self-start mb-1">
              <Sparkles size={14} color="#4f46e5" />
              <Text variant="micro" className="text-brand-700 ml-1">Personalize Your Feed</Text>
            </View>
            <Text variant="h1" className="text-2xl">What Exams Are You Preparing For?</Text>
            <Text variant="caption">
              Select one or more exams. We will customize your daily test recommendations, current affairs, and form deadline alerts.
            </Text>
          </View>

          <ScrollView className="max-h-[480px]" showsVerticalScrollIndicator={false}>
            <View className="space-y-2.5 pb-6">
              {AVAILABLE_EXAMS.map((exam) => {
                const isChecked = selected.includes(exam.id);
                return (
                  <TouchableOpacity
                    key={exam.id}
                    activeOpacity={0.7}
                    onPress={() => toggleExam(exam.id)}
                    className={`p-4 rounded-2xl border flex-row items-center justify-between transition-all ${
                      isChecked
                        ? "bg-brand-50/70 border-brand-500 shadow-2xs"
                        : "bg-slate-50/70 border-slate-200"
                    }`}
                  >
                    <View className="flex-row items-center space-x-3 flex-1">
                      <Text className="text-2xl mr-2">{exam.icon}</Text>
                      <View className="flex-1">
                        <Text variant="bodyStrong" className={isChecked ? "text-brand-950" : "text-slate-800"}>
                          {exam.name}
                        </Text>
                        <Text variant="caption" className="text-xs">{exam.category}</Text>
                      </View>
                    </View>

                    <View className={`w-6 h-6 rounded-full items-center justify-center border ${
                      isChecked ? "bg-brand-600 border-brand-600" : "border-slate-300 bg-white"
                    }`}>
                      {isChecked && <CheckCircle2 size={16} color="#ffffff" />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </View>

        <View className="py-4 border-t border-slate-100">
          <Button
            variant="primary"
            size="lg"
            title={`Continue with ${selected.length} Target Exam${selected.length > 1 ? "s" : ""}`}
            loading={saving}
            onPress={handleContinue}
            iconRight={<ArrowRight size={18} color="#ffffff" />}
          />
        </View>

      </View>
    </SafeAreaView>
  );
}
