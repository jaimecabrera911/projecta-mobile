// src/components/AppHeader.tsx
// Cabecera global de ObraFlow: marca/tenant autenticado y menú desplegable de cuenta.
import React, { useState } from 'react';
import {
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DropdownMenu from 'zeego/dropdown-menu';
import { NavigationSidebar } from '@/components/NavigationSidebar';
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

          <DropdownMenu.Root>
            <DropdownMenu.Trigger
              aria-label="Abrir menú de usuario"
              style={
                Platform.OS === 'web'
                  ? {
                      backgroundColor: 'transparent',
                      borderWidth: 0,
                      padding: 0,
                      margin: 0,
                      cursor: 'pointer',
                    }
                  : undefined
              }
            >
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
            </DropdownMenu.Trigger>

            <DropdownMenu.Content align="end" sideOffset={6}>
              <DropdownMenu.Item
                key="view-profile"
                textValue="Ver perfil"
                onSelect={() => router.push('/profile')}
              >
                <DropdownMenu.ItemIcon ios={{ name: 'person.circle' }}>
                  <Ionicons name="person-circle-outline" size={16} color={Colors.textSecondary} />
                </DropdownMenu.ItemIcon>
                <DropdownMenu.ItemTitle>Ver perfil</DropdownMenu.ItemTitle>
              </DropdownMenu.Item>

              {canManageCompany && (
                <DropdownMenu.Item
                  key="company-profile"
                  textValue="Datos de la empresa"
                  onSelect={() => router.push('/company')}
                >
                  <DropdownMenu.ItemIcon ios={{ name: 'building.2' }}>
                    <Ionicons name="business-outline" size={16} color={Colors.textSecondary} />
                  </DropdownMenu.ItemIcon>
                  <DropdownMenu.ItemTitle>Datos de la empresa</DropdownMenu.ItemTitle>
                </DropdownMenu.Item>
              )}

              <DropdownMenu.Separator />

              <DropdownMenu.Item
                key="logout"
                textValue={loggingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}
                disabled={loggingOut}
                {...(Platform.OS !== 'web' ? { destructive: true } : {})}
                onSelect={() => void handleLogout()}
              >
                <DropdownMenu.ItemIcon ios={{ name: 'rectangle.portrait.and.arrow.right' }}>
                  <Ionicons name="log-out-outline" size={16} color={Colors.dangerDark} />
                </DropdownMenu.ItemIcon>
                <DropdownMenu.ItemTitle>
                  {loggingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}
                </DropdownMenu.ItemTitle>
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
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
