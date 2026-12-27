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
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import {
  UserProfileFields,
  type UserProfileFormValues,
} from '@/components/users/UserProfileFields';
import { MemberAreaSelect } from '@/features/users/components/MemberAreaSelect';
import type { MemberArea } from '@/features/users/member-areas';
import { useLocationCatalogs } from '@/hooks/use-location-catalogs';
import { ApiError } from '@/lib/api-client';
import type {
  TenantMember,
  TenantMemberDetail,
  TenantRole,
  UpdateTenantMemberRequest,
} from '@/lib/platform-api';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

const EMPTY_DETAIL_FORM: UserProfileFormValues = {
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

export interface TenantUserDetailModalProps {
  visible: boolean;
  member: TenantMember | null;
  roles: TenantRole[];
  isCurrentUser: boolean;
  canEdit: boolean;
  onClose: () => void;
  onLoadDetail: (userId: string) => Promise<TenantMemberDetail>;
  onSave: (
    userId: string,
    payload: UpdateTenantMemberRequest
  ) => Promise<TenantMemberDetail>;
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

  const [form, setForm] = useState<UserProfileFormValues>(EMPTY_DETAIL_FORM);
  const [roleId, setRoleId] = useState('');
  const [area, setArea] = useState<MemberArea | ''>('');
  const [activo, setActivo] = useState(true);

  const { documentTypes, departments, cities, loadingCities } = useLocationCatalogs({
    departamentoId: form.departamentoId,
    enabled: visible,
  });

  const isOwner = member?.role.name.toLowerCase() === 'owner';
  const assignableRoles = roles.filter((r) => {
    const lower = r.name.toLowerCase();
    return lower !== 'owner' && lower !== 'member' && (r.active !== false || r.id === member?.role.id);
  });

  useEffect(() => {
    if (!visible || !member) return;
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reinicia/carga estado al cambiar la entrada del efecto
    setLoading(true);
    setError(null);
    setResetMessage(null);

    onLoadDetail(member.userId)
      .then((detail) => {
        if (!active) return;
        setForm({
          primerNombre: detail.primerNombre ?? '',
          segundoNombre: detail.segundoNombre ?? '',
          primerApellido: detail.primerApellido ?? '',
          segundoApellido: detail.segundoApellido ?? '',
          tipoDocumento: detail.tipoDocumento ?? 'CC',
          numeroDocumento: detail.numeroDocumento ?? '',
          email: detail.email ?? '',
          telefono: detail.telefono ?? '',
          razonSocial: detail.razonSocial ?? '',
          matriculaProfesional: detail.matriculaProfesional ?? '',
          especialidad: detail.especialidad ?? '',
          departamentoId: detail.departamentoId ?? '',
          ciudadId: detail.ciudadId ?? '',
          direccion: detail.direccion ?? '',
          firmaUrl: detail.firmaUrl ?? '',
        });
        setRoleId(detail.role.id);
        setArea(detail.area ?? '');
        setActivo(detail.activo);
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

  const handleFieldChange = <K extends keyof UserProfileFormValues>(
    field: K,
    value: string
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (error) setError(null);
  };

  const handleSave = async () => {
    if (!member || !canEdit || saving) return;
    if (!form.primerNombre.trim() || !form.primerApellido.trim()) {
      setError('El primer nombre y el primer apellido son obligatorios.');
      return;
    }
    if (!form.tipoDocumento.trim() || !form.numeroDocumento.trim()) {
      setError('El tipo y número de documento son obligatorios.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave(member.userId, {
        primerNombre: form.primerNombre.trim(),
        segundoNombre: form.segundoNombre.trim() || null,
        primerApellido: form.primerApellido.trim(),
        segundoApellido: form.segundoApellido.trim() || null,
        tipoDocumento: form.tipoDocumento.trim(),
        numeroDocumento: form.numeroDocumento.trim(),
        email: (form.email ?? '').trim() || null,
        telefono: form.telefono.trim() || null,
        roleId: !isOwner && !isCurrentUser && roleId ? roleId : undefined,
        area: area || null,
        razonSocial: form.razonSocial.trim() || null,
        matriculaProfesional: form.matriculaProfesional.trim() || null,
        especialidad: form.especialidad.trim() || null,
        departamentoId: form.departamentoId.trim() || null,
        ciudadId: form.ciudadId.trim() || null,
        direccion: form.direccion.trim() || null,
        firmaUrl: form.firmaUrl.trim() || null,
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
              <UserProfileFields
                values={form}
                onChange={handleFieldChange}
                documentTypes={documentTypes}
                departments={departments}
                cities={cities}
                loadingCities={loadingCities}
                editable={canEdit}
                showEmail
                isWideOverride
                testIDPrefix="edit-user"
                extraIdentificationSlot={
                  !isOwner ? (
                    <View style={{ zIndex: 30 }}>
                      <SearchableSelect
                        label="Rol en la empresa"
                        options={assignableRoles.map((r) => ({ value: r.id, label: r.name }))}
                        value={roleId}
                        placeholder="Selecciona un rol"
                        onChange={setRoleId}
                        disabled={!canEdit || isCurrentUser}
                        testID="edit-user-role"
                      />
                    </View>
                  ) : null
                }
              />

              <MemberAreaSelect
                value={area}
                onChange={setArea}
                disabled={!canEdit}
                testID="edit-user-area"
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

              {canEdit && onSendPasswordReset && Boolean((form.email ?? '').trim()) && (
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
    maxWidth: 720,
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
    gap: Spacing.md,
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
