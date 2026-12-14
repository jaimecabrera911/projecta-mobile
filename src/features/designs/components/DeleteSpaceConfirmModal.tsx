// src/components/designs/DeleteSpaceConfirmModal.tsx
// Modal de confirmación para eliminar un espacio/ambiente de diseño sin alert() ni confirm() de navegador.

import React from 'react';
import { View, Text, Modal, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';
import type { DesignSpace } from '@/stores/design-store';

export interface DeleteSpaceConfirmModalProps {
  visible: boolean;
  space: DesignSpace | null;
  onClose: () => void;
  onConfirm: () => void;
  testID?: string;
}

export function DeleteSpaceConfirmModal({
  visible,
  space,
  onClose,
  onConfirm,
  testID = 'delete-space-confirm-modal',
}: DeleteSpaceConfirmModalProps) {
  if (!visible || !space) return null;

  const wCm = (space.dimensions.widthMm / 10).toFixed(0);
  const hCm = (space.dimensions.heightMm / 10).toFixed(0);
  const dCm = space.dimensions.depthMm ? (space.dimensions.depthMm / 10).toFixed(0) : '60';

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
          <Text style={styles.title}>¿Eliminar este Espacio?</Text>
          <Text style={styles.subtitle}>
            Esta acción eliminará el ambiente, junto con sus cotas de medidas, módulos de carpintería y fotos asociadas:
          </Text>

          {/* Resumen del Espacio a Eliminar */}
          <View style={styles.itemBox}>
            <Text style={styles.itemTitle} numberOfLines={1}>
              {space.name}
            </Text>
            <Text style={styles.itemMeta}>
              {wCm} cm largo × {hCm} cm alto × {dCm} cm fondo
            </Text>
            <View style={styles.itemStatsRow}>
              <View style={styles.itemStatGroup}>
                <Ionicons name="cube-outline" size={13} color={Colors.textMuted} />
                <Text style={styles.itemStats}>
                  {space.modules.length} {space.modules.length === 1 ? 'Módulo' : 'Módulos'}
                </Text>
              </View>
              <Text style={styles.itemStatsDivider}>·</Text>
              <View style={styles.itemStatGroup}>
                <Ionicons name="camera-outline" size={13} color={Colors.textMuted} />
                <Text style={styles.itemStats}>
                  {space.photos.length} Fotos/Planos
                </Text>
              </View>
            </View>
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
              accessibilityLabel="Confirmar eliminación del espacio"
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
    marginBottom: 2,
  },
  itemMeta: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginBottom: 4,
  },
  itemStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemStatGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  itemStatsDivider: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  itemStats: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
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
