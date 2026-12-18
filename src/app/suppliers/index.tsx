// src/app/suppliers/index.tsx
// Directorio de Proveedores, Ofertas (N:M Insumos y Acabados) y Resumen de Gastos.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useSupplierStore } from '@/stores/supplier-store';
import { useAuthStore } from '@/stores/auth-store';
import {
  SUPPLIER_CATEGORY_LABELS,
  supplierApi,
  type SaveSupplierPayload,
  type Supplier,
  type SupplierCategory,
  type SupplierDetail,
  type SupplierExpenseSummary,
  type SupplierOffering,
} from '@/lib/supplier-api';
import { SupplierFormModal } from '@/features/suppliers/components/SupplierFormModal';
import { OfferingFormModal } from '@/features/suppliers/components/OfferingFormModal';
import { ResponsiveModalSurface } from '@/components/ui/ResponsiveModalSurface';
import { SelectChip } from '@/components/ui/SelectChip';
import { Button } from '@/components/ui/Button';
import { Toast } from '@/components/ui/Toast';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

const FILTER_CATEGORIES: { id: 'all' | SupplierCategory; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'material', label: 'Materiales' },
  { id: 'finish', label: 'Acabados' },
  { id: 'subcontract', label: 'Subcontratos' },
  { id: 'equipment', label: 'Equipos' },
  { id: 'transport', label: 'Transporte' },
];

