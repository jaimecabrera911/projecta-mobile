// src/features/crm/components/AssigneePickerModal.tsx
// Bottom-sheet para asignar el vendedor/responsable de un prospecto (solo ventas y administrativa).
import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MEMBER_AREA_LABELS } from '@/features/users/member-areas';
import type { AssignableMember } from '@/features/platform/api';
import type { Lead } from '@/stores/lead-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export interface AssigneePickerModalProps {
  visible: boolean;
  lead: Lead | null;
  assignees: AssignableMember[];
  onClose: () => void;
  onSelect: (lead: Lead, userId: string | null) => void;
  testID?: string;
}

export function AssigneePickerModal({
  visible,
  lead,
  assignees,
  onClose,
  onSelect,
  testID = 'assignee-picker-modal',
}: AssigneePickerModalProps) {
  if (!visible || !lead) return null;
  const current = lead.assignedUserId ?? null;

  const pick = (userId: string | null) => {
    onClose();
    if (userId !== current) onSelect(lead, userId);
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay} testID={`${testID}-overlay`}>
          <TouchableWithoutFeedback>
            <View style={styles.sheet} testID={testID}>
              <Text style={styles.title}>Asignar vendedor</Text>
              <Text style={styles.subtitle} numberOfLines={1}>{lead.name}</Text>
              <ScrollView style={styles.list}>
                <Row
                  label="Sin vendedor"
                  selected={current === null}
                  onPress={() => pick(null)}
                  testID={`${testID}-none`}
                />
                {assignees.map((m) => (
                  <Row
                    key={m.userId}
                    label={m.name}
                    hint={m.area ? MEMBER_AREA_LABELS[m.area] : undefined}
                    selected={current === m.userId}
                    onPress={() => pick(m.userId)}
                    testID={`${testID}-option-${m.userId}`}
                  />
                ))}
                {assignees.length === 0 && (
                  <Text style={styles.empty}>
                    No hay usuarios de ventas o administrativa. Asigna el área en Usuarios.
                  </Text>
                )}
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

function Row({
  label,
  hint,
  selected,
  onPress,
  testID,
}: {
  label: string;
  hint?: string;
  selected: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <TouchableOpacity
      style={[styles.row, selected && styles.rowSelected]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      testID={testID}
    >
      <View style={styles.rowTexts}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      {selected ? <Ionicons name="checkmark-circle" size={20} color={Colors.primary} /> : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: Colors.backdrop, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    padding: Spacing.lg,
    maxHeight: '70%',
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    ...Shadows.modal,
  },
  title: { ...Typography.title, color: Colors.secondary },
  subtitle: { ...Typography.caption, color: Colors.textSecondary, marginBottom: Spacing.sm },
  list: { marginTop: Spacing.xs },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
  },
  rowSelected: { backgroundColor: Colors.primaryLight },
  rowTexts: { flex: 1 },
  rowLabel: { ...Typography.body, color: Colors.text },
  rowHint: { ...Typography.caption, color: Colors.textMuted },
  empty: { ...Typography.caption, color: Colors.textSecondary, padding: Spacing.md },
});
