// src/components/ui/Button.tsx
import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  View,
  type TouchableOpacityProps,
  type StyleProp,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends TouchableOpacityProps {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
}

export function Button({
  label,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  iconPosition = 'left',
  disabled,
  style,
  textStyle,
  testID,
  onPress,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const getContainerStyle = (): StyleProp<ViewStyle> => {
    const list: any[] = [styles.base, styles[`size_${size}`]];
    switch (variant) {
      case 'primary':
        list.push(styles.variantPrimary);
        break;
      case 'secondary':
        list.push(styles.variantSecondary);
        break;
      case 'outline':
        list.push(styles.variantOutline);
        break;
      case 'ghost':
        list.push(styles.variantGhost);
        break;
      case 'danger':
        list.push(styles.variantDanger);
        break;
      case 'success':
        list.push(styles.variantSuccess);
        break;
    }
    if (isDisabled) {
      list.push(styles.disabled);
    }
    return list;
  };

  const getTextStyle = (): StyleProp<TextStyle> => {
    const list: any[] = [styles.textBase, styles[`text_${size}`]];
    switch (variant) {
      case 'primary':
      case 'secondary':
      case 'danger':
      case 'success':
        list.push(styles.textWhite);
        break;
      case 'outline':
        list.push(styles.textSecondaryColor);
        break;
      case 'ghost':
        list.push(styles.textPrimaryColor);
        break;
    }
    if (isDisabled) {
      list.push(styles.textDisabled);
    }
    return list;
  };

  return (
    <TouchableOpacity
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      activeOpacity={0.8}
      disabled={isDisabled}
      style={[getContainerStyle(), style]}
      onPress={isDisabled ? undefined : onPress}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'outline' || variant === 'ghost' ? Colors.primary : Colors.textInverse}
        />
      ) : (
        <View style={styles.contentRow}>
          {icon && iconPosition === 'left' && <View style={styles.iconLeft}>{icon}</View>}
          <Text style={[getTextStyle(), textStyle]}>{label}</Text>
          {icon && iconPosition === 'right' && <View style={styles.iconRight}>{icon}</View>}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  size_sm: {
    minHeight: 40,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  size_md: {
    minHeight: 48, // 48dp touch target mínimo para ergonomía en obra (Operate Mode)
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  size_lg: {
    minHeight: 54,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconLeft: {
    marginRight: Spacing.sm,
  },
  iconRight: {
    marginLeft: Spacing.sm,
  },
  variantPrimary: {
    backgroundColor: Colors.primary,
  },
  variantSecondary: {
    backgroundColor: Colors.secondary,
  },
  variantOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.borderMedium,
  },
  variantGhost: {
    backgroundColor: 'transparent',
  },
  variantDanger: {
    backgroundColor: Colors.danger,
  },
  variantSuccess: {
    backgroundColor: Colors.success,
  },
  disabled: {
    opacity: 0.5,
  },
  textBase: {
    ...Typography.bodyBold,
    textAlign: 'center',
  },
  text_sm: {
    fontSize: 13,
  },
  text_md: {
    fontSize: 14,
  },
  text_lg: {
    fontSize: 16,
    fontWeight: '700',
  },
  textWhite: {
    color: Colors.textInverse,
  },
  textPrimaryColor: {
    color: Colors.primary,
  },
  textSecondaryColor: {
    color: Colors.secondary,
  },
  textDisabled: {
    color: Colors.textMuted,
  },
});
