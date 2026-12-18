// src/features/suppliers/components/SupplierFormModal.tsx
import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ResponsiveModalSurface } from '@/components/ui/ResponsiveModalSurface';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { SelectChip } from '@/components/ui/SelectChip';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { useLocationCatalogs } from '@/hooks/use-location-catalogs';
import {
  SUPPLIER_CATEGORY_LABELS,
  type SaveSupplierPayload,
  type Supplier,
  type SupplierCategory,
} from '@/lib/supplier-api';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

interface SupplierFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: Omit<SaveSupplierPayload, 'id'>) => Promise<void>;
  initialSupplier?: Supplier | null;
  canManageFinancials?: boolean;
  quickMode?: boolean;
}

const CATEGORIES: SupplierCategory[] = [
  'material',
  'finish',
  'subcontract',
  'equipment',
  'transport',
  'general',
];

const FALLBACK_DOCUMENT_TYPES = [
  { value: 'NIT', label: 'NIT' },
  { value: 'CC', label: 'Cédula de Ciudadanía (CC)' },
  { value: 'CE', label: 'Cédula de Extranjería (CE)' },
  { value: 'PA', label: 'Pasaporte (PA)' },
  { value: 'PPT', label: 'Permiso por Protección Temporal (PPT)' },
];

export function SupplierFormModal({
  visible,
  onClose,
  onSubmit,
  initialSupplier,
  canManageFinancials = true,
  quickMode = false,
}: SupplierFormModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<SupplierCategory>('material');
  const [phone, setPhone] = useState('');
  const [documentType, setDocumentType] = useState('NIT');
  const [taxId, setTaxId] = useState('');
  const { documentTypes } = useLocationCatalogs({
    departamentoId: '',
    enabled: visible && !quickMode,
  });
  const docTypeOptions = documentTypes.length > 0 ? documentTypes : FALLBACK_DOCUMENT_TYPES;
  const [email, setEmail] = useState('');
  const [bankInfo, setBankInfo] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setError(null);
    if (initialSupplier) {
      setName(initialSupplier.name);
      setCategory(initialSupplier.category);
      setPhone(initialSupplier.phone || '');
      setDocumentType(initialSupplier.documentType || 'NIT');
      setTaxId(initialSupplier.taxId || '');
      setEmail(initialSupplier.email || '');
      setBankInfo(initialSupplier.bankInfo || '');
      setNotes(initialSupplier.notes || '');
    } else {
      setName('');
      setCategory('material');
      setPhone('');
      setDocumentType('NIT');
      setTaxId('');
      setEmail('');
      setBankInfo('');
      setNotes('');
    }
  }, [visible, initialSupplier]);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Ingresa el nombre del proveedor (mínimo 2 caracteres).');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        name: trimmed,
        category,
        phone: phone.trim() || undefined,
        documentType: !quickMode && taxId.trim() ? documentType || undefined : undefined,
        taxId: taxId.trim() || undefined,
        email: email.trim() || undefined,
        bankInfo: canManageFinancials ? bankInfo.trim() || undefined : undefined,
        notes: notes.trim() || undefined,
        isActive: true,
      });
      onClose();
    } catch {
      setError('No se pudo guardar el proveedor. Intenta nuevamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <ResponsiveModalSurface>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>
                {initialSupplier
                  ? 'Editar Proveedor'
                  : quickMode
                    ? 'Crear Proveedor Rápido'
                    : 'Nuevo Proveedor'}
              </Text>
              <Text style={styles.modalSubtitle}>
                {quickMode
                  ? 'Solo el nombre es obligatorio para no frenar el registro en obra.'
                  : 'Centraliza datos de contacto, WhatsApp y especialidad.'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        <Input
          label="Nombre o Razón Social *"
          placeholder="Ej. Ferretería El Sol / Maderas del Norte"
          value={name}
          onChangeText={setName}
        />

        <SelectChip
          label="Categoría"
          options={CATEGORIES.map((cat) => ({
            value: cat,
            label: SUPPLIER_CATEGORY_LABELS[cat],
          }))}
          selectedValue={category}
          onSelect={(val) => setCategory(val)}
        />

        <Input
          label="Teléfono / WhatsApp"
          placeholder="Ej. 300 123 4567"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />

        {!quickMode && (
          <>
            <SearchableSelect
              label="Tipo de documento"
              placeholder="Selecciona tipo de documento"
              options={docTypeOptions}
              value={documentType}
              onChange={setDocumentType}
              testID="supplier-document-type"
            />
            <Input
              label="Número de documento / NIT"
              placeholder={documentType === 'NIT' ? 'Ej. 900.123.456-7' : 'Ej. 1020304050'}
              value={taxId}
              onChangeText={setTaxId}
            />
            <Input
              label="Correo electrónico"
              placeholder="ventas@proveedor.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
            {canManageFinancials && (
              <Input
                label="Cuenta bancaria / Nequi / Daviplata"
                placeholder="Ej. Bancolombia Ahorros 123-456789-00"
                value={bankInfo}
                onChangeText={setBankInfo}
              />
            )}
            <Input
              label="Notas operativas"
              placeholder="Ej. Crédito a 15 días, despacho gratis desde $500.000"
              multiline
              value={notes}
              onChangeText={setNotes}
            />
          </>
        )}

        {error && <Text style={styles.errorText}>{error}</Text>}

        <View style={styles.actions}>
          <Button
            label="Cancelar"
            variant="outline"
            onPress={onClose}
            style={styles.actionBtn}
          />
          <Button
            label={saving ? 'Guardando...' : 'Guardar Proveedor'}
            onPress={() => void handleSave()}
            disabled={saving}
            style={styles.actionBtn}
          />
        </View>
          </ScrollView>
        </View>
      </ResponsiveModalSurface>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  modalTitle: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  modalSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    gap: Spacing.md,
    paddingBottom: Spacing.md,
  },
  sectionLabel: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text,
    marginTop: Spacing.xs,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.danger,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  actionBtn: {
    flex: 1,
    minHeight: 48,
  },
});
