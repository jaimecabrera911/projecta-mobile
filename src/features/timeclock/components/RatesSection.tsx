// Costo por hora por miembro (solo con timeclock.costs.view). Se congela en cada turno al marcar la entrada.
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import type { MemberRate } from '../api';

interface Props {
  rates: MemberRate[];
  onSave: (values: Record<string, string>) => Promise<void>;
}

export function RatesSection({ rates, onSave }: Props) {
  // Solo se guardan los campos que el usuario tocó.
  const [edited, setEdited] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const dirty = Object.keys(edited).length > 0;
  return (
    <Card testID="timeclock-rates" style={styles.card}>
      <Text style={styles.heading}>Costo por hora del equipo</Text>
      <Text style={styles.help}>Se aplica a los turnos nuevos; los ya iniciados conservan su tarifa.</Text>
      {rates.map((r) => (
        <View key={r.userId} style={styles.row} testID={`timeclock-rate-${r.userId}`}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{r.name}</Text>
            {r.hourlyCost === null && edited[r.userId] === undefined && <Text style={styles.warn}>Sin tarifa</Text>}
          </View>
          <Input
            testID={`timeclock-rate-input-${r.userId}`}
            value={edited[r.userId] ?? (r.hourlyCost === null ? '' : String(r.hourlyCost))}
            onChangeText={(t) => setEdited((p) => ({ ...p, [r.userId]: t }))}
            keyboardType="decimal-pad"
            placeholder="COP/hora"
            containerStyle={styles.input}
          />
        </View>
      ))}
      <Button
        testID="timeclock-rates-save"
        label="Guardar cambios"
        disabled={!dirty}
        loading={saving}
        onPress={async () => {
          setSaving(true);
          await onSave(edited);
          setEdited({});
          setSaving(false);
        }}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.sm },
  heading: { ...Typography.title, color: Colors.text },
  help: { ...Typography.caption, color: Colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  name: { ...Typography.body, color: Colors.text },
  warn: { ...Typography.caption, color: Colors.warningDark },
  input: { width: 140 },
});
