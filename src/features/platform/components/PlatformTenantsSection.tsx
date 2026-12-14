// src/features/platform/components/PlatformTenantsSection.tsx
import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SelectChip } from '@/components/ui/SelectChip';
import { Colors } from '@/theme/tokens';
import type { usePlatformAdmin, TenantFilter } from '../hooks/use-platform-admin';
import { TenantCard } from './TenantCard';
import { platformAdminStyles as styles } from './platform-admin-styles';

type Admin = ReturnType<typeof usePlatformAdmin>;

export function PlatformTenantsSection({ admin, isWide }: { admin: Admin; isWide: boolean }) {
  return (
    <View style={styles.sectionBody} testID="platform-tenants-section">
      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>TOTAL TENANTS</Text>
          <Text style={styles.kpiValue}>{admin.tenantsMeta?.total ?? admin.tenants.length}</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>ACTIVOS</Text>
          <Text style={[styles.kpiValue, { color: Colors.successDark }]}>{admin.activeCount}</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>SUSPENDIDOS</Text>
          <Text style={[styles.kpiValue, { color: Colors.dangerDark }]}>{admin.suspendedCount}</Text>
        </View>
      </View>

      <View style={styles.filterToolbar}>
        <Input
          value={admin.tenantSearch}
          onChangeText={admin.setTenantSearch}
          placeholder="Buscar empresa por nombre..."
          containerStyle={styles.searchInputContainer}
          leftAccessory={<Ionicons name="search" size={18} color={Colors.textMuted} />}
          rightAccessory={
            admin.tenantSearch.length > 0 ? (
              <TouchableOpacity
                onPress={() => admin.setTenantSearch('')}
                style={styles.clearBtn}
                testID="platform-tenant-search-clear"
              >
                <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            ) : undefined
          }
          testID="platform-tenant-search-input"
        />

        <SelectChip<TenantFilter>
          options={[
            { value: 'all', label: 'Todos' },
            { value: 'active', label: 'Activos' },
            { value: 'suspended', label: 'Suspendidos' },
          ]}
          selectedValue={admin.tenantFilter}
          onSelect={admin.setTenantFilter}
          containerStyle={styles.chipsRow}
          testID="platform-filter"
        />
      </View>

      {admin.tenantsError ? (
        <View style={styles.errorBox} testID="platform-tenants-error">
          <Ionicons name="alert-circle-outline" size={20} color={Colors.dangerDark} />
          <Text style={styles.errorBoxText}>{admin.tenantsError}</Text>
          <Button
            label="Reintentar"
            variant="outline"
            size="sm"
            onPress={admin.loadTenantsData}
            testID="platform-tenants-retry-btn"
          />
        </View>
      ) : admin.tenantsLoading && admin.tenants.length === 0 ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Cargando tenants de la plataforma...</Text>
        </View>
      ) : admin.tenants.length === 0 ? (
        <View style={styles.emptyBox} testID="platform-tenants-empty">
          <Ionicons name="business-outline" size={38} color={Colors.textLight} />
          <Text style={styles.emptyTitle}>Sin tenants registrados</Text>
          <Text style={styles.emptyDesc}>
            Crea el primer tenant asistido para provisionar su sucursal Casa Matriz y su invitación de propietario.
          </Text>
        </View>
      ) : (
        <View style={[styles.gridList, isWide && styles.gridListWide]}>
          {admin.tenants.map((tenant) => (
            <View key={tenant.id} style={isWide ? styles.gridItemHalf : styles.gridItemFull}>
              <TenantCard
                tenant={tenant}
                isCurrentActiveTenant={tenant.id === admin.activeTenant?.id}
                canEnterTenant={admin.membershipTenantIds.has(tenant.id)}
                onEnterTenant={admin.handleEnterTenant}
                onPressDetail={(t) => admin.setSelectedTenantId(t.id)}
                onToggleStatus={(t) =>
                  admin.setPendingConfirm({
                    type: t.status === 'active' ? 'suspend' : 'reactivate',
                    tenant: t,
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
