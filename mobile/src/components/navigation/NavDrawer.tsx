import React, { useEffect, useRef } from "react";
import {
  View,
  ScrollView,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Modal,
  Animated,
  Dimensions,
  Alert
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Text";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/features/auth/AuthContext";
import { useExamNames } from "@/hooks/useExamNames";
import {
  X,
  Sparkles,
  Home,
  BookOpen,
  Layers,
  User,
  Bookmark,
  Bell,
  FileDown,
  HelpCircle,
  Info,
  LogOut,
  Target,
  Zap,
  Settings,
  ChevronRight,
  ShieldCheck
} from "lucide-react-native";

interface NavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeRoute?: "home" | "practice" | "mock-tests" | "profile";
}

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const DRAWER_WIDTH = Math.min(SCREEN_WIDTH * 0.82, 320);

export function NavDrawer({ isOpen, onClose, activeRoute = "home" }: NavDrawerProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile, signOut } = useAuth();
  const { resolve } = useExamNames();

  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isOpen) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true
        })
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -DRAWER_WIDTH,
          duration: 200,
          useNativeDriver: true
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true
        })
      ]).start();
    }
  }, [isOpen]);

  const handleNavigate = (path: string) => {
    onClose();
    setTimeout(() => {
      router.push(path as any);
    }, 150);
  };

  const handleSignOut = () => {
    onClose();
    setTimeout(() => {
      Alert.alert(
        "Sign Out",
        "Are you sure you want to sign out of your TaiyariBook account?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Sign Out",
            style: "destructive",
            onPress: async () => {
              await signOut();
              router.replace("/(auth)/login");
            }
          }
        ]
      );
    }, 200);
  };

  const handleHelp = () => {
    onClose();
    setTimeout(() => {
      Alert.alert(
        "Help & Student Support",
        "Need help with your preparation or technical support?\n\nReach our student support desk at support@taiyaribook.com or visit our portal.",
        [{ text: "OK" }]
      );
    }, 200);
  };

  const handleAbout = () => {
    onClose();
    setTimeout(() => {
      Alert.alert(
        "About TaiyariBook",
        "TaiyariBook Mobile v1.0.0\n\nA modern, distraction-free study companion designed to empower aspirants with authentic CBT mock tests, verified previous year papers, and daily current affairs.",
        [{ text: "Close" }]
      );
    }, 200);
  };

  const targetExamIds = profile?.target_exams || [];
  const targetExams = resolve(targetExamIds);
  const primaryExamName = targetExams[0] || "Target Exams";

  const formattedName = (profile?.name || user?.email?.split("@")[0] || "Aspirant")
    .trim()
    .split(" ")
    .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");

  if (!isOpen) return null;

  return (
    <Modal transparent visible={isOpen} animationType="none" onRequestClose={onClose}>
      <View className="flex-1 flex-row">
        {/* Dimmed Backdrop */}
        <TouchableWithoutFeedback onPress={onClose}>
          <Animated.View
            style={{ opacity: fadeAnim }}
            className="absolute inset-0 bg-slate-950/60"
          />
        </TouchableWithoutFeedback>

        {/* Sliding Drawer Container */}
        <Animated.View
          style={{
            transform: [{ translateX: slideAnim }],
            width: DRAWER_WIDTH,
            paddingTop: insets.top,
            paddingBottom: Math.max(insets.bottom, 16)
          }}
          className="bg-white h-full shadow-2xl border-r border-slate-100 flex-col justify-between rounded-r-3xl overflow-hidden"
        >
          <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
            {/* 1. Drawer Header */}
            <View className="px-5 pt-4 pb-3.5 flex-row items-center justify-between border-b border-slate-100">
              <View className="flex-row items-center space-x-2.5">
                <View className="w-8 h-8 rounded-xl bg-brand-600 items-center justify-center shadow-xs">
                  <Sparkles size={16} color="#ffffff" />
                </View>
                <Text variant="h3" className="text-base font-black tracking-tight text-slate-900">
                  TaiyariBook
                </Text>
              </View>

              <TouchableOpacity
                onPress={onClose}
                activeOpacity={0.7}
                className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center"
                accessibilityLabel="Close drawer"
              >
                <X size={16} color="#475569" />
              </TouchableOpacity>
            </View>

            {/* 2. User & Target Exam Profile Card */}
            <View className="px-5 py-4 border-b border-slate-100 bg-slate-50/70 space-y-3">
              <View className="flex-row items-center space-x-3">
                <View className="w-12 h-12 rounded-2xl bg-brand-600 items-center justify-center shadow-xs">
                  <Text variant="h2" className="text-white text-base font-black">
                    {(formattedName || "A").slice(0, 1).toUpperCase()}
                  </Text>
                </View>

                <View className="flex-1 space-y-0.5">
                  <View className="flex-row items-center space-x-1">
                    <Text variant="bodyStrong" className="text-sm font-extrabold text-slate-900" numberOfLines={1}>
                      {formattedName}
                    </Text>
                    <ShieldCheck size={14} color="#4f46e5" />
                  </View>
                  <View className="flex-row items-center space-x-1">
                    <Target size={11} color="#64748b" />
                    <Text variant="caption" className="text-xs text-slate-600 font-bold" numberOfLines={1}>
                      {primaryExamName}{targetExams.length > 1 ? ` (+${targetExams.length - 1} more)` : ""}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Quick links: Profile & Edit Goals */}
              <View className="flex-row items-center justify-between pt-1 border-t border-slate-200/60">
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => handleNavigate("/(tabs)/profile")}
                >
                  <Text variant="micro" className="text-xs font-bold text-brand-600">
                    My Profile →
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => handleNavigate("/(onboarding)/target-exams")}
                >
                  <Text variant="micro" className="text-xs font-bold text-slate-600">
                    Edit Goals ⚙
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 3. Section: PREPARATION */}
            <View className="px-3 pt-3 space-y-1">
              <Text variant="micro" className="px-3 py-1 text-[11px] font-extrabold text-slate-400 tracking-wider">
                PREPARATION
              </Text>

              {/* Practice */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleNavigate("/(tabs)/practice")}
                className={"flex-row items-center space-x-3 px-3.5 py-2.5 rounded-xl " + (
                  activeRoute === "practice" ? "bg-brand-50/80" : "bg-transparent"
                )}
              >
                <BookOpen size={18} color={activeRoute === "practice" ? "#4f46e5" : "#64748b"} />
                <Text
                  variant="bodyStrong"
                  className={"text-sm " + (activeRoute === "practice" ? "text-brand-700 font-bold" : "text-slate-700 font-semibold")}
                >
                  Practice
                </Text>
              </TouchableOpacity>

              {/* Mock Tests */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleNavigate("/(tabs)/mock-tests")}
                className={"flex-row items-center space-x-3 px-3.5 py-2.5 rounded-xl " + (
                  activeRoute === "mock-tests" ? "bg-brand-50/80" : "bg-transparent"
                )}
              >
                <Layers size={18} color={activeRoute === "mock-tests" ? "#4f46e5" : "#64748b"} />
                <Text
                  variant="bodyStrong"
                  className={"text-sm " + (activeRoute === "mock-tests" ? "text-brand-700 font-bold" : "text-slate-700 font-semibold")}
                >
                  Mock Tests
                </Text>
              </TouchableOpacity>

              {/* Previous Year Papers */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleNavigate("/(tabs)/practice")}
                className="flex-row items-center space-x-3 px-3.5 py-2.5 rounded-xl"
              >
                <BookOpen size={18} color="#64748b" />
                <Text variant="bodyStrong" className="text-sm text-slate-700 font-semibold">
                  Previous Year Papers
                </Text>
              </TouchableOpacity>

              {/* Daily Current Affairs */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleNavigate("/(tabs)/current-affairs")}
                className="flex-row items-center space-x-3 px-3.5 py-2.5 rounded-xl"
              >
                <Zap size={18} color="#d97706" />
                <Text variant="bodyStrong" className="text-sm text-slate-700 font-semibold">
                  Daily Current Affairs
                </Text>
              </TouchableOpacity>

              {/* Saved Bookmarks */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleNavigate("/bookmarks")}
                className="flex-row items-center space-x-3 px-3.5 py-2.5 rounded-xl"
              >
                <Bookmark size={18} color="#059669" />
                <Text variant="bodyStrong" className="text-sm text-slate-700 font-semibold">
                  Bookmarks
                </Text>
              </TouchableOpacity>
            </View>

            <View className="h-[1px] bg-slate-100 mx-5 my-2.5" />

            {/* 4. Section: TOOLS */}
            <View className="px-3 space-y-1">
              <Text variant="micro" className="px-3 py-1 text-[11px] font-extrabold text-slate-400 tracking-wider">
                TOOLS
              </Text>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleNavigate("/settings/notifications")}
                className="flex-row items-center space-x-3 px-3.5 py-2.5 rounded-xl"
              >
                <Bell size={18} color="#64748b" />
                <Text variant="bodyStrong" className="text-sm text-slate-700 font-semibold">
                  Notifications
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleNavigate("/settings/downloads")}
                className="flex-row items-center space-x-3 px-3.5 py-2.5 rounded-xl"
              >
                <FileDown size={18} color="#64748b" />
                <Text variant="bodyStrong" className="text-sm text-slate-700 font-semibold">
                  Downloads
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleNavigate("/settings/notifications")}
                className="flex-row items-center space-x-3 px-3.5 py-2.5 rounded-xl"
              >
                <Settings size={18} color="#64748b" />
                <Text variant="bodyStrong" className="text-sm text-slate-700 font-semibold">
                  Settings
                </Text>
              </TouchableOpacity>
            </View>

            <View className="h-[1px] bg-slate-100 mx-5 my-2.5" />

            {/* 5. Section: SUPPORT */}
            <View className="px-3 space-y-1 pb-4">
              <Text variant="micro" className="px-3 py-1 text-[11px] font-extrabold text-slate-400 tracking-wider">
                SUPPORT
              </Text>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleHelp}
                className="flex-row items-center space-x-3 px-3.5 py-2.5 rounded-xl"
              >
                <HelpCircle size={18} color="#64748b" />
                <Text variant="bodyStrong" className="text-sm text-slate-700 font-semibold">
                  Help & Support
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleAbout}
                className="flex-row items-center space-x-3 px-3.5 py-2.5 rounded-xl"
              >
                <Info size={18} color="#64748b" />
                <Text variant="bodyStrong" className="text-sm text-slate-700 font-semibold">
                  About TaiyariBook
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          {/* 6. Drawer Bottom Footer (Sign Out) */}
          <View className="px-5 pt-3 border-t border-slate-100">
            {user ? (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleSignOut}
                className="flex-row items-center space-x-2.5 py-2.5 px-3.5 rounded-xl bg-rose-50 border border-rose-200/80"
              >
                <LogOut size={16} color="#e11d48" />
                <Text variant="bodyStrong" className="text-sm text-rose-700 font-bold">
                  Sign Out
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleNavigate("/(auth)/login")}
                className="flex-row items-center justify-center py-2.5 px-3.5 rounded-xl bg-brand-600"
              >
                <Text variant="bodyStrong" className="text-sm text-white font-bold">
                  Sign In
                </Text>
              </TouchableOpacity>
            )}
            <Text variant="caption" className="text-[10px] text-slate-400 text-center mt-2 font-medium">
              TaiyariBook Mobile v1.0.0
            </Text>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
