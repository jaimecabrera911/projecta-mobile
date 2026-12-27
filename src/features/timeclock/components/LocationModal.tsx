// Ubicaciones de un turno sobre el mapa, sin salir de la app.
import React, { useMemo, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PointsMap } from '@/components/map/PointsMap';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import type { TimeEntry } from '../api';
import { fmtRange } from '../format';
import { entryPoints } from './entry-points';

export type MarkKind = 'in' | 'out';

export function LocationModal({ entry, initial, onClose }: { entry: TimeEntry; initial: MarkKind; onClose: () => void }) {
  const points = useMemo(() => entryPoints(entry), [entry]);
  const [focusId, setFocusId] = useState<string>(points.some((p) => p.id === initial) ? initial : (points[0]?.id ?? initial));

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} testID="timeclock-location-modal">
          <View style={styles.head}>
            <View style={styles.headTexts}>
              <Text style={styles.title}>{entry.userName}</Text>
              <Text style={styles.sub}>{fmtRange(entry.clockInAt, entry.clockOutAt)}</Text>
            </View>
            <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar mapa" testID="timeclock-location-close">
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <PointsMap points={points} focusId={focusId} testID="timeclock-location-map" />
          <View style={styles.tabs}>
            {points.map((p) => (
              <TouchableOpacity
                key={p.id}
                style={[styles.tab, focusId === p.id && styles.tabActive]}
                onPress={() => setFocusId(p.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: focusId === p.id }}
                testID={`timeclock-location-focus-${p.id}`}
              >
                <View style={[styles.dot, { backgroundColor: p.color }]} />
                <View>
                  <Text style={styles.tabLabel}>{p.label}</Text>
                  <Text style={styles.sub}>
                    {p.lat.toFixed(5)}, {p.lng.toFixed(5)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.backdrop, justifyContent: 'center', alignItems: 'center', padding: Spacing.md },
  sheet: { width: '100%', maxWidth: 720, height: '80%', backgroundColor: Colors.surface, borderRadius: Radii.lg, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md },
  headTexts: { flex: 1 },
  title: { ...Typography.title, color: Colors.text },
  sub: { ...Typography.caption, color: Colors.textSecondary },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', gap: Spacing.sm, padding: Spacing.md },
  tab: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
  },
  tabActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  tabLabel: { ...Typography.bodyBold, color: Colors.text },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
