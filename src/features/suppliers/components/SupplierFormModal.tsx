// src/features/suppliers/components/SupplierFormModal.tsx
import { ContactsEditor } from '@/features/contacts/components/ContactsEditor';
import { toContactPayload, type ContactDraft } from '@/features/contacts/types';
import { PaymentMethodSelect } from '@/features/treasury/components/PaymentMethodSelect';
import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ResponsiveModalSurface } from '@/components/ui/ResponsiveModalSurface';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { useLocationCatalogs } from '@/hooks/use-location-catalogs';
import {
  supplierCategoriesApi,
  type SaveSupplierPayload,
  type Supplier,
  type SupplierCategoryEntry,
} from '@/lib/supplier-api';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { SupplierCategoryField } from './SupplierCategoryField';

interface SupplierFormModalProps {
  /** Texto buscado que no existía: llega escrito en el formulario. */
  initialName?: string;
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: Omit<SaveSupplierPayload, 'id'>) => Promise<void>;
  initialSupplier?: Supplier | null;
  canManageFinancials?: boolean;
  quickMode?: boolean;
}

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
  initialName = '',
  quickMode = false,
}: SupplierFormModalProps) {
  const [name, setName] = useState('');
  const [tradeName, setTradeName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<SupplierCategoryEntry[]>([]);
  const [phone, setPhone] = useState('');
  const [documentType, setDocumentType] = useState('NIT');
  const [taxId, setTaxId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [cityId, setCityId] = useState('');
  const [address, setAddress] = useState('');
  // Tipos de documento, departamentos y ciudades salen del mismo hook que usan los demás formularios.
  const { documentTypes, departments, cities } = useLocationCatalogs({
    departamentoId: departmentId,
    enabled: visible,
  });
  const docTypeOptions = documentTypes.length > 0 ? documentTypes : FALLBACK_DOCUMENT_TYPES;
  const [email, setEmail] = useState('');
  const [bankInfo, setBankInfo] = useState('');
  const [preferredMethodId, setPreferredMethodId] = useState('');
  const [notes, setNotes] = useState('');
  const [contacts, setContacts] = useState<ContactDraft[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    supplierCategoriesApi
      .list()
      .then((res) => {
        if (active) setCategories(res.data);
      })
      .catch(() => {
        if (active) setCategories([]);
      });
    return () => {
      active = false;
    };
  }, [visible]);

  // El formulario se recarga al abrirse o al cambiar de registro (durante el render, sin efecto).
  const formSource = visible ? JSON.stringify([initialSupplier, initialName]) : null;
  const [loadedSource, setLoadedSource] = useState<string | null>(null);
  if (formSource !== loadedSource) {
    setLoadedSource(formSource);
    if (formSource !== null) {
      setError(null);
      if (initialSupplier) {
        setName(initialSupplier.name);
        setTradeName(initialSupplier.tradeName || '');
        setCategoryId(initialSupplier.categoryId || '');
        setPhone(initialSupplier.phone || '');
        setDocumentType(initialSupplier.documentType || 'NIT');
        setTaxId(initialSupplier.taxId || '');
        setDepartmentId(initialSupplier.departmentId || '');
        setCityId(initialSupplier.cityId || '');
        setAddress(initialSupplier.address || '');
        setEmail(initialSupplier.email || '');
        setBankInfo(initialSupplier.bankInfo || '');
        setPreferredMethodId(initialSupplier.preferredPaymentMethodId || '');
        setNotes(initialSupplier.notes || '');
        setContacts((initialSupplier.contacts ?? []).map(toContactPayload));
      } else {
        setName(initialName);
        setTradeName('');
        setCategoryId('');
        setPhone('');
        setDocumentType('NIT');
        setTaxId('');
        setDepartmentId('');
        setCityId('');
        setAddress('');
        setEmail('');
        setBankInfo('');
        setPreferredMethodId('');
        setNotes('');
        setContacts([]);
      }
    }
  }

  // Sin elegir, la categoría por defecto es "General".
  const generalId = categories.find((c) => c.code === 'general')?.id ?? '';
  const effectiveCategoryId = categoryId || generalId;

  const createCategory = async (newName: string) => {
    const created = await supplierCategoriesApi.create(newName);
    setCategories((prev) => [...prev, created]);
    return created;
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Ingresa el nombre del proveedor (mínimo 2 caracteres).');
      return;
    }
    // En el alta rápida la identificación y la ubicación son obligatorias.
    if (quickMode) {
      const missing = [
        !documentType && 'tipo de documento',
        !taxId.trim() && 'número de documento',
        !departmentId && 'departamento',
        !cityId && 'ciudad',
        !address.trim() && 'dirección',
      ].filter(Boolean);
      if (missing.length > 0) {
        setError(`Completa: ${missing.join(', ')}.`);
        return;
      }
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        name: trimmed,
        // Vacío borra el nombre comercial; si nunca tuvo, no se envía.
        ...(tradeName.trim() || initialSupplier?.tradeName ? { tradeName: tradeName.trim() } : {}),
        ...(effectiveCategoryId ? { categoryId: effectiveCategoryId } : { category: 'general' }),
        departmentId: departmentId || null,
        cityId: departmentId && cityId ? cityId : null,
        address: address.trim() || undefined,
        phone: phone.trim() || undefined,
        documentType: taxId.trim() ? documentType || undefined : undefined,
        taxId: taxId.trim() || undefined,
        email: email.trim() || undefined,
        bankInfo: canManageFinancials ? bankInfo.trim() || undefined : undefined,
        notes: notes.trim() || undefined,
        // Vacío quita la preferencia; si nunca tuvo, no se envía.
        ...(preferredMethodId || initialSupplier?.preferredPaymentMethodId ? { preferredPaymentMethodId: preferredMethodId } : {}),
        isActive: true,
        // En el alta rápida no se piden contactos; al editar solo se envían si se conocen.
        ...(!quickMode && (!initialSupplier || initialSupplier.contacts) ? { contacts } : {}),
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
                  ? 'Los campos con * son obligatorios.'
                  : 'Centraliza datos de contacto, WhatsApp y especialidad.'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.body}
          >
            <View style={styles.row}>
              <View style={styles.col}>
                <SearchableSelect
                  label={quickMode ? 'Tipo de documento *' : 'Tipo de documento'}
                  placeholder="Selecciona tipo de documento"
                  options={docTypeOptions}
                  value={documentType}
                  onChange={setDocumentType}
                  testID="supplier-document-type"
                />
              </View>
              <View style={styles.col}>
                <Input
                  label={quickMode ? 'Número de documento / NIT *' : 'Número de documento / NIT'}
                  placeholder={documentType === 'NIT' ? 'Ej. 900.123.456-7' : 'Ej. 1020304050'}
                  value={taxId}
                  onChangeText={setTaxId}
                  testID="supplier-tax-id"
                />
              </View>
            </View>

            <Input
              label="Razón social *"
              placeholder="Ej. Ferretería El Sol / Maderas del Norte"
              value={name}
              onChangeText={setName}
              testID="supplier-name"
            />

            <Input
              label="Nombre comercial (opcional)"
              placeholder="Como se conoce al proveedor"
              value={tradeName}
              onChangeText={setTradeName}
              maxLength={150}
              testID="supplier-trade-name"
            />

            <SupplierCategoryField
              categories={categories}
              value={effectiveCategoryId}
              onChange={setCategoryId}
              onCreate={createCategory}
            />

            <Input
              label="Teléfono / WhatsApp"
              placeholder="Ej. 300 123 4567"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              testID="supplier-phone"
            />

            <View style={styles.row}>
              <View style={styles.col}>
                <SearchableSelect
                  label={quickMode ? 'Departamento *' : 'Departamento'}
                  placeholder="Buscar departamento"
                  options={departments}
                  value={departmentId}
                  onChange={(value) => {
                    setDepartmentId(value);
                    setCityId('');
                  }}
                  testID="supplier-department"
                />
              </View>
              <View style={styles.col}>
                <SearchableSelect
                  label={quickMode ? 'Ciudad *' : 'Ciudad'}
                  placeholder={
                    departmentId ? 'Buscar ciudad' : 'Selecciona primero un departamento'
                  }
                  options={cities}
                  value={cityId}
                  onChange={setCityId}
                  disabled={!departmentId}
                  testID="supplier-city"
                />
              </View>
            </View>
            <Input
              label={quickMode ? 'Dirección *' : 'Dirección'}
              placeholder="Ej. Calle 45 # 12-30, Bodega 2"
              value={address}
              onChangeText={setAddress}
              testID="supplier-address"
            />

            {!quickMode && (
              <>
                <Input
                  label="Correo electrónico"
                  placeholder="ventas@proveedor.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  testID="supplier-email"
                />

                <PaymentMethodSelect
                  by="id"
                  label="Medio de pago preferido"
                  value={preferredMethodId}
                  onChange={setPreferredMethodId}
                  testID="supplier-payment-method"
                />
                {canManageFinancials && (
                  <Input
                    label="Datos de pago (texto libre)"
                    placeholder="Ej. Bancolombia Ahorros 123-456789-00"
                    value={bankInfo}
                    onChangeText={setBankInfo}
                  />
                )}
                <ContactsEditor testID="supplier-contacts" contacts={contacts} onChange={setContacts} />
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
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, position: 'relative' },
  col: { flexGrow: 1, flexBasis: 200 },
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
