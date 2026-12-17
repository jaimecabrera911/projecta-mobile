// "Mis horas": turnos agrupados por día, con total diario y total de la semana.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import type { TimeEntry } from '../api';
import { dayLabel, fmtHours, groupByDay } from '../format';
import { EntryRow } from './EntryRow';

export function MyHours({ entries }: { entries: TimeEntry[] }) {
  const groups = groupByDay(entries);
  const week = groups.reduce((n, g) => n + g.hours, 0);
  return (
    <Card testID="timeclock-mine" style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.heading}>Mis horas</Text>
        <Text style={styles.week} testID="timeclock-week-total">Semana: {fmtHours(week)}</Text>
      </View>
      {groups.length === 0 ? (
        <Text style={styles.empty}>Aún no tienes turnos esta semana.</Text>
      ) : (
        groups.map((g) => (
          <View key={g.key} testID={`timeclock-day-${g.key}`}>
            <View style={styles.dayHead}>
              <Text style={styles.day}>{dayLabel(g.key)}</Text>
              <Text style={styles.dayTotal}>{fmtHours(g.hours)}</Text>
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
  card: { gap: Spacing.xs },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { ...Typography.title, color: Colors.text },
  week: { ...Typography.title, color: Colors.successDark },
  empty: { ...Typography.caption, color: Colors.textMuted },
  dayHead: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.md },
  day: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '700', textTransform: 'capitalize' },
  dayTotal: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '700' },
});
