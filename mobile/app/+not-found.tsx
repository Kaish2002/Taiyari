import React from "react";
import { View } from "react-native";
import { Link, Stack } from "expo-router";
import { Text } from "@/components/ui/Text";
import { Button } from "@/components/ui/Button";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: "Oops!" }} />
      <View className="flex-1 items-center justify-center p-6 bg-slate-50 space-y-4">
        <Text variant="display" className="text-brand-600">404</Text>
        <Text variant="h2" className="text-center">Page Not Found</Text>
        <Text variant="caption" className="text-center max-w-xs">
          The screen you are looking for does not exist or has been moved.
        </Text>
        <Link href="/" asChild>
          <Button variant="primary" title="Go to Home Screen" onPress={() => {}} />
        </Link>
      </View>
    </>
  );
}
