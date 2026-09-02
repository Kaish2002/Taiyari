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
        tabBarInactiveTintColor: "#94a3b8",
        tabBarStyle: {
          backgroundColor: "#ffffff",
          borderTopColor: "#f1f5f9",
          borderTopWidth: 1,
          elevation: 0,
          shadowOpacity: 0,
          height: Platform.OS === "ios" ? 82 : 60,
          paddingBottom: Platform.OS === "ios" ? 24 : 7,
          paddingTop: 6
        },
        tabBarLabelStyle: {
          fontSize: 10.5,
          fontWeight: "700",
          letterSpacing: 0.1,
          marginTop: -2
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
