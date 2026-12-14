// src/components/platform/InvitationCard.tsx
// Tarjeta individual de invitación pendiente del tenant activo con expiración y cancelación (>= 48dp).
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { PendingInvitation } from '@/lib/platform-api';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export interface InvitationCardProps {
  invitation: PendingInvitation;
  canCancel?: boolean;
  onCancel?: (invitation: PendingInvitation) => void;
  testID?: string;
}

const EXPIRING_SOON_MS = 48 * 60 * 60 * 1000;

export function isInvitationExpiringSoon(expiresAt: string, nowMs = Date.now()): boolean {
  const diff = new Date(expiresAt).getTime() - nowMs;
  return diff > 0 && diff <= EXPIRING_SOON_MS;
}

function formatExpirationLabel(expiresAt: string): string {
  const expDate = new Date(expiresAt);
  const diffMs = expDate.getTime() - Date.now();
  const dateStr = expDate.toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  if (diffMs <= 0) {
    return `Expirada (${dateStr})`;
  }
  const hoursLeft = Math.ceil(diffMs / (60 * 60 * 1000));
  if (hoursLeft < 24) {
    return `Expira en ${hoursLeft}h (${dateStr})`;
  }
  const daysLeft = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  return `Expira en ${daysLeft}d (${dateStr})`;
}

export function InvitationCard({
  invitation,
  canCancel = true,
  onCancel,
  testID = `invitation-card-${invitation.id}`,
}: InvitationCardProps) {
  const expiringSoon = isInvitationExpiringSoon(invitation.expiresAt);
  const createdStr = new Date(invitation.createdAt).toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.topRow}>
        <View style={[styles.iconBox, expiringSoon && styles.iconBoxExpiring]}>
          <Ionicons
            name={expiringSoon ? 'time-outline' : 'mail-outline'}
            size={20}
            color={expiringSoon ? Colors.dangerDark : Colors.warningDark}
          />
        </View>

        <View style={styles.infoBlock}>
          <Text style={styles.email} numberOfLines={1}>
            {invitation.email}
          </Text>
          <View style={styles.badgesRow}>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>{invitation.role.name}</Text>
            </View>
            <View style={[styles.statusBadge, expiringSoon && styles.statusBadgeExpiring]}>
              <Text style={[styles.statusBadgeText, expiringSoon && styles.statusBadgeTextExpiring]}>
                {expiringSoon ? 'POR EXPIRAR' : 'PENDIENTE'}
              </Text>
            </View>
          </View>
        </View>

        {canCancel && onCancel && (
          <TouchableOpacity
            onPress={() => onCancel(invitation)}
            style={styles.cancelBtn}
            accessibilityRole="button"
            accessibilityLabel={`Cancelar invitación de ${invitation.email}`}
            testID={`invitation-cancel-${invitation.id}`}
          >
            <Ionicons name="close-outline" size={20} color={Colors.dangerDark} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.metaBlock}>
        {invitation.invitedBy ? (
          <View style={styles.metaItem}>
            <Ionicons name="person-outline" size={13} color={Colors.textMuted} />
            <Text style={styles.metaText} numberOfLines={1}>
              Invitado por {invitation.invitedBy.name || invitation.invitedBy.email}
            </Text>
          </View>
        ) : null}

        <View style={styles.metaDatesRow}>
          <View style={styles.metaItem}>
            <Ionicons name="send-outline" size={12} color={Colors.textMuted} />
            <Text style={styles.metaText}>Enviada el {createdStr}</Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons
              name="hourglass-outline"
              size={12}
              color={expiringSoon ? Colors.dangerDark : Colors.textMuted}
            />
            <Text style={[styles.metaText, expiringSoon && styles.metaTextDanger]}>
              {formatExpirationLabel(invitation.expiresAt)}
            </Text>
          </View>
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
    gap: Spacing.sm,
    ...Shadows.card,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.warningLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxExpiring: {
    backgroundColor: Colors.dangerLight,
  },
  infoBlock: {
    flex: 1,
    gap: 5,
  },
  email: {
    ...Typography.bodyBold,
    color: Colors.secondary,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  roleBadge: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.secondary,
  },
  statusBadge: {
    backgroundColor: Colors.warningLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  statusBadgeExpiring: {
    backgroundColor: Colors.dangerLight,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.warningDark,
    letterSpacing: 0.3,
  },
  statusBadgeTextExpiring: {
    color: Colors.dangerDark,
  },
  cancelBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaBlock: {
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 4,
  },
  metaDatesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  metaTextDanger: {
    color: Colors.dangerDark,
    fontWeight: '700',
  },
});
