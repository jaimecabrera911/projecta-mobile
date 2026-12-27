// src/components/platform/CreateTenantUserModal.tsx
// Modal para que el administrador del tenant cree un usuario con contraseña inicial Qwerty.1234*.
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { SelectChip } from '@/components/ui/SelectChip';
import {
  UserProfileFields,
  type UserProfileFormValues,
} from '@/components/users/UserProfileFields';
import { MemberAreaSelect } from '@/features/users/components/MemberAreaSelect';
import type { MemberArea } from '@/features/users/member-areas';
import { useLocationCatalogs } from '@/hooks/use-location-catalogs';
import { ApiError } from '@/lib/api-client';
import type {
  CreateTenantUserRequest,
  CreateTenantUserResponse,
  TenantRole,
} from '@/lib/platform-api';
import { usePlatformStore } from '@/stores/platform-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

const EMPTY_CREATE_USER_FORM: UserProfileFormValues = {
  primerNombre: '',
  segundoNombre: '',
  primerApellido: '',
  segundoApellido: '',
  tipoDocumento: 'CC',
  numeroDocumento: '',
  email: '',
  telefono: '',
  razonSocial: '',
  matriculaProfesional: '',
  especialidad: '',
  departamentoId: '',
  ciudadId: '',
  direccion: '',
  firmaUrl: '',
};

export interface CreateTenantUserModalProps {
  visible: boolean;
  tenantName: string;
  roles: TenantRole[];
  onClose: () => void;
  onCreated?: (res: CreateTenantUserResponse) => void;
}

