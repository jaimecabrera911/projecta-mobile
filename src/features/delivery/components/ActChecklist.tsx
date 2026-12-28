// Verificación técnica: cada punto queda conforme, con observación o no aplica.
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SegmentedControl, type Segment } from '@/components/ui/SegmentedControl';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import type { ActItem, ItemStatus } from '../api';
import { DEFAULT_ITEMS } from '../form';

const OPTIONS: Segment<ItemStatus>[] = [
  { value: 'ok', label: 'Conforme', tone: { background: Colors.successLight, text: Colors.successDark } },
  { value: 'observed', label: 'Con obs.', tone: { background: Colors.warningLight, text: Colors.warningDark } },
  { value: 'na', label: 'N/A' },
];
const MAX_ITEMS = 40;

const ICONS = {
  ok: { name: 'checkmark-circle-outline', color: Colors.successDark },
  observed: { name: 'warning-outline', color: Colors.danger },
  na: { name: 'remove-circle-outline', color: Colors.textSecondary },
  none: { name: 'ellipse-outline', color: Colors.textMuted },
} as const;

export function ActChecklist({ items, onChange }: { items: ActItem[]; onChange: (items: ActItem[]) => void }) {
  const [label, setLabel] = useState('');

  const add = () => {
    onChange([...items, { label: label.trim(), status: null }]);
    setLabel('');
  };

  return (
    <View style={styles.wrap} testID="act-checklist">
      <View style={styles.list}>
      {items.map((item, index) => {
        const icon = ICONS[item.status ?? 'none'];
        return (
          <View key={`${item.label}-${index}`} style={[styles.row, index > 0 && styles.divider, item.status === 'observed' && styles.observed]} testID={`act-item-${index}`}>
            <Ionicons name={icon.name} size={20} color={icon.color} />
            <Text style={styles.label}>{item.label}</Text>
            <SegmentedControl
              testID={`act-item-${index}-status`}
              options={OPTIONS}
              value={item.status}
              onChange={(status) => onChange(items.map((it, i) => (i === index ? { ...it, status } : it)))}
            />
            {index >= DEFAULT_ITEMS.length && (
              <TouchableOpacity
                style={styles.remove}
                accessibilityLabel={`Quitar ${item.label}`}
                testID={`act-item-${index}-remove`}
                onPress={() => onChange(items.filter((_, i) => i !== index))}
              >
                <Ionicons name="close" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
        );
      })}
      </View>
      {items.length < MAX_ITEMS && (
        <View style={styles.add}>
          <View style={styles.addInput}>
            <Input testID="act-item-new" placeholder="Agregar otro punto de verificación" value={label} onChangeText={setLabel} maxLength={160} />
          </View>
          <Button testID="act-item-add" label="Agregar punto" variant="outline" disabled={!label.trim()} onPress={add} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.sm },
  list: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.lg, overflow: 'hidden' },
  divider: { borderTopWidth: 1, borderTopColor: Colors.border },
  observed: { backgroundColor: Colors.surfaceSubtle },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  label: { ...Typography.body, color: Colors.text, flexGrow: 1, flexBasis: 220 },
  remove: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  add: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm },
  addInput: { flexGrow: 1, flexBasis: 240 },
});
