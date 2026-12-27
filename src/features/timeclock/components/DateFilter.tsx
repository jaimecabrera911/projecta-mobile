// Filtro de fechas: periodos rápidos y, si hace falta, un rango a la medida.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { DatePickerModal, formatReadableDate } from '@/components/ui/DatePickerModal';
import { DropdownOption, FilterDropdown } from '@/features/catalog/components/hub/FilterDropdown';
import { Spacing } from '@/theme/tokens';
import { PERIODS, type Period } from '../format';

export interface DateSelection {
  period: Period;
  start: string;
  end: string;
}

export const ALL_DATES: DateSelection = { period: 'all', start: '', end: '' };

export function DateFilter({ value, onChange }: { value: DateSelection; onChange: (v: DateSelection) => void }) {
  const [picking, setPicking] = useState<'start' | 'end' | null>(null);

  const pick = (date: string) => {
    if (!picking) return;
    const next = { ...value, [picking]: date };
    // Un rango invertido se corrige moviendo el otro extremo.
    if (next.start && next.end && next.start > next.end) next[picking === 'start' ? 'end' : 'start'] = date;
    onChange(next);
    setPicking(null);
  };

  return (
    <View style={styles.wrap}>
      <FilterDropdown
        testID="timeclock-review-date"
        label="Fecha"
        valueLabel={PERIODS.find((p) => p.value === value.period)!.label}
        active={value.period !== 'all'}
      >
        {(close) => (
          <ScrollView style={styles.list}>
            {PERIODS.map((p) => (
              <DropdownOption
                key={p.value}
                testID={`timeclock-review-date-option-${p.value}`}
                label={p.label}
                selected={value.period === p.value}
                onPress={() => {
                  onChange({ ...value, period: p.value });
                  close();
                }}
              />
            ))}
          </ScrollView>
        )}
      </FilterDropdown>
      {value.period === 'custom' && (
        <View style={styles.range}>
          {(['start', 'end'] as const).map((edge) => (
            <Button
              key={edge}
              testID={`timeclock-review-date-${edge}`}
              label={value[edge] ? formatReadableDate(value[edge]) : edge === 'start' ? 'Desde' : 'Hasta'}
              variant="outline"
              size="md"
              style={styles.edge}
              onPress={() => setPicking(edge)}
            />
          ))}
        </View>
      )}
      <DatePickerModal
        visible={picking !== null}
        value={picking ? value[picking] : ''}
        title={picking === 'end' ? 'Hasta' : 'Desde'}
        onChange={pick}
        onClose={() => setPicking(null)}
        testID="timeclock-review-date-picker"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, flexBasis: 220, gap: Spacing.sm },
  list: { maxHeight: 420 },
  range: { flexDirection: 'row', gap: Spacing.sm },
  edge: { flex: 1 },
});
