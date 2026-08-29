import React from "react";
import { View } from "react-native";
import { Text } from "./Text";
import { Button } from "./Button";

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionTitle?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, title, description, actionTitle, onAction }: EmptyStateProps) {
  return (
    <View className="py-12 px-6 items-center justify-center text-center space-y-3 bg-white rounded-3xl border border-slate-200">
      {icon && <View className="mb-2">{icon}</View>}
      <Text variant="h3" className="text-center text-slate-800">
        {title}
      </Text>
      <Text variant="caption" className="text-center text-slate-500 max-w-xs">
        {description}
      </Text>
      {actionTitle && onAction && (
        <View className="pt-2 w-full max-w-xs">
          <Button variant="primary" size="md" title={actionTitle} onPress={onAction} />
        </View>
      )}
    </View>
  );
}
