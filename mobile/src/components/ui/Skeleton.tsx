import React, { useEffect, useRef } from "react";
import { View, Animated, ViewProps } from "react-native";
import { clsx } from "clsx";

export interface SkeletonProps extends ViewProps {
  className?: string;
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
}

export function Skeleton({ className, width, height, borderRadius = 16, style, ...props }: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.85,
          duration: 750,
          useNativeDriver: true
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 750,
          useNativeDriver: true
        })
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        { opacity, borderRadius, width: width as any, height: height as any },
        style
      ]}
      className={clsx("bg-slate-200", className)}
      {...props}
    />
  );
}
