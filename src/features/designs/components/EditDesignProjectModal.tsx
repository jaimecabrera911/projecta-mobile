// src/components/designs/EditDesignProjectModal.tsx
// Modal para editar la información principal de un proyecto de diseño (Operate Mode).

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';
import type { DesignProject } from '@/stores/design-store';
import { notify } from '@/lib/notify';

export interface EditDesignProjectModalProps {
  visible: boolean;
  project: DesignProject | null;
  onClose: () => void;
  onSave: (data: {
    projectName: string;
    clientName: string;
    clientPhone: string;
    clientAddress: string;
  }) => void;
}

export function EditDesignProjectModal({
  visible,
  project,
  onClose,
  onSave,
}: EditDesignProjectModalProps) {
  if (!visible || !project) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <InnerEditDesignProjectForm
          key={project.id}
          project={project}
          onClose={onClose}
          onSave={onSave}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
}

function InnerEditDesignProjectForm({
  project,
  onClose,
  onSave,
}: {
  project: DesignProject;
  onClose: () => void;
  onSave: (data: {
    projectName: string;
    clientName: string;
    clientPhone: string;
    clientAddress: string;
  }) => void;
}) {
  const [projectName, setProjectName] = useState(project.projectName || '');
  const [clientName, setClientName] = useState(project.clientName || '');
  const [clientPhone, setClientPhone] = useState(project.clientPhone || '');
  const [clientAddress, setClientAddress] = useState(project.clientAddress || '');

  const handleSave = () => {
    if (!projectName.trim() || !clientName.trim()) {
      notify('Datos requeridos: Por favor ingresa al menos el nombre del proyecto y del cliente.', 'warning');
      return;
    }

    onSave({
      projectName: projectName.trim(),
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      clientAddress: clientAddress.trim(),
    });
    onClose();
  };

  return (
    <View style={styles.modalSheet}>
      <View style={styles.modalHeaderRow}>
        <View style={{ flex: 1, paddingRight: Spacing.sm }}>
          <Text style={styles.modalTitle}>Editar Proyecto de Diseño</Text>
          <Text style={styles.modalSubtitle}>Modifica los datos principales y cliente asignado.</Text>
        </View>
        <TouchableOpacity
          onPress={onClose}
          style={styles.modalCloseBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Cerrar modal"
        >
          <Ionicons name="close" size={22} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>

      <Text style={styles.inputLabel}>Nombre del Proyecto:</Text>
      <TextInput
        style={styles.modalInput}
        placeholder="Ej: Remodelación Cocina y Baños Apto 502"
        placeholderTextColor={Colors.textLight}
        value={projectName}
        onChangeText={setProjectName}
      />

      <Text style={styles.inputLabel}>Nombre del Cliente:</Text>
      <TextInput
        style={styles.modalInput}
        placeholder="Ej: Arq. Mariana Silva"
        placeholderTextColor={Colors.textLight}
        value={clientName}
        onChangeText={setClientName}
      />

      <View style={styles.dimsRow}>
        <View style={styles.dimInputBox}>
          <Text style={styles.dimLabel}>Teléfono / WhatsApp</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="+57 310 000 0000"
            placeholderTextColor={Colors.textLight}
            value={clientPhone}
            onChangeText={setClientPhone}
          />
        </View>
        <View style={styles.dimInputBox}>
          <Text style={styles.dimLabel}>Dirección de Obra</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="Calle 127 # 15-40"
            placeholderTextColor={Colors.textLight}
            value={clientAddress}
            onChangeText={setClientAddress}
          />
        </View>
      </View>

      <View style={styles.modalButtonsRow}>
        <TouchableOpacity onPress={onClose} style={styles.modalCancelBtn}>
          <Text style={styles.modalCancelText}>Cancelar</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleSave} style={styles.modalConfirmBtn}>
          <Text style={styles.modalConfirmText}>Guardar Cambios</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  modalCloseBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.full,
    marginRight: -Spacing.xs,
    marginTop: -Spacing.xs,
  },
  modalTitle: {
    ...Typography.title,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 2,
  },
  modalSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  inputLabel: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 4,
    marginTop: Spacing.xs,
  },
  modalInput: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    height: 44,
    fontSize: 13,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  dimsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  dimInputBox: {
    flex: 1,
  },
  dimLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginBottom: 4,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  modalCancelBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 44,
  },
  modalCancelText: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  modalConfirmBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 44,
  },
  modalConfirmText: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.textInverse,
  },
});
