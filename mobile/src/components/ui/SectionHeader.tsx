import React from "react";
import { View, TouchableOpacity } from "react-native";
import { Text } from "@/components/ui/Text";

export interface SectionHeaderProps {
  title: string;
  actionText?: string;
  onAction?: () => void;
  rightElement?: React.ReactNode;
  className?: string;
}

export function SectionHeader({
  title,
  actionText,
  onAction,
  rightElement,
  className = ""
}: SectionHeaderProps) {
  return (
    <View className={"flex-row items-center justify-between mb-2.5 " + className}>
      <Text className="text-[12px] font-black text-slate-400 tracking-wider uppercase">
        {title}
      </Text>

      {rightElement ? (
        rightElement
      ) : actionText && onAction ? (
        <TouchableOpacity activeOpacity={0.7} onPress={onAction}>
          <Text className="text-[12px] font-black text-brand-600 tracking-wider uppercase">
            {actionText}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
