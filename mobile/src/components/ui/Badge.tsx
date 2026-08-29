import React from "react";
import { View, Text as RNText } from "react-native";
import { clsx } from "clsx";

export type BadgeVariant = "brand" | "amber" | "emerald" | "rose" | "indigo" | "slate";

export interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  icon?: React.ReactNode;
  dot?: boolean;
  className?: string;
}

const badgeVariants: Record<BadgeVariant, { container: string; text: string; dot: string }> = {
  brand: {
    container: "bg-brand-50 border border-brand-200/80",
    text: "text-brand-700",
    dot: "bg-brand-600"
  },
  amber: {
    container: "bg-amber-50 border border-amber-200/80",
    text: "text-amber-800",
    dot: "bg-amber-500"
  },
  emerald: {
    container: "bg-emerald-50 border border-emerald-200/80",
    text: "text-emerald-700",
    dot: "bg-emerald-600"
  },
  rose: {
    container: "bg-rose-50 border border-rose-200/80",
    text: "text-rose-700",
    dot: "bg-rose-500"
  },
  indigo: {
    container: "bg-indigo-50 border border-indigo-200/80",
    text: "text-indigo-700",
    dot: "bg-indigo-600"
  },
  slate: {
    container: "bg-slate-100 border border-slate-200",
    text: "text-slate-700",
    dot: "bg-slate-400"
  }
};

export function Badge({ label, variant = "brand", icon, dot = false, className }: BadgeProps) {
  const v = badgeVariants[variant];

  return (
    <View className={clsx("flex-row items-center px-2.5 py-1 rounded-full", v.container, className)}>
      {dot && <View className={clsx("w-1.5 h-1.5 rounded-full mr-1.5", v.dot)} />}
      {icon && <View className="mr-1">{icon}</View>}
      <RNText className={clsx("text-[11px] font-black uppercase tracking-wider", v.text)}>
        {label}
      </RNText>
    </View>
  );
}
