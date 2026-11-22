// src/components/catalog/CatalogDeleteConfirmModal.tsx
// Modal de confirmación para eliminar insumos del Catálogo Maestro.
// Directiva de diseño: Cero uso de confirm() o alert() nativos del navegador web.

import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import type { CatalogItem } from '@/stores/catalog-store';

export interface CatalogDeleteConfirmModalProps {
  visible: boolean;
  item: CatalogItem | null;
  onClose: () => void;
  onConfirm: () => void;
  testID?: string;
}

export function CatalogDeleteConfirmModal({
  visible,
  item,
  onClose,
  onConfirm,
  testID = 'catalog-delete-confirm-modal',
}: CatalogDeleteConfirmModalProps) {
  if (!visible || !item) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay} testID={`${testID}-overlay`}>
        <View style={styles.card} testID={`${testID}-card`}>
          {/* Icono de Alerta de Seguridad */}
          <View style={styles.iconCircle}>
            <Ionicons name="trash" size={28} color={Colors.danger} />
          </View>

          {/* Título y Descripción */}
          <Text style={styles.title}>¿Eliminar Insumo del Catálogo?</Text>

          <View style={styles.itemBox}>
            <View style={styles.itemHeader}>
              {item.code && <Badge label={item.code} variant="secondary" />}
              <Text style={styles.itemName} numberOfLines={2}>
                {item.name}
              </Text>
            </View>
            <Text style={styles.itemMeta}>
              Unidad: {item.unit} · Categoría: {item.category}
            </Text>
          </View>

          <Text style={styles.description}>
            Esta acción eliminará el insumo del catálogo maestro. No afectará a los presupuestos
            ni contratos existentes que ya hayan incluido esta partida.
          </Text>

          {/* Acciones */}
          <View style={styles.actions}>
            <Button
              label="Cancelar"
              variant="outline"
              size="md"
              onPress={onClose}
              style={styles.cancelBtn}
              testID={`${testID}-cancel-btn`}
            />
            <Button
              label="Eliminar Insumo"
              variant="danger"
              size="md"
              icon={<Ionicons name="trash-outline" size={17} color={Colors.textInverse} />}
              onPress={onConfirm}
              style={styles.deleteBtn}
              testID={`${testID}-confirm-btn`}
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
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.xl,
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    gap: Spacing.md,
    ...Shadows.modal,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.dangerLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    ...Typography.headline,
    fontSize: 18,
    color: Colors.secondary,
    textAlign: 'center',
    fontWeight: '800',
  },
  itemBox: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    padding: Spacing.sm + 2,
    width: '100%',
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemName: {
    ...Typography.bodyBold,
    color: Colors.secondary,
    flex: 1,
    fontSize: 13,
  },
  itemMeta: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
  },
  description: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    width: '100%',
    marginTop: Spacing.xs,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
  },
  deleteBtn: {
    flex: 1.3,
    minHeight: 48,
  },
});
