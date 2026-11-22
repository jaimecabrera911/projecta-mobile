// src/components/ui/Badge.tsx
import React from 'react';
import { View, Text, StyleSheet, type StyleProp, type ViewStyle, type TextStyle } from 'react-native';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';

export type BadgeVariant = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'neutral';

export interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export function Badge({ label, variant = 'neutral', style, textStyle }: BadgeProps) {
  const getContainerStyle = (): StyleProp<ViewStyle> => {
    switch (variant) {
      case 'primary':
        return styles.containerPrimary;
      case 'secondary':
        return styles.containerSecondary;
      case 'success':
        return styles.containerSuccess;
      case 'warning':
        return styles.containerWarning;
      case 'danger':
        return styles.containerDanger;
      case 'neutral':
      default:
        return styles.containerNeutral;
    }
  };

  const getTextStyle = (): StyleProp<TextStyle> => {
    switch (variant) {
      case 'primary':
        return styles.textPrimary;
      case 'secondary':
        return styles.textSecondary;
      case 'success':
        return styles.textSuccess;
      case 'warning':
        return styles.textWarning;
      case 'danger':
        return styles.textDanger;
      case 'neutral':
      default:
        return styles.textNeutral;
    }
  };

  return (
    <View style={[styles.badge, getContainerStyle(), style]}>
      <Text style={[styles.text, getTextStyle(), textStyle]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: Radii.full,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    ...Typography.caption,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  containerPrimary: {
    backgroundColor: Colors.primaryLight,
  },
  textPrimary: {
    color: Colors.primaryHover,
  },
  containerSecondary: {
    backgroundColor: Colors.secondaryLight,
  },
  textSecondary: {
    color: Colors.textInverse,
  },
  containerSuccess: {
    backgroundColor: Colors.successLight,
  },
  textSuccess: {
    color: '#047857',
  },
  containerWarning: {
    backgroundColor: Colors.warningLight,
  },
  textWarning: {
    color: '#B45309',
  },
  containerDanger: {
    backgroundColor: Colors.dangerLight,
  },
  textDanger: {
    color: Colors.danger,
  },
  containerNeutral: {
    backgroundColor: Colors.surfaceSubtle,
  },
  textNeutral: {
    color: Colors.textSecondary,
  },
});
