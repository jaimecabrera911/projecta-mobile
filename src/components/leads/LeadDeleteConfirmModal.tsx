// src/components/leads/LeadDeleteConfirmModal.tsx
// Modal de confirmación para eliminar prospectos del CRM sin usar confirm() del navegador.

import React from 'react';
import { View, Text, Modal, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { Button, Card, XStack, YStack } from '@/components/ui';
import type { Lead } from '@/stores/lead-store';

export interface LeadDeleteConfirmModalProps {
  visible: boolean;
  lead: Lead | null;
  onClose: () => void;
  onConfirm: () => void;
  testID?: string;
}

export function LeadDeleteConfirmModal({
  visible,
  lead,
  onClose,
  onConfirm,
  testID = 'lead-delete-confirm-modal',
}: LeadDeleteConfirmModalProps) {
  if (!visible || !lead) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay} testID={`${testID}-overlay`}>
        <Card elevated style={styles.card} testID={`${testID}-card`}>
          {/* Icono de Alerta */}
          <View style={styles.iconCircle}>
            <Ionicons name="trash" size={28} color={Colors.danger} />
          </View>

          {/* Título y Mensaje */}
          <Text style={styles.title}>¿Eliminar Prospecto?</Text>
          <Text style={styles.subtitle}>
            Esta acción eliminará de forma irreversible el prospecto y su historial de visitas:
          </Text>

          {/* Resumen del Lead */}
          <YStack style={styles.itemBox}>
            <Text style={styles.itemTitle} numberOfLines={1}>
              {lead.name}
            </Text>
            <Text style={styles.itemMeta}>
              {lead.project_type} · {lead.phone || 'Sin teléfono'} · {lead.address}
            </Text>
          </YStack>

          {/* Botones */}
          <XStack style={styles.actionsRow}>
            <Button
              label="Cancelar"
              variant="outline"
              size="md"
              onPress={onClose}
              style={{ flex: 1 }}
              testID="cancel-delete-lead-btn"
            />
            <Button
              label="Sí, Eliminar"
              variant="danger"
              size="md"
              icon={<Ionicons name="trash" size={16} color={Colors.textInverse} />}
              onPress={onConfirm}
              style={{ flex: 1.2 }}
              testID="confirm-delete-lead-btn"
            />
          </XStack>
        </Card>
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
