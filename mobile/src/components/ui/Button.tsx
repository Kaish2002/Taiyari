import React from "react";
import { TouchableOpacity, ActivityIndicator, View, Text as RNText } from "react-native";
import { clsx } from "clsx";
import * as Haptics from "expo-haptics";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "amber";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  title?: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, { container: string; text: string }> = {
  primary: {
    container: "bg-brand-600 active:bg-brand-700 shadow-sm border border-brand-500/30",
    text: "text-white font-bold"
  },
  secondary: {
    container: "bg-brand-50 active:bg-brand-100 border border-brand-200",
    text: "text-brand-700 font-bold"
  },
  amber: {
    container: "bg-amber-500 active:bg-amber-600 shadow-sm",
    text: "text-slate-950 font-black"
  },
  outline: {
    container: "bg-white active:bg-slate-50 border border-slate-200",
    text: "text-slate-700 font-semibold"
  },
  ghost: {
    container: "bg-transparent active:bg-slate-100",
    text: "text-slate-600 font-semibold"
  },
  danger: {
    container: "bg-rose-50 active:bg-rose-100 border border-rose-200",
    text: "text-rose-700 font-bold"
  }
};

const sizeStyles: Record<ButtonSize, { container: string; text: string }> = {
  sm: { container: "px-3 py-1.5 rounded-xl min-h-[36px]", text: "text-xs" },
  md: { container: "px-4 py-2.5 rounded-2xl min-h-[44px]", text: "text-sm" },
  lg: { container: "px-6 py-3.5 rounded-2xl min-h-[50px]", text: "text-base" }
};

export function Button({
  variant = "primary",
  size = "md",
  title,
  onPress,
  disabled = false,
  loading = false,
  icon,
  iconRight,
  className,
  children
}: ButtonProps) {
  const handlePress = () => {
    if (disabled || loading) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    onPress();
  };

  const vStyle = variantStyles[variant];
  const sStyle = sizeStyles[size];

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      disabled={disabled || loading}
      onPress={handlePress}
      className={clsx(
        "flex-row items-center justify-center space-x-2",
        vStyle.container,
        sStyle.container,
        disabled && "opacity-40",
        className
      )}
    >
      {loading ? (
        <ActivityIndicator size="small" color={variant === "primary" ? "#ffffff" : "#4f46e5"} />
      ) : (
        <>
          {icon && <View className="mr-1.5">{icon}</View>}
          {title ? (
            <RNText className={clsx(vStyle.text, sStyle.text)}>{title}</RNText>
          ) : (
            children
          )}
          {iconRight && <View className="ml-1.5">{iconRight}</View>}
        </>
      )}
    </TouchableOpacity>
  );
}
