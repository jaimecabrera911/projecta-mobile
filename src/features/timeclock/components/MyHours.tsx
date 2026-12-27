// "Mis horas": turnos agrupados por día, con total diario y total de la semana.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import type { TimeEntry } from '../api';
import { dayTitle, fmtHours, groupByDay } from '../format';
import { Chip } from './Chip';
import { EntryRow } from './EntryRow';

export function MyHours({ entries }: { entries: TimeEntry[] }) {
  const groups = groupByDay(entries);
  const week = groups.reduce((n, g) => n + g.hours, 0);
  return (
    <Card testID="timeclock-mine" style={styles.card}>
      <View style={styles.head}>
        <View style={styles.headTitle}>
          <Text style={styles.heading}>Mis horas</Text>
          <Chip label={entries.length === 1 ? '1 registro' : `${entries.length} registros`} />
        </View>
        <Chip label={`Semana: ${fmtHours(week)}`} tone="success" testID="timeclock-week-total" />
      </View>
      {groups.length === 0 ? (
        <Text style={styles.empty}>Aún no tienes turnos esta semana.</Text>
      ) : (
        groups.map((g) => (
          <View key={g.key} testID={`timeclock-day-${g.key}`}>
            <View style={styles.dayHead}>
              <Text style={styles.day}>{dayTitle(g.key)}</Text>
              <Text style={styles.day}>Total: {fmtHours(g.hours)}</Text>
            </View>
            {g.items.map((e) => (
              <EntryRow key={e.id} entry={e} />
            ))}
          </View>
        ))
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, overflow: 'hidden' },
  head: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.sm, padding: Spacing.lg },
  headTitle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  heading: { ...Typography.headline, color: Colors.text },
  empty: { ...Typography.caption, color: Colors.textMuted, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  dayHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  day: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '700' },
});
