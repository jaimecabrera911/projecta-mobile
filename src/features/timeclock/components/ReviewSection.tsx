// Aprobación de horas por obra: filtro por persona, aprobación por día y corrección de turnos.
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SelectChip } from '@/components/ui/SelectChip';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import type { TimeEntry } from '../api';
import { dayLabel, groupByDay } from '../format';
import { AdjustModal, type AdjustValues } from './AdjustModal';
import { EntryRow } from './EntryRow';

interface Props {
  projectName: string;
  pending: TimeEntry[];
  onApproveMany: (ids: string[]) => void;
  onAdjust: (id: string, v: AdjustValues) => Promise<boolean>;
  onExportCsv: () => void;
}

const ALL = 'all';

export function ReviewSection({ projectName, pending, onApproveMany, onAdjust, onExportCsv }: Props) {
  const [editing, setEditing] = useState<TimeEntry | null>(null);
  const [person, setPerson] = useState(ALL);
  // Si la persona elegida ya no tiene turnos pendientes, se muestra a todos.
  const people = [...new Map(pending.map((e) => [e.userId, e.userName])).entries()];
  const selected = people.some(([id]) => id === person) ? person : ALL;
  const visible = selected === ALL ? pending : pending.filter((e) => e.userId === selected);

  return (
    <Card testID="timeclock-review" style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.heading}>Pendientes · {projectName || 'Selecciona una obra'}</Text>
        <Button testID="timeclock-export-csv-btn" label="Exportar CSV" variant="outline" size="md" onPress={onExportCsv} />
      </View>

      {people.length > 1 && (
        <SelectChip
          testID="timeclock-person-chip"
          options={[{ value: ALL, label: 'Todos' }, ...people.map(([value, label]) => ({ value, label }))]}
          selectedValue={selected}
          onSelect={setPerson}
        />
      )}

      {visible.length === 0 ? (
        <Text style={styles.empty} testID="timeclock-review-empty">No hay horas pendientes de aprobación</Text>
      ) : (
        groupByDay(visible).map((g) => (
          <View key={g.key} testID={`timeclock-review-day-${g.key}`}>
            <View style={styles.dayHead}>
              <Text style={styles.day}>{dayLabel(g.key)}</Text>
              {g.items.length > 1 && (
                <Button
                  testID={`timeclock-approve-day-${g.key}`}
                  label={`Aprobar los ${g.items.length} del día`}
                  variant="success"
                  size="md"
                  onPress={() => onApproveMany(g.items.map((e) => e.id))}
                />
              )}
            </View>
            {g.items.map((e) => (
              <EntryRow key={e.id} entry={e} showPerson showEvidence onApprove={(id) => onApproveMany([id])} onEdit={setEditing} />
            ))}
          </View>
        ))
      )}

      <AdjustModal
        entry={editing}
        onClose={() => setEditing(null)}
        onSave={async (id, v) => {
          if (await onAdjust(id, v)) setEditing(null);
        }}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  heading: { ...Typography.title, color: Colors.text, flex: 1 },
  empty: { ...Typography.caption, color: Colors.textMuted },
  dayHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm, marginTop: Spacing.sm },
  day: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '700', textTransform: 'capitalize' },
});
