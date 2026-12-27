// Aprobación de horas por obra: indicadores, filtros, aprobación por día y corrección de turnos.
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DropdownOption, FilterDropdown } from '@/features/catalog/components/hub/FilterDropdown';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import type { EntryStatus, TimeEntry } from '../api';
import { dayTitle, fmtHours, groupByDay } from '../format';
import { AdjustModal, type AdjustValues } from './AdjustModal';
import { Chip } from './Chip';
import { ALL_DATES, DateFilter, type DateSelection } from './DateFilter';
import { EntryRow } from './EntryRow';
import { ReviewStats } from './ReviewStats';

interface Props {
  projectName: string;
  entries: TimeEntry[];
  pending: TimeEntry[];
  dates: DateSelection;
  onDatesChange: (v: DateSelection) => void;
  onApproveMany: (ids: string[]) => void;
  onAdjust: (id: string, v: AdjustValues) => Promise<boolean>;
  onExportCsv: () => void;
}

const ALL = 'all';
/** Tope que aplica el servidor a cada consulta. */
const LIST_LIMIT = 500;
const STATUSES: { value: EntryStatus | typeof ALL; label: string }[] = [
  { value: ALL, label: 'Todos los estados' },
  { value: 'pending', label: 'Pendientes' },
  { value: 'approved', label: 'Aprobados' },
  { value: 'open', label: 'En curso' },
];

export function ReviewSection({ projectName, entries, pending, dates, onDatesChange, onApproveMany, onAdjust, onExportCsv }: Props) {
  const [editing, setEditing] = useState<TimeEntry | null>(null);
  const [search, setSearch] = useState('');
  const [openDays, setOpenDays] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<EntryStatus | typeof ALL>(ALL);

  const query = search.trim().toLowerCase();
  const visible = entries.filter(
    (e) => (!query || e.userName.toLowerCase().includes(query)) && (status === ALL || e.status === status),
  );
  const visibleHours = visible.reduce((n, e) => n + (e.hours ?? 0), 0);

  const reset = () => {
    setSearch('');
    setStatus(ALL);
    setOpenDays({});
    onDatesChange(ALL_DATES);
  };

  return (
    <View style={styles.wrap}>
      <ReviewStats pending={pending} />
      <Card testID="timeclock-review" style={styles.card}>
        <View style={styles.head}>
          <View style={styles.headTexts}>
            <Text style={styles.heading}>Pendientes por aprobar</Text>
            <Text style={styles.subtitle}>{projectName || 'Selecciona una obra'}</Text>
          </View>
          <Text style={styles.count}>
            Mostrando {visible.length} de {entries.length} turnos · {fmtHours(visibleHours)}
          </Text>
          <Button testID="timeclock-export-csv-btn" label="Exportar CSV" variant="ghost" size="md" onPress={onExportCsv} />
        </View>

        <View style={styles.filters}>
          <View style={styles.search}>
            <Ionicons name="search" size={18} color={Colors.textSecondary} />
            <TextInput
              testID="timeclock-review-search"
              value={search}
              onChangeText={setSearch}
              placeholder="Buscar por nombre del trabajador..."
              placeholderTextColor={Colors.textMuted}
              accessibilityLabel="Buscar por nombre del trabajador"
              style={styles.input}
            />
          </View>
          <DateFilter value={dates} onChange={onDatesChange} />
          <FilterDropdown testID="timeclock-review-status" label="Estado" valueLabel={STATUSES.find((s) => s.value === status)!.label} active={status !== ALL} style={styles.filter}>
            {(close) => (
              <View>
                {STATUSES.map((s) => (
                  <DropdownOption key={s.value} testID={`timeclock-review-status-option-${s.value}`} label={s.label} selected={status === s.value} onPress={() => { setStatus(s.value); close(); }} />
                ))}
              </View>
            )}
          </FilterDropdown>
          <TouchableOpacity style={styles.reset} onPress={reset} accessibilityRole="button" accessibilityLabel="Limpiar filtros" testID="timeclock-review-reset">
            <Ionicons name="refresh" size={18} color={Colors.text} />
          </TouchableOpacity>
        </View>

        {entries.length >= LIST_LIMIT && (
          <Text style={styles.empty} testID="timeclock-review-limit">
            Se muestran los {LIST_LIMIT} turnos más recientes. Elige un periodo más corto para ver los demás.
          </Text>
        )}

        {visible.length === 0 ? (
          <Text style={styles.empty} testID="timeclock-review-empty">
            {entries.length === 0 ? 'No hay turnos en este periodo.' : 'No hay resultados para tu búsqueda.'}
          </Text>
        ) : (
          groupByDay(visible).map((g, index) => {
            const expanded = openDays[g.key] ?? index === 0;
            const toApprove = g.items.filter((e) => e.status === 'pending').map((e) => e.id);
            return (
              <View key={g.key} testID={`timeclock-review-day-${g.key}`}>
                <View style={styles.dayHead}>
                  <TouchableOpacity
                    style={styles.dayTitle}
                    onPress={() => setOpenDays((o) => ({ ...o, [g.key]: !expanded }))}
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                    testID={`timeclock-review-day-toggle-${g.key}`}
                  >
                    <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={18} color={Colors.textSecondary} />
                    <Text style={styles.day}>{dayTitle(g.key)}</Text>
                    <Chip label={`${g.items.length === 1 ? '1 turno' : `${g.items.length} turnos`} · ${fmtHours(g.hours)}`} />
                  </TouchableOpacity>
                  {toApprove.length > 1 && (
                    <Button testID={`timeclock-approve-day-${g.key}`} label={`Aprobar los ${toApprove.length} del día`} variant="success" size="md" icon={<Ionicons name="checkmark-done" size={16} color={Colors.textInverse} />} onPress={() => onApproveMany(toApprove)} />
                  )}
                </View>
                {expanded && g.items.map((e) => (
                  <EntryRow key={e.id} entry={e} review onApprove={(id) => onApproveMany([id])} onEdit={setEditing} />
                ))}
              </View>
            );
          })
        )}

        <AdjustModal
          entry={editing}
          onClose={() => setEditing(null)}
          onSave={async (id, v) => {
            if (await onAdjust(id, v)) setEditing(null);
          }}
        />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.lg },
  card: { padding: 0, overflow: 'hidden' },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm, padding: Spacing.lg },
  headTexts: { flexGrow: 1, flexShrink: 1, flexBasis: 220, gap: Spacing.xs },
  heading: { ...Typography.headline, color: Colors.text },
  subtitle: { ...Typography.caption, color: Colors.textSecondary },
  count: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '700' },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  search: {
    flexGrow: 2,
    flexBasis: 240,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    borderRadius: Radii.md,
  },
  input: { ...Typography.body, flex: 1, minWidth: 0, color: Colors.text },
  filter: { flexGrow: 1, flexBasis: 200 },
  reset: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.borderMedium, borderRadius: Radii.md },
  empty: { ...Typography.caption, color: Colors.textMuted, padding: Spacing.lg },
  dayHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  dayTitle: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  day: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '700' },
});
