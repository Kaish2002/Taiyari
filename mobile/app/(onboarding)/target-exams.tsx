import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Text } from "@/components/ui/Text";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/features/auth/AuthContext";
import { supabase } from "@/lib/supabase";
import { CheckCircle2, ArrowRight, Sparkles } from "lucide-react-native";

interface ExamOption {
  id: string;
  name: string;
  slug: string;
  category: string;
  icon: string;
}

const CATEGORY_ICONS: Record<string, string> = {
  "SSC Exams": "🏛️",
  "Banking & Insurance": "🏦",
  "Railways (RRB)": "🚆",
  "Teaching Exams": "📚",
  "State Govt Exams": "⚖️",
  "Civil Services": "🇮🇳",
  "Defence & Police": "🛡️",
  "Engineering Exams": "⚙️",
  "Medical Entrance Exams": "🩺",
  "University Entrances": "🎓"
};

const FALLBACK_ICONS: Record<string, string> = {
  "SSC CGL": "🏛️",
  "SSC CHSL": "📋",
  "UPSC Civil Services (CSE) 2026": "🇮🇳",
  "IBPS PO": "🏦",
  "SBI PO": "💳",
  "RRB NTPC": "🚆",
  "CUET UG 2026": "🎓",
  "NEET UG 2026": "🩺",
  "CTET (Central Teacher Eligibility Test)": "📚",
  "Staff Selection Commission (SSC) Exams 2026": "🏛️",
  "BPSC": "⚖️"
};

export default function TargetExamsScreen() {
  const router = useRouter();
  const { updateTargetExams, profile } = useAuth();

  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const initializedRef = useRef(false);

  const { data: examOptions, isPending } = useQuery<ExamOption[]>({
    queryKey: ["onboardingExams"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("exams")
        .select("id, name, slug, category:exam_categories(name), active")
        .eq("active", true)
        .order("name", { ascending: true });
      if (error) throw error;
      return (data || []).map((e: any) => ({
        id: e.id,
        name: e.name,
        slug: e.slug,
        category: e.category?.name || "Other",
        icon: CATEGORY_ICONS[e.category?.name || ""] || FALLBACK_ICONS[e.name] || "📘"
      }));
    }
  });

  const options = examOptions || [];

  const preselect = useMemo(() => {
    if (!profile?.target_exams || profile.target_exams.length === 0) {
      const ssc = options.find((o) => o.slug === "ssc-cgl" || o.name === "SSC CGL");
      return ssc ? [ssc.id] : [];
    }
    return options
      .filter((e) =>
        profile.target_exams.some(
          (t) => e.id === t || e.slug === t || e.name === t ||
            e.name.toLowerCase().includes(t.toLowerCase()) ||
            t.toLowerCase().includes(e.name.toLowerCase())
        )
      )
      .map((e) => e.id);
  }, [profile?.target_exams, options]);

  useEffect(() => {
    if (!initializedRef.current && (isPending ? false : preselect.length > 0)) {
      setSelected(preselect);
      initializedRef.current = true;
    }
  }, [preselect, isPending]);

  const toggleExam = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const handleContinue = async () => {
    setSaving(true);
    try {
      const saved = await updateTargetExams(selected);
      if (saved) {
        router.replace("/(tabs)");
      }
    } finally {
      setSaving(false);
    }
  };

  const checkedCount = selected.length;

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
              {options.map((exam) => {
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
            title={`Continue with ${checkedCount} Target Exam${checkedCount > 1 ? "s" : ""}`}
            loading={saving}
            onPress={handleContinue}
            iconRight={<ArrowRight size={18} color="#ffffff" />}
          />
        </View>

      </View>
    </SafeAreaView>
  );
}