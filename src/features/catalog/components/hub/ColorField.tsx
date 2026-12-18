// Campo "Color de la muestra" del formulario: círculo y código; el selector se abre en un modal por delante.
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { ColorPicker } from './ColorPicker';
import { Hub } from './hub-theme';

interface Props {
  /** "#RRGGBB" o vacío. */
  value: string;
  onChange: (hex: string) => void;
}

export function ColorField({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  // Borrador: lo elegido en el modal solo se aplica al pulsar Aceptar.
  const [draft, setDraft] = useState(value);

  const openPicker = () => {
    setDraft(value);
    setOpen(true);
  };
  const accept = () => {
    onChange(draft);
    setOpen(false);
  };

  return (
    <View style={styles.root} testID="color-field">
      <Text style={styles.label}>Color de la muestra</Text>
      <View style={styles.field}>
        <TouchableOpacity
          style={styles.main}
          onPress={openPicker}
          accessibilityRole="button"
          accessibilityLabel={`Color de la muestra: ${value || 'sin color'}. Abrir selector`}
          testID="color-field-trigger"
        >
          <View style={[styles.dot, value ? { backgroundColor: value } : styles.dotEmpty]} />
          <Text style={[styles.text, !value && styles.placeholder]}>{value || 'Sin muestra de color'}</Text>
        </TouchableOpacity>
        {value ? (
          <TouchableOpacity style={styles.iconBtn} onPress={() => onChange('')} accessibilityRole="button" accessibilityLabel="Quitar color" testID="color-field-clear">
            <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity style={styles.iconBtn} onPress={openPicker} accessibilityElementsHidden importantForAccessibility="no" testID="color-field-open">
          <Ionicons name="color-palette-outline" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>
      <Text style={styles.helper}>Se muestra como cuadro de color en el catálogo.</Text>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel="Cerrar sin aplicar" testID="color-modal-backdrop" />
          <View style={styles.card} accessibilityViewIsModal testID="color-modal">
            <View style={styles.header}>
              <Text style={styles.title} accessibilityRole="header">Color de la muestra</Text>
              <TouchableOpacity style={styles.iconBtn} onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel="Cerrar sin aplicar" testID="color-modal-close">
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" scrollEnabled={false}>
              <ColorPicker value={draft} onChange={setDraft} testID="color-field-picker" />
            </ScrollView>
            <View style={styles.footer}>
              <Button label="Cancelar" variant="outline" onPress={() => setOpen(false)} testID="color-modal-cancel" style={{ flex: 1 }} />
              <Button label="Aceptar" onPress={accept} testID="color-field-accept" style={{ flex: 1, backgroundColor: Hub.clay }} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 6 },
  label: { ...Typography.caption, fontWeight: '700', color: Colors.textSecondary },
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.borderMedium, backgroundColor: Colors.surface },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 48, paddingHorizontal: Spacing.md },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: Colors.borderMedium },
  dotEmpty: { backgroundColor: Colors.surfaceSubtle, borderStyle: 'dashed' },
  text: { ...Typography.body, color: Colors.text, fontFamily: 'monospace' },
  placeholder: { color: Colors.textMuted, fontFamily: undefined },
  iconBtn: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  helper: { ...Typography.caption, color: Colors.textMuted },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg, backgroundColor: Colors.backdrop },
  card: { width: '100%', maxWidth: 400, maxHeight: '100%', backgroundColor: Colors.surface, borderRadius: Radii.xl, overflow: 'hidden', ...Shadows.modal },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  title: { ...Typography.title, color: Colors.text },
  body: { padding: Spacing.lg },
  footer: { flexDirection: 'row', gap: Spacing.md, padding: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.border },
});
