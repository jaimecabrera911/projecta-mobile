// src/components/platform/MemberCard.tsx
// Tarjeta de miembro del tenant activo con acciones de rol y remoción (>=48dp touch targets).
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { TenantMember } from '@/lib/platform-api';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export interface MemberCardProps {
  member: TenantMember;
  isCurrentUser?: boolean;
  canChangeRole?: boolean;
  canRemove?: boolean;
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
  canChangeRole = true,
  canRemove = true,
  onChangeRole,
  onRemove,
  testID = `member-card-${member.userId}`,
}: MemberCardProps) {
  const isOwner = member.role.name.toLowerCase() === 'owner';
  const joinedStr = new Date(member.joinedAt).toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.row}>
        <View style={styles.avatar}>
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
          </View>
          <Text style={styles.email} numberOfLines={1}>
            {member.email}
          </Text>
          <View style={styles.metaRow}>
            <View style={[styles.roleBadge, isOwner && styles.roleBadgeOwner]}>
              <Text style={[styles.roleBadgeText, isOwner && styles.roleBadgeOwnerText]}>
                {member.role.name}
              </Text>
            </View>
            <Text style={styles.joinedText}>Desde {joinedStr}</Text>
          </View>
        </View>

        {!isOwner && ((canChangeRole && !isCurrentUser) || canRemove) && (
          <View style={styles.actions}>
            {canChangeRole && !isCurrentUser && (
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

            {canRemove && (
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
        )}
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
  email: {
    ...Typography.caption,
    color: Colors.textSecondary,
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
    gap: Spacing.xs,
  },
  actionBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtn: {
    backgroundColor: Colors.dangerLight,
    borderColor: '#FCA5A5',
  },
});
