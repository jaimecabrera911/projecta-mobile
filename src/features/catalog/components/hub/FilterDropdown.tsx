// Desplegable anclado al botón que lo abre: "Etiqueta: valor" con un panel flotante debajo.
import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions, type HostInstance } from 'react-native';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

interface Props {
  label: string;
  /** Texto del valor elegido ("Todas", "Madecentro"). */
  valueLabel: string;
  active?: boolean;
  /** Ancho mínimo del panel (px). */
  panelWidth?: number;
  testID: string;
  /** Recibe `close` para cerrar al elegir. */
  children: (close: () => void) => React.ReactNode;
  style?: object;
}

export function FilterDropdown({ label, valueLabel, active, panelWidth = 280, testID, children, style }: Props) {
  const ref = useRef<HostInstance>(null);
  const { width: winW, height: winH } = useWindowDimensions();
  const [anchor, setAnchor] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const open = () => ref.current?.measureInWindow((x, y, w, h) => setAnchor({ x, y, w, h }));
  const close = () => setAnchor(null);

  const width = Math.min(Math.max(panelWidth, anchor?.w ?? 0), winW - 2 * Spacing.lg);
  const left = anchor ? Math.max(Spacing.lg, Math.min(anchor.x, winW - width - Spacing.lg)) : 0;
  const top = anchor ? anchor.y + anchor.h + 6 : 0;

  return (
    <>
      <View ref={ref} collapsable={false} style={style}>
        <TouchableOpacity
          style={[styles.trigger, active && styles.triggerActive]}
          onPress={open}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${valueLabel}`}
          accessibilityState={{ expanded: !!anchor }}
          testID={testID}
        >
          <Text style={[styles.triggerText, active && styles.triggerTextActive]} numberOfLines={1}>
            {label}: {valueLabel}
          </Text>
          <Ionicons name={anchor ? 'chevron-up' : 'chevron-down'} size={16} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>
      <Modal visible={!!anchor} transparent animationType="none" onRequestClose={close}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Cerrar filtro" testID={`${testID}-backdrop`} />
        {anchor && (
          <View style={[styles.panel, { top, left, width, maxHeight: Math.max(240, winH - top - Spacing.lg) }]} testID={`${testID}-panel`}>
            {children(close)}
          </View>
        )}
      </Modal>
    </>
  );
}

/** Fila de opción para listas simples dentro del desplegable. */
export function DropdownOption({ label, selected, onPress, testID }: { label: string; selected: boolean; onPress: () => void; testID: string }) {
  return (
    <TouchableOpacity style={[styles.option, selected && styles.optionSelected]} onPress={onPress} accessibilityRole="menuitem" accessibilityState={{ selected }} testID={testID}>
      <Text style={[styles.optionText, selected && styles.optionTextSelected]} numberOfLines={1}>{label}</Text>
      {selected && <Ionicons name="checkmark" size={18} color="#9A3412" />}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  trigger: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm, minHeight: 48, paddingHorizontal: Spacing.md, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.borderMedium, backgroundColor: Colors.surface },
  triggerActive: { borderColor: '#C2410C', backgroundColor: '#FFF7ED' },
  triggerText: { ...Typography.bodyBold, fontSize: 13, color: Colors.text, flexShrink: 1 },
  triggerTextActive: { color: '#9A3412' },
  panel: { position: 'absolute', backgroundColor: Colors.surface, borderRadius: Radii.lg, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden', ...Shadows.modal },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingHorizontal: Spacing.lg },
  optionSelected: { backgroundColor: '#FFEDD5' },
  optionText: { ...Typography.body, color: Colors.text, flexShrink: 1 },
  optionTextSelected: { ...Typography.bodyBold, color: '#9A3412' },
});
