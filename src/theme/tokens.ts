// src/theme/tokens.ts
// Tokens de diseño alineados con DESIGN.md y principios de ergonomía en obra (Operate Mode).

export const Colors = {
  // Primario / Acento de seguridad de obra
  primary: '#F97316',
  primaryHover: '#EA580C',
  primaryLight: '#FFF7ED',
  primarySubtle: '#FFEDD5',

  // Secundario / Estructura y autoridad técnica
  secondary: '#0F172A',
  secondaryLight: '#1E293B',

  // Informativo / Campo operativo (Azul Residente)
  info: '#2563EB',
  infoHover: '#1D4ED8',
  infoLight: '#EFF6FF',

  // Semáforo de estados de obra
  success: '#10B981',
  successLight: '#ECFDF5',
  successDark: '#047857',
  successDeep: '#065F46',
  successMuted: '#059669',
  successBright: '#34D399',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  warningDark: '#B45309',
  warningMuted: '#D97706',
  danger: '#EF4444',
  dangerLight: '#FEE2E2',
  dangerDark: '#DC2626',
  accentPurple: '#7C3AED',
  infoSky: '#0284C7',

  // Superficies y neutros (alto contraste solar)
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceSubtle: '#F1F5F9',
  border: '#E2E8F0',
  borderMedium: '#CBD5E1',

  // Tipografía
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  textLight: '#94A3B8',
  textInverse: '#FFFFFF',

  // Overlay / Backdrop
  backdrop: 'rgba(15, 23, 42, 0.65)',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Radii = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 10,
  xl: 14,
  xxl: 20,
  full: 9999,
} as const;

export const Typography = {
  display: {
    fontSize: 26,
    fontWeight: '800' as const,
    lineHeight: 32,
    letterSpacing: -0.5,
  },
  headline: {
    fontSize: 20,
    fontWeight: '700' as const,
    lineHeight: 26,
    letterSpacing: -0.4,
  },
  title: {
    fontSize: 16,
    fontWeight: '700' as const,
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
  },
  bodyBold: {
    fontSize: 14,
    fontWeight: '600' as const,
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500' as const,
    lineHeight: 16,
  },
  mono: {
    fontSize: 13,
    fontWeight: '600' as const,
    lineHeight: 18,
  },
} as const;

export const Shadows = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  modal: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 18,
    elevation: 8,
  },
  fab: {
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
} as const;
