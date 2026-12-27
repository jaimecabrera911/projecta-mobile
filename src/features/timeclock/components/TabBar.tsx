// Pestañas internas de Reloj de horas (Mi reloj / Aprobar / Costos), objetivos táctiles de 48 dp.
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

export interface TabOption<T extends string> {
  value: T;
  label: string;
  badge?: number;
}

export function TabBar<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: TabOption<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.bar} testID="timeclock-tabs">
      {tabs.map((t) => {
        const selected = t.value === value;
        return (
          <TouchableOpacity
            key={t.value}
            testID={`timeclock-tab-${t.value}`}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(t.value)}
            style={[styles.tab, selected && styles.tabSelected]}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>{t.label}</Text>
            {t.badge ? <Text style={styles.badge}>{t.badge}</Text> : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: Colors.surfaceSubtle, borderRadius: Radii.lg, padding: Spacing.xs, gap: Spacing.xs },
  tab: { flex: 1, minHeight: 48, flexDirection: 'row', gap: Spacing.sm, alignItems: 'center', justifyContent: 'center', borderRadius: Radii.md },
  tabSelected: { backgroundColor: Colors.surface },
  label: { ...Typography.body, color: Colors.textSecondary, fontWeight: '600' },
  labelSelected: { color: Colors.text },
  badge: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.warningDark,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
});
