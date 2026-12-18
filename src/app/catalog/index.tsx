// src/app/catalog/index.tsx
// Catálogo unificado de insumos y acabados: una sola página con comparativa multi-proveedor.
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View, type LayoutChangeEvent } from 'react-native';
import { DataTablePaginationFooter } from '@/components/ui/DataTablePaginationFooter';
import { Toast } from '@/components/ui/Toast';
import { usePagination } from '@/hooks/use-pagination';
import { useAuthStore } from '@/stores/auth-store';
import { useSupplierStore } from '@/stores/supplier-store';
import { CatalogDeleteConfirmModal } from '@/features/catalog/components/CatalogDeleteConfirmModal';
import { CatalogGroupsModal } from '@/features/catalog/components/hub/CatalogGroupsModal';
import { CatalogEntryFormModal } from '@/features/catalog/components/hub/CatalogEntryFormModal';
import { CatalogEntryRow, COLS } from '@/features/catalog/components/hub/CatalogEntryRow';
import { CatalogToolbar } from '@/features/catalog/components/hub/CatalogToolbar';
import { Hub, WIDE_BREAKPOINT } from '@/features/catalog/components/hub/hub-theme';
import { SupplierComparison } from '@/features/catalog/components/hub/SupplierComparison';
import { useCatalogHub } from '@/features/catalog/hooks/use-catalog-hub';
import { OfferingFormModal } from '@/features/suppliers/components/OfferingFormModal';
import {
  catalogEntriesApi,
  type CatalogEntry,
  type CatalogOfferEntry,
  type SaveCatalogEntryPayload,
} from '@/lib/catalog-api';
import { supplierApi } from '@/lib/supplier-api';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

