import React from "react";
import { Text, TextStyle } from "react-native";

export interface MathRendererProps {
  content: string;
  className?: string;
  style?: TextStyle;
}

export function MathRenderer({ content, className, style }: MathRendererProps) {
  if (!content) return null;

  // Clean math markers like $$, $, \(...\) into clean readable math representation
  const cleanText = content
    .replace(/\$\$(.*?)\$\$/g, "$1")
    .replace(/\$(.*?)\$/g, "$1")
    .replace(/\\\((.*?)\\\)/g, "$1")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "($1 / $2)")
    .replace(/\\sqrt\{([^}]+)\}/g, "√($1)")
    .replace(/\\cdot/g, "·")
    .replace(/\\times/g, "×")
    .replace(/\\pm/g, "±")
    .replace(/\\le/g, "≤")
    .replace(/\\ge/g, "≥");

  return (
    <Text className={className} style={style}>
      {cleanText}
    </Text>
  );
}
