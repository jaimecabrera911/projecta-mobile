// Campo de fecha: muestra el valor y abre el calendario compartido.
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { DatePickerModal, formatReadableDate } from './DatePickerModal';

interface Props {
  label: string;
  /** YYYY-MM-DD o vacío. */
  value: string;
  onChange: (value: string) => void;
  minDate?: string;
  testID: string;
}

export function DateField({ label, value, onChange, minDate, testID }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity
        style={styles.field}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={label}
        testID={testID}
      >
        <Text style={[styles.text, !value && styles.placeholder]}>{value ? formatReadableDate(value) : 'Elegir fecha'}</Text>
        <Ionicons name="calendar-outline" size={20} color={Colors.textSecondary} />
      </TouchableOpacity>
      {open && (
        <DatePickerModal
          visible
          value={value}
          minDate={minDate}
          title={label.replace(/\s*\*$/, '')}
          testID={`${testID}-calendar`}
          onChange={(next) => {
            onChange(next);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { ...Typography.bodyBold, color: Colors.text },
  field: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.xs,
    backgroundColor: Colors.surface,
  },
  text: { ...Typography.body, color: Colors.text },
  placeholder: { color: Colors.textMuted },
});
