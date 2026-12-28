// Garantía de la entrega: opciones habituales u otro número de meses.
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatReadableDate } from '@/components/ui/DatePickerModal';
import { Input } from '@/components/ui/Input';
import { SelectChip } from '@/components/ui/SelectChip';
import { toLocalDate } from '@/lib/date';
import { Colors, Spacing, Typography } from '@/theme/tokens';

const PRESETS = [0, 6, 12, 24];
const OPTIONS = [
  { value: '0', label: 'Sin garantía' },
  { value: '6', label: '6 meses' },
  { value: '12', label: '12 meses' },
  { value: '24', label: '24 meses' },
  { value: 'other', label: 'Otro' },
];

function expiry(from: string, months: number): string {
  if (months === 0) return 'La obra se entrega sin garantía.';
  const [y, m, d] = from.split('-').map(Number);
  return `Vence el ${formatReadableDate(toLocalDate(new Date(y, m - 1 + months, d)))}.`;
}

export function WarrantyField({ months, from, onChange }: { months: number; from: string; onChange: (months: number) => void }) {
  const [other, setOther] = useState(() => !PRESETS.includes(months));
  return (
    <View style={styles.wrap} testID="act-warranty">
      <Text style={styles.label}>Garantía *</Text>
      <SelectChip
        testID="act-warranty-option"
        options={OPTIONS}
        selectedValue={other ? 'other' : String(months)}
        scrollable={false}
        onSelect={(value) => {
          setOther(value === 'other');
          if (value !== 'other') onChange(Number(value));
        }}
      />
      {other && (
        <Input
          testID="act-warranty-months"
          label="Meses de garantía (0 a 120)"
          keyboardType="numeric"
          maxLength={3}
          value={String(months)}
          onChangeText={(text) => onChange(Math.min(120, Number(text.replace(/\D/g, '')) || 0))}
        />
      )}
      <Text style={styles.help}>{expiry(from, months)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.xs },
  label: { ...Typography.bodyBold, color: Colors.text },
  help: { ...Typography.caption, color: Colors.textSecondary },
});
