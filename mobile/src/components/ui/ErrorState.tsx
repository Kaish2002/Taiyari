import React from "react";
import { View } from "react-native";
import { Text } from "./Text";
import { Button } from "./Button";
import { AlertCircle } from "lucide-react-native";

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Connection Error",
  message = "Failed to load content. Please check your network connection.",
  onRetry
}: ErrorStateProps) {
  return (
    <View className="py-10 px-6 items-center justify-center bg-rose-50/60 rounded-3xl border border-rose-200 space-y-3">
      <AlertCircle size={36} color="#e11d48" />
      <Text variant="h3" className="text-rose-950 text-center">
        {title}
      </Text>
      <Text variant="caption" className="text-rose-800 text-center max-w-xs">
        {message}
      </Text>
      {onRetry && (
        <View className="pt-2">
          <Button variant="danger" size="sm" title="Try Again" onPress={onRetry} />
        </View>
      )}
    </View>
  );
}
