// src/components/budgets/BudgetDeleteConfirmModal.tsx
// Modal de confirmación para eliminar presupuestos sin recurrir a alert() o confirm() del navegador.

import React from 'react';
import { View, Text, Modal, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { Button } from '@/components/ui/Button';
import type { Budget } from '@/stores/budget-store';

export interface BudgetDeleteConfirmModalProps {
  visible: boolean;
  budget: Budget | null;
  onClose: () => void;
  onConfirm: () => void;
  testID?: string;
}

export function BudgetDeleteConfirmModal({
  visible,
  budget,
  onClose,
  onConfirm,
  testID = 'budget-delete-confirm-modal',
}: BudgetDeleteConfirmModalProps) {
  if (!visible || !budget) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay} testID={`${testID}-overlay`}>
        <View style={styles.card} testID={`${testID}-card`}>
          {/* Icono de Alerta */}
          <View style={styles.iconCircle}>
            <Ionicons name="trash" size={28} color={Colors.danger} />
          </View>

          {/* Título y Mensaje */}
          <Text style={styles.title}>¿Eliminar Presupuesto?</Text>
          <Text style={styles.subtitle}>
            Esta acción eliminará de forma irreversible el presupuesto y todas sus partidas de obra:
          </Text>

          {/* Resumen del Presupuesto a Eliminar */}
          <View style={styles.itemBox}>
            <Text style={styles.itemTitle} numberOfLines={2}>
              {budget.title}
            </Text>
            <Text style={styles.itemMeta}>
              Cliente: {budget.client_name} · {budget.chapters.length} Capítulos
            </Text>
          </View>

          {/* Botones de Acción */}
          <View style={styles.actionsRow}>
            <Button
              label="Cancelar"
              variant="outline"
              size="md"
              onPress={onClose}
              style={{ flex: 1 }}
              testID="cancel-delete-budget-btn"
            />
            <Button
              label="Sí, Eliminar"
              variant="danger"
              size="md"
              icon={<Ionicons name="trash" size={16} color={Colors.textInverse} />}
              onPress={onConfirm}
              style={{ flex: 1.2 }}
              testID="confirm-delete-budget-btn"
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    ...Shadows.modal,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radii.full,
    backgroundColor: Colors.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    ...Typography.title,
    color: Colors.secondary,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textMuted,
    textAlign: 'center',
    fontSize: 13,
    marginBottom: Spacing.md,
    lineHeight: 18,
  },
  itemBox: {
    width: '100%',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  itemTitle: {
    ...Typography.bodyBold,
    color: Colors.secondary,
    fontSize: 14,
    marginBottom: 4,
  },
  itemMeta: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    width: '100%',
  },
});
