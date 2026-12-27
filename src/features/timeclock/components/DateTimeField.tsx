// Fecha y hora en un solo calendario. Valor en hora local "AAAA-MM-DD HH:mm"; vacío mientras no se elija.
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { DatePickerModal, formatReadableDate } from '@/components/ui/DatePickerModal';
import { formatTime12 } from '@/components/ui/TimeSelector';
import { Colors, Spacing, Typography } from '@/theme/tokens';

interface Props {
  label: string;
  value: string;
  onChange: (v: string) => void;
  testID: string;
}

export function DateTimeField({ label, value, onChange, testID }: Props) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [date = '', time = '08:00'] = value ? value.split(' ') : [];
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Button
        testID={`${testID}-date`}
        label={date ? `${formatReadableDate(date)} · ${formatTime12(time)}` : 'Elegir fecha y hora'}
        variant="outline"
        icon={<Ionicons name="calendar-outline" size={18} color={Colors.secondary} />}
        onPress={() => setPickerOpen(true)}
      />
      <DatePickerModal
        visible={pickerOpen}
        value={date}
        time={time}
        title={label}
        onChange={(d, t) => {
          onChange(`${d} ${t ?? time}`);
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
});
