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
import { Input } from '@/components/ui/Input';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { SelectChip } from '@/components/ui/SelectChip';
import { ApiError } from '@/lib/api-client';
import { crmApi } from '@/lib/crm-api';
import {
  platformApi,
  type CreateTenantUserRequest,
  type CreateTenantUserResponse,
  type DocumentType,
  type TenantRole,
} from '@/lib/platform-api';
import { usePlatformStore } from '@/stores/platform-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

const FALLBACK_DOC_TYPES: Array<{ value: string; label: string }> = [
  { value: 'CC', label: 'Cédula de Ciudadanía (CC)' },
  { value: 'CE', label: 'Cédula de Extranjería (CE)' },
  { value: 'NIT', label: 'NIT' },
  { value: 'PASAPORTE', label: 'Pasaporte' },
  { value: 'TI', label: 'Tarjeta de Identidad (TI)' },
];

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
    return lower !== 'owner' && lower !== 'member';
  });
  const defaultRoleId =
    assignableRoles.find((r) => !r.isSystem)?.id ??
    assignableRoles[0]?.id ??
    '';

  const [primerNombre, setPrimerNombre] = useState('');
  const [segundoNombre, setSegundoNombre] = useState('');
  const [primerApellido, setPrimerApellido] = useState('');
  const [segundoApellido, setSegundoApellido] = useState('');
  const [tipoDocumento, setTipoDocumento] = useState<DocumentType>('CC');
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [razonSocial, setRazonSocial] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [roleId, setRoleId] = useState(defaultRoleId);
  const [matriculaProfesional, setMatriculaProfesional] = useState('');
  const [especialidad, setEspecialidad] = useState('');
  const [departamentoId, setDepartamentoId] = useState('');
  const [ciudadId, setCiudadId] = useState('');
  const [direccion, setDireccion] = useState('');
  const [firmaUrl, setFirmaUrl] = useState('');
  const [activo, setActivo] = useState(true);
  const [sendInvitation, setSendInvitation] = useState(true);

  const [documentTypes, setDocumentTypes] =
    useState<Array<{ value: string; label: string }>>(FALLBACK_DOC_TYPES);
  const [departments, setDepartments] = useState<Array<{ value: string; label: string }>>([]);
  const [cities, setCities] = useState<Array<{ value: string; label: string }>>([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<CreateTenantUserResponse | null>(null);

  useEffect(() => {
    if (!visible) return;
    setRoleId((prev) => prev || defaultRoleId);
    let cancelled = false;
    void crmApi
      .listDepartments()
      .then((res) => {
        if (!cancelled) {
          setDepartments(res.map((d) => ({ value: d.id, label: d.name })));
        }
      })
      .catch(() => {});
    void platformApi
      .listDocumentTypes()
      .then((res) => {
        if (!cancelled && res.length > 0) {
          setDocumentTypes(
            res.map((dt) => ({ value: dt.code, label: `${dt.name} (${dt.code})` }))
          );
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [visible, defaultRoleId]);

  useEffect(() => {
    setCiudadId('');
    if (!departamentoId) {
      setCities([]);
      return;
    }
    let cancelled = false;
    setLoadingCities(true);
    void crmApi
      .listCities(departamentoId)
      .then((res) => {
        if (!cancelled) {
          setCities(res.map((c) => ({ value: c.id, label: c.name })));
        }
      })
      .catch(() => {
        if (!cancelled) setCities([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingCities(false);
      });
    return () => {
      cancelled = true;
    };
  }, [departamentoId]);

  const resetForm = () => {
    setPrimerNombre('');
    setSegundoNombre('');
    setPrimerApellido('');
    setSegundoApellido('');
    setTipoDocumento('CC');
    setNumeroDocumento('');
    setRazonSocial('');
    setEmail('');
    setTelefono('');
    setRoleId(defaultRoleId);
    setMatriculaProfesional('');
    setEspecialidad('');
    setDepartamentoId('');
    setCiudadId('');
    setDireccion('');
    setFirmaUrl('');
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
    if (primerNombre.trim().length < 2) {
      setErrorMsg('El primer nombre debe tener al menos 2 caracteres.');
      return;
    }
    if (primerApellido.trim().length < 2) {
      setErrorMsg('El primer apellido debe tener al menos 2 caracteres.');
      return;
    }
    if (numeroDocumento.trim().length < 4) {
      setErrorMsg('El número de documento debe tener al menos 4 caracteres.');
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('El correo electrónico no es válido.');
      return;
    }
    if (!roleId) {
      setErrorMsg('Selecciona un rol para el usuario.');
      return;
    }

    const payload: CreateTenantUserRequest = {
      primerNombre: primerNombre.trim(),
      segundoNombre: segundoNombre.trim() || null,
      primerApellido: primerApellido.trim(),
      segundoApellido: segundoApellido.trim() || null,
      tipoDocumento,
      numeroDocumento: numeroDocumento.trim(),
      razonSocial: razonSocial.trim() || null,
      email: cleanEmail || null,
      telefono: telefono.trim() || null,
      roleId,
      matriculaProfesional: matriculaProfesional.trim() || null,
      especialidad: especialidad.trim() || null,
      departamentoId: departamentoId || null,
      ciudadId: ciudadId || null,
      direccion: direccion.trim() || null,
      firmaUrl: firmaUrl.trim() || null,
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
                <View style={styles.row2}>
                  <View style={styles.col}>
                    <Input label="Primer nombre" required value={primerNombre} onChangeText={setPrimerNombre} />
                  </View>
                  <View style={styles.col}>
                    <Input label="Segundo nombre" value={segundoNombre} onChangeText={setSegundoNombre} />
                  </View>
                </View>

                <View style={styles.row2}>
                  <View style={styles.col}>
                    <Input label="Primer apellido" required value={primerApellido} onChangeText={setPrimerApellido} />
                  </View>
                  <View style={styles.col}>
                    <Input label="Segundo apellido" value={segundoApellido} onChangeText={setSegundoApellido} />
                  </View>
                </View>

                <View style={{ zIndex: 40 }}>
                  <SearchableSelect
                    label="Tipo de documento"
                    options={documentTypes}
                    value={tipoDocumento}
                    placeholder="Selecciona tipo de documento"
                    onChange={setTipoDocumento}
                    testID="create-user-doc-type"
                  />
                </View>

                <View style={styles.row2}>
                  <View style={styles.col}>
                    <Input
                      label="Número de documento"
                      required
                      value={numeroDocumento}
                      onChangeText={setNumeroDocumento}
                      placeholder="10203040"
                    />
                  </View>
                  <View style={styles.col}>
                    <Input
                      label="Teléfono / Celular"
                      value={telefono}
                      onChangeText={setTelefono}
                      placeholder="3001234567"
                    />
                  </View>
                </View>

                <Input
                  label="Correo electrónico (opcional)"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Dejar vacío si no tiene correo"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />

                <Input
                  label="Razón social (opcional)"
                  value={razonSocial}
                  onChangeText={setRazonSocial}
                />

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

                <View style={styles.row2}>
                  <View style={styles.col}>
                    <Input
                      label="Matrícula profesional"
                      value={matriculaProfesional}
                      onChangeText={setMatriculaProfesional}
                    />
                  </View>
                  <View style={styles.col}>
                    <Input
                      label="Especialidad"
                      value={especialidad}
                      onChangeText={setEspecialidad}
                    />
                  </View>
                </View>

                <View style={{ zIndex: 20 }}>
                  <SearchableSelect
                    label="Departamento"
                    options={departments}
                    value={departamentoId}
                    placeholder="Selecciona departamento"
                    onChange={(val) => {
                      setDepartamentoId(val);
                      setCiudadId('');
                    }}
                    testID="create-user-department"
                  />
                </View>

                <View style={{ zIndex: 10 }}>
                  <SearchableSelect
                    label="Ciudad"
                    options={cities}
                    value={ciudadId}
                    disabled={!departamentoId || loadingCities}
                    placeholder={
                      !departamentoId
                        ? 'Selecciona primero un departamento'
                        : loadingCities
                          ? 'Cargando ciudades...'
                          : 'Selecciona ciudad'
                    }
                    onChange={setCiudadId}
                    testID="create-user-city"
                  />
                </View>

                <Input label="Dirección" value={direccion} onChangeText={setDireccion} />
                <Input label="URL de firma (opcional)" value={firmaUrl} onChangeText={setFirmaUrl} autoCapitalize="none" />

                <SelectChip
                  label="Estado"
                  selectedValue={activo ? 'active' : 'inactive'}
                  options={[
                    { value: 'active', label: 'Activo' },
                    { value: 'inactive', label: 'Inactivo' },
                  ]}
                  onSelect={(v) => setActivo(v === 'active')}
                />

                {email.trim().length > 0 && (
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
    maxWidth: 680,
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
  form: { padding: Spacing.lg, gap: Spacing.sm },
  row2: { flexDirection: 'row', gap: Spacing.sm },
  col: { flex: 1 },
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
