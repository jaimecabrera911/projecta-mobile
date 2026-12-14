// src/components/designs/DeleteDesignConfirmModal.tsx
// Modal de confirmación para eliminar proyectos de diseño cumpliendo RN-004 y AGENTS.md (sin alert/confirm de navegador).

import React from 'react';
import { View, Text, Modal, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';
import type { DesignProject } from '@/stores/design-store';

export interface DeleteDesignConfirmModalProps {
  visible: boolean;
  project: DesignProject | null;
  onClose: () => void;
  onConfirm: () => void;
  testID?: string;
}

export function DeleteDesignConfirmModal({
  visible,
  project,
  onClose,
  onConfirm,
  testID = 'delete-design-confirm-modal',
}: DeleteDesignConfirmModalProps) {
  if (!visible || !project) return null;

  const activeVer =
    project.versions.find((v) => v.id === project.activeVersionId) || project.versions[0];
  const spacesCount = activeVer ? activeVer.spaces.length : 0;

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
          <Text style={styles.title}>¿Eliminar Proyecto de Diseño?</Text>
          <Text style={styles.subtitle}>
            Esta acción eliminará de forma irreversible el diseño técnico, todos sus ambientes, planos y cotas levantadas:
          </Text>

          {/* Resumen del Proyecto a Eliminar */}
          <View style={styles.itemBox}>
            <Text style={styles.itemTitle} numberOfLines={2}>
              {project.projectName}
            </Text>
            <Text style={styles.itemMeta}>
              Cliente: {project.clientName} · {spacesCount} {spacesCount === 1 ? 'Ambiente' : 'Ambientes'}
            </Text>
          </View>

          {/* Botones de Acción */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              onPress={onClose}
              style={styles.cancelBtn}
              accessibilityRole="button"
              accessibilityLabel="Cancelar eliminación"
            >
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onConfirm}
              style={styles.confirmBtn}
              accessibilityRole="button"
              accessibilityLabel="Confirmar eliminación de diseño"
            >
              <Ionicons name="trash-outline" size={16} color={Colors.textInverse} style={{ marginRight: 6 }} />
              <Text style={styles.confirmBtnText}>Eliminar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.dangerLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    ...Typography.title,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: Spacing.lg,
    lineHeight: 18,
  },
  itemBox: {
    width: '100%',
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    marginBottom: Spacing.xl,
  },
  itemTitle: {
    ...Typography.bodyBold,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  itemMeta: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  actionsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: Spacing.md,
  },
  cancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surface,
  },
  cancelBtnText: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  confirmBtn: {
    flex: 1,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.danger,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmBtnText: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.textInverse,
  },
});
