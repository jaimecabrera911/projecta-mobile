// src/components/platform/ConfirmPlatformActionModal.tsx
// Modal de confirmación personalizado (sin window.confirm) para acciones críticas de plataforma y miembros.
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export interface ConfirmPlatformActionModalProps {
  visible: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  testID?: string;
}

export function ConfirmPlatformActionModal({
  visible,
  title,
  description,
  confirmLabel,
  destructive = false,
  loading = false,
  onCancel,
  onConfirm,
  testID = 'confirm-platform-action-modal',
}: ConfirmPlatformActionModalProps) {
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={loading ? undefined : onCancel}
          testID={`${testID}-backdrop`}
        />
        <View style={styles.sheet} testID={testID}>
          <View
            style={[
              styles.iconBox,
              destructive ? styles.iconBoxDanger : styles.iconBoxSuccess,
            ]}
          >
            <Ionicons
              name={destructive ? 'warning-outline' : 'checkmark-circle-outline'}
              size={26}
              color={destructive ? Colors.dangerDark : Colors.successDark}
            />
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>

          <View style={styles.actionsRow}>
            <Button
              label="Cancelar"
              variant="outline"
              disabled={loading}
              onPress={onCancel}
              style={styles.btn}
              testID={`${testID}-cancel-btn`}
            />
            <Button
              label={confirmLabel}
              variant={destructive ? 'danger' : 'success'}
              loading={loading}
              onPress={onConfirm}
              style={styles.btn}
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
    padding: Spacing.lg,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.modal,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  iconBoxDanger: {
    backgroundColor: Colors.dangerLight,
  },
  iconBoxSuccess: {
    backgroundColor: Colors.successLight,
  },
  title: {
    ...Typography.headline,
    fontSize: 18,
    color: Colors.secondary,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  description: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
    lineHeight: 20,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    width: '100%',
  },
  btn: {
    flex: 1,
  },
});
