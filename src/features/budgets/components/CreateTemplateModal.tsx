// src/components/budgets/CreateTemplateModal.tsx
// Modal para crear una nueva plantilla maestra de presupuesto.
// Permite definir nombre, tipo de proyecto y esquema tributario para luego armar sus capítulos y partidas.

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { SelectChip } from '@/components/ui/SelectChip';
import { useBudgetStore, type BudgetTemplate } from '@/stores/budget-store';
import type { TaxScheme } from '@/lib/budget-math';

export interface CreateTemplateModalProps {
  visible: boolean;
  onClose: () => void;
  onCreated: (newTemplate: BudgetTemplate) => void;
  testID?: string;
}

const PROJECT_TYPE_OPTIONS: { value: BudgetTemplate['project_type']; label: string }[] = [
  { value: 'Remodelación Total', label: 'Remodelación Total' },
  { value: 'Cocina', label: 'Cocina' },
  { value: 'Baño', label: 'Baño' },
  { value: 'Pintura', label: 'Pintura y Acabados' },
  { value: 'Comercial', label: 'Local Comercial' },
  { value: 'Otro', label: 'Otro' },
];

const TAX_SCHEME_OPTIONS: { value: TaxScheme; label: string }[] = [
  { value: 'aiu', label: 'Esquema AIU (Obras Civiles)' },
  { value: 'iva', label: 'Régimen IVA General' },
  { value: 'exempt', label: 'Sin Impuestos (0% / Exento)' },
];

export function CreateTemplateModal({
  visible,
  onClose,
  onCreated,
  testID = 'create-template-modal',
}: CreateTemplateModalProps) {
  const { addTemplate } = useBudgetStore();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [projectType, setProjectType] = useState<BudgetTemplate['project_type']>('Remodelación Total');
  const [taxScheme, setTaxScheme] = useState<TaxScheme>('aiu');

  const [nameError, setNameError] = useState('');

  if (!visible) return null;

  const handleSubmit = () => {
    if (!name.trim()) {
      setNameError('El nombre de la plantilla es obligatorio');
      return;
    }
    setNameError('');

    const newTemplate = addTemplate({
      name: name.trim(),
      description: description.trim() || `Plantilla de ${projectType} con esquema ${taxScheme.toUpperCase()}`,
      project_type: projectType,
      tax_scheme: taxScheme,
      admin_percentage: taxScheme === 'aiu' ? 10 : 0,
      contingency_percentage: taxScheme === 'aiu' ? 5 : 0,
      utility_percentage: taxScheme === 'aiu' ? 5 : 0,
      vat_percentage: 19,
      seller_commission_percentage: 3,
      chapters: [
        {
          id: `tpl_ch_${Date.now()}_1`,
          order_index: 1,
          name: '01. Preliminares y Desmontes',
          items: [],
        },
        {
          id: `tpl_ch_${Date.now()}_2`,
          order_index: 2,
          name: '02. Instalaciones y Adecuaciones',
          items: [],
        },
        {
          id: `tpl_ch_${Date.now()}_3`,
          order_index: 3,
          name: '03. Acabados y Entregas',
          items: [],
        },
      ],
    });

    onCreated(newTemplate);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={styles.modalCard} testID={`${testID}-card`}>
          {/* Cabecera */}
          <View style={styles.modalHeader}>
            <View style={styles.headerTitleGroup}>
              <View style={styles.iconCircle}>
                <Ionicons name="copy" size={20} color={Colors.primary} />
              </View>
              <View>
                <Text style={styles.modalTitle}>Nueva Plantilla Maestra</Text>
                <Text style={styles.modalSubtitle}>Reutilizable para futuros presupuestos</Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityLabel="Cerrar modal"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              testID={`${testID}-close-btn`}
            >
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.formScroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* 1. Nombre de la Plantilla */}
            <Input
              label="Nombre de la Plantilla"
              placeholder="Ej: Remodelación Oficina 80m², Casa Campestre..."
              value={name}
              onChangeText={(val) => {
                setName(val);
                if (nameError) setNameError('');
              }}
              error={nameError}
              required
              testID={`${testID}-input-name`}
            />

            {/* 2. Tipo de Proyecto */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Tipo de Proyecto</Text>
              <SelectChip
                options={PROJECT_TYPE_OPTIONS}
                selectedValue={projectType}
                onSelect={(val) => setProjectType(val as BudgetTemplate['project_type'])}
              />
            </View>

            {/* 3. Esquema Impositivo */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Esquema Tributario Predeterminado</Text>
              <SelectChip
                options={TAX_SCHEME_OPTIONS}
                selectedValue={taxScheme}
                onSelect={(val) => setTaxScheme(val as TaxScheme)}
                scrollable={false}
              />
            </View>

            {/* 4. Descripción */}
            <Input
              label="Descripción o Alcance Típico"
              placeholder="Ej: Incluye demoliciones, piso laminado, drywall acústico y pintura..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              style={{ height: 68 }}
              testID={`${testID}-input-desc`}
            />
          </ScrollView>

          {/* Botones de Acción */}
          <View style={styles.modalActions}>
            <Button
              label="Cancelar"
              variant="outline"
              size="md"
              onPress={onClose}
              style={styles.cancelBtn}
              testID={`${testID}-cancel-btn`}
            />
            <Button
              label="Crear Plantilla"
              variant="primary"
              size="md"
              icon={<Ionicons name="checkmark" size={18} color={Colors.textInverse} />}
              onPress={handleSubmit}
              style={styles.submitBtn}
              testID="create-template-submit-btn"
            />
          </View>
        </View>
      </KeyboardAvoidingView>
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
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    width: '100%',
    maxWidth: 500,
    maxHeight: '90%',
    ...Shadows.modal,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    ...Typography.title,
    fontSize: 16,
    color: Colors.secondary,
    fontWeight: '800',
  },
  modalSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
  },
  closeBtn: {
    padding: Spacing.xs,
    borderRadius: Radii.sm,
  },
  formScroll: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  fieldBlock: {
    gap: 4,
    marginBottom: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
  },
  submitBtn: {
    flex: 1.5,
    minHeight: 48,
  },
});
