import React from "react";
import { Tabs, Redirect } from "expo-router";
import { Platform, ActivityIndicator, View } from "react-native";
import { Home, BookOpen, Layers, User } from "lucide-react-native";
import { useAuth } from "@/context/AuthContext";

export default function TabsLayout() {
  const { session, profile, loading } = useAuth();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }

  if (session && profile && profile.onboarding_completed === false) {
    return <Redirect href="/(onboarding)/target-exams" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#4f46e5",
        tabBarInactiveTintColor: "#64748b",
        tabBarStyle: {
          backgroundColor: "#ffffff",
          borderTopColor: "#e2e8f0",
          borderTopWidth: 1,
          height: Platform.OS === "ios" ? 88 : 64,
          paddingBottom: Platform.OS === "ios" ? 28 : 8,
          paddingTop: 8
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700"
        }
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => <Home size={size - 2} color={color} />
        }}
      />
      <Tabs.Screen
        name="practice"
        options={{
          title: "Practice",
          tabBarIcon: ({ color, size }) => <BookOpen size={size - 2} color={color} />
        }}
      />
      <Tabs.Screen
        name="mock-tests"
        options={{
          title: "Mock Tests",
          tabBarIcon: ({ color, size }) => <Layers size={size - 2} color={color} />
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => <User size={size - 2} color={color} />
        }}
      />
      <Tabs.Screen
        name="current-affairs"
        options={{
          href: null
        }}
      />
      <Tabs.Screen
        name="live-forms"
        options={{
          href: null
        }}
      />
    </Tabs>
  );
}
