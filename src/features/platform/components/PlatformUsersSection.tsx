// src/features/platform/components/PlatformUsersSection.tsx
import React from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { ApiError } from '@/services/api-client';
import { Colors, Radii, Shadows, Spacing } from '@/theme/tokens';
import type { usePlatformAdmin } from '../hooks/use-platform-admin';
import { platformAdminStyles as styles } from './platform-admin-styles';

type Admin = ReturnType<typeof usePlatformAdmin>;

export function PlatformUsersSection({ admin, isWide }: { admin: Admin; isWide: boolean }) {
  return (
    <View style={styles.sectionBody} testID="platform-global-users-section">
      <View
        style={[
          styles.filterToolbar,
          isWide && { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.sm },
          { zIndex: 40 },
        ]}
      >
        <View style={[{ zIndex: 30 }, isWide ? { flex: 1 } : { width: '100%' }]}>
          <SearchableSelect
            label="Empresa (Tenant)"
            options={admin.platformTenantOptions}
            value={admin.draftPlatformTenantFilter}
            placeholder="Buscar empresa..."
            onChange={(val) => {
              admin.setDraftPlatformTenantFilter(val);
              admin.setUserSuggestionsOpen(false);
            }}
            testID="platform-users-tenant-autocomplete"
          />
        </View>

        <View
          style={[
            { position: 'relative', zIndex: 20 },
            isWide ? { flex: 1.4 } : { width: '100%' },
          ]}
        >
          <Input
            label="Usuario"
            value={admin.platformUserSearch}
            onFocus={() => admin.setUserSuggestionsOpen(true)}
            onChangeText={(text) => {
              admin.setPlatformUserSearch(text);
              admin.setUserSuggestionsOpen(true);
            }}
            onSubmitEditing={admin.handleSearchPlatformUsers}
            placeholder="Nombre o correo..."
            containerStyle={{ marginBottom: isWide ? Spacing.md * 2 : 0 }}
            leftAccessory={<Ionicons name="search" size={18} color={Colors.textMuted} />}
            rightAccessory={
              admin.platformUserSearch.length > 0 ? (
                <TouchableOpacity
                  onPress={() => {
                    admin.setPlatformUserSearch('');
                    admin.setAppliedPlatformUserSearch('');
                    admin.setUserSuggestionsOpen(false);
                    void admin.fetchPlatformUsers({ search: '' });
                  }}
                  style={styles.clearBtn}
                >
                  <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              ) : undefined
            }
            testID="platform-users-user-autocomplete"
          />
          {admin.userSuggestionsOpen && admin.platformUserSuggestions.length > 0 && (
            <View
              style={{
                position: 'absolute',
                top: isWide ? 72 : 76,
                left: 0,
                right: 0,
                zIndex: 50,
                backgroundColor: Colors.surface,
                borderWidth: 1,
                borderColor: Colors.border,
                borderRadius: Radii.md,
                maxHeight: 220,
                ...Shadows.modal,
              }}
            >
              <ScrollView keyboardShouldPersistTaps="handled">
                {admin.platformUserSuggestions.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    onPress={() => {
                      admin.setPlatformUserSearch(s.email);
                      admin.setUserSuggestionsOpen(false);
                    }}
                    style={{
                      paddingHorizontal: Spacing.sm,
                      paddingVertical: Spacing.sm,
                      borderBottomWidth: 1,
                      borderBottomColor: Colors.border,
                    }}
                  >
                    <Text style={styles.activeTenantName}>{s.name}</Text>
                    <Text style={styles.activeTenantLabel}>{s.email}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        <View style={[{ zIndex: 1 }, isWide ? { marginBottom: Spacing.md * 2 } : { width: '100%' }]}>
          <Button
            label="Buscar"
            variant="primary"
            onPress={admin.handleSearchPlatformUsers}
            testID="platform-users-search-btn"
          />
        </View>
      </View>

      {admin.platformUsersError ? (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle-outline" size={20} color={Colors.dangerDark} />
          <Text style={styles.errorBoxText}>{admin.platformUsersError}</Text>
          <Button
            label="Reintentar"
            variant="outline"
            size="sm"
            onPress={() => void admin.fetchPlatformUsers({ search: admin.platformUserSearch })}
          />
        </View>
      ) : admin.platformUsersLoading && admin.platformUsers.length === 0 ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Cargando usuarios de plataforma...</Text>
        </View>
      ) : admin.filteredPlatformUserGroups.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="person-outline" size={38} color={Colors.textLight} />
          <Text style={styles.emptyTitle}>Sin usuarios</Text>
          <Text style={styles.emptyDesc}>No hay usuarios que coincidan con los filtros.</Text>
        </View>
      ) : (
        <View style={styles.sectionBody}>
          {admin.filteredPlatformUserGroups.map((group) => {
            const isCollapsed = Boolean(admin.collapsedTenantGroups[group.tenantId]);
            return (
              <View key={group.tenantId} style={styles.sectionBody}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() =>
                    admin.setCollapsedTenantGroups((prev) => ({
                      ...prev,
                      [group.tenantId]: !prev[group.tenantId],
                    }))
                  }
                  style={styles.activeTenantCard}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: !isCollapsed }}
                >
                  <View style={styles.activeTenantRow}>
                    <Ionicons name="business-outline" size={16} color={Colors.secondary} />
                    <Text style={[styles.activeTenantName, { flex: 1 }]}>
                      {group.tenantName} ({group.items.length})
                    </Text>
                    <Ionicons
                      name={isCollapsed ? 'chevron-forward' : 'chevron-down'}
                      size={18}
                      color={Colors.textSecondary}
                    />
                  </View>
                </TouchableOpacity>
                {!isCollapsed && (
                  <View style={[styles.gridList, isWide && styles.gridListWide]}>
                    {group.items.map(({ user: pu, roleName }) => {
                      const isLocked = Boolean(
                        (pu.lockedUntil && new Date(pu.lockedUntil) > new Date()) ||
                          pu.failedLoginAttempts >= 5
                      );
                      return (
                        <View
                          key={`${group.tenantId}-${pu.id}`}
                          style={isWide ? styles.gridItemHalf : styles.gridItemFull}
                        >
                          <View style={styles.activeTenantCard}>
                            <View style={styles.activeTenantRow}>
                              <View style={styles.activeTenantIcon}>
                                <Ionicons name="person" size={18} color={Colors.secondary} />
                              </View>
                              <View style={styles.activeTenantTexts}>
                                <Text style={styles.activeTenantName}>
                                  {pu.name}
                                  {pu.isPlatformAdmin ? ' · SUPER ADMIN' : ''}
                                </Text>
                                <Text style={styles.activeTenantLabel}>{pu.email}</Text>
                              </View>
                            </View>
                            <Text style={styles.activeTenantLabel}>
                              Rol: {roleName.toUpperCase()} ·{' '}
                              {pu.emailVerifiedAt ? 'Email verificado' : 'Email sin verificar'}
                              {isLocked ? ' · CUENTA BLOQUEADA' : ''}
                            </Text>
                            {isLocked && (
                              <Button
                                label="Desbloquear cuenta"
                                size="sm"
                                variant="outline"
                                loading={admin.unlockingUserId === pu.id}
                                onPress={async () => {
                                  admin.setUnlockingUserId(pu.id);
                                  try {
                                    await admin.unlockPlatformUser(pu.id);
                                    admin.showToast(`Usuario ${pu.email} desbloqueado`, 'success');
                                  } catch (err) {
                                    admin.showToast(
                                      err instanceof ApiError ? err.message : 'No se pudo desbloquear.',
                                      'danger'
                                    );
                                  } finally {
                                    admin.setUnlockingUserId(null);
                                  }
                                }}
                              />
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}
