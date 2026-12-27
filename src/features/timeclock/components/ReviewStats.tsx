// Indicadores de la pestaña Aprobar.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import type { TimeEntry } from '../api';
import { fmtHours } from '../format';

type Icon = React.ComponentProps<typeof Ionicons>['name'];

function Stat({ testID, label, value, icon, color, background }: { testID: string; label: string; value: string; icon: Icon; color: string; background: string }) {
  return (
    <Card style={styles.card} testID={testID}>
      <View style={styles.texts}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
      <View style={[styles.icon, { backgroundColor: background }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
    </Card>
  );
}

export function ReviewStats({ pending }: { pending: TimeEntry[] }) {
  const hours = pending.reduce((n, e) => n + (e.hours ?? 0), 0);
  return (
    <View style={styles.row} testID="timeclock-review-stats">
      <Stat testID="timeclock-stat-pending" label="Turnos pendientes" value={String(pending.length)} icon="clipboard-outline" color={Colors.warningDark} background={Colors.primaryLight} />
      <Stat testID="timeclock-stat-hours" label="Horas por aprobar" value={fmtHours(hours)} icon="timer-outline" color={Colors.successDark} background={Colors.successLight} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  card: { flexGrow: 1, flexBasis: 200, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg },
  texts: { gap: Spacing.xs },
  label: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '600' },
  value: { ...Typography.headline, color: Colors.text },
  icon: { width: 40, height: 40, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center' },
});
