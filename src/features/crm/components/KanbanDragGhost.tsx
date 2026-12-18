// src/features/crm/components/KanbanDragGhost.tsx
// Tarjeta "fantasma" que sigue al dedo durante el arrastre táctil del Kanban CRM.
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { formatMoney } from '@/lib/budget-math';
import type { Lead } from '@/stores/lead-store';
import { Colors, Radii, Shadows, Spacing } from '@/theme/tokens';

const GHOST_WIDTH = 240;

export interface KanbanDragGhostProps {
  lead: Lead | null;
  x: SharedValue<number>;
  y: SharedValue<number>;
  opacity: SharedValue<number>;
}

export function KanbanDragGhost({ lead, x, y, opacity }: KanbanDragGhostProps) {
  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateX: x.value - GHOST_WIDTH / 2 },
      { translateY: y.value - 36 },
      { rotate: '2deg' },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.ghost, style]}
      testID="crm-kanban-drag-ghost"
    >
      {lead ? (
        <>
          <Text style={styles.name} numberOfLines={1}>
            {lead.name}
          </Text>
          <Text style={styles.budget} numberOfLines={1}>
            {lead.estimated_budget ? formatMoney(lead.estimated_budget) : 'Por cotizar'}
          </Text>
        </>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ghost: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: GHOST_WIDTH,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.surface,
    ...Shadows.modal,
  },
  name: { fontSize: 15, fontWeight: '700', color: Colors.text },
  budget: { fontSize: 13, fontWeight: '700', color: Colors.primary, marginTop: 2 },
});
