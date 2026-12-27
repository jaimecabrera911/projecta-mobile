// Selector de hora en formato de 12 horas (a. m. / p. m.). El valor es "HH:mm" en 24 horas.
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

const pad = (n: number) => String(n).padStart(2, '0');
const wrap = (n: number, size: number) => ((n % size) + size) % size;

/** "13:05" -> "1:05 p. m.". */
export function formatTime12(value: string): string {
  const [h, m] = value.split(':').map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onStep: (delta: number) => void;
  onType: (n: number) => void;
  testID: string;
}

function Stepper({ label, value, min, max, onStep, onType, testID }: StepperProps) {
  // Mientras se escribe se conserva el texto tal cual; el cero a la izquierda se pone al salir.
  const [draft, setDraft] = useState<string | null>(null);
  const type = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(-2);
    setDraft(digits);
    const n = Number(digits);
    if (digits && n >= min && n <= max) onType(n);
  };
  return (
    <View style={styles.stepper}>
      <TouchableOpacity style={styles.step} onPress={() => onStep(1)} accessibilityRole="button" accessibilityLabel={`Subir ${label}`} testID={`${testID}-up`}>
        <Ionicons name="chevron-up" size={20} color={Colors.secondary} />
      </TouchableOpacity>
      <TextInput
        testID={testID}
        accessibilityLabel={label}
        value={draft ?? pad(value)}
        onChangeText={type}
        onBlur={() => setDraft(null)}
        keyboardType="number-pad"
        selectTextOnFocus
        style={styles.input}
      />
      <TouchableOpacity style={styles.step} onPress={() => onStep(-1)} accessibilityRole="button" accessibilityLabel={`Bajar ${label}`} testID={`${testID}-down`}>
        <Ionicons name="chevron-down" size={20} color={Colors.secondary} />
      </TouchableOpacity>
    </View>
  );
}

export function TimeSelector({ value, onChange, testID }: { value: string; onChange: (v: string) => void; testID: string }) {
  const [h, m] = value.split(':').map(Number);
  const pm = h >= 12;
  const emit = (hour: number, minute: number) => onChange(`${pad(wrap(hour, 24))}:${pad(wrap(minute, 60))}`);
  // Subir o bajar la hora no cambia de a. m. a p. m.
  const halfStart = pm ? 12 : 0;

  return (
    <View style={styles.row} testID={testID}>
      <Ionicons name="time-outline" size={20} color={Colors.textSecondary} />
      <Stepper label="hora" value={h % 12 || 12} min={1} max={12} testID={`${testID}-hour`} onStep={(d) => emit(halfStart + wrap(h + d, 12), m)} onType={(n) => emit(halfStart + (n % 12), m)} />
      <Text style={styles.colon}>:</Text>
      <Stepper label="minutos" value={m} min={0} max={59} testID={`${testID}-minute`} onStep={(d) => emit(h, m + d)} onType={(n) => emit(h, n)} />
      <View style={styles.meridiem}>
        {([false, true] as const).map((isPm) => (
          <TouchableOpacity
            key={String(isPm)}
            style={[styles.period, pm === isPm && styles.periodActive]}
            onPress={() => emit((h % 12) + (isPm ? 12 : 0), m)}
            accessibilityRole="button"
            accessibilityState={{ selected: pm === isPm }}
            testID={`${testID}-${isPm ? 'pm' : 'am'}`}
          >
            <Text style={[styles.periodText, pm === isPm && styles.periodTextActive]}>{isPm ? 'p. m.' : 'a. m.'}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm },
  stepper: { alignItems: 'center' },
  step: { width: 64, height: 48, alignItems: 'center', justifyContent: 'center' },
  input: {
    ...Typography.headline,
    width: 64,
    height: 48,
    textAlign: 'center',
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    borderRadius: Radii.md,
  },
  colon: { ...Typography.headline, color: Colors.text },
  meridiem: { gap: Spacing.xs, marginLeft: Spacing.sm },
  period: { width: 64, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.border },
  periodActive: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  periodText: { ...Typography.body, color: Colors.textSecondary, fontWeight: '700' },
  periodTextActive: { color: Colors.warningDark },
});
