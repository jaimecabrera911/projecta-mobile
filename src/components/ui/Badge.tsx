// src/components/ui/Badge.tsx
import React from 'react';
import { View, Text, StyleSheet, type StyleProp, type ViewStyle, type TextStyle } from 'react-native';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';

export type BadgeVariant = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'neutral';
export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
}

export function Badge({
  label,
  variant = 'neutral',
  size = 'md',
  icon,
  style,
  textStyle,
  testID,
}: BadgeProps) {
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

  const getSizeStyle = (): StyleProp<ViewStyle> => {
    switch (size) {
      case 'sm':
        return styles.sizeSm;
      case 'lg':
        return styles.sizeLg;
      case 'md':
      default:
        return styles.sizeMd;
    }
  };

  const getSizeTextStyle = (): StyleProp<TextStyle> => {
    switch (size) {
      case 'sm':
        return styles.textSizeSm;
      case 'lg':
        return styles.textSizeLg;
      case 'md':
      default:
        return styles.textSizeMd;
    }
  };

  return (
    <View testID={testID} style={[styles.badge, getSizeStyle(), getContainerStyle(), style]}>
      {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
      <Text style={[styles.text, getSizeTextStyle(), getTextStyle(), textStyle]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    borderRadius: Radii.full,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sizeSm: {
    paddingHorizontal: Spacing.xs + 3,
    paddingVertical: 2,
  },
  sizeMd: {
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 3,
  },
  sizeLg: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  iconWrap: {
    marginRight: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    ...Typography.caption,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  textSizeSm: {
    fontSize: 10,
    lineHeight: 13,
  },
  textSizeMd: {
    fontSize: 11,
    lineHeight: 14,
  },
  textSizeLg: {
    fontSize: 12,
    lineHeight: 16,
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
    color: Colors.dangerDark,
  },
  containerNeutral: {
    backgroundColor: Colors.surfaceSubtle,
  },
  textNeutral: {
    color: Colors.textSecondary,
  },
});