export function CreateTenantUserModal({
  visible,
  tenantName,
  roles,
  onClose,
  onCreated,
}: CreateTenantUserModalProps) {
  const createTenantUser = usePlatformStore((s) => s.createTenantUser);
  const assignableRoles = roles.filter((r) => {
    const lower = r.name.toLowerCase();
    return lower !== 'owner' && lower !== 'member' && r.active !== false;
  });
  const defaultRoleId =
    assignableRoles.find((r) => !r.isSystem)?.id ??
    assignableRoles[0]?.id ??
    '';

  const [form, setForm] = useState<UserProfileFormValues>(EMPTY_CREATE_USER_FORM);
  const [roleId, setRoleId] = useState(defaultRoleId);
  const [area, setArea] = useState<MemberArea | ''>('');
  const [activo, setActivo] = useState(true);
  const [sendInvitation, setSendInvitation] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<CreateTenantUserResponse | null>(null);

  const { documentTypes, departments, cities, loadingCities } = useLocationCatalogs({
    departamentoId: form.departamentoId,
    enabled: visible,
  });

  useEffect(() => {
    if (!visible) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reinicia/carga estado al cambiar la entrada del efecto
    setRoleId((prev) => prev || defaultRoleId);
  }, [visible, defaultRoleId]);

  const handleFieldChange = <K extends keyof UserProfileFormValues>(
    field: K,
    value: string
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errorMsg) setErrorMsg(null);
  };

  const resetForm = () => {
    setForm(EMPTY_CREATE_USER_FORM);
    setRoleId(defaultRoleId);
    setArea('');
    setActivo(true);
    setSendInvitation(true);
    setErrorMsg(null);
    setCreatedResult(null);
  };

  const handleClose = () => {
    if (loading) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    if (form.primerNombre.trim().length < 2) {
      setErrorMsg('El primer nombre debe tener al menos 2 caracteres.');
      return;
    }
    if (form.primerApellido.trim().length < 2) {
      setErrorMsg('El primer apellido debe tener al menos 2 caracteres.');
      return;
    }
    if (form.numeroDocumento.trim().length < 4) {
      setErrorMsg('El número de documento debe tener al menos 4 caracteres.');
      return;
    }
    const cleanEmail = (form.email ?? '').trim().toLowerCase();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('El correo electrónico no es válido.');
      return;
    }
    if (!roleId) {
      setErrorMsg('Selecciona un rol para el usuario.');
      return;
    }

    const payload: CreateTenantUserRequest = {
      primerNombre: form.primerNombre.trim(),
      segundoNombre: form.segundoNombre.trim() || null,
      primerApellido: form.primerApellido.trim(),
      segundoApellido: form.segundoApellido.trim() || null,
      tipoDocumento: form.tipoDocumento,
      numeroDocumento: form.numeroDocumento.trim(),
      razonSocial: form.razonSocial.trim() || null,
      email: cleanEmail || null,
      telefono: form.telefono.trim() || null,
      roleId,
      area: area || null,
      matriculaProfesional: form.matriculaProfesional.trim() || null,
      especialidad: form.especialidad.trim() || null,
      departamentoId: form.departamentoId || null,
      ciudadId: form.ciudadId || null,
      direccion: form.direccion.trim() || null,
      firmaUrl: form.firmaUrl.trim() || null,
      activo,
      sendInvitation: Boolean(cleanEmail) && sendInvitation,
    };

    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await createTenantUser(payload);
      onCreated?.(res);
      if (res.activationLink && !res.emailSent) {
        setCreatedResult(res);
      } else {
        resetForm();
        onClose();
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('No se pudo crear el usuario.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <View style={styles.sheet} testID="create-tenant-user-modal">
          <View style={styles.header}>
            <View style={styles.headerIcon}>
              <Ionicons name="person-add" size={22} color={Colors.primary} />
            </View>
            <View style={styles.headerTexts}>
              <Text style={styles.title}>Crear Usuario</Text>
              <Text style={styles.subtitle}>
                Empresa: {tenantName} · Clave inicial: Qwerty.1234*
              </Text>
            </View>
            <TouchableOpacity onPress={handleClose} style={styles.closeBtn} disabled={loading}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </TouchableOpacity>
          </View>

          {createdResult ? (
            <View style={styles.resultBox}>
              <Ionicons name="link-outline" size={28} color={Colors.primary} />
              <Text style={styles.resultTitle}>Usuario creado: {createdResult.member.name}</Text>
              <Text style={styles.resultDesc}>
                No se envió correo automático. Comparte o abre este enlace para que el usuario restaure su contraseña:
              </Text>
              <Text style={styles.linkText} selectable>
                {createdResult.activationLink}
              </Text>
              <View style={styles.actions}>
                {createdResult.activationLink && (
                  <Button
                    label="Abrir enlace"
                    variant="primary"
                    onPress={() => void Linking.openURL(createdResult.activationLink!)}
                    style={styles.btnFlex}
                  />
                )}
                <Button
                  label="Cerrar"
                  variant="outline"
                  onPress={handleClose}
                  style={styles.btnFlex}
                />
              </View>
            </View>
          ) : (
            <>
              {errorMsg && (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={18} color={Colors.dangerDark} />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              <ScrollView
                contentContainerStyle={styles.form}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <UserProfileFields
                  values={form}
                  onChange={handleFieldChange}
                  documentTypes={documentTypes}
                  departments={departments}
                  cities={cities}
                  loadingCities={loadingCities}
                  showEmail
                  isWideOverride
                  testIDPrefix="create-user"
                  extraIdentificationSlot={
                    <View style={{ zIndex: 30 }}>
                      <SearchableSelect
                        label="Rol en la empresa"
                        options={assignableRoles.map((r) => ({ value: r.id, label: r.name }))}
                        value={roleId}
                        placeholder="Selecciona un rol"
                        onChange={setRoleId}
                        testID="create-user-role"
                      />
                    </View>
                  }
                />

                <MemberAreaSelect value={area} onChange={setArea} testID="create-user-area" />

                <SelectChip
                  label="Estado"
                  selectedValue={activo ? 'active' : 'inactive'}
                  options={[
                    { value: 'active', label: 'Activo' },
                    { value: 'inactive', label: 'Inactivo' },
                  ]}
                  onSelect={(v) => setActivo(v === 'active')}
                />

                {(form.email ?? '').trim().length > 0 && (
                  <SelectChip
                    label="Invitación / Restauración"
                    selectedValue={sendInvitation ? 'send' : 'skip'}
                    options={[
                      { value: 'send', label: 'Enviar correo o generar enlace' },
                      { value: 'skip', label: 'Solo crear con clave inicial' },
                    ]}
                    onSelect={(v) => setSendInvitation(v === 'send')}
                  />
                )}
              </ScrollView>

              <View style={styles.actions}>
                <Button label="Cancelar" variant="outline" onPress={handleClose} disabled={loading} style={styles.btnFlex} />
                <Button label="Crear Usuario" variant="primary" loading={loading} onPress={() => void handleSubmit()} style={styles.btnFlex} />
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.backdrop,
  },
  sheet: {
    width: '100%',
    maxWidth: 720,
    maxHeight: '90%',
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.modal,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTexts: { flex: 1 },
  title: { ...Typography.title, color: Colors.secondary },
  subtitle: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  closeBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    margin: Spacing.md,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    backgroundColor: Colors.dangerLight,
  },
  errorText: { ...Typography.caption, color: Colors.dangerDark, flex: 1 },
  form: { padding: Spacing.lg, gap: Spacing.md },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  btnFlex: { flex: 1 },
  resultBox: { padding: Spacing.lg, gap: Spacing.md, alignItems: 'center' },
  resultTitle: { ...Typography.title, color: Colors.secondary, textAlign: 'center' },
  resultDesc: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center' },
  linkText: {
    ...Typography.caption,
    color: Colors.infoHover,
    backgroundColor: Colors.infoLight,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    width: '100%',
  },
});
