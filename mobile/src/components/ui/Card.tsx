import React from "react";
import { View, ViewProps } from "react-native";
import { clsx } from "clsx";

export interface CardProps extends ViewProps {
  className?: string;
  variant?: "default" | "elevated" | "outline" | "highlight" | "flat" | "subtle";
  children: React.ReactNode;
}

export function Card({ className, variant = "default", children, ...props }: CardProps) {
  let styleClasses = "bg-white rounded-2xl p-4 border border-slate-100/90";

  if (variant === "elevated") {
    styleClasses = "bg-white rounded-2xl p-4 border border-slate-100 shadow-xs";
  } else if (variant === "outline") {
    styleClasses = "bg-slate-50/60 rounded-2xl p-4 border border-slate-200/70";
  } else if (variant === "highlight") {
    styleClasses = "bg-brand-50/60 rounded-2xl p-4 border border-brand-100";
  } else if (variant === "flat") {
    styleClasses = "bg-white rounded-2xl p-4 border border-slate-100";
  } else if (variant === "subtle") {
    styleClasses = "bg-slate-50/80 rounded-2xl p-4";
  }

  return (
    <View className={clsx(styleClasses, className)} {...props}>
      {children}
    </View>
  );
}
