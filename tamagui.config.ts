import { defaultConfig } from '@tamagui/config/v5';
import { animations } from '@tamagui/config/v5-css';
import { createTamagui, createTokens } from 'tamagui';
import { Colors, Spacing, Radii } from './src/theme/tokens';

const tokens = createTokens({
  ...defaultConfig.tokens,
  color: {
    primary: Colors.primary,
    primaryHover: Colors.primaryHover,
    primaryLight: Colors.primaryLight,
    primarySubtle: Colors.primarySubtle,
    secondary: Colors.secondary,
    secondaryLight: Colors.secondaryLight,
    success: Colors.success,
    successLight: Colors.successLight,
    successDark: Colors.successDark,
    info: Colors.info,
    infoHover: Colors.infoHover,
    infoLight: Colors.infoLight,
    warning: Colors.warning,
    warningLight: Colors.warningLight,
    warningDark: Colors.warningDark,
    danger: Colors.danger,
    dangerLight: Colors.dangerLight,
    dangerDark: Colors.dangerDark,
    background: Colors.background,
    surface: Colors.surface,
    surfaceSubtle: Colors.surfaceSubtle,
    border: Colors.border,
    borderMedium: Colors.borderMedium,
    text: Colors.text,
    textSecondary: Colors.textSecondary,
    textMuted: Colors.textMuted,
    textInverse: Colors.textInverse,
  },
  space: {
    ...defaultConfig.tokens.space,
    xs: Spacing.xs,
    sm: Spacing.sm,
    md: Spacing.md,
    lg: Spacing.lg,
    xl: Spacing.xl,
    xxl: Spacing.xxl,
  },
  radius: {
    ...defaultConfig.tokens.radius,
    xs: Radii.xs,
    sm: Radii.sm,
    md: Radii.md,
    lg: Radii.lg,
    xl: Radii.xl,
    xxl: Radii.xxl,
    full: Radii.full,
  },
});

const lightTheme = {
  ...defaultConfig.themes.light,
  background: Colors.background,
  color: Colors.text,
  borderColor: Colors.border,
  primary: Colors.primary,
  primaryHover: Colors.primaryHover,
  primaryLight: Colors.primaryLight,
  secondary: Colors.secondary,
  secondaryLight: Colors.secondaryLight,
  success: Colors.success,
  successLight: Colors.successLight,
  info: Colors.info,
  warning: Colors.warning,
  danger: Colors.danger,
  surface: Colors.surface,
};

const darkTheme = {
  ...defaultConfig.themes.dark,
  background: Colors.secondary,
  color: Colors.background,
  borderColor: Colors.secondaryLight,
  primary: Colors.primary,
  primaryHover: Colors.primaryHover,
  primaryLight: '#431407',
  secondary: Colors.secondaryLight,
  secondaryLight: '#334155',
  success: Colors.success,
  successLight: '#064E3B',
  info: Colors.info,
  warning: Colors.warning,
  danger: Colors.danger,
  surface: Colors.secondaryLight,
};

export const tamaguiConfig = createTamagui({
  ...defaultConfig,
  tokens,
  themes: {
    ...defaultConfig.themes,
    light: lightTheme,
    dark: darkTheme,
  },
  animations,
});

export type Conf = typeof tamaguiConfig;

declare module 'tamagui' {
  interface TamaguiCustomConfig extends Conf {}
}

export default tamaguiConfig;