export default function SuppliersDirectoryScreen() {
  const {
    suppliers,
    loading,
    fetchSuppliers,
    createSupplier,
    updateSupplier,
    deleteSupplier,
    fetchDetail,
    deleteOffering,
  } = useSupplierStore();

  const canManage = useAuthStore((s) => s.hasPermission('projects.create'));

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | SupplierCategory>('all');
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [detailSupplier, setDetailSupplier] = useState<SupplierDetail | null>(null);
  const [detailTab, setDetailTab] = useState<'offerings' | 'info' | 'expenses'>('offerings');
  const [expenseSummary, setExpenseSummary] = useState<SupplierExpenseSummary | null>(null);
  const [offeringModalOpen, setOfferingModalOpen] = useState(false);
  const [editingOffering, setEditingOffering] = useState<SupplierOffering | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void fetchSuppliers();
    }, [fetchSuppliers])
  );

  const filteredSuppliers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return suppliers.filter((s) => {
      const matchCat = selectedCategory === 'all' || s.category === selectedCategory;
      const matchQ =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q) ||
        (s.taxId || '').toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [suppliers, searchQuery, selectedCategory]);

  const openDetail = async (supplier: Supplier) => {
    setDetailTab('offerings');
    setExpenseSummary(null);
    setDetailSupplier({ ...supplier, offerings: [] });
    const full = await fetchDetail(supplier.id);
    if (full) {
      setDetailSupplier(full);
    }
  };

  const refreshDetail = async () => {
    if (!detailSupplier) return;
    const full = await fetchDetail(detailSupplier.id);
    if (full) {
      setDetailSupplier(full);
    }
  };

  useEffect(() => {
    if (!detailSupplier || detailTab !== 'expenses' || !canManage) return;
    void supplierApi
      .getExpenseSummary(detailSupplier.id)
      .then(setExpenseSummary)
      .catch(() => setExpenseSummary(null));
  }, [detailSupplier, detailTab, canManage]);

  const handleFormSubmit = async (payload: Omit<SaveSupplierPayload, 'id'>) => {
    if (editingSupplier) {
      const updated = await updateSupplier(editingSupplier.id, payload);
      if (updated) {
        setToastMessage('Proveedor actualizado');
        if (detailSupplier?.id === updated.id) {
          await refreshDetail();
        }
      }
    } else {
      await createSupplier(payload);
      setToastMessage('Proveedor creado');
    }
    setEditingSupplier(null);
  };

  const handleDeleteSupplier = async (sup: Supplier) => {
    await deleteSupplier(sup.id);
    setDetailSupplier(null);
    setToastMessage('Proveedor eliminado');
  };

  const handleRemoveOffering = async (offeringId: string) => {
    if (!detailSupplier) return;
    await deleteOffering(detailSupplier.id, offeringId);
    await refreshDetail();
    setToastMessage('Producto desvinculado');
  };

  const openWhatsApp = (phone?: string) => {
    if (!phone) return;
    const digits = phone.replace(/[^\d]/g, '');
    if (!digits) return;
    const full = digits.length === 10 ? `57${digits}` : digits;
    void Linking.openURL(`https://wa.me/${full}`);
  };

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Directorio de Proveedores</Text>
          <Text style={styles.subtitle}>
            Consulta qué insumos y acabados ofrece cada proveedor y compara precios.
          </Text>
        </View>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => {
            setEditingSupplier(null);
            setFormModalOpen(true);
          }}
          accessibilityRole="button"
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>Nuevo Proveedor</Text>
        </TouchableOpacity>
      </View>

      {/* Buscador y Filtros */}
      <View style={styles.filtersBox}>
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar por nombre, NIT o teléfono..."
            placeholderTextColor={Colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <SelectChip
          options={FILTER_CATEGORIES.map((cat) => ({
            value: cat.id,
            label: cat.label,
          }))}
          selectedValue={selectedCategory}
          onSelect={(val) => setSelectedCategory(val)}
          scrollable
        />
      </View>

      {/* Listado */}
      <ScrollView contentContainerStyle={styles.listContent}>
        {loading && suppliers.length === 0 ? (
          <Text style={styles.emptyText}>Cargando proveedores...</Text>
        ) : filteredSuppliers.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="storefront-outline" size={44} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>Sin proveedores registrados</Text>
            <Text style={styles.emptyText}>
              Agrega ferreterías, distribuidores de acabados o subcontratistas para vincular sus productos y precios.
            </Text>
          </View>
        ) : (
          filteredSuppliers.map((sup) => (
            <TouchableOpacity
              key={sup.id}
              style={styles.card}
              onPress={() => void openDetail(sup)}
              accessibilityRole="button"
            >
              <View style={styles.cardTop}>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardName}>{sup.name}</Text>
                  <Text style={styles.cardCat}>
                    {SUPPLIER_CATEGORY_LABELS[sup.category] || sup.category}
                  </Text>
                </View>

                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {sup.offeringsCount} {sup.offeringsCount === 1 ? 'producto' : 'productos'}
                  </Text>
                </View>
              </View>

              <View style={styles.cardBottom}>
                <Text style={styles.cardMeta} numberOfLines={1}>
                  {[
                    sup.phone ? `Tel: ${sup.phone}` : null,
                    sup.taxId
                      ? `${sup.documentType ? `${sup.documentType}: ` : 'Doc: '}${sup.taxId}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Sin teléfono registrado'}
                </Text>

                {sup.phone && (
                  <TouchableOpacity
                    style={styles.waIconBtn}
                    onPress={(e) => {
                      e.stopPropagation();
                      openWhatsApp(sup.phone);
                    }}
                    accessibilityLabel={`WhatsApp ${sup.name}`}
                  >
                    <Ionicons name="logo-whatsapp" size={18} color="#16A34A" />
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Modal Crear / Editar */}
      <SupplierFormModal
        visible={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingSupplier(null);
        }}
        onSubmit={handleFormSubmit}
        initialSupplier={editingSupplier}
        canManageFinancials={canManage}
        quickMode={!canManage}
      />

      {/* Modal Detalle de Proveedor */}
      <Modal
        visible={!!detailSupplier}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailSupplier(null)}
      >
        <ResponsiveModalSurface>
          {detailSupplier && (
            <View style={styles.detailModalCard}>
              <View style={styles.detailHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.detailTitle}>{detailSupplier.name}</Text>
                  <Text style={styles.detailSubtitle}>
                    {SUPPLIER_CATEGORY_LABELS[detailSupplier.category] || detailSupplier.category}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setDetailSupplier(null)} style={{ padding: 4 }}>
                  <Ionicons name="close" size={22} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <View style={styles.detailContainer}>
            <SelectChip
              options={[
                { value: 'offerings', label: `Productos (${detailSupplier.offerings.length})` },
                { value: 'info', label: 'Datos' },
                ...(canManage ? [{ value: 'expenses' as const, label: 'Gastos' }] : []),
              ]}
              selectedValue={detailTab}
              onSelect={(val) => setDetailTab(val)}
            />

            <ScrollView style={styles.detailScroll} showsVerticalScrollIndicator={false}>
              {detailTab === 'offerings' && (
                <View style={styles.tabBody}>
                  {canManage && (
                    <Button
                      label="+ Asociar o Crear Producto"
                      onPress={() => {
                        setEditingOffering(null);
                        setOfferingModalOpen(true);
                      }}
                      style={styles.linkBtn}
                    />
                  )}
                  {detailSupplier.offerings.length === 0 ? (
                    <Text style={styles.emptyText}>
                      Este proveedor aún no tiene insumos ni acabados asociados.
                    </Text>
                  ) : (
                    detailSupplier.offerings.map((o) => (
                      <View key={o.id} style={styles.offeringCard}>
                        <View style={styles.offeringInfo}>
                          <View style={styles.offeringTitleRow}>
                            <View
                              style={[
                                styles.typeTag,
                                o.itemType === 'finish'
                                  ? styles.typeTagFinish
                                  : styles.typeTagCatalog,
                              ]}
                            >
                              <Text style={styles.typeTagText}>
                                {o.itemType === 'finish' ? 'Acabado' : 'Insumo'}
                              </Text>
                            </View>
                            {o.isPreferred && (
                              <Ionicons name="star" size={15} color={Colors.primary} />
                            )}
                          </View>
                          <Text style={styles.offeringName}>{o.itemName}</Text>
                          <Text style={styles.offeringMeta}>
                            {[
                              o.itemBrand,
                              o.itemReference,
                              o.itemUnit ? `Unidad: ${o.itemUnit}` : null,
                              o.supplierSku ? `SKU: ${o.supplierSku}` : null,
                              o.leadTimeDays !== undefined
                                ? `${o.leadTimeDays} días`
                                : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || o.itemCategory}
                          </Text>
                        </View>

                        <View style={styles.offeringRight}>
                          {o.unitPrice !== undefined && (
                            <Text style={styles.offeringPrice}>
                              ${o.unitPrice.toLocaleString('es-CO')}
                            </Text>
                          )}
                          {canManage && (
                            <View style={{ flexDirection: 'row', gap: 4 }}>
                              <TouchableOpacity
                                onPress={() => {
                                  setEditingOffering(o);
                                  setOfferingModalOpen(true);
                                }}
                                style={styles.trashBtn}
                                accessibilityLabel="Editar precio de producto"
                              >
                                <Ionicons name="create-outline" size={18} color={Colors.primary} />
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => void handleRemoveOffering(o.id)}
                                style={styles.trashBtn}
                                accessibilityLabel="Desvincular producto"
                              >
                                <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                              </TouchableOpacity>
                            </View>
                          )}
                        </View>
                      </View>
                    ))
                  )}
                </View>
              )}

              {detailTab === 'info' && (
                <View style={styles.tabBody}>
                  <View style={styles.infoCard}>
                    <Text style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Teléfono / WhatsApp: </Text>
                      {detailSupplier.phone || 'No registrado'}
                    </Text>
                    <Text style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Documento: </Text>
                      {detailSupplier.taxId
                        ? `${detailSupplier.documentType ? `${detailSupplier.documentType} ` : ''}${detailSupplier.taxId}`
                        : 'No registrado'}
                    </Text>
                    <Text style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Correo: </Text>
                      {detailSupplier.email || 'No registrado'}
                    </Text>
                    {canManage && (
                      <Text style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Cuenta bancaria: </Text>
                        {detailSupplier.bankInfo || 'No registrada'}
                      </Text>
                    )}
                    {detailSupplier.notes && (
                      <Text style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Notas: </Text>
                        {detailSupplier.notes}
                      </Text>
                    )}
                  </View>

                  {detailSupplier.phone && (
                    <Button
                      label="Escribir por WhatsApp"
                      variant="outline"
                      onPress={() => openWhatsApp(detailSupplier.phone)}
                    />
                  )}

                  {canManage && (
                    <View style={styles.infoActions}>
                      <Button
                        label="Editar"
                        variant="outline"
                        onPress={() => {
                          setEditingSupplier(detailSupplier);
                          setFormModalOpen(true);
                        }}
                        style={styles.halfBtn}
                      />
                      <Button
                        label="Eliminar"
                        variant="outline"
                        onPress={() => void handleDeleteSupplier(detailSupplier)}
                        style={styles.halfBtn}
                      />
                    </View>
                  )}
                </View>
              )}

              {detailTab === 'expenses' && canManage && (
                <View style={styles.tabBody}>
                  <View style={styles.summaryBanner}>
                    <View>
                      <Text style={styles.summaryLabel}>Total comprado</Text>
                      <Text style={styles.summaryValue}>
                        ${(expenseSummary?.totalSpent || 0).toLocaleString('es-CO')}
                      </Text>
                    </View>
                    <View style={styles.summaryCountBox}>
                      <Text style={styles.summaryLabel}>Recibos</Text>
                      <Text style={styles.summaryCount}>
                        {expenseSummary?.expenseCount || 0}
                      </Text>
                    </View>
                  </View>

                  {(expenseSummary?.expenses || []).length === 0 ? (
                    <Text style={styles.emptyText}>
                      No hay gastos registrados con este proveedor todavía.
                    </Text>
                  ) : (
                    expenseSummary?.expenses.map((exp) => (
                      <View key={exp.id} style={styles.expenseRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.offeringName}>{exp.concept}</Text>
                          <Text style={styles.offeringMeta}>
                            {exp.projectName || 'Obra'} · {exp.expenseDate}
                          </Text>
                        </View>
                        <Text style={styles.offeringPrice}>
                          ${exp.amount.toLocaleString('es-CO')}
                        </Text>
                      </View>
                    ))
                  )}
                </View>
              )}
            </ScrollView>
              </View>
            </View>
          )}
        </ResponsiveModalSurface>
      </Modal>

      {/* Modal vincular o crear producto al proveedor */}
      {detailSupplier && (
        <OfferingFormModal
          visible={offeringModalOpen}
          onClose={() => {
            setOfferingModalOpen(false);
            setEditingOffering(null);
          }}
          onSaved={() => {
            void refreshDetail();
            setToastMessage(
              editingOffering ? 'Precio actualizado' : 'Producto asociado al proveedor'
            );
          }}
          fixedSupplierId={detailSupplier.id}
          initialOffering={editingOffering}
        />
      )}

      <Toast
        visible={!!toastMessage}
        message={toastMessage ?? ''}
        onDismiss={() => setToastMessage(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  headerText: {
    flex: 1,
    minWidth: 220,
  },
  title: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  primaryBtn: {
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  primaryBtnText: {
    ...Typography.body,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  filtersBox: {
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  searchWrap: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  searchInput: {
    flex: 1,
    ...Typography.body,
    color: Colors.text,
  },
  chipsScroll: {
    gap: Spacing.xs,
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.sm,
    paddingBottom: 80,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
    gap: Spacing.sm,
  },
  emptyTitle: {
    ...Typography.title,
    color: Colors.text,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  cardInfo: {
    flex: 1,
  },
  cardName: {
    ...Typography.title,
    color: Colors.secondary,
  },
  cardCat: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: Colors.primaryLight,
  },
  badgeText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primary,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardMeta: {
    ...Typography.caption,
    color: Colors.textSecondary,
    flex: 1,
  },
  waIconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailModalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    maxHeight: '90%',
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  detailTitle: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  detailSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  detailContainer: {
    gap: Spacing.md,
    maxHeight: 540,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  detailScroll: {
    maxHeight: 460,
  },
  tabBody: {
    gap: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  linkBtn: {
    minHeight: 48,
  },
  offeringCard: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  offeringInfo: {
    flex: 1,
    gap: 2,
  },
  offeringTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  typeTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.sm,
  },
  typeTagCatalog: {
    backgroundColor: '#E0F2FE',
  },
  typeTagFinish: {
    backgroundColor: '#FEF3C7',
  },
  typeTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.secondary,
  },
  offeringName: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.text,
  },
  offeringMeta: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  offeringRight: {
    alignItems: 'flex-end',
    gap: Spacing.xs,
  },
  offeringPrice: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.secondary,
  },
  trashBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCard: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    gap: Spacing.xs,
  },
  infoRow: {
    ...Typography.body,
    color: Colors.text,
  },
  infoLabel: {
    fontWeight: '700',
  },
  infoActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  halfBtn: {
    flex: 1,
    minHeight: 48,
  },
  summaryBanner: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.secondary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    ...Typography.caption,
    color: '#CBD5E1',
  },
  summaryValue: {
    ...Typography.headline,
    color: '#FFFFFF',
  },
  summaryCountBox: {
    alignItems: 'flex-end',
  },
  summaryCount: {
    ...Typography.headline,
    color: Colors.primary,
  },
  expenseRow: {
    padding: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
});
