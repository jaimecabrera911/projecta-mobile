// src/components/clients/ClientFormModal.tsx
// Modal reutilizable para crear o editar un cliente del CRM (/crm/clients).
import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type {
  BranchItem,
  City,
  CreateClientRequest,
  Department,
  CrmClient,
  UpdateClientRequest,
} from '@/lib/crm-api';
import { crmApi } from '@/lib/crm-api';
import { getCrmErrorMessage } from '@/stores/crm-store';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { Button, Input, SearchableSelect, XStack } from '@/components/ui';
import { emptyIdentity, identityError, identityFrom, identityName, identityPayload, type IdentityValue } from '@/features/crm/client-identity';
import { ClientIdentityFields } from '@/features/crm/components/ClientIdentityFields';

export interface ClientFormModalProps {
  visible: boolean;
  client: CrmClient | null;
  branches: BranchItem[];
  onClose: () => void;
  onCreate: (payload: CreateClientRequest) => Promise<unknown>;
  onUpdate: (id: string, payload: UpdateClientRequest) => Promise<unknown>;
}

function ClientFormContent({
  client,
  branches,
  onClose,
  onCreate,
  onUpdate,
}: Omit<ClientFormModalProps, 'visible'>) {
  const isEditing = Boolean(client);
  const defaultBranchId =
    client?.branchId ||
    branches.find((b) => b.isDefault)?.id ||
    branches[0]?.id ||
    '';

  const [identity, setIdentity] = useState<IdentityValue>(() => (client ? identityFrom(client) : emptyIdentity));
  const [nameError, setNameError] = useState('');
  const [branchId, setBranchId] = useState(defaultBranchId);
  const [phone, setPhone] = useState(client?.phone || '');
  const [email, setEmail] = useState(client?.email || '');
  const [address, setAddress] = useState(client?.address || '');
  const [departmentId, setDepartmentId] = useState(client?.departmentId || '');
  const [cityId, setCityId] = useState(client?.cityId || '');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const selectedCity = cities.find((item) => item.id === cityId);
  const [notes, setNotes] = useState(client?.notes || '');

  useEffect(() => {
    void crmApi.listDepartments().then(setDepartments).catch(() => setDepartments([]));
  }, []);

  useEffect(() => {
    if (!departmentId) return;
    void crmApi
      .listCities(departmentId)
      .then((items) => setCities(items))
      .catch(() => setCities([]));
  }, [departmentId]);

  // Contacto principal opcional al crear cliente nuevo
  const [contactName, setContactName] = useState('');
  const [contactJobTitle, setContactJobTitle] = useState('');

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async () => {
    const cleanName = identityName(identity);
    const nameProblem = identityError(identity);
    if (nameProblem) {
      setNameError(nameProblem);
      return;
    }

    setSaving(true);
    setErrorMsg('');

    try {
      if (isEditing && client) {
        const payload: UpdateClientRequest = {
          ...(branchId ? { branchId } : {}),
          ...identityPayload(identity),
          phone: phone.trim() || null,
          email: email.trim() || null,
           address: address.trim() || null,
           city: selectedCity?.name || null,
           departmentId: departmentId || null,
           cityId: cityId || null,
           notes: notes.trim() || null,
        };
        await onUpdate(client.id, payload);
      } else {
        const cleanContact = contactName.trim();
        const contacts = cleanContact
          ? [
              {
                name: cleanContact,
                jobTitle: contactJobTitle.trim() || null,
                phone: phone.trim() || null,
                email: email.trim() || null,
                isPrimary: true,
              },
            ]
          : phone.trim() || email.trim()
          ? [
              {
                name: cleanName,
                phone: phone.trim() || null,
                email: email.trim() || null,
                isPrimary: true,
              },
            ]
          : [];

        const payload: CreateClientRequest = {
          ...(branchId ? { branchId } : {}),
          ...identityPayload(identity),
          phone: phone.trim() || null,
          email: email.trim() || null,
           address: address.trim() || null,
           city: selectedCity?.name || null,
           departmentId: departmentId || null,
           cityId: cityId || null,
           notes: notes.trim() || null,
          contacts,
        };
        await onCreate(payload);
      }
      onClose();
    } catch (err) {
      setErrorMsg(
        getCrmErrorMessage(
          err,
          isEditing ? 'No se pudo actualizar el cliente.' : 'No se pudo crear el cliente.'
        )
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardWrap}
    >
      <View style={styles.sheet} testID="client-form-modal">
        <XStack style={styles.header}>
          <XStack style={styles.headerLeft}>
            <View style={styles.iconBadge}>
              <Ionicons
                name={isEditing ? 'create-outline' : 'person-add-outline'}
                size={20}
                color={Colors.primaryHover}
              />
            </View>
            <View style={styles.headerTitles}>
              <Text style={styles.title}>
                {isEditing ? 'Editar Cliente' : 'Nuevo Cliente'}
              </Text>
              <Text style={styles.subtitle}>
                {isEditing
                  ? 'Actualiza los datos comerciales y de contacto'
                  : 'Registra un cliente en el directorio de tu empresa'}
              </Text>
            </View>
          </XStack>

          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Cerrar formulario de cliente"
            testID="client-form-close-btn"
          >
            <Ionicons name="close" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>
        </XStack>

        <ScrollView
          style={styles.body}
          contentContainerStyle={styles.bodyContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {errorMsg ? (
            <View style={styles.errorBanner} testID="client-form-error">
              <Ionicons name="alert-circle" size={16} color={Colors.dangerDark} />
              <Text style={styles.errorBannerText}>{errorMsg}</Text>
            </View>
          ) : null}

          <ClientIdentityFields
            testIDPrefix="client-form"
            value={identity}
            error={nameError}
            onChange={(next) => {
              setIdentity(next);
              if (nameError) setNameError("");
            }}
          />

          {branches.length > 0 && (
            <View style={styles.branchGroup}>
              <Text style={styles.fieldLabel}>Sucursal</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.branchChipsRow}
              >
                {branches.map((b) => {
                  const selected = branchId === b.id;
                  return (
                    <TouchableOpacity
                      key={b.id}
                      onPress={() => setBranchId(b.id)}
                      style={[styles.branchChip, selected && styles.branchChipActive]}
                      testID={`client-form-branch-${b.id}`}
                    >
                      <Text
                        style={[
                          styles.branchChipText,
                          selected && styles.branchChipTextActive,
                        ]}
                      >
                        {b.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <View style={styles.row}>
          <Input
            containerStyle={styles.col}
            label="Teléfono / WhatsApp"
            placeholder="+57 310 000 0000"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            testID="client-form-phone-input"
          />

          <Input
            containerStyle={styles.col}
            label="Correo Electrónico"
            placeholder="contacto@empresa.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            testID="client-form-email-input"
          />
          </View>

          <Input
            label="Dirección"
            placeholder="Calle 85 # 12-30"
            value={address}
            onChangeText={setAddress}
            testID="client-form-address-input"
          />

          <View style={styles.row}>
          <View style={styles.col}>
          <SearchableSelect
            label="Departamento"
            options={departments.map((item) => ({ value: item.id, label: item.name }))}
            value={departmentId}
            placeholder="Buscar departamento"
            onChange={(value) => {
              setDepartmentId(value);
              setCityId('');
              setCities([]);
            }}
            testID="client-form-department"
          />
          </View>

          <View style={styles.col}>
          <SearchableSelect
            label="Ciudad"
            options={cities.map((item) => ({ value: item.id, label: item.name }))}
            value={cityId}
            placeholder={departmentId ? 'Buscar ciudad' : 'Selecciona primero un departamento'}
            onChange={setCityId}
            disabled={!departmentId}
            testID="client-form-city"
          />
          </View>
          </View>
 
           {!isEditing && (
            <View style={styles.optionalContactBox}>
              <Text style={styles.optionalContactHeading}>
                Contacto Principal (opcional)
              </Text>
              <View style={styles.row}>
              <Input
                containerStyle={styles.col}
                label="Nombre de la persona de contacto"
                placeholder="Si es distinto a la razón social"
                value={contactName}
                onChangeText={setContactName}
                testID="client-form-contact-name-input"
              />
              <Input
                containerStyle={styles.col}
                label="Cargo"
                placeholder="Ej. Directora de Compras"
                value={contactJobTitle}
                onChangeText={setContactJobTitle}
                testID="client-form-contact-job-input"
              />
              </View>
            </View>
          )}

          <Input
            label="Notas internas"
            placeholder="Observaciones comerciales o condiciones de acceso"
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            style={styles.notesInput}
            testID="client-form-notes-input"
          />
        </ScrollView>

        <XStack style={styles.footer}>
          <Button
            label="Cancelar"
            variant="outline"
            size="md"
            onPress={onClose}
            disabled={saving}
            style={styles.cancelBtn}
            testID="client-form-cancel-btn"
          />
          <Button
            label={saving ? 'Guardando...' : isEditing ? 'Guardar Cambios' : 'Crear Cliente'}
            variant="primary"
            size="md"
            loading={saving}
            disabled={saving}
            onPress={handleSubmit}
            style={styles.submitBtn}
            testID="client-form-submit-btn"
          />
        </XStack>
      </View>
    </KeyboardAvoidingView>
  );
}

export function ClientFormModal({
  visible,
  client,
  branches,
  onClose,
  onCreate,
  onUpdate,
}: ClientFormModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <ClientFormContent
          key={client?.id ?? 'new-client'}
          client={client}
          branches={branches}
          onClose={onClose}
          onCreate={onCreate}
          onUpdate={onUpdate}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'flex-end',
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  col: { flexGrow: 1, flexBasis: 220 },
  keyboardWrap: {
    maxHeight: '92%',
    width: '100%',
  },
  sheet: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    maxHeight: '100%',
    overflow: 'hidden',
  },
  header: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerLeft: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.sm + 2,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitles: {
    flex: 1,
  },
  title: {
    ...Typography.title,
    color: Colors.text,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  closeBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    maxHeight: 500,
  },
  bodyContent: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dangerLight,
    padding: Spacing.sm + 2,
    borderRadius: Radii.md,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.dangerDark,
  },
  branchGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  branchChipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  branchChip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  branchChipActive: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  branchChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  branchChipTextActive: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  locationHint: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: -Spacing.sm,
  },
  optionalContactBox: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: Spacing.sm + 2,
  },
  optionalContactHeading: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
  },
  notesInput: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  footer: {
    gap: Spacing.sm,
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  cancelBtn: {
    flex: 1,
  },
  submitBtn: {
    flex: 1.5,
  },
});
