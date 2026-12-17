// src/components/platform/MemberCard.tsx
// Tarjeta de miembro del tenant activo con acciones de ver, editar, activar/desactivar, rol y remoción.
import { MEMBER_AREA_LABELS } from '@/features/users/member-areas';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { TenantMember } from '@/lib/platform-api';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export interface MemberCardProps {
  member: TenantMember;
  isCurrentUser?: boolean;
  canViewOrEdit?: boolean;
  canEdit?: boolean;
  canToggleStatus?: boolean;
  canChangeRole?: boolean;
  canRemove?: boolean;
  onViewOrEdit?: (member: TenantMember) => void;
  onToggleStatus?: (member: TenantMember) => void;
  onChangeRole: (member: TenantMember) => void;
  onRemove: (member: TenantMember) => void;
  testID?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MemberCard({
  member,
  isCurrentUser = false,
  canViewOrEdit = true,
  canEdit = true,
  canToggleStatus = true,
  canChangeRole = true,
  canRemove = true,
  onViewOrEdit,
  onToggleStatus,
  onChangeRole,
  onRemove,
  testID = `member-card-${member.userId}`,
}: MemberCardProps) {
  const isOwner = member.role.name.toLowerCase() === 'owner';
  const isInactive = member.activo === false;
  const joinedStr = new Date(member.joinedAt).toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const docAndPhone = [
    member.tipoDocumento && member.numeroDocumento
      ? `${member.tipoDocumento} ${member.numeroDocumento}`
      : member.numeroDocumento || null,
    member.telefono || null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={[styles.card, isInactive && styles.cardInactive]} testID={testID}>
      <View style={styles.row}>
        <View style={[styles.avatar, isInactive && styles.avatarInactive]}>
          <Text style={styles.avatarText}>{getInitials(member.name)}</Text>
        </View>

        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {member.name}
            </Text>
            {isCurrentUser && (
              <View style={styles.youBadge}>
                <Text style={styles.youBadgeText}>TÚ</Text>
              </View>
            )}
            {isInactive && (
              <View style={styles.inactiveBadge}>
                <Text style={styles.inactiveBadgeText}>INACTIVO</Text>
              </View>
            )}
          </View>
          <Text style={styles.email} numberOfLines={1}>
            {member.email || 'Sin correo (acceso por documento/celular)'}
          </Text>
          {docAndPhone.length > 0 && (
            <Text style={styles.subMeta} numberOfLines={1}>
              {docAndPhone}
            </Text>
          )}
          <View style={styles.metaRow}>
            <View style={[styles.roleBadge, isOwner && styles.roleBadgeOwner]}>
              <Text style={[styles.roleBadgeText, isOwner && styles.roleBadgeOwnerText]}>
                {member.role.name}
              </Text>
            </View>
            {member.area ? (
              <View style={styles.areaBadge} testID={`${testID}-area`}>
                <Text style={styles.areaBadgeText}>{MEMBER_AREA_LABELS[member.area]}</Text>
              </View>
            ) : null}
            <Text style={styles.joinedText}>Desde {joinedStr}</Text>
          </View>
        </View>

        <View style={styles.actions}>
          {canViewOrEdit && onViewOrEdit && (
            <TouchableOpacity
              onPress={() => onViewOrEdit(member)}
              style={styles.actionBtn}
              accessibilityRole="button"
              accessibilityLabel={`${canEdit ? 'Ver o editar' : 'Ver'} usuario ${member.name}`}
              testID={`${testID}-edit-btn`}
            >
              <Ionicons
                name={canEdit ? 'create-outline' : 'eye-outline'}
                size={18}
                color={Colors.secondary}
              />
            </TouchableOpacity>
          )}

          {!isOwner && !isCurrentUser && canToggleStatus && onToggleStatus && (
            <TouchableOpacity
              onPress={() => onToggleStatus(member)}
              style={[
                styles.actionBtn,
                isInactive ? styles.activateBtn : styles.deactivateBtn,
              ]}
              accessibilityRole="button"
              accessibilityLabel={
                isInactive
                  ? `Reactivar a ${member.name}`
                  : `Desactivar a ${member.name}`
              }
              testID={`${testID}-status-btn`}
            >
              <Ionicons
                name={isInactive ? 'play-circle-outline' : 'pause-circle-outline'}
                size={18}
                color={isInactive ? Colors.successDark : Colors.warningDark}
              />
            </TouchableOpacity>
          )}

          {!isOwner && !isCurrentUser && canChangeRole && (
            <TouchableOpacity
              onPress={() => onChangeRole(member)}
              style={styles.actionBtn}
              accessibilityRole="button"
              accessibilityLabel={`Cambiar rol de ${member.name}`}
              testID={`${testID}-role-btn`}
            >
              <Ionicons name="shield-outline" size={18} color={Colors.secondary} />
            </TouchableOpacity>
          )}

          {!isOwner && canRemove && (
            <TouchableOpacity
              onPress={() => onRemove(member)}
              style={[styles.actionBtn, styles.removeBtn]}
              accessibilityRole="button"
              accessibilityLabel={`Eliminar a ${member.name}`}
              testID={`${testID}-remove-btn`}
            >
              <Ionicons name="trash-outline" size={18} color={Colors.dangerDark} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Shadows.card,
  },
  cardInactive: {
    opacity: 0.78,
    backgroundColor: Colors.surfaceSubtle,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    backgroundColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInactive: {
    backgroundColor: Colors.textMuted,
  },
  avatarText: {
    color: Colors.textInverse,
    fontSize: 14,
    fontWeight: '800',
  },
  info: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  name: {
    ...Typography.bodyBold,
    color: Colors.secondary,
    fontSize: 14.5,
  },
  youBadge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.xs,
  },
  youBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: Colors.primaryHover,
  },
  inactiveBadge: {
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.xs,
  },
  inactiveBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: Colors.dangerDark,
  },
  email: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  subMeta: {
    ...Typography.caption,
    fontSize: 11.5,
    color: Colors.textMuted,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 4,
  },
  roleBadge: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  areaBadge: {
    backgroundColor: Colors.infoLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  areaBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.infoHover,
  },
  roleBadgeOwner: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primarySubtle,
  },
  roleBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'capitalize',
  },
  roleBadgeOwnerText: {
    color: Colors.primaryHover,
  },
  joinedText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textMuted,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    justifyContent: 'flex-end',
  },
  actionBtn: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deactivateBtn: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FCD34D',
  },
  activateBtn: {
    backgroundColor: Colors.successLight,
    borderColor: '#86EFAC',
  },
  removeBtn: {
    backgroundColor: Colors.dangerLight,
    borderColor: '#FCA5A5',
  },
});
