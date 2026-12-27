// src/components/AppHeader.tsx
// Cabecera global de ObraFlow: marca/tenant autenticado y menú desplegable de cuenta.
import { NotificationsBell } from '@/features/notifications/NotificationsBell';
import React, { useState } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { NavigationSidebar } from '@/components/NavigationSidebar';
import { ActionSheetMenu, type ActionSheetItem } from '@/components/ui/ActionSheetMenu';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Colors, Spacing, Radii, Shadows } from '@/theme/tokens';
import { useAuthStore } from '@/stores/auth-store';

function getInitials(name?: string | null, fallback = 'OF'): string {
  if (!name) return fallback;
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppHeader({ showNavigationMenu = false }: { showNavigationMenu?: boolean }) {
  const { user, activeTenant, logout } = useAuthStore();
  const [loggingOut, setLoggingOut] = useState(false);
  const canManageCompany = useAuthStore((s) => s.hasPermission('tenant.manage'));
  const canViewMargins = useAuthStore((s) => s.hasPermission('budgets.margins.view'));

  const avatarInitials = getInitials(user?.name, 'OF');
  const accountBadgeLabel = user?.isPlatformAdmin
    ? 'Super Admin'
    : activeTenant?.role
      ? activeTenant.role.charAt(0).toUpperCase() + activeTenant.role.slice(1)
      : 'Perfil';

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      router.replace('/login');
    } finally {
      setLoggingOut(false);
    }
  };

  const accountActions: ActionSheetItem[] = [
    {
      key: 'view-profile',
      label: 'Ver perfil',
      icon: 'person-circle-outline',
      onPress: () => router.push('/profile'),
    },
    ...(canManageCompany
      ? [
          {
            key: 'company-profile',
            label: 'Datos de la empresa',
            icon: 'business-outline' as const,
            onPress: () => router.push('/company'),
          },
        ]
      : []),
    {
      key: 'logout',
      label: loggingOut ? 'Cerrando sesión...' : 'Cerrar sesión',
      icon: 'log-out-outline',
      destructive: true,
      disabled: loggingOut,
      onPress: () => void handleLogout(),
    },
  ];

  return (
    <View style={styles.headerContainer} testID="app-header">
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.headerContent}>
          {showNavigationMenu && <NavigationSidebar compact />}
          <View style={styles.brandContainer}>
            <BrandLogo variant="light" width={112} testID="app-header-logo" />
            <View style={styles.brandTexts}>
              <View style={styles.brandTitleRow}>
                {activeTenant?.name ? (
                  <View style={styles.tenantChip}>
                    <Text style={styles.tenantChipText} numberOfLines={1}>
                      {activeTenant.name}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>

          {canViewMargins && <NotificationsBell />}
          <ActionSheetMenu
            testID="header-account-menu"
            accessibilityLabel="Abrir menú de usuario"
            title={user?.name ?? undefined}
            actions={accountActions}
            trigger={
              <View
                style={[styles.roleButton, { borderColor: Colors.primary }]}
                testID="header-account-role-btn"
              >
                <View style={[styles.roleAvatar, { backgroundColor: Colors.primary }]}>
                  <Text style={styles.roleAvatarText}>{avatarInitials}</Text>
                </View>
                <View style={styles.roleInfo}>
                  <Text style={styles.roleLabel}>{accountBadgeLabel}</Text>
                </View>
                <Ionicons name="chevron-down" size={14} color={Colors.primary} />
              </View>
            }
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    ...Shadows.card,
  },
  safeArea: {
    backgroundColor: Colors.surface,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  brandTexts: {
    flex: 1,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  tenantChip: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.sm,
    maxWidth: 140,
  },
  tenantChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  roleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1.5,
    borderRadius: Radii.full,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 10,
    gap: 6,
    minHeight: 36,
  },
  roleAvatar: {
    width: 26,
    height: 26,
    borderRadius: Radii.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  roleAvatarText: {
    color: Colors.textInverse,
    fontSize: 10,
    fontWeight: '800',
  },
  roleInfo: {
    justifyContent: 'center',
  },
  roleLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
});
