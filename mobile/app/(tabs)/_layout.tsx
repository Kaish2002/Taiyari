import React from "react";
import { Tabs } from "expo-router";
import { Platform } from "react-native";
import { Home, BookOpen, Sparkles, FileText, User } from "lucide-react-native";

export default function TabsLayout() {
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
        name="current-affairs"
        options={{
          title: "Current",
          tabBarIcon: ({ color, size }) => <Sparkles size={size - 2} color={color} />
        }}
      />
      <Tabs.Screen
        name="live-forms"
        options={{
          title: "Forms",
          tabBarIcon: ({ color, size }) => <FileText size={size - 2} color={color} />
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => <User size={size - 2} color={color} />
        }}
      />
    </Tabs>
  );
}
