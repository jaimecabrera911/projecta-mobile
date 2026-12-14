// src/features/designs/components/GlbViewer.tsx
// Respaldo nativo para visor 3D .glb.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Typography } from '@/theme/tokens';

export interface GlbViewerProps {
  uri: string;
  requiresAuth?: boolean;
  interactive?: boolean;
  showControls?: boolean;
  testID?: string;
}

export function GlbViewer({ testID = 'glb-viewer' }: GlbViewerProps) {
  return (
    <View style={styles.root} testID={testID}>
      <Ionicons name="cube-outline" size={32} color={Colors.primary} />
      <Text style={styles.text}>Render 3D (.glb)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  text: {
    ...Typography.caption,
    color: '#E2E8F0',
    fontWeight: '700',
  },
});
