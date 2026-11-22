// src/components/ui/Card.tsx
import React from 'react';
import { View, StyleSheet, type ViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { Colors, Spacing, Radii, Shadows } from '@/theme/tokens';

export interface CardProps extends ViewProps {
  elevated?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function Card({ elevated = true, style, children, testID, ...props }: CardProps) {
  return (
    <View testID={testID} style={[styles.card, elevated && Shadows.card, style]} {...props}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
});
