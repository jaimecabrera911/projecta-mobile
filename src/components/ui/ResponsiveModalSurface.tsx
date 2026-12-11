import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Colors, Radii, Shadows, Spacing } from '@/theme/tokens';

export function ResponsiveModalSurface({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();

  return (
    <View style={styles.overlay}>
      <View style={[styles.surface, width < 768 && styles.mobileSurface]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  mobileSurface: {
    alignSelf: 'stretch',
    borderRadius: 0,
    flex: 1,
    height: '100%',
    maxHeight: '100%',
  },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.backdrop,
  },
  surface: {
    width: '100%',
    maxWidth: 640,
    height: '100%',
    maxHeight: '90%',
    borderRadius: Radii.xl,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    ...Shadows.modal,
  },
});
