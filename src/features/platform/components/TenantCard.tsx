// src/components/platform/TenantCard.tsx
// Tarjeta individual de Tenant para el módulo Super Admin con controles >= 48dp (Operate Mode).
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { PlatformTenant } from '@/lib/platform-api';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export interface TenantCardProps {
  tenant: PlatformTenant;
  isCurrentActiveTenant?: boolean;
  canEnterTenant?: boolean;
  onToggleStatus: (tenant: PlatformTenant) => void;
  onEnterTenant?: (tenant: PlatformTenant) => void;
  onPressDetail?: (tenant: PlatformTenant) => void;
  testID?: string;
}

export function TenantCard({
  tenant,
  isCurrentActiveTenant = false,
  canEnterTenant = false,
  onToggleStatus,
  onEnterTenant,
  onPressDetail,
  testID = `tenant-card-${tenant.id}`,
}: TenantCardProps) {
  const isActive = tenant.status === 'active';
  const createdStr = new Date(tenant.createdAt).toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <TouchableOpacity
      activeOpacity={onPressDetail ? 0.85 : 1}
      disabled={!onPressDetail}
      onPress={() => onPressDetail?.(tenant)}
      style={styles.card}
      testID={testID}
    >
      <View style={styles.topRow}>
        <View style={styles.iconBox}>
          <Ionicons name="business" size={20} color={Colors.secondary} />
        </View>

        <View style={styles.infoBlock}>
          <View style={styles.titleRow}>
            <Text style={styles.tenantName} numberOfLines={1}>
              {tenant.name}
            </Text>
            {isCurrentActiveTenant && (
              <View style={styles.currentBadge}>
                <Text style={styles.currentBadgeText}>SESIÓN ACTUAL</Text>
              </View>
            )}
          </View>
          <View style={styles.metaRow}>
            <Ionicons name="people-outline" size={13} color={Colors.textMuted} />
            <Text style={styles.metaText}>
              {tenant.memberCount ?? 0} {tenant.memberCount === 1 ? 'miembro' : 'miembros'}
            </Text>
            <Text style={styles.dot}>·</Text>
            <Ionicons name="calendar-outline" size={13} color={Colors.textMuted} />
            <Text style={styles.metaText}>{createdStr}</Text>
          </View>
        </View>

        <View
          style={[
            styles.statusPill,
            isActive ? styles.statusActivePill : styles.statusSuspendedPill,
          ]}
        >
          <Text
            style={[
              styles.statusPillText,
              isActive ? styles.statusActiveText : styles.statusSuspendedText,
            ]}
          >
            {isActive ? 'ACTIVO' : 'SUSPENDIDO'}
          </Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        {canEnterTenant && !isCurrentActiveTenant && onEnterTenant && isActive ? (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => onEnterTenant(tenant)}
            style={styles.enterBtn}
            accessibilityRole="button"
            accessibilityLabel={`Cambiar sesión al tenant ${tenant.name}`}
            testID={`${testID}-enter-btn`}
          >
            <Ionicons name="swap-horizontal-outline" size={16} color={Colors.infoHover} />
            <Text style={styles.enterBtnText}>Cambiar a Empresa</Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.idPreview} numberOfLines={1}>
            ID: {tenant.id.slice(0, 8)}...
          </Text>
        )}

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onToggleStatus(tenant)}
          style={[
            styles.toggleBtn,
            isActive ? styles.suspendBtn : styles.reactivateBtn,
          ]}
          accessibilityRole="button"
          accessibilityLabel={
            isActive ? `Suspender tenant ${tenant.name}` : `Reactivar tenant ${tenant.name}`
          }
          testID={`${testID}-toggle-status-btn`}
        >
          <Ionicons
            name={isActive ? 'pause-circle-outline' : 'play-circle-outline'}
            size={17}
            color={isActive ? Colors.dangerDark : Colors.successDark}
          />
          <Text
            style={[
              styles.toggleBtnText,
              isActive ? styles.suspendBtnText : styles.reactivateBtnText,
            ]}
          >
            {isActive ? 'Suspender' : 'Reactivar'}
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.md,
    ...Shadows.card,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBlock: {
    flex: 1,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    flexWrap: 'wrap',
  },
  tenantName: {
    ...Typography.title,
    fontSize: 15.5,
    color: Colors.secondary,
  },
  currentBadge: {
    backgroundColor: Colors.infoLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.xs,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  currentBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: Colors.infoHover,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexWrap: 'wrap',
  },
  metaText: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  dot: {
    color: Colors.textLight,
    marginHorizontal: 2,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  statusActivePill: {
    backgroundColor: Colors.successLight,
  },
  statusSuspendedPill: {
    backgroundColor: Colors.dangerLight,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  statusActiveText: {
    color: Colors.successDark,
  },
  statusSuspendedText: {
    color: Colors.dangerDark,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceSubtle,
  },
  idPreview: {
    ...Typography.caption,
    color: Colors.textLight,
    fontFamily: 'monospace',
  },
  enterBtn: {
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.infoLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  enterBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.infoHover,
  },
  toggleBtn: {
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  suspendBtn: {
    backgroundColor: Colors.dangerLight,
    borderColor: '#FCA5A5',
  },
  reactivateBtn: {
    backgroundColor: Colors.successLight,
    borderColor: '#A7F3D0',
  },
  toggleBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  suspendBtnText: {
    color: Colors.dangerDark,
  },
  reactivateBtnText: {
    color: Colors.successDark,
  },
});
