// src/features/budgets/components/SignatureImage.tsx
// Muestra una firma guardada: SVG manuscrito o imagen adjunta (PNG/JPEG) como data URI.
import React from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { Colors, Radii } from '@/theme/tokens';
import { dataUriToSvg, isSvgDataUri } from '../utils-signature';

export interface SignatureImageProps {
  uri: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SignatureImage({ uri, height = 110, style, testID = 'signature-image' }: SignatureImageProps) {
  const svg = isSvgDataUri(uri) ? dataUriToSvg(uri) : null;
  return (
    <View style={[styles.box, { height }, style]} testID={testID}>
      {svg ? (
        <SvgXml xml={svg} width="100%" height="100%" />
      ) : isSvgDataUri(uri) ? null : (
        <Image source={{ uri }} style={styles.img} resizeMode="contain" accessibilityLabel="Firma del cliente" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  img: { width: '100%', height: '100%' },
});
