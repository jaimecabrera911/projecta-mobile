// src/components/platform/ChangeMemberRoleModal.tsx
// Modal para cambiar el rol de un miembro del tenant vía PATCH /members/{userId}.
import { RoleModulesPreview } from './RoleModulesPreview';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { ApiError } from '@/lib/api-client';
import type { TenantMember, TenantRole } from '@/lib/platform-api';
import { usePlatformStore } from '@/stores/platform-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export interface ChangeMemberRoleModalProps {
  visible: boolean;
  member: TenantMember | null;
  roles: TenantRole[];
  onClose: () => void;
  onUpdated?: (member: TenantMember) => void;
  testID?: string;
}

export function ChangeMemberRoleModal({
  visible,
  member,
  roles,
  onClose,
  onUpdated,
  testID = 'change-member-role-modal',
}: ChangeMemberRoleModalProps) {
  const updateMemberRole = usePlatformStore((s) => s.updateMemberRole);
  const assignableRoles = useMemo(
    () =>
      roles.filter((r) => {
        const lower = r.name.toLowerCase();
        return lower !== 'owner' && lower !== 'member' && r.active !== false;
      }),
    [roles]
  );

  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!visible || !member) return null;

  const effectiveRoleId =
    selectedRoleId && assignableRoles.some((r) => r.id === selectedRoleId)
      ? selectedRoleId
      : member.role.id;

  const handleClose = () => {
    setSelectedRoleId('');
    setErrorMsg(null);
    onClose();
  };

  const handleSave = async () => {
    if (!effectiveRoleId || effectiveRoleId === member.role.id) {
      handleClose();
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      const updated = await updateMemberRole(member.userId, effectiveRoleId);
      onUpdated?.(updated);
      handleClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('No se pudo actualizar el rol del miembro.');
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
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
          testID={`${testID}-backdrop`}
        />
        <View style={styles.sheet} testID={testID}>
          <View style={styles.headerRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="shield-half-outline" size={20} color={Colors.primary} />
            </View>
            <View style={styles.headerTexts}>
              <Text style={styles.title}>Cambiar Rol de Usuario</Text>
              <Text style={styles.subtitle}>
                {member.name} ({member.email})
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Cerrar modal"
              testID={`${testID}-close-btn`}
            >
              <Ionicons name="close" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          {errorMsg && (
            <View style={styles.errorBanner} testID={`${testID}-error`}>
              <Ionicons name="alert-circle" size={18} color={Colors.dangerDark} />
              <Text style={styles.errorBannerText}>{errorMsg}</Text>
            </View>
          )}

          <ScrollView style={styles.rolesScroll} showsVerticalScrollIndicator={false}>
            {assignableRoles.map((role) => {
              const isSelected = role.id === effectiveRoleId;
              return (
                <TouchableOpacity
                  key={role.id}
                  activeOpacity={0.8}
                  onPress={() => setSelectedRoleId(role.id)}
                  style={[styles.roleOption, isSelected && styles.roleOptionSelected]}
                  accessibilityRole="button"
                  testID={`${testID}-role-${role.id}`}
                >
                  <View style={styles.roleOptionTop}>
                    <Text style={[styles.roleName, isSelected && styles.roleNameSelected]}>
                      {role.name}
                    </Text>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={18} color={Colors.primary} />
                    )}
                  </View>
                  <Text style={styles.roleDesc}>
                    {role.description || `${role.permissions.length} permisos asignados`}
                  </Text>
                  {isSelected && <RoleModulesPreview testID={`${testID}-preview`} permissions={role.permissions} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.actionsRow}>
            <Button
              label="Cancelar"
              variant="outline"
              onPress={handleClose}
              style={styles.cancelBtn}
              testID={`${testID}-cancel-btn`}
            />
            <Button
              label="Guardar Rol"
              variant="primary"
              loading={loading}
              onPress={handleSave}
              style={styles.submitBtn}
              testID={`${testID}-submit-btn`}
            />
          </View>
        </View>
      </View>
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
    maxWidth: 440,
    maxHeight: '85%',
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
    width: 40,
    height: 40,
    borderRadius: Radii.lg,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTexts: {
    flex: 1,
  },
  title: {
    ...Typography.headline,
    fontSize: 17,
    color: Colors.secondary,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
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
  rolesScroll: {
    maxHeight: 280,
    marginBottom: Spacing.md,
  },
  roleOption: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    padding: Spacing.md,
    marginBottom: Spacing.xs,
    minHeight: 52,
  },
  roleOptionSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  roleOptionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  roleName: {
    ...Typography.bodyBold,
    color: Colors.secondary,
    textTransform: 'capitalize',
  },
  roleNameSelected: {
    color: Colors.primaryHover,
  },
  roleDesc: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  cancelBtn: {
    flex: 1,
  },
  submitBtn: {
    flex: 2,
  },
});
