// Corrección de un turno pendiente: fecha/hora de entrada y salida, descanso y nota (queda auditado en el servidor).
import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ResponsiveModalSurface } from '@/components/ui/ResponsiveModalSurface';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import type { TimeEntry } from '../api';
import { parseLocalInput, toLocalInput } from '../format';
import { DateTimeField } from './DateTimeField';

export interface AdjustValues {
  clockIn: string;
  clockOut: string;
  breakMinutes: string;
  note: string;
}

interface Props {
  entry: TimeEntry | null;
  onClose: () => void;
  onSave: (id: string, v: AdjustValues) => Promise<void>;
}

/** Duración resultante, para detectar antes de guardar una salida mal puesta. */
function ShiftDuration({ clockIn, clockOut, breakMinutes }: { clockIn: string; clockOut: string; breakMinutes: number }) {
  // La hora de apertura del formulario basta para detectar fechas futuras.
  const [openedAt] = useState(() => Date.now());
  const start = parseLocalInput(clockIn);
  const end = parseLocalInput(clockOut);
  if (!start || !end) return null;
  const minutes = Math.round((Date.parse(end) - Date.parse(start)) / 60_000) - breakMinutes;
  const future = Date.parse(end) > openedAt + 60_000;
  return (
    <Text style={[styles.duration, (minutes <= 0 || future) && styles.durationBad]} testID="timeclock-adjust-duration">
      {future
        ? 'La salida no puede ser una fecha u hora futura.'
        : minutes <= 0
        ? 'La salida debe ser posterior a la entrada.'
        : `Duración: ${Math.floor(minutes / 60)} h ${minutes % 60} min`}
    </Text>
  );
}

function AdjustForm({ entry, onClose, onSave }: { entry: TimeEntry } & Pick<Props, 'onClose' | 'onSave'>) {
  const [v, setV] = useState<AdjustValues>({
    clockIn: toLocalInput(entry.clockInAt),
    clockOut: entry.clockOutAt ? toLocalInput(entry.clockOutAt) : '',
    breakMinutes: String(entry.breakMinutes),
    note: entry.note ?? '',
  });
  const [saving, setSaving] = useState(false);
  const set = (k: keyof AdjustValues) => (text: string) => setV((p) => ({ ...p, [k]: text }));
  return (
    <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Corregir turno de {entry.userName}</Text>
      <DateTimeField testID="timeclock-adjust-in" label="Entrada" value={v.clockIn} onChange={set('clockIn')} />
      <DateTimeField testID="timeclock-adjust-out" label="Salida" value={v.clockOut} onChange={set('clockOut')} />
      <ShiftDuration clockIn={v.clockIn} clockOut={v.clockOut} breakMinutes={Number(v.breakMinutes) || 0} />
      <Input testID="timeclock-adjust-break" label="Descanso (minutos)" value={v.breakMinutes} onChangeText={set('breakMinutes')} keyboardType="number-pad" />
      <Input testID="timeclock-adjust-note" label="Nota" value={v.note} onChangeText={set('note')} />
      <View style={styles.actions}>
        <Button testID="timeclock-adjust-cancel" label="Cancelar" variant="ghost" onPress={onClose} />
        <Button
          testID="timeclock-adjust-save"
          label="Guardar"
          loading={saving}
          onPress={async () => {
            setSaving(true);
            await onSave(entry.id, v);
            setSaving(false);
          }}
        />
      </View>
    </ScrollView>
  );
}

export function AdjustModal({ entry, onClose, onSave }: Props) {
  return (
    <Modal visible={entry !== null} transparent animationType="fade" onRequestClose={onClose}>
      <ResponsiveModalSurface>
        {entry ? <AdjustForm key={entry.id} entry={entry} onClose={onClose} onSave={onSave} /> : null}
      </ResponsiveModalSurface>
    </Modal>
  );
}

const styles = StyleSheet.create({
  body: { padding: Spacing.lg, gap: Spacing.md },
  title: { ...Typography.headline, color: Colors.text },
  duration: { ...Typography.body, fontWeight: '700', color: Colors.successDark },
  durationBad: { color: Colors.dangerDark },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.sm },
});
