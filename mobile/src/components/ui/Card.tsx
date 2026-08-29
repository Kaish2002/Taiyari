import React from "react";
import { View, ViewProps } from "react-native";
import { clsx } from "clsx";

export interface CardProps extends ViewProps {
  className?: string;
  variant?: "default" | "elevated" | "outline" | "highlight";
  children: React.ReactNode;
}

export function Card({ className, variant = "default", children, ...props }: CardProps) {
  let styleClasses = "bg-white rounded-3xl p-5 border border-slate-200/90 shadow-2xs";

  if (variant === "elevated") {
    styleClasses = "bg-white rounded-3xl p-5 border border-slate-200/80 shadow-md";
  } else if (variant === "outline") {
    styleClasses = "bg-slate-50 rounded-3xl p-5 border border-slate-200";
  } else if (variant === "highlight") {
    styleClasses = "bg-brand-50/70 rounded-3xl p-5 border border-brand-200";
  }

  return (
    <View className={clsx(styleClasses, className)} {...props}>
      {children}
    </View>
  );
}
