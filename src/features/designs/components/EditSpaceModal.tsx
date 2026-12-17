// src/components/designs/EditSpaceModal.tsx
// Modal para editar el nombre, tipo y cotas perimetrales de un espacio de diseño (Operate Mode).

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
import type { DesignSpace, SpaceType } from '@/stores/design-store';
import { notify } from '@/lib/notify';

export interface EditSpaceModalProps {
  visible: boolean;
  space: DesignSpace | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    type: SpaceType;
    widthMm: number;
    heightMm: number;
    depthMm: number;
  }) => void;
}

export function EditSpaceModal({
  visible,
  space,
  onClose,
  onSave,
}: EditSpaceModalProps) {
  if (!visible || !space) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <InnerEditSpaceForm
          key={space.id}
          space={space}
          onClose={onClose}
          onSave={onSave}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
}

function InnerEditSpaceForm({
  space,
  onClose,
  onSave,
}: {
  space: DesignSpace;
  onClose: () => void;
  onSave: (data: {
    name: string;
    type: SpaceType;
    widthMm: number;
    heightMm: number;
    depthMm: number;
  }) => void;
}) {
  const [name, setName] = useState(space.name || '');
  const [type, setType] = useState<SpaceType>(space.type || 'kitchen');
  const [width, setWidth] = useState(String(space.dimensions?.widthMm || 3000));
  const [height, setHeight] = useState(String(space.dimensions?.heightMm || 2400));
  const [depth, setDepth] = useState(String(space.dimensions?.depthMm || 600));

  const handleSave = () => {
    if (!name.trim()) {
      notify('Nombre requerido: Ingresa el nombre del ambiente (ej. Cocina, Baño Principal).', 'warning');
      return;
    }

    onSave({
      name: name.trim(),
      type,
      widthMm: parseInt(width, 10) || 3000,
      heightMm: parseInt(height, 10) || 2400,
      depthMm: parseInt(depth, 10) || 600,
    });
    onClose();
  };

  return (
    <View style={styles.modalSheet}>
      <View style={styles.modalHeaderRow}>
        <View style={{ flex: 1, paddingRight: Spacing.sm }}>
          <Text style={styles.modalTitle}>Editar Espacio / Ambiente</Text>
          <Text style={styles.modalSubtitle}>Modifica el nombre, tipología o cotas del espacio.</Text>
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

      <Text style={styles.inputLabel}>Nombre del Espacio:</Text>
      <TextInput
        style={styles.modalInput}
        placeholder="Ej: Cocina Integral, Baño Suite, Vestier"
        placeholderTextColor={Colors.textLight}
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.inputLabel}>Tipo de Espacio:</Text>
      <View style={styles.typeSelectorRow}>
        {(['kitchen', 'bathroom', 'closet', 'social', 'office'] as SpaceType[]).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setType(t)}
            style={[styles.typeChip, type === t && styles.typeChipActive]}
          >
            <Text style={[styles.typeChipText, type === t && styles.typeChipTextActive]}>
              {t === 'kitchen'
                ? 'Cocina'
                : t === 'bathroom'
                ? 'Baño'
                : t === 'closet'
                ? 'Closet'
                : t === 'social'
                ? 'Social / TV'
                : 'Oficina'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.dimsRow}>
        <View style={styles.dimInputBox}>
          <Text style={styles.dimLabel}>Largo (mm)</Text>
          <TextInput
            style={styles.dimInput}
            keyboardType="numeric"
            value={width}
            onChangeText={setWidth}
          />
        </View>
        <View style={styles.dimInputBox}>
          <Text style={styles.dimLabel}>Alto (mm)</Text>
          <TextInput
            style={styles.dimInput}
            keyboardType="numeric"
            value={height}
            onChangeText={setHeight}
          />
        </View>
        <View style={styles.dimInputBox}>
          <Text style={styles.dimLabel}>Fondo (mm)</Text>
          <TextInput
            style={styles.dimInput}
            keyboardType="numeric"
            value={depth}
            onChangeText={setDepth}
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
    marginBottom: Spacing.sm,
  },
  typeSelectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  typeChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceSubtle,
    minHeight: 34,
    justifyContent: 'center',
  },
  typeChipActive: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  typeChipTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  dimsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  dimInputBox: {
    flex: 1,
  },
  dimLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginBottom: 4,
  },
  dimInput: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.sm,
    height: 42,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
  },
  modalButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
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
