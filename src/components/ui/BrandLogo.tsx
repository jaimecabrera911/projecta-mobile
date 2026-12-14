// src/components/ui/BrandLogo.tsx
// Logo oficial de ObraFlow. Variante "dark" para fondos oscuros (texto blanco) y "light" para fondos claros.
import React from 'react';
import { Image, type ImageSource } from 'expo-image';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import logoDark from '@/assets/logo-dark.webp';
import logoLight from '@/assets/logo-light.webp';

export type BrandLogoVariant = 'dark' | 'light';

// Proporción del lienzo de ambas imágenes (1530 x 861 px).
const LOGO_ASPECT = 861 / 1530;

const LOGO_SOURCES: Record<BrandLogoVariant, ImageSource> = {
  dark: logoDark,
  light: logoLight,
};

export interface BrandLogoProps {
  variant: BrandLogoVariant;
  /** Ancho del lienzo del logo en dp. El alto se calcula con la proporción de la imagen. */
  width: number;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function BrandLogo({ variant, width, testID = 'brand-logo', style }: BrandLogoProps) {
  const height = width * LOGO_ASPECT;
  return (
    <View testID={testID} style={[{ width, height }, style]}>
      <Image
        source={LOGO_SOURCES[variant]}
        style={{ width, height }}
        contentFit="contain"
        accessibilityLabel="ObraFlow"
      />
    </View>
  );
}
