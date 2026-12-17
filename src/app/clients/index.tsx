// src/app/clients/index.tsx
// Pantalla independiente de Directorio de Clientes (/clients) en formato DataTable con paginación real contra /api/v1/crm/clients.
import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Linking,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  crmApi,
  type CreateClientRequest,
  type CrmClient,
  type UpdateClientRequest,
} from '@/lib/crm-api';
import { useCrmStore, getCrmErrorMessage } from '@/stores/crm-store';
import { useAuthStore } from '@/stores/auth-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { Button, SelectChip, Toast, XStack } from '@/components/ui';
import { ClientsDataTable } from '@/features/clients/components/ClientsDataTable';
import { ClientFormModal } from '@/features/clients/components/ClientFormModal';
import { safeBack } from '@/lib/navigation';

export default function ClientsDirectoryScreen() {
  const router = useRouter();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canViewClients = hasPermission('crm.clients.view');
  const canManageClients = hasPermission('crm.clients.manage');
  const canViewBranches = hasPermission('branches.view');

  const storeBranches = useCrmStore((s) => s.branches);
  const createClientInStore = useCrmStore((s) => s.createClient);
  const updateClientInStore = useCrmStore((s) => s.updateClient);
  const fetchCRMData = useCrmStore((s) => s.fetchCRMData);

  const [clients, setClients] = useState<CrmClient[]>([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalClients, setTotalClients] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived'>('active');
  const [branchFilter, setBranchFilter] = useState<string>('');

  const [formVisible, setFormVisible] = useState(false);
  const [editingClient, setEditingClient] = useState<CrmClient | null>(null);

  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'info' | 'warning' | 'danger'>('success');

  const requestIdRef = useRef(0);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (
    message: string,
    type: 'success' | 'info' | 'warning' | 'danger' = 'success'
  ) => {
    setToastMessage(message);
    setToastType(type);
    setToastVisible(true);
  };

  const loadClients = useCallback(
    async (
      opts: {
        silent?: boolean;
        page?: number;
        limit?: number;
        search?: string;
        status?: 'active' | 'archived';
        branchId?: string;
      } = {}
    ) => {
      if (!canViewClients) {
        setLoading(false);
        return;
      }
      const reqId = ++requestIdRef.current;
      const targetPage = opts.page ?? page;
      const targetLimit = opts.limit ?? limit;
      const targetSearch = opts.search !== undefined ? opts.search : activeSearch;
      const targetStatus = opts.status ?? statusFilter;
      const targetBranch = opts.branchId !== undefined ? opts.branchId : branchFilter;

      if (opts.silent) {
        setRefreshing(true);
      }
      setErrorMsg(null);

      try {
        const [clientsRes] = await Promise.all([
          crmApi.listClients({
            page: targetPage,
            limit: targetLimit,
            search: targetSearch.trim() || undefined,
            status: targetStatus,
            branchId: targetBranch || undefined,
          }),
          storeBranches.length === 0 && canViewBranches
            ? fetchCRMData({
                silent: true,
                canViewBranches: true,
                canViewClients: false,
                canViewDeals: false,
                canViewActivities: false,
              })
            : Promise.resolve(),
        ]);

        if (reqId !== requestIdRef.current) return;
        const rows = clientsRes.data || [];
        setClients(rows);
        setTotalClients(clientsRes.meta?.total ?? rows.length);
        setTotalPages(Math.max(1, clientsRes.meta?.totalPages ?? 1));
      } catch (err) {
        if (reqId !== requestIdRef.current) return;
        setErrorMsg(getCrmErrorMessage(err, 'No se pudo cargar el directorio de clientes.'));
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [
      canViewClients,
      page,
      limit,
      activeSearch,
      statusFilter,
      branchFilter,
      storeBranches.length,
      canViewBranches,
      fetchCRMData,
    ]
  );

  useFocusEffect(
    useCallback(() => {
      void loadClients({ silent: clients.length > 0 });
    }, [loadClients, clients.length])
  );

  const handleSearchChange = (text: string) => {
    setSearchInput(text);
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }
    searchTimerRef.current = setTimeout(() => {
      setActiveSearch(text);
      setPage(1);
      setLoading(true);
      void loadClients({ page: 1, search: text });
    }, 300);
  };

  const handleClearSearch = () => {
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }
    setSearchInput('');
    setActiveSearch('');
    setPage(1);
    setLoading(true);
    void loadClients({ page: 1, search: '' });
  };

  const handleCall = (phone: string) => {
    const clean = phone.replace(/[^\d+]/g, '');
    if (!clean) {
      showToast('Este cliente no tiene teléfono registrado', 'warning');
      return;
    }
    Linking.openURL(`tel:${clean}`).catch(() => {
      showToast('No se pudo abrir la aplicación de teléfono', 'warning');
    });
  };

  const handleWhatsApp = (phone: string, clientName: string) => {
    const clean = phone.replace(/[^\d]/g, '');
    if (!clean) {
      showToast('Este cliente no tiene WhatsApp registrado', 'warning');
      return;
    }
    const msg = encodeURIComponent(
      `Hola ${clientName}, te contactamos de ObraFlow para hacer seguimiento a tu proyecto.`
    );
    Linking.openURL(`https://wa.me/${clean}?text=${msg}`).catch(() => {
      showToast('No se pudo abrir WhatsApp en este dispositivo', 'warning');
    });
  };

  const handleCreateClient = async (payload: CreateClientRequest) => {
    const created = await createClientInStore(payload);
    setPage(1);
    await loadClients({ silent: true, page: 1 });
    showToast(`Cliente "${created.name}" registrado`, 'success');
  };

  const handleUpdateClient = async (id: string, payload: UpdateClientRequest) => {
    const updated = await updateClientInStore(id, payload);
    await loadClients({ silent: true });
    showToast(`Cliente "${updated.name}" actualizado`, 'success');
  };

  const handleStatusChange = (val: string) => {
    const next = val === 'archived' ? 'archived' : 'active';
    setStatusFilter(next);
    setPage(1);
    setLoading(true);
    void loadClients({ page: 1, status: next });
  };

  const handleBranchChange = (val: string) => {
    setBranchFilter(val);
    setPage(1);
    setLoading(true);
    void loadClients({ page: 1, branchId: val });
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return;
    setPage(nextPage);
    setLoading(true);
    void loadClients({ page: nextPage });
  };

  const handleLimitChange = (nextLimit: number) => {
    if (nextLimit === limit) return;
    setLimit(nextLimit);
    setPage(1);
    setLoading(true);
    void loadClients({ page: 1, limit: nextLimit });
  };

  if (!canViewClients) {
    return (
      <View style={styles.restrictedContainer} testID="clients-restricted-view">
        <View style={styles.restrictedIconWrap}>
          <Ionicons name="lock-closed-outline" size={32} color={Colors.warningDark} />
        </View>
        <Text style={styles.restrictedTitle}>Sin acceso al directorio</Text>
        <Text style={styles.restrictedSubtitle}>
          Tu rol actual no incluye el permiso crm.clients.view para consultar clientes.
        </Text>
        <Button
          label="Volver al CRM"
          variant="outline"
          onPress={() => safeBack('/(tabs)')}
          testID="clients-restricted-back-btn"
        />
      </View>
    );
  }

  return (
    <View style={styles.container} testID="clients-directory-screen">
      {/* Cabecera */}
      <XStack style={styles.header}>
        <TouchableOpacity
          onPress={() => safeBack('/(tabs)')}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Volver"
          testID="clients-back-btn"
        >
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>

        <View style={styles.headerTitles}>
          <Text style={styles.headerTitle}>Directorio de Clientes</Text>
          <Text style={styles.headerSubtitle}>
            {totalClients} {totalClients === 1 ? 'cliente' : 'clientes'}{' '}
            {statusFilter === 'archived' ? 'archivados' : 'activos'}
          </Text>
        </View>

        {canManageClients && (
          <TouchableOpacity
            onPress={() => {
              setEditingClient(null);
              setFormVisible(true);
            }}
            style={styles.headerAddBtn}
            accessibilityRole="button"
            accessibilityLabel="Nuevo cliente"
            testID="clients-header-add-btn"
          >
            <Ionicons name="person-add" size={17} color={Colors.textInverse} />
            <Text style={styles.headerAddText}>Nuevo Cliente</Text>
          </TouchableOpacity>
        )}
      </XStack>

      {/* Barra de búsqueda y filtros */}
      <View style={styles.controlsBar}>
        <View style={styles.filtersRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
            <TextInput
              value={searchInput}
              onChangeText={handleSearchChange}
              placeholder="Buscar por nombre, NIT o correo..."
              placeholderTextColor={Colors.textMuted}
              style={styles.searchInput}
              testID="clients-search-input"
            />
            {searchInput.length > 0 && (
              <TouchableOpacity
                onPress={handleClearSearch}
                style={styles.clearSearchBtn}
                accessibilityRole="button"
                accessibilityLabel="Limpiar búsqueda"
                testID="clients-clear-search-btn"
              >
                <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <SelectChip
            testID="clients-status-filter"
            options={[
              { value: 'active', label: 'Activos' },
              { value: 'archived', label: 'Archivados' },
            ]}
            selectedValue={statusFilter}
            onSelect={handleStatusChange}
          />
        </View>

        {storeBranches.length > 1 && (
          <SelectChip
            testID="clients-branch-filter"
            scrollable
            options={[
              { value: '', label: 'Todas las sucursales' },
              ...storeBranches.map((b) => ({ value: b.id, label: b.name })),
            ]}
            selectedValue={branchFilter}
            onSelect={handleBranchChange}
          />
        )}
      </View>

      {/* Contenido */}
      {loading ? (
        <View style={styles.centerState} testID="clients-loading-state">
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.stateText}>Cargando tabla de clientes...</Text>
        </View>
      ) : errorMsg ? (
        <View style={styles.centerState} testID="clients-error-state">
          <Ionicons name="cloud-offline-outline" size={40} color={Colors.danger} />
          <Text style={styles.errorTitle}>No se pudieron cargar los clientes</Text>
          <Text style={styles.stateText}>{errorMsg}</Text>
          <Button
            label="Reintentar"
            variant="primary"
            onPress={() => {
              setLoading(true);
              void loadClients();
            }}
            testID="clients-retry-btn"
          />
        </View>
      ) : (
        <ScrollView
          style={styles.listScroll}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadClients({ silent: true })}
              tintColor={Colors.primary}
            />
          }
          testID="clients-list-scroll"
        >
          {clients.length === 0 ? (
            <View style={styles.emptyState} testID="clients-empty-state">
              <View style={styles.emptyIconBox}>
                <Ionicons name="people-outline" size={34} color={Colors.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>
                {activeSearch
                  ? 'Sin resultados para tu búsqueda'
                  : 'Aún no hay clientes registrados'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {activeSearch
                  ? 'Prueba buscando por otro nombre, NIT o correo electrónico.'
                  : 'Crea el primer cliente con el botón Nuevo Cliente para empezar a asociar tratos y obras.'}
              </Text>
              {canManageClients && !activeSearch && (
                <Button
                  label="Crear Primer Cliente"
                  variant="primary"
                  icon={<Ionicons name="person-add" size={17} color={Colors.textInverse} />}
                  onPress={() => {
                    setEditingClient(null);
                    setFormVisible(true);
                  }}
                  style={styles.emptyCtaBtn}
                  testID="clients-empty-add-btn"
                />
              )}
            </View>
          ) : (
            <ClientsDataTable
              clients={clients}
              page={page}
              limit={limit}
              total={totalClients}
              totalPages={totalPages}
              canManage={canManageClients}
              onRowPress={(c) => router.push(`/clients/${c.id}` as any)}
              onEdit={(c) => {
                setEditingClient(c);
                setFormVisible(true);
              }}
              onCall={handleCall}
              onWhatsApp={handleWhatsApp}
              onPageChange={handlePageChange}
              onLimitChange={handleLimitChange}
            />
          )}
        </ScrollView>
      )}

      {/* FAB Nuevo Cliente (Thumb Zone) */}
      {canManageClients && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            setEditingClient(null);
            setFormVisible(true);
          }}
          style={styles.fab}
          accessibilityRole="button"
          accessibilityLabel="Registrar nuevo cliente"
          testID="clients-fab-add"
        >
          <Ionicons name="add" size={28} color={Colors.textInverse} />
        </TouchableOpacity>
      )}

      {/* Modal Crear / Editar Cliente */}
      <ClientFormModal
        visible={formVisible}
        client={editingClient}
        branches={storeBranches}
        onClose={() => {
          setFormVisible(false);
          setEditingClient(null);
        }}
        onCreate={handleCreateClient}
        onUpdate={handleUpdateClient}
      />

      <Toast
        visible={toastVisible}
        message={toastMessage}
        type={toastType}
        onDismiss={() => setToastVisible(false)}
        testID="clients-screen-toast"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md + 4,
    paddingBottom: Spacing.sm + 4,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  backBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitles: {
    flex: 1,
  },
  headerTitle: {
    ...Typography.headline,
    fontSize: 19,
    color: Colors.text,
  },
  headerSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  headerAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
  },
  headerAddText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  controlsBar: {
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  filtersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  searchBox: {
    flex: 1,
    minWidth: 220,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.sm + 4,
    minHeight: 48,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    minHeight: 44,
  },
  clearSearchBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listScroll: {
    flex: 1,
  },
  listContent: {
    padding: Spacing.md,
    paddingBottom: 96,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  stateText: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  errorTitle: {
    ...Typography.title,
    color: Colors.text,
    textAlign: 'center',
  },
  emptyState: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 56,
    paddingHorizontal: Spacing.lg,
    gap: 8,
  },
  emptyIconBox: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    ...Typography.title,
    color: Colors.text,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...Typography.caption,
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
    lineHeight: 19,
  },
  emptyCtaBtn: {
    marginTop: Spacing.sm,
  },
  fab: {
    position: 'absolute',
    right: Spacing.lg,
    bottom: Spacing.lg,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.fab,
  },
  restrictedContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  restrictedIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.warningLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restrictedTitle: {
    ...Typography.headline,
    color: Colors.text,
    textAlign: 'center',
  },
  restrictedSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
  },
});
