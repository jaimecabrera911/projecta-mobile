// src/features/platform/components/TenantMembersSection.tsx
import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors, Spacing } from '@/theme/tokens';
import type { usePlatformAdmin } from '../hooks/use-platform-admin';
import { MemberCard } from './MemberCard';
import { platformAdminStyles as styles } from './platform-admin-styles';

type Admin = ReturnType<typeof usePlatformAdmin>;

export function TenantMembersSection({
  admin,
  isWide,
  activeTenantCard,
}: {
  admin: Admin;
  isWide: boolean;
  activeTenantCard: React.ReactNode;
}) {
  return (
    <View style={styles.sectionBody} testID="platform-users-section">
      {activeTenantCard}

      {admin.canInvite && (
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.sm }}>
          <Button
            label="Crear Usuario"
            variant="outline"
            icon={<Ionicons name="person-add-outline" size={18} color={Colors.primary} />}
            onPress={() => admin.setCreateUserVisible(true)}
            testID="platform-create-tenant-user-btn"
          />
        </View>
      )}

      <Input
        value={admin.memberSearch}
        onChangeText={admin.setMemberSearch}
        placeholder="Buscar miembro por nombre o correo..."
        containerStyle={styles.searchInputContainer}
        leftAccessory={<Ionicons name="search" size={18} color={Colors.textMuted} />}
        rightAccessory={
          admin.memberSearch.length > 0 ? (
            <TouchableOpacity
              onPress={() => admin.setMemberSearch('')}
              style={styles.clearBtn}
              testID="platform-member-search-clear"
            >
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          ) : undefined
        }
        testID="platform-member-search-input"
      />

      {admin.usersError ? (
        <View style={styles.errorBox} testID="platform-users-error">
          <Ionicons name="alert-circle-outline" size={20} color={Colors.dangerDark} />
          <Text style={styles.errorBoxText}>{admin.usersError}</Text>
          <Button
            label="Reintentar"
            variant="outline"
            size="sm"
            onPress={admin.loadUsersData}
            testID="platform-users-retry-btn"
          />
        </View>
      ) : admin.usersLoading && admin.members.length === 0 ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Cargando usuarios del tenant...</Text>
        </View>
      ) : (
        <>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => admin.setSection('invitations')}
            style={styles.invitationsSummaryBanner}
            accessibilityRole="button"
            testID="platform-users-invitations-shortcut"
          >
            <View style={styles.invitationIcon}>
              <Ionicons name="mail-unread-outline" size={18} color={Colors.warningDark} />
            </View>
            <View style={styles.invitationInfo}>
              <Text style={styles.invitationEmail}>
                {admin.invitations.length === 0
                  ? 'Sin invitaciones pendientes'
                  : `${admin.invitations.length} ${
                      admin.invitations.length === 1
                        ? 'invitación pendiente'
                        : 'invitaciones pendientes'
                    }`}
              </Text>
              <Text style={styles.invitationMeta}>
                Toca para gestionar enlaces, expiración y cancelación en la pestaña Invitaciones
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.subSection}>
            <Text style={styles.subSectionTitle}>
              Miembros Activos ({admin.members.length})
            </Text>
            {!admin.canViewMembers ? (
              <View style={styles.emptyBox} testID="platform-members-no-view">
                <Ionicons name="lock-closed-outline" size={34} color={Colors.textLight} />
                <Text style={styles.emptyTitle}>Listado Restringido</Text>
                <Text style={styles.emptyDesc}>
                  Tu rol no incluye el permiso `members.view` para listar miembros activos.
                </Text>
              </View>
            ) : admin.members.length === 0 ? (
              <View style={styles.emptyBox} testID="platform-members-empty">
                <Ionicons name="people-outline" size={36} color={Colors.textLight} />
                <Text style={styles.emptyTitle}>Sin miembros encontrados</Text>
                <Text style={styles.emptyDesc}>
                  Invita un usuario con rol de administrador, residente o personalizado.
                </Text>
              </View>
            ) : (
              <View style={[styles.gridList, isWide && styles.gridListWide]}>
                {admin.members.map((member) => (
                  <View
                    key={member.userId}
                    style={isWide ? styles.gridItemHalf : styles.gridItemFull}
                  >
                    <MemberCard
                      member={member}
                      isCurrentUser={member.userId === admin.user?.id}
                      canViewOrEdit={admin.canViewMembers}
                      canEdit={admin.canInvite}
                      canToggleStatus={admin.canInvite}
                      canChangeRole={admin.canUpdateRole}
                      canRemove={admin.canRemoveMember}
                      onViewOrEdit={(m) => admin.setDetailMember(m)}
                      onToggleStatus={(m) =>
                        admin.setPendingConfirm({ type: 'toggle-member-status', member: m })
                      }
                      onChangeRole={(m) => admin.setEditingMember(m)}
                      onRemove={(m) =>
                        admin.setPendingConfirm({ type: 'remove-member', member: m })
                      }
                    />
                  </View>
                ))}
              </View>
            )}
          </View>
        </>
      )}
    </View>
  );
}
