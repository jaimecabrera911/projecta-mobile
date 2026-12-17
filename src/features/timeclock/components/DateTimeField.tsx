// Fecha (calendario) + hora y minutos. Valor en hora local "AAAA-MM-DD HH:mm"; vacío mientras no se elija fecha.
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { DatePickerModal } from '@/components/ui/DatePickerModal';
import { Input } from '@/components/ui/Input';
import { Colors, Spacing, Typography } from '@/theme/tokens';

interface Props {
  label: string;
  value: string;
  onChange: (v: string) => void;
  testID: string;
}

const clamp = (text: string, max: number) => {
  const n = Number(text.replace(/\D/g, '').slice(0, 2));
  return String(Math.min(Number.isNaN(n) ? 0 : n, max)).padStart(2, '0');
};

export function DateTimeField({ label, value, onChange, testID }: Props) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [date = '', time = '00:00'] = value.split(' ');
  const [hh, mm] = time.split(':');
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <Button
          testID={`${testID}-date`}
          label={date || 'Elegir fecha'}
          variant="outline"
          onPress={() => setPickerOpen(true)}
          style={{ flex: 1 }}
        />
        <Input
          testID={`${testID}-hour`}
          value={hh ?? '00'}
          onChangeText={(t) => onChange(`${date} ${clamp(t, 23)}:${mm ?? '00'}`)}
          keyboardType="number-pad"
          maxLength={2}
          containerStyle={styles.time}
        />
        <Text style={styles.colon}>:</Text>
        <Input
          testID={`${testID}-minute`}
          value={mm ?? '00'}
          onChangeText={(t) => onChange(`${date} ${hh ?? '00'}:${clamp(t, 59)}`)}
          keyboardType="number-pad"
          maxLength={2}
          containerStyle={styles.time}
        />
      </View>
      <DatePickerModal
        visible={pickerOpen}
        value={date}
        title={label}
        onChange={(d) => {
          onChange(`${d} ${hh ?? '00'}:${mm ?? '00'}`);
          setPickerOpen(false);
        }}
        onClose={() => setPickerOpen(false)}
        testID={`${testID}-picker`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.xs },
  label: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  time: { width: 64 },
  colon: { ...Typography.title, color: Colors.text },
});
