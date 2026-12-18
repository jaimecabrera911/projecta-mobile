// src/features/suppliers/components/SupplierDeleteConfirmModal.tsx
// Confirmación para eliminar un proveedor (sin confirm() nativo).
import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import type { Supplier } from '@/lib/supplier-api';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export interface SupplierDeleteConfirmModalProps {
  supplier: Supplier | null;
  onClose: () => void;
  onConfirm: (supplier: Supplier) => void;
  testID?: string;
}

export function SupplierDeleteConfirmModal({
  supplier,
  onClose,
  onConfirm,
  testID = 'supplier-delete-confirm',
}: SupplierDeleteConfirmModalProps) {
  if (!supplier) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay} testID={`${testID}-overlay`}>
        <View style={styles.card} testID={testID}>
          <View style={styles.iconCircle}>
            <Ionicons name="trash" size={28} color={Colors.danger} />
          </View>
          <Text style={styles.title}>¿Eliminar proveedor?</Text>
          <Text style={styles.name} numberOfLines={2}>{supplier.name}</Text>
          <Text style={styles.body}>
            {supplier.offeringsCount > 0
              ? `Se eliminarán también sus ${supplier.offeringsCount} productos y precios asociados. `
              : ''}
            Esta acción no se puede deshacer.
          </Text>
          <View style={styles.actions}>
            <Button label="Cancelar" variant="outline" onPress={onClose} style={styles.btn} testID={`${testID}-cancel`} />
            <Button label="Eliminar" variant="danger" onPress={() => onConfirm(supplier)} style={styles.btn} testID={`${testID}-confirm`} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.backdrop,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.xl,
    borderRadius: Radii.xl,
    backgroundColor: Colors.surface,
    ...Shadows.modal,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.dangerLight,
  },
  title: { ...Typography.title, color: Colors.text, textAlign: 'center' },
  name: { ...Typography.bodyBold, color: Colors.secondary, textAlign: 'center' },
  body: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md, alignSelf: 'stretch' },
  btn: { flex: 1 },
});
