// src/features/projects/components/DeleteProjectConfirmModal.tsx
// Modal de confirmación segura para eliminar un proyecto.
// Si tiene gastos, órdenes de cambio o pagos (409), ofrece pausarlo en su lugar.
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Project } from '@/stores/project-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export interface DeleteProjectConfirmModalProps {
  visible: boolean;
  project: Project | null;
  onClose: () => void;
  onConfirmDelete: (project: Project) => Promise<void>;
  onPauseInstead: (project: Project) => Promise<void>;
}

export function DeleteProjectConfirmModal({
  visible,
  project,
  onClose,
  onConfirmDelete,
  onPauseInstead,
}: DeleteProjectConfirmModalProps) {
  const [submitting, setSubmitting] = useState<'none' | 'delete' | 'pause'>('none');
  const [blockedMsg, setBlockedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!visible || !project) return null;

  const handleClose = () => {
    if (submitting !== 'none') return;
    setBlockedMsg('');
    setErrorMsg('');
    onClose();
  };

  const handleDelete = async () => {
    setErrorMsg('');
    setBlockedMsg('');
    setSubmitting('delete');
    try {
      await onConfirmDelete(project);
      setSubmitting('none');
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'No se pudo eliminar el proyecto.';
      if (
        msg.toLowerCase().includes('gastos') ||
        msg.toLowerCase().includes('órdenes de cambio') ||
        msg.toLowerCase().includes('pagos')
      ) {
        setBlockedMsg(msg);
      } else {
        setErrorMsg(msg);
      }
      setSubmitting('none');
    }
  };

  const handlePause = async () => {
    setErrorMsg('');
    setSubmitting('pause');
    try {
      await onPauseInstead(project);
      setBlockedMsg('');
      setSubmitting('none');
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo pausar el proyecto.'
      );
      setSubmitting('none');
    }
  };

  const isBusy = submitting !== 'none';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={handleClose} />
        <View style={styles.card} testID="delete-project-confirm-modal">
          <View style={[styles.iconCircle, blockedMsg ? styles.iconCircleWarn : undefined]}>
            <Ionicons
              name={blockedMsg ? 'pause-circle-outline' : 'trash-outline'}
              size={28}
              color={blockedMsg ? Colors.warningDark : Colors.danger}
            />
          </View>

          <Text style={styles.title}>
            {blockedMsg ? 'No se puede eliminar' : 'Eliminar proyecto'}
          </Text>
          <Text style={styles.message}>
            {blockedMsg
              ? blockedMsg
              : `Se eliminará "${project.name}"${project.code ? ` (${project.code})` : ''}. Los diseños y tratos vinculados quedarán sin proyecto asignado.`}
          </Text>

          {errorMsg ? (
            <View style={styles.errorBanner} testID="delete-project-error">
              <Ionicons name="alert-circle" size={16} color={Colors.dangerDark} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={handleClose}
              disabled={isBusy}
              testID="delete-project-cancel-btn"
            >
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </TouchableOpacity>

            {blockedMsg ? (
              <TouchableOpacity
                style={[styles.pauseBtn, isBusy && styles.btnDisabled]}
                onPress={() => void handlePause()}
                disabled={isBusy}
                testID="delete-project-pause-btn"
              >
                {submitting === 'pause' ? (
                  <ActivityIndicator size="small" color={Colors.textInverse} />
                ) : null}
                <Text style={styles.confirmBtnText}>Pausar proyecto</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.deleteBtn, isBusy && styles.btnDisabled]}
                onPress={() => void handleDelete()}
                disabled={isBusy}
                testID="delete-project-confirm-btn"
              >
                {submitting === 'delete' ? (
                  <ActivityIndicator size="small" color={Colors.textInverse} />
                ) : null}
                <Text style={styles.confirmBtnText}>Eliminar</Text>
              </TouchableOpacity>
            )}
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
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
    ...Shadows.modal,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  iconCircleWarn: {
    backgroundColor: '#FEF3C7',
  },
  title: {
    ...Typography.headline,
    color: Colors.text,
    textAlign: 'center',
  },
  message: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  errorBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    backgroundColor: '#FEE2E2',
  },
  errorText: {
    ...Typography.caption,
    color: Colors.dangerDark,
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    width: '100%',
    marginTop: Spacing.sm,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.text,
  },
  deleteBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.danger,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  pauseBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.warningDark,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  confirmBtnText: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  btnDisabled: {
    opacity: 0.65,
  },
});
