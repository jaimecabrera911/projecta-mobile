// src/components/platform/InviteUserModal.tsx
// Modal para crear/invitar un usuario al tenant activo vía POST /members/invitations.
import { RoleModulesPreview } from './RoleModulesPreview';
import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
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
import { MemberAreaSelect } from '@/features/users/components/MemberAreaSelect';
import type { MemberArea } from '@/features/users/member-areas';
import { ApiError } from '@/lib/api-client';
import type { TenantRole } from '@/lib/platform-api';
import { usePlatformStore } from '@/stores/platform-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export interface InviteUserModalProps {
  visible: boolean;
  activeTenantName: string;
  roles: TenantRole[];
  onClose: () => void;
  onInvited?: (email: string) => void;
  testID?: string;
}

export function InviteUserModal({
  visible,
  activeTenantName,
  roles,
  onClose,
  onInvited,
  testID = 'invite-user-modal',
}: InviteUserModalProps) {
  const inviteUser = usePlatformStore((s) => s.inviteUser);

  // El backend no permite invitar con rol 'owner' vía /members/invitations; tampoco exponemos 'member' al admin de tenant
  const assignableRoles = useMemo(
    () =>
      roles.filter((r) => {
        const lower = r.name.toLowerCase();
        return lower !== 'owner' && lower !== 'member' && r.active !== false;
      }),
    [roles]
  );

  const [email, setEmail] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [area, setArea] = useState<MemberArea | ''>('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveRoleId =
    selectedRoleId && assignableRoles.some((r) => r.id === selectedRoleId)
      ? selectedRoleId
      : assignableRoles[0]?.id || '';

  const handleClose = () => {
    setEmail('');
    setSelectedRoleId('');
    setArea('');
    setErrorMsg(null);
    onClose();
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Ingresa un correo electrónico válido.');
      return;
    }
    if (!effectiveRoleId) {
      setErrorMsg('Selecciona un rol disponible para el usuario.');
      return;
    }

    setLoading(true);
    try {
      await inviteUser({ email: cleanEmail, roleId: effectiveRoleId, area: area || null });
      onInvited?.(cleanEmail);
      handleClose();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errorCode === 'ALREADY_MEMBER') {
          setErrorMsg('Este usuario ya pertenece al tenant activo.');
        } else if (err.errorCode === 'INVITATION_PENDING') {
          setErrorMsg('Ya existe una invitación pendiente para este correo.');
        } else if (err.errorCode === 'RATE_LIMITED') {
          setErrorMsg('Límite de invitaciones por hora alcanzado. Intenta más tarde.');
        } else if (Array.isArray(err.details) && err.details.length > 0) {
          setErrorMsg(err.details.map((d) => d.message).join('. '));
        } else {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg('No se pudo enviar la invitación.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
          testID={`${testID}-backdrop`}
        />
        <View style={styles.sheet} testID={testID}>
          <View style={styles.headerRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="person-add-outline" size={20} color={Colors.infoHover} />
            </View>
            <View style={styles.headerTexts}>
              <Text style={styles.title}>Invitar / Crear Usuario</Text>
              <Text style={styles.subtitle}>
                Empresa destino: <Text style={styles.bold}>{activeTenantName}</Text>
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Cerrar modal de invitación"
              testID={`${testID}-close-btn`}
            >
              <Ionicons name="close" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {errorMsg && (
              <View style={styles.errorBanner} testID={`${testID}-error`}>
                <Ionicons name="alert-circle" size={18} color={Colors.dangerDark} />
                <Text style={styles.errorBannerText}>{errorMsg}</Text>
              </View>
            )}

            <Input
              label="Correo electrónico del usuario"
              required
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="residente@obraflow.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              helper="Recibirá un enlace válido por 7 días para activar o vincular su cuenta."
              leftAccessory={<Ionicons name="mail-outline" size={18} color={Colors.textMuted} />}
              testID={`${testID}-email-input`}
            />

            <Text style={styles.rolesLabel}>Rol a asignar *</Text>
            {assignableRoles.length === 0 ? (
              <View style={styles.emptyRolesBox}>
                <Ionicons name="information-circle-outline" size={18} color={Colors.textMuted} />
                <Text style={styles.emptyRolesText}>
                  No hay roles disponibles cargados en el tenant activo.
                </Text>
              </View>
            ) : (
              <View style={styles.rolesList}>
                {assignableRoles.map((role) => {
                  const isSelected = role.id === effectiveRoleId;
                  return (
                    <TouchableOpacity
                      key={role.id}
                      activeOpacity={0.8}
                      onPress={() => setSelectedRoleId(role.id)}
                      style={[
                        styles.roleOption,
                        isSelected && styles.roleOptionSelected,
                      ]}
                      accessibilityRole="button"
                      testID={`${testID}-role-${role.id}`}
                    >
                      <View style={styles.roleOptionTop}>
                        <Text
                          style={[
                            styles.roleName,
                            isSelected && styles.roleNameSelected,
                          ]}
                        >
                          {role.name}
                        </Text>
                        <View style={styles.permsPill}>
                          <Text style={styles.permsPillText}>
                            {role.permissions.length} permisos
                          </Text>
                        </View>
                      </View>
                      {role.description ? (
                        <Text style={styles.roleDesc}>{role.description}</Text>
                      ) : null}
                      {isSelected && <RoleModulesPreview testID={`${testID}-preview`} permissions={role.permissions} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <MemberAreaSelect value={area} onChange={setArea} testID={`${testID}-area`} />

            <View style={styles.actionsRow}>
              <Button
                label="Cancelar"
                variant="outline"
                onPress={handleClose}
                style={styles.cancelBtn}
                testID={`${testID}-cancel-btn`}
              />
              <Button
                label="Enviar Invitación"
                variant="primary"
                loading={loading}
                disabled={assignableRoles.length === 0}
                onPress={handleSubmit}
                style={styles.submitBtn}
                icon={<Ionicons name="send-outline" size={16} color={Colors.textInverse} />}
                testID={`${testID}-submit-btn`}
              />
            </View>
          </ScrollView>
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
    padding: Spacing.lg,
  },
  sheet: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '90%',
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.modal,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: Radii.lg,
    backgroundColor: Colors.infoLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTexts: {
    flex: 1,
  },
  title: {
    ...Typography.headline,
    fontSize: 18,
    color: Colors.secondary,
    marginBottom: 2,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  bold: {
    fontWeight: '700',
    color: Colors.secondary,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: Radii.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  errorBannerText: {
    ...Typography.caption,
    color: Colors.dangerDark,
    fontWeight: '600',
    flex: 1,
  },
  rolesLabel: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  rolesList: {
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  roleOption: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    padding: Spacing.md,
    backgroundColor: Colors.surface,
    minHeight: 48,
  },
  roleOptionSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  roleOptionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  roleName: {
    ...Typography.bodyBold,
    color: Colors.secondary,
    textTransform: 'capitalize',
  },
  roleNameSelected: {
    color: Colors.primaryHover,
  },
  permsPill: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  permsPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  roleDesc: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  emptyRolesBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    marginBottom: Spacing.md,
  },
  emptyRolesText: {
    ...Typography.caption,
    color: Colors.textMuted,
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  cancelBtn: {
    flex: 1,
  },
  submitBtn: {
    flex: 2,
  },
});
