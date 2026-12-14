// src/features/platform/components/TenantInvitationsSection.tsx
import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SelectChip } from '@/components/ui/SelectChip';
import { Colors } from '@/theme/tokens';
import type { usePlatformAdmin } from '../hooks/use-platform-admin';
import { InvitationCard } from './InvitationCard';
import { platformAdminStyles as styles } from './platform-admin-styles';

type Admin = ReturnType<typeof usePlatformAdmin>;

export function TenantInvitationsSection({
  admin,
  isWide,
  activeTenantCard,
}: {
  admin: Admin;
  isWide: boolean;
  activeTenantCard: React.ReactNode;
}) {
  return (
    <View style={styles.sectionBody} testID="platform-invitations-section">
      {activeTenantCard}

      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>PENDIENTES</Text>
          <Text style={styles.kpiValue}>{admin.invitations.length}</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>POR EXPIRAR (&lt;48H)</Text>
          <Text
            style={[
              styles.kpiValue,
              { color: admin.expiringSoonCount > 0 ? Colors.dangerDark : Colors.secondary },
            ]}
          >
            {admin.expiringSoonCount}
          </Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>ROLES ASIGNABLES</Text>
          <Text style={[styles.kpiValue, { color: Colors.infoHover }]}>
            {admin.assignableRolesCount}
          </Text>
        </View>
      </View>

      <View style={styles.filterToolbar}>
        <Input
          value={admin.invitationSearch}
          onChangeText={admin.setInvitationSearch}
          placeholder="Buscar invitación por correo, rol o remitente..."
          containerStyle={styles.searchInputContainer}
          leftAccessory={<Ionicons name="search" size={18} color={Colors.textMuted} />}
          rightAccessory={
            admin.invitationSearch.length > 0 ? (
              <TouchableOpacity
                onPress={() => admin.setInvitationSearch('')}
                style={styles.clearBtn}
                testID="platform-invitation-search-clear"
              >
                <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            ) : undefined
          }
          testID="platform-invitation-search-input"
        />

        {admin.invitations.length > 0 && (
          <SelectChip
            options={admin.invitationRoleOptions}
            selectedValue={admin.invitationRoleFilter}
            onSelect={admin.setInvitationRoleFilter}
            containerStyle={styles.chipsRow}
            testID="platform-invitation-role-filter"
          />
        )}
      </View>

      {admin.usersError ? (
        <View style={styles.errorBox} testID="platform-invitations-error">
          <Ionicons name="alert-circle-outline" size={20} color={Colors.dangerDark} />
          <Text style={styles.errorBoxText}>{admin.usersError}</Text>
          <Button
            label="Reintentar"
            variant="outline"
            size="sm"
            onPress={admin.loadUsersData}
            testID="platform-invitations-retry-btn"
          />
        </View>
      ) : admin.usersLoading && admin.invitations.length === 0 ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Cargando invitaciones pendientes...</Text>
        </View>
      ) : !admin.canViewMembers ? (
        <View style={styles.emptyBox} testID="platform-invitations-no-view">
          <Ionicons name="mail-outline" size={36} color={Colors.textLight} />
          <Text style={styles.emptyTitle}>Envío de Invitaciones Habilitado</Text>
          <Text style={styles.emptyDesc}>
            Tu rol puede enviar invitaciones, pero no incluye `members.view` para listar las pendientes.
          </Text>
          {admin.canInvite && (
            <Button
              label="Enviar Invitación"
              variant="primary"
              size="md"
              onPress={() => admin.setInviteUserVisible(true)}
              icon={<Ionicons name="send-outline" size={16} color={Colors.textInverse} />}
              testID="platform-invitations-empty-send-btn"
            />
          )}
        </View>
      ) : admin.invitations.length === 0 ? (
        <View style={styles.emptyBox} testID="platform-invitations-empty">
          <Ionicons name="mail-open-outline" size={38} color={Colors.textLight} />
          <Text style={styles.emptyTitle}>Sin invitaciones pendientes</Text>
          <Text style={styles.emptyDesc}>
            Envía una invitación por correo electrónico para vincular residentes, supervisores o administradores a {admin.activeTenant?.name || 'este tenant'}.
          </Text>
          {admin.canInvite && (
            <Button
              label="Enviar Primera Invitación"
              variant="primary"
              size="md"
              onPress={() => admin.setInviteUserVisible(true)}
              icon={<Ionicons name="person-add-outline" size={16} color={Colors.textInverse} />}
              testID="platform-invitations-empty-create-btn"
            />
          )}
        </View>
      ) : admin.filteredInvitations.length === 0 ? (
        <View style={styles.emptyBox} testID="platform-invitations-no-matches">
          <Ionicons name="filter-outline" size={36} color={Colors.textLight} />
          <Text style={styles.emptyTitle}>Sin coincidencias</Text>
          <Text style={styles.emptyDesc}>
            Ninguna invitación pendiente coincide con la búsqueda o filtro seleccionado.
          </Text>
          <Button
            label="Limpiar Filtros"
            variant="outline"
            size="sm"
            onPress={() => {
              admin.setInvitationSearch('');
              admin.setInvitationRoleFilter('all');
            }}
            testID="platform-invitations-clear-filters-btn"
          />
        </View>
      ) : (
        <View style={[styles.gridList, isWide && styles.gridListWide]}>
          {admin.filteredInvitations.map((inv) => (
            <View key={inv.id} style={isWide ? styles.gridItemHalf : styles.gridItemFull}>
              <InvitationCard
                invitation={inv}
                canCancel={admin.canInvite}
                onCancel={(item) =>
                  admin.setPendingConfirm({
                    type: 'cancel-invitation',
                    invitation: item,
                  })
                }
              />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
