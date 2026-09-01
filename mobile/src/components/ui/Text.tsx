import React from "react";
import { Text as RNText, TextProps as RNTextProps } from "react-native";
import { clsx } from "clsx";

export type TypographyVariant = 
  | "display" 
  | "h1" 
  | "h2" 
  | "h3" 
  | "body" 
  | "bodyStrong" 
  | "caption" 
  | "micro" 
  | "mono";

export interface TextProps extends RNTextProps {
  variant?: TypographyVariant;
  className?: string;
  children?: React.ReactNode;
}

const variantStyles: Record<TypographyVariant, string> = {
  display: "text-3xl font-black tracking-tight text-slate-900",
  h1: "text-2xl font-bold tracking-tight text-slate-900",
  h2: "text-xl font-bold text-slate-900",
  h3: "text-base font-bold text-slate-900",
  body: "text-base font-normal text-slate-700 leading-relaxed",
  bodyStrong: "text-base font-semibold text-slate-900",
  caption: "text-sm font-normal text-slate-500",
  micro: "text-xs font-semibold text-slate-400 uppercase tracking-wider",
  mono: "text-base font-medium font-mono text-slate-900"
};

export function Text({ variant = "body", className, children, ...props }: TextProps) {
  return (
    <RNText
      maxFontSizeMultiplier={1.35}
      className={clsx(variantStyles[variant], className)}
      {...props}
    >
      {children}
    </RNText>
  );
}