export default function CatalogHubScreen() {
  const router = useRouter();
  const hub = useCatalogHub();
  const { suppliers, fetchSuppliers } = useSupplierStore();
  const hasPermission = useAuthStore((s) => s.hasPermission);

  // Crear/editar ítems: catalog.manage. Ofertas: además exigen ver precios de proveedor.
  const canManageItems = hasPermission('catalog.manage');
  const canManageOffers = hasPermission('suppliers.manage') && hasPermission('budgets.margins.view');
  const canViewSuppliers = hasPermission('suppliers.view');
  // Costos de referencia y precios de proveedor: solo con permiso de márgenes (igual que en la API).
  const canSeePrice = hasPermission('budgets.margins.view');

  const [width, setWidth] = useState(0);
  const wide = width >= WIDE_BREAKPOINT;
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CatalogEntry | null>(null);
  const [deleting, setDeleting] = useState<CatalogEntry | null>(null);
  const [associating, setAssociating] = useState<CatalogEntry | null>(null);
  const [groupsOpen, setGroupsOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'danger' } | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (canViewSuppliers) void fetchSuppliers();
    }, [canViewSuppliers, fetchSuppliers])
  );

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const toggle = (id: string) => setExpandedId((cur) => (cur === id ? null : id));

  const saveEntry = async (payload: SaveCatalogEntryPayload) => {
    if (editing) await catalogEntriesApi.update(editing.id, payload);
    else await catalogEntriesApi.create(payload);
    setToast({ message: editing ? 'Ítem actualizado' : 'Ítem creado', type: 'success' });
    hub.reload();
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    const target = deleting;
    setDeleting(null);
    try {
      await catalogEntriesApi.remove(target.id);
      setToast({ message: 'Ítem eliminado', type: 'success' });
      hub.reload();
    } catch {
      setToast({ message: 'No se pudo eliminar el ítem', type: 'danger' });
    }
  };

  const setPreferred = async (entry: CatalogEntry, offer: CatalogOfferEntry) => {
    if (offer.unitPrice === undefined) return;
    try {
      // El alta de oferta reemplaza todos sus campos: se reenvían los actuales.
      await supplierApi.upsertOffering(offer.supplierId, {
        catalogItemId: entry.id,
        unitPrice: offer.unitPrice,
        supplierSku: offer.supplierSku ?? undefined,
        leadTimeDays: offer.leadTimeDays ?? undefined,
        minOrderQty: offer.minOrderQty ?? undefined,
        availability: offer.availability,
        stockQuantity: offer.stockQuantity ?? undefined,
        notes: offer.notes ?? undefined,
        isPreferred: true,
      });
      setToast({ message: `${offer.supplierName} es ahora el proveedor principal`, type: 'success' });
      hub.reload();
    } catch {
      setToast({ message: 'No se pudo fijar el proveedor principal', type: 'danger' });
    }
  };

  const deleteTarget = useMemo(
    () =>
      deleting
        ? {
            id: deleting.id,
            name: deleting.name,
            code: deleting.code,
            category: deleting.category,
            unit: deleting.unit,
            unit_cost: deleting.unitCost,
            created_at: '',
          }
        : null,
    [deleting]
  );

  const { entries, loading, error } = hub;
  const pagination = usePagination(entries, { resetKey: JSON.stringify(hub.filters) });

  return (
    <View style={styles.screen} onLayout={onLayout} testID="catalog-hub-screen">
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={[styles.header, !wide && styles.headerStack]}>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={styles.titleRow}>
              <Text style={styles.title} accessibilityRole="header">Catálogo de insumos y acabados</Text>
              <View style={styles.multi}><Text style={styles.multiText}>Multi-proveedor</Text></View>
            </View>
            <Text style={styles.subtitle}>
              Materias primas, acabados y su comparativa de precios entre proveedores.
            </Text>
          </View>
          <View style={styles.headerActions}>
            {canViewSuppliers && (
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => router.navigate('/suppliers')}
                accessibilityRole="button"
                testID="catalog-open-suppliers"
              >
                <Ionicons name="storefront-outline" size={18} color={Colors.text} />
                <Text style={styles.secondaryText}>Proveedores</Text>
              </TouchableOpacity>
            )}
            {canManageItems && (
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => { setEditing(null); setFormOpen(true); }}
                accessibilityRole="button"
                testID="catalog-new-item"
              >
                <Ionicons name="add" size={20} color={Colors.textInverse} />
                <Text style={styles.primaryText}>Nuevo ítem</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <CatalogToolbar
          filters={hub.filters}
          onChange={hub.patchFilters}
          onClear={hub.clearFilters}
          hasActiveFilters={hub.hasActiveFilters}
          suppliers={suppliers}
          groups={hub.groups}
          onManageGroups={canManageItems ? () => setGroupsOpen(true) : undefined}
          shown={entries.length}
          total={hub.total}
          wide={wide}
        />

        <View style={styles.table} testID="catalog-table">
          {wide && (
            <View style={styles.thead}>
              <View style={COLS.chevron} />
              <Text style={[styles.th, COLS.swatch]}>Muestra</Text>
              <Text style={[styles.th, COLS.item]}>Ítem y referencia</Text>
              <Text style={[styles.th, COLS.type]}>Tipo / categoría</Text>
              <Text style={[styles.th, COLS.spec]}>Color / especificación</Text>
              <Text style={[styles.th, COLS.suppliers]}>Proveedores</Text>
              <Text style={[styles.th, COLS.price, { textAlign: 'right' }]}>Rango de precio</Text>
              <Text style={[styles.th, COLS.actions, { textAlign: 'right' }]}>{canManageItems ? 'Acciones' : ''}</Text>
            </View>
          )}

          {loading && entries.length === 0 ? (
            <View style={styles.state} testID="catalog-loading">
              <ActivityIndicator color={Hub.clay} />
              <Text style={styles.stateText}>Cargando catálogo</Text>
            </View>
          ) : error ? (
            <View style={styles.state} testID="catalog-error">
              <Ionicons name="cloud-offline-outline" size={36} color={Colors.textMuted} />
              <Text style={styles.stateTitle}>No pudimos cargar el catálogo</Text>
              <Text style={styles.stateText}>{error}</Text>
              <TouchableOpacity style={styles.secondaryBtn} onPress={hub.reload} testID="catalog-retry">
                <Text style={styles.secondaryText}>Reintentar</Text>
              </TouchableOpacity>
            </View>
          ) : entries.length === 0 ? (
            <View style={styles.state} testID="catalog-empty">
              <Ionicons name="library-outline" size={36} color={Colors.textMuted} />
              <Text style={styles.stateTitle}>
                {hub.hasActiveFilters ? 'Ningún ítem coincide con los filtros' : 'Tu catálogo está vacío'}
              </Text>
              <Text style={styles.stateText}>
                {hub.hasActiveFilters
                  ? 'Quita algún filtro o cambia la búsqueda.'
                  : 'Crea el primer insumo o acabado para empezar a comparar proveedores.'}
              </Text>
              {hub.hasActiveFilters ? (
                <TouchableOpacity style={styles.secondaryBtn} onPress={hub.clearFilters} testID="catalog-empty-clear">
                  <Text style={styles.secondaryText}>Quitar filtros</Text>
                </TouchableOpacity>
              ) : canManageItems ? (
                <TouchableOpacity style={styles.primaryBtn} onPress={() => { setEditing(null); setFormOpen(true); }} testID="catalog-empty-new">
                  <Text style={styles.primaryText}>Nuevo ítem</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : (
            pagination.pageItems.map((entry) => (
              <View key={entry.id}>
                <CatalogEntryRow
                  entry={entry}
                  wide={wide}
                  expanded={expandedId === entry.id}
                  canManage={canManageItems}
                  canSeePrice={canSeePrice}
                  onToggle={toggle}
                  onEdit={(e) => { setEditing(e); setFormOpen(true); }}
                  onDelete={setDeleting}
                />
                {expandedId === entry.id && (
                  <SupplierComparison
                    entry={entry}
                    wide={wide}
                    canManage={canManageOffers}
                    canSeePrice={canSeePrice}
                    onAssociate={setAssociating}
                    onSetPreferred={setPreferred}
                  />
                )}
              </View>
            ))
          )}

          {entries.length > 0 && (
            <>
              <View style={styles.tfoot}>
                <Text style={styles.footText}>
                  Toca un ítem para comparar precios, SKU y tiempos de entrega de cada proveedor.
                </Text>
              </View>
              <DataTablePaginationFooter
                page={pagination.page}
                limit={pagination.limit}
                total={pagination.total}
                totalPages={pagination.totalPages}
                itemLabelSingular="ítem"
                itemLabelPlural="ítems"
                testIDPrefix="catalog"
                onPageChange={pagination.setPage}
                onLimitChange={pagination.setLimit}
              />
            </>
          )}
        </View>
      </ScrollView>

      <CatalogEntryFormModal
        visible={formOpen}
        entry={editing}
        canEditCost={canManageItems}
        groups={hub.groups}
        onGroupCreated={hub.reload}
        onClose={() => setFormOpen(false)}
        onSave={saveEntry}
      />
      <CatalogGroupsModal
        visible={groupsOpen}
        groups={hub.groups}
        onClose={() => setGroupsOpen(false)}
        onChanged={hub.reload}
      />
      <CatalogDeleteConfirmModal
        visible={!!deleting}
        item={deleteTarget}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
      <OfferingFormModal
        visible={!!associating}
        fixedCatalogItemId={associating?.id}
        onClose={() => setAssociating(null)}
        onSaved={() => {
          setAssociating(null);
          setToast({ message: 'Proveedor asociado', type: 'success' });
          hub.reload();
        }}
      />
      <Toast
        visible={!!toast}
        message={toast?.message ?? ''}
        type={toast?.type ?? 'success'}
        onDismiss={() => setToast(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.lg, gap: Spacing.lg, paddingBottom: Spacing.xxl * 2, ...(Platform.OS === 'web' ? { maxWidth: 1440, width: '100%', alignSelf: 'center' as const } : {}) },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg },
  headerStack: { flexDirection: 'column', alignItems: 'stretch' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, flexWrap: 'wrap' },
  title: { ...Typography.display, color: Colors.text },
  multi: { backgroundColor: Hub.insumoBg, paddingHorizontal: 10, paddingVertical: 3, borderRadius: Radii.full },
  multiText: { ...Typography.caption, fontWeight: '700', color: Hub.insumoText },
  subtitle: { ...Typography.body, color: Colors.textSecondary },
  headerActions: { flexDirection: 'row', gap: Spacing.md },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, paddingHorizontal: Spacing.xl, borderRadius: Radii.md, backgroundColor: Hub.clay, justifyContent: 'center' },
  primaryText: { ...Typography.bodyBold, color: Colors.textInverse },
  secondaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, paddingHorizontal: Spacing.lg, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.borderMedium, backgroundColor: Colors.surface, justifyContent: 'center' },
  secondaryText: { ...Typography.bodyBold, color: Colors.text },
  table: { borderRadius: Radii.xl, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden', backgroundColor: Colors.surface },
  thead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, minHeight: 48, backgroundColor: Hub.ink },
  th: { ...Typography.caption, fontWeight: '700', color: Hub.inkText },
  tfoot: { flexDirection: 'row', padding: Spacing.lg, backgroundColor: Colors.surface },
  footText: { ...Typography.caption, color: Colors.textMuted, flex: 1 },
  state: { alignItems: 'center', gap: Spacing.sm, padding: Spacing.xxl },
  stateTitle: { ...Typography.title, color: Colors.text, textAlign: 'center' },
  stateText: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center', maxWidth: 420 },
});
