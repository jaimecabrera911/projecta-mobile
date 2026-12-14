// src/components/platform/TenantUserDetailModal.tsx
// Modal para ver y editar los datos completos de un usuario del tenant activo.
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { ApiError } from '@/lib/api-client';
import { authApi } from '@/lib/auth-api';
import {
  platformApi,
  type TenantMember,
  type TenantRole,
  type UpdateTenantMemberRequest,
} from '@/lib/platform-api';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export interface TenantUserDetailModalProps {
  visible: boolean;
  member: TenantMember | null;
  roles: TenantRole[];
  isCurrentUser: boolean;
  canEdit: boolean;
  onClose: () => void;
  onLoadDetail: (userId: string) => Promise<import('@/lib/platform-api').TenantMemberDetail>;
  onSave: (
    userId: string,
    payload: UpdateTenantMemberRequest
  ) => Promise<import('@/lib/platform-api').TenantMemberDetail>;
  onSendPasswordReset?: (
    userId: string
  ) => Promise<{ emailSent: boolean; resetLink: string }>;
}

export function TenantUserDetailModal({
  visible,
  member,
  roles,
  isCurrentUser,
  canEdit,
  onClose,
  onLoadDetail,
  onSave,
  onSendPasswordReset,
}: TenantUserDetailModalProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const [primerNombre, setPrimerNombre] = useState('');
  const [segundoNombre, setSegundoNombre] = useState('');
  const [primerApellido, setPrimerApellido] = useState('');
  const [segundoApellido, setSegundoApellido] = useState('');
  const [tipoDocumento, setTipoDocumento] = useState('CC');
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [roleId, setRoleId] = useState('');
  const [razonSocial, setRazonSocial] = useState('');
  const [matriculaProfesional, setMatriculaProfesional] = useState('');
  const [especialidad, setEspecialidad] = useState('');
  const [departamentoId, setDepartamentoId] = useState('');
  const [ciudadId, setCiudadId] = useState('');
  const [direccion, setDireccion] = useState('');
  const [firmaUrl, setFirmaUrl] = useState('');
  const [activo, setActivo] = useState(true);

  const [docTypes, setDocTypes] = useState<Array<{ code: string; name: string }>>([]);
  const [departments, setDepartments] = useState<Array<{ id: string; name: string }>>([]);
  const [cities, setCities] = useState<Array<{ id: string; name: string }>>([]);

  const isOwner = member?.role.name.toLowerCase() === 'owner';
  const assignableRoles = roles.filter((r) => {
    const lower = r.name.toLowerCase();
    return lower !== 'owner' && lower !== 'member';
  });

  useEffect(() => {
    if (!visible || !member) return;
    let active = true;
    setLoading(true);
    setError(null);
    setResetMessage(null);

    Promise.all([
      onLoadDetail(member.userId),
      platformApi.listDocumentTypes().catch(() => []),
      authApi.listPublicDepartments().catch(() => []),
    ])
      .then(([detail, docList, deptList]) => {
        if (!active) return;
        setPrimerNombre(detail.primerNombre ?? '');
        setSegundoNombre(detail.segundoNombre ?? '');
        setPrimerApellido(detail.primerApellido ?? '');
        setSegundoApellido(detail.segundoApellido ?? '');
        setTipoDocumento(detail.tipoDocumento ?? 'CC');
        setNumeroDocumento(detail.numeroDocumento ?? '');
        setEmail(detail.email ?? '');
        setTelefono(detail.telefono ?? '');
        setRoleId(detail.role.id);
        setRazonSocial(detail.razonSocial ?? '');
        setMatriculaProfesional(detail.matriculaProfesional ?? '');
        setEspecialidad(detail.especialidad ?? '');
        setDepartamentoId(detail.departamentoId ?? '');
        setCiudadId(detail.ciudadId ?? '');
        setDireccion(detail.direccion ?? '');
        setFirmaUrl(detail.firmaUrl ?? '');
        setActivo(detail.activo);
        setDocTypes(docList);
        setDepartments(deptList);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'No pudimos cargar los detalles del usuario.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [visible, member, onLoadDetail]);

  useEffect(() => {
    if (!departamentoId) {
      setCities([]);
      return;
    }
    let active = true;
    authApi
      .listPublicCities(departamentoId)
      .then((list) => {
        if (active) setCities(list);
      })
      .catch(() => {
        if (active) setCities([]);
      });
    return () => {
      active = false;
    };
  }, [departamentoId]);

  const handleSave = async () => {
    if (!member || !canEdit || saving) return;
    if (!primerNombre.trim() || !primerApellido.trim()) {
      setError('El primer nombre y el primer apellido son obligatorios.');
      return;
    }
    if (!tipoDocumento.trim() || !numeroDocumento.trim()) {
      setError('El tipo y número de documento son obligatorios.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave(member.userId, {
        primerNombre: primerNombre.trim(),
        segundoNombre: segundoNombre.trim() || null,
        primerApellido: primerApellido.trim(),
        segundoApellido: segundoApellido.trim() || null,
        tipoDocumento: tipoDocumento.trim(),
        numeroDocumento: numeroDocumento.trim(),
        email: email.trim() || null,
        telefono: telefono.trim() || null,
        roleId: !isOwner && !isCurrentUser && roleId ? roleId : undefined,
        razonSocial: razonSocial.trim() || null,
        matriculaProfesional: matriculaProfesional.trim() || null,
        especialidad: especialidad.trim() || null,
        departamentoId: departamentoId.trim() || null,
        ciudadId: ciudadId.trim() || null,
        direccion: direccion.trim() || null,
        firmaUrl: firmaUrl.trim() || null,
        activo: !isOwner && !isCurrentUser ? activo : undefined,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No pudimos actualizar el usuario.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSendReset = async () => {
    if (!member || !onSendPasswordReset || sendingReset) return;
    setError(null);
    setResetMessage(null);
    setSendingReset(true);
    try {
      const res = await onSendPasswordReset(member.userId);
      setResetMessage(
        res.emailSent
          ? 'Enlace de restablecimiento enviado al correo del usuario.'
          : `Enlace generado: ${res.resetLink}`
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo enviar el enlace de contraseña.'
      );
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerTexts}>
              <Text style={styles.title}>
                {canEdit ? 'Ver / Editar Usuario' : 'Detalle de Usuario'}
              </Text>
              {member && (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {member.name} · {member.role.name}
                </Text>
              )}
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              testID="tenant-user-detail-close"
            >
              <Ionicons name="close" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={styles.loadingText}>Cargando datos del usuario...</Text>
            </View>
          ) : (
            <ScrollView
              style={styles.body}
              contentContainerStyle={styles.bodyContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.row}>
                <View style={styles.col}>
                  <Input
                    label="Primer nombre"
                    value={primerNombre}
                    onChangeText={setPrimerNombre}
                    editable={canEdit}
                    required
                    testID="edit-user-primer-nombre"
                  />
                </View>
                <View style={styles.col}>
                  <Input
                    label="Segundo nombre"
                    value={segundoNombre}
                    onChangeText={setSegundoNombre}
                    editable={canEdit}
                    testID="edit-user-segundo-nombre"
                  />
                </View>
              </View>

              <View style={styles.row}>
                <View style={styles.col}>
                  <Input
                    label="Primer apellido"
                    value={primerApellido}
                    onChangeText={setPrimerApellido}
                    editable={canEdit}
                    required
                    testID="edit-user-primer-apellido"
                  />
                </View>
                <View style={styles.col}>
                  <Input
                    label="Segundo apellido"
                    value={segundoApellido}
                    onChangeText={setSegundoApellido}
                    editable={canEdit}
                    testID="edit-user-segundo-apellido"
                  />
                </View>
              </View>

              <SearchableSelect
                label="Tipo de documento"
                options={docTypes.map((d) => ({ value: d.code, label: d.name }))}
                value={tipoDocumento}
                placeholder="Selecciona tipo de documento"
                onChange={setTipoDocumento}
                disabled={!canEdit}
                testID="edit-user-tipo-documento"
              />

              <View style={styles.row}>
                <View style={styles.col}>
                  <Input
                    label="Número de documento"
                    value={numeroDocumento}
                    onChangeText={setNumeroDocumento}
                    editable={canEdit}
                    required
                    testID="edit-user-numero-documento"
                  />
                </View>
                <View style={styles.col}>
                  <Input
                    label="Teléfono / Celular"
                    value={telefono}
                    onChangeText={setTelefono}
                    editable={canEdit}
                    keyboardType="phone-pad"
                    testID="edit-user-telefono"
                  />
                </View>
              </View>

              <Input
                label="Correo electrónico"
                value={email}
                onChangeText={setEmail}
                editable={canEdit}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="Opcional"
                testID="edit-user-email"
              />

              {!isOwner && (
                <SearchableSelect
                  label="Rol en la empresa"
                  options={assignableRoles.map((r) => ({ value: r.id, label: r.name }))}
                  value={roleId}
                  placeholder="Selecciona un rol"
                  onChange={setRoleId}
                  disabled={!canEdit || isCurrentUser}
                  testID="edit-user-role"
                />
              )}

              <Input
                label="Razón social"
                value={razonSocial}
                onChangeText={setRazonSocial}
                editable={canEdit}
                testID="edit-user-razon-social"
              />

              <View style={styles.row}>
                <View style={styles.col}>
                  <Input
                    label="Matrícula profesional"
                    value={matriculaProfesional}
                    onChangeText={setMatriculaProfesional}
                    editable={canEdit}
                    testID="edit-user-matricula"
                  />
                </View>
                <View style={styles.col}>
                  <Input
                    label="Especialidad"
                    value={especialidad}
                    onChangeText={setEspecialidad}
                    editable={canEdit}
                    testID="edit-user-especialidad"
                  />
                </View>
              </View>

              <SearchableSelect
                label="Departamento"
                options={departments.map((d) => ({ value: d.id, label: d.name }))}
                value={departamentoId}
                placeholder="Selecciona departamento"
                onChange={(val) => {
                  setDepartamentoId(val);
                  setCiudadId('');
                }}
                disabled={!canEdit}
                testID="edit-user-departamento"
              />

              <SearchableSelect
                label="Ciudad"
                options={cities.map((c) => ({ value: c.id, label: c.name }))}
                value={ciudadId}
                placeholder={
                  departamentoId
                    ? 'Selecciona ciudad'
                    : 'Selecciona primero un departamento'
                }
                onChange={setCiudadId}
                disabled={!canEdit || !departamentoId}
                testID="edit-user-ciudad"
              />

              <Input
                label="Dirección"
                value={direccion}
                onChangeText={setDireccion}
                editable={canEdit}
                testID="edit-user-direccion"
              />

              <Input
                label="URL de firma"
                value={firmaUrl}
                onChangeText={setFirmaUrl}
                editable={canEdit}
                autoCapitalize="none"
                testID="edit-user-firma-url"
              />

              {!isOwner && !isCurrentUser && (
                <View style={styles.switchRow}>
                  <View style={styles.switchTexts}>
                    <Text style={styles.switchLabel}>Usuario activo</Text>
                    <Text style={styles.switchHint}>
                      Si está inactivo, no podrá iniciar sesión ni usar la plataforma.
                    </Text>
                  </View>
                  <Switch
                    value={activo}
                    onValueChange={setActivo}
                    disabled={!canEdit}
                    trackColor={{ false: Colors.border, true: Colors.primary }}
                    testID="edit-user-activo-switch"
                  />
                </View>
              )}

              {canEdit && onSendPasswordReset && Boolean(email.trim()) && (
                <Button
                  label="Enviar enlace de restablecimiento"
                  variant="outline"
                  size="sm"
                  loading={sendingReset}
                  onPress={() => void handleSendReset()}
                  icon={<Ionicons name="key-outline" size={16} color={Colors.secondary} />}
                  testID="edit-user-reset-password-btn"
                />
              )}

              {resetMessage && (
                <View style={styles.successBox}>
                  <Text style={styles.successText} selectable>
                    {resetMessage}
                  </Text>
                </View>
              )}

              {error && (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={16} color={Colors.dangerDark} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}
            </ScrollView>
          )}

          <View style={styles.footer}>
            <Button
              label="Cerrar"
              variant="outline"
              onPress={onClose}
              style={styles.footerBtn}
            />
            {canEdit && !loading && (
              <Button
                label="Guardar cambios"
                variant="primary"
                loading={saving}
                disabled={saving}
                onPress={() => void handleSave()}
                style={styles.footerBtn}
                testID="edit-user-save-btn"
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  sheet: {
    width: '100%',
    maxWidth: 620,
    maxHeight: '90%',
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTexts: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...Typography.title,
    color: Colors.secondary,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceSubtle,
  },
  loadingBox: {
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  loadingText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  col: {
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
    marginTop: Spacing.xs,
  },
  switchTexts: {
    flex: 1,
    gap: 2,
  },
  switchLabel: {
    ...Typography.bodyBold,
    color: Colors.text,
  },
  switchHint: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: Radii.md,
    padding: Spacing.sm,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.dangerDark,
    flex: 1,
  },
  successBox: {
    backgroundColor: Colors.successLight,
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: Radii.md,
    padding: Spacing.sm,
  },
  successText: {
    ...Typography.caption,
    color: Colors.successDark,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  footerBtn: {
    minWidth: 120,
  },
});
