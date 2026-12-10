// src/components/budgets/AddPartidaModal.tsx
// Modal avanzado para agregar partidas a un capítulo de obra:
// Permite buscar insumos en el Catálogo Maestro o crear partidas personalizadas en línea.

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SelectChip } from '@/components/ui/SelectChip';
import { useCatalogStore, type CatalogItem } from '@/stores/catalog-store';
import { useRoleStore } from '@/stores/role-store';
import { useAuthStore } from '@/stores/auth-store';
import { formatMoney } from '@/lib/budget-math';

export interface AddPartidaModalProps {
  visible: boolean;
  chapterName: string;
  onClose: () => void;
  onAddPartida: (partidaData: {
    code?: string;
    catalog_item_id?: string;
    description: string;
    unit: string;
    quantity: number;
    unit_cost_internal: number;
    margin_percentage: number;
    category: 'material' | 'labor' | 'equipment' | 'subcontract';
  }) => void;
  testID?: string;
}

const COMMON_UNITS = ['m²', 'un', 'ml', 'm³', 'glb', 'kg', 'pto', 'dia'];

export function AddPartidaModal({
  visible,
  chapterName,
  onClose,
  onAddPartida,
  testID = 'add-partida-modal',
}: AddPartidaModalProps) {
  const { items: catalogItems, fetchCatalog, addItem: addCatalogItem } = useCatalogStore();
  const { roleConfig } = useRoleStore();
  const canViewQuotes = useAuthStore((s) => s.hasPermission('crm.quotes.view'));

  useEffect(() => {
    if (visible && canViewQuotes) {
      void fetchCatalog();
    }
  }, [visible, canViewQuotes, fetchCatalog]);

  const [activeTab, setActiveTab] = useState<'catalog' | 'custom'>('catalog');

  // Filtros del catálogo
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<string>('all');
  const [selectedCatalogItem, setSelectedCatalogItem] = useState<CatalogItem | null>(null);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Valores de inserción de catálogo
  const [catalogQty, setCatalogQty] = useState('1');
  const [catalogMargin, setCatalogMargin] = useState('25');
  const [catalogCost, setCatalogCost] = useState('');

  // Valores de partida personalizada
  const [customDesc, setCustomDesc] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [customCategory, setCustomCategory] = useState<'material' | 'labor' | 'equipment' | 'subcontract'>('material');
  const [customUnit, setCustomUnit] = useState('m²');
  const [customQty, setCustomQty] = useState('1');
  const [customCost, setCustomCost] = useState('50000');
  const [customMargin, setCustomMargin] = useState('25');
  const [saveToCatalog, setSaveToCatalog] = useState(false);

  // Errores
  const [customDescError, setCustomDescError] = useState('');

  if (!visible) return null;

  const catalogCategories = [
    { value: 'all', label: `Todos (${catalogItems.length})` },
    { value: 'material', label: 'Materiales' },
    { value: 'labor', label: 'Mano de Obra' },
    { value: 'equipment', label: 'Equipos' },
    { value: 'subcontract', label: 'Subcontratos' },
  ];

  const filteredCatalog = catalogItems.filter((item) => {
    const matchesCat = catalogCategory === 'all' || item.category === catalogCategory;
    const matchesSearch =
      !catalogSearch ||
      item.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      (item.code && item.code.toLowerCase().includes(catalogSearch.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const handleSelectCatalogItem = (item: CatalogItem) => {
    setSelectedCatalogItem(item);
    setCatalogCost(String(item.unit_cost));
  };

  const handleInsertFromCatalog = () => {
    if (!selectedCatalogItem) return;

    const qty = parseFloat(catalogQty) || 1;
    const cost = parseFloat(catalogCost) || selectedCatalogItem.unit_cost;
    const margin = parseFloat(catalogMargin) || 20;

    onAddPartida({
      ...(selectedCatalogItem.code ? { code: selectedCatalogItem.code } : {}),
      catalog_item_id: selectedCatalogItem.id,
      description: selectedCatalogItem.name,
      unit: selectedCatalogItem.unit,
      quantity: qty,
      unit_cost_internal: cost,
      margin_percentage: margin,
      category: selectedCatalogItem.category,
    });

    handleClose();
  };

  const handleInsertCustom = () => {
    if (!customDesc.trim()) {
      setCustomDescError('Ingresa la descripción del ítem');
      return;
    }
    setCustomDescError('');

    const qty = parseFloat(customQty) || 1;
    const cost = parseFloat(customCost) || 0;
    const margin = parseFloat(customMargin) || 20;

    if (saveToCatalog) {
      addCatalogItem({
        ...(customCode.trim() ? { code: customCode.trim() } : {}),
        name: customDesc.trim(),
        category: customCategory,
        unit: customUnit.trim() || 'un',
        unit_cost: cost,
        notes: 'Insumo registrado desde presupuesto',
      });
    }

    onAddPartida({
      ...(customCode.trim() ? { code: customCode.trim() } : {}),
      description: customDesc.trim(),
      unit: customUnit.trim() || 'un',
      quantity: qty,
      unit_cost_internal: cost,
      margin_percentage: margin,
      category: customCategory,
    });

    handleClose();
  };

  const handleSwitchToCustomFromSearch = () => {
    setCustomDesc(catalogSearch);
    setActiveTab('custom');
  };

  const handleClose = () => {
    setSelectedCatalogItem(null);
    setCatalogSearch('');
    setCatalogQty('1');
    setCatalogMargin('25');
    setCustomDesc('');
    setCustomCode('');
    setCustomDescError('');
    onClose();
  };

  // Cálculos en vivo para catálogo
  const calcCatalogCost = parseFloat(catalogCost) || (selectedCatalogItem?.unit_cost ?? 0);
  const calcCatalogMargin = parseFloat(catalogMargin) || 0;
  const calcCatalogQty = parseFloat(catalogQty) || 1;
  const catalogUnitSale = calcCatalogCost * (1 + calcCatalogMargin / 100);
  const catalogTotalSale = calcCatalogQty * catalogUnitSale;

  // Cálculos en vivo para personalizada
  const calcCustomCost = parseFloat(customCost) || 0;
  const calcCustomMargin = parseFloat(customMargin) || 0;
  const calcCustomQty = parseFloat(customQty) || 1;
  const customUnitSale = calcCustomCost * (1 + calcCustomMargin / 100);
  const customTotalSale = calcCustomQty * customUnitSale;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={styles.modalCard} testID={`${testID}-card`}>
          {/* Cabecera */}
          <View style={styles.modalHeader}>
            <View style={{ flex: 1, marginRight: Spacing.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="add-circle" size={20} color={Colors.primary} />
                <Text style={styles.modalTitle}>Agregar Ítem</Text>
              </View>
              <Text style={styles.modalSubtitle} numberOfLines={1}>
                Sección: <Text style={{ fontWeight: '700', color: Colors.secondary }}>{chapterName}</Text>
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeBtn}
              accessibilityLabel="Cerrar modal"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              testID={`${testID}-close-btn`}
            >
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Selector de Pestañas: Buscar en Catálogo vs Crear Personalizada */}
          <View style={styles.tabsContainer}>
            <TouchableOpacity
              onPress={() => setActiveTab('catalog')}
              style={[styles.tabBtn, activeTab === 'catalog' && styles.tabBtnActive]}
              testID="tab-search-catalog"
            >
              <Ionicons
                name="search"
                size={16}
                color={activeTab === 'catalog' ? Colors.primary : Colors.textMuted}
              />
              <Text
                style={[
                  styles.tabBtnText,
                  activeTab === 'catalog' && styles.tabBtnTextActive,
                ]}
              >
                Buscar en Catálogo
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab('custom')}
              style={[styles.tabBtn, activeTab === 'custom' && styles.tabBtnActive]}
              testID="tab-custom-item"
            >
              <Ionicons
                name="create-outline"
                size={16}
                color={activeTab === 'custom' ? Colors.primary : Colors.textMuted}
              />
              <Text
                style={[
                  styles.tabBtnText,
                  activeTab === 'custom' && styles.tabBtnTextActive,
                ]}
              >
                Ítem Personalizado
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: Spacing.lg }}
          >
            {activeTab === 'catalog' ? (
              /* ================= TAB 1: BUSCAR EN CATÁLOGO ================= */
              <View>
                {/* Buscador de Insumos */}
                <View style={[styles.searchBar, isSearchFocused && styles.searchBarFocused]}>
                  <Ionicons
                    name="search"
                    size={18}
                    color={isSearchFocused ? Colors.primary : Colors.textMuted}
                  />
                  <TextInput
                    value={catalogSearch}
                    onChangeText={setCatalogSearch}
                    onFocus={() => setIsSearchFocused(true)}
                    onBlur={() => setIsSearchFocused(false)}
                    placeholder="Buscar por nombre o código (ej. M-01, Porcelanato)..."
                    placeholderTextColor={Colors.textMuted}
                    style={styles.searchInput}
                    testID="partida-search-input"
                  />
                  {catalogSearch.length > 0 && (
                    <TouchableOpacity onPress={() => setCatalogSearch('')}>
                      <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Filtro de Categoría */}
                <SelectChip
                  options={catalogCategories}
                  selectedValue={catalogCategory}
                  onSelect={setCatalogCategory}
                  containerStyle={{ marginBottom: Spacing.sm }}
                />

                {/* Lista de Insumos Encontrados */}
                {filteredCatalog.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Ionicons name="search-outline" size={32} color={Colors.textMuted} />
                    <Text style={styles.emptyTitle}>Insumo no encontrado</Text>
                    <Text style={styles.emptySubtitle}>
                      No hay insumos en el catálogo que coincidan con &quot;{catalogSearch}&quot;.
                    </Text>
                    <Button
                      label="Crear como Ítem Personalizado"
                      variant="primary"
                      size="sm"
                      icon={<Ionicons name="add" size={16} color={Colors.textInverse} />}
                      onPress={handleSwitchToCustomFromSearch}
                      style={{ marginTop: Spacing.sm }}
                      testID="btn-switch-custom-from-empty"
                    />
                  </View>
                ) : (
                  <View style={styles.catalogItemsList}>
                    {filteredCatalog.map((item) => {
                      const isSelected = selectedCatalogItem?.id === item.id;
                      return (
                        <TouchableOpacity
                          key={item.id}
                          onPress={() => handleSelectCatalogItem(item)}
                          style={[
                            styles.catalogItemRow,
                            isSelected && styles.catalogItemRowSelected,
                          ]}
                          testID={`catalog-option-${item.id}`}
                        >
                          <View style={{ flex: 1, marginRight: Spacing.sm }}>
                            <View style={styles.itemBadgeRow}>
                              {item.code && <Badge label={item.code} variant="secondary" />}
                              <Badge
                                label={
                                  item.category === 'material'
                                    ? 'Material'
                                    : item.category === 'labor'
                                    ? 'Mano de Obra'
                                    : item.category === 'equipment'
                                    ? 'Equipo'
                                    : 'Subcontrato'
                                }
                                variant={item.category === 'labor' ? 'warning' : 'primary'}
                              />
                            </View>
                            <Text style={styles.itemTitle}>{item.name}</Text>
                          </View>

                          <View style={{ alignItems: 'flex-end' }}>
                            {roleConfig.canViewFinancialMargins && (
                              <Text style={styles.itemCost}>{formatMoney(item.unit_cost)}</Text>
                            )}
                            <Text style={styles.itemUnit}>/ {item.unit}</Text>
                            {isSelected && (
                              <Ionicons
                                name="checkmark-circle"
                                size={20}
                                color={Colors.primary}
                                style={{ marginTop: 4 }}
                              />
                            )}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                {/* Panel de Ajuste e Inserción si hay ítem seleccionado */}
                {selectedCatalogItem && (
                  <View style={styles.selectedAdjustmentCard}>
                    <View style={styles.adjustmentHeader}>
                      <Ionicons name="options" size={16} color={Colors.primary} />
                      <Text style={styles.adjustmentTitle}>
                        Ajuste de Cantidad y Margen: {selectedCatalogItem.name}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
                      <View style={{ flex: 1 }}>
                        <Input
                          label={`Cantidad (${selectedCatalogItem.unit})`}
                          keyboardType="numeric"
                          value={catalogQty}
                          onChangeText={setCatalogQty}
                          placeholder="1"
                          testID="input-catalog-qty"
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Input
                          label="% Margen Ganancia"
                          keyboardType="numeric"
                          value={catalogMargin}
                          onChangeText={setCatalogMargin}
                          placeholder="25"
                          testID="input-catalog-margin"
                        />
                      </View>
                    </View>

                    {roleConfig.canViewFinancialMargins && (
                      <Input
                        label="Costo Unitario Interno (COP)"
                        keyboardType="numeric"
                        value={catalogCost}
                        onChangeText={setCatalogCost}
                        placeholder={String(selectedCatalogItem.unit_cost)}
                        testID="input-catalog-cost"
                      />
                    )}

                    {/* Previsualización en Vivo */}
                    <View style={styles.previewBox}>
                      <View style={styles.previewRow}>
                        <Text style={styles.previewLabel}>Precio Venta Unitario:</Text>
                        <Text style={styles.previewVal}>{formatMoney(catalogUnitSale)}</Text>
                      </View>
                      <View style={[styles.previewRow, styles.previewTotalRow]}>
                        <Text style={styles.previewTotalLabel}>TOTAL VENTA ÍTEM:</Text>
                        <Text style={styles.previewTotalVal}>{formatMoney(catalogTotalSale)}</Text>
                      </View>
                    </View>

                    <Button
                      label="Insertar Ítem en Sección"
                      variant="primary"
                      size="lg"
                      icon={<Ionicons name="add" size={18} color={Colors.textInverse} />}
                      onPress={handleInsertFromCatalog}
                      style={{ marginTop: Spacing.sm }}
                      testID="confirm-insert-selected-catalog-item"
                    />
                  </View>
                )}
              </View>
            ) : (
              /* ================= TAB 2: PARTIDA PERSONALIZADA ================= */
              <View>
                <Input
                  label="Descripción del Ítem"
                  required
                  value={customDesc}
                  onChangeText={setCustomDesc}
                  placeholder="Ej: Demolición de mesón y retiro de escombros..."
                  error={customDescError}
                  testID="input-custom-desc"
                />

                <Input
                  label="Código / Ref."
                  value={customCode}
                  onChangeText={setCustomCode}
                  placeholder="Ej: M-11 (opcional)"
                  testID="input-custom-code"
                />

                {/* Categoría */}
                <Text style={styles.fieldLabel}>Categoría del Ítem</Text>
                <View style={styles.chipsRow}>
                  {(['material', 'labor', 'equipment', 'subcontract'] as const).map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setCustomCategory(cat)}
                      style={[
                        styles.categoryPill,
                        customCategory === cat && styles.categoryPillActive,
                      ]}
                      testID={`custom-cat-${cat}`}
                    >
                      <Text
                        style={[
                          styles.categoryPillText,
                          customCategory === cat && styles.categoryPillTextActive,
                        ]}
                      >
                        {cat === 'material'
                          ? 'Material'
                          : cat === 'labor'
                          ? 'Mano de Obra'
                          : cat === 'equipment'
                          ? 'Equipo'
                          : 'Subcontrato'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Unidad de Medida */}
                <Text style={styles.fieldLabel}>Unidad de Medida</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.sm }}>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {COMMON_UNITS.map((u) => (
                      <TouchableOpacity
                        key={u}
                        onPress={() => setCustomUnit(u)}
                        style={[styles.unitPill, customUnit === u && styles.unitPillActive]}
                      >
                        <Text style={[styles.unitPillText, customUnit === u && styles.unitPillTextActive]}>
                          {u}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>

                <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
                  <View style={{ flex: 1 }}>
                    <Input
                      label="Cantidad"
                      keyboardType="numeric"
                      value={customQty}
                      onChangeText={setCustomQty}
                      placeholder="1"
                      testID="input-custom-qty"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input
                      label="Unidad Manual"
                      value={customUnit}
                      onChangeText={setCustomUnit}
                      placeholder="m², un..."
                    />
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
                  <View style={{ flex: 1 }}>
                    <Input
                      label="Costo Unitario (COP)"
                      keyboardType="numeric"
                      value={customCost}
                      onChangeText={setCustomCost}
                      placeholder="50000"
                      testID="input-custom-cost"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input
                      label="% Margen"
                      keyboardType="numeric"
                      value={customMargin}
                      onChangeText={setCustomMargin}
                      placeholder="25"
                      testID="input-custom-margin"
                    />
                  </View>
                </View>

                {/* Opción para guardar en Catálogo Maestro */}
                <TouchableOpacity
                  onPress={() => setSaveToCatalog(!saveToCatalog)}
                  style={styles.saveCatalogCheckboxRow}
                  testID="checkbox-save-to-catalog"
                >
                  <Ionicons
                    name={saveToCatalog ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={saveToCatalog ? Colors.primary : Colors.textMuted}
                  />
                  <View style={{ flex: 1, marginLeft: Spacing.xs }}>
                    <Text style={styles.checkboxLabel}>
                      Guardar también en el Catálogo Maestro
                    </Text>
                    <Text style={styles.checkboxHint}>
                      Quedará disponible para reutilizarse en futuros presupuestos.
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Previsualización en Vivo */}
                <View style={styles.previewBox}>
                  <View style={styles.previewRow}>
                    <Text style={styles.previewLabel}>Costo Directo Subtotal:</Text>
                    <Text style={styles.previewVal}>
                      {formatMoney(calcCustomQty * calcCustomCost)}
                    </Text>
                  </View>
                  <View style={styles.previewRow}>
                    <Text style={styles.previewLabel}>Precio Venta Unitario:</Text>
                    <Text style={styles.previewVal}>{formatMoney(customUnitSale)}</Text>
                  </View>
                  <View style={[styles.previewRow, styles.previewTotalRow]}>
                    <Text style={styles.previewTotalLabel}>TOTAL VENTA ÍTEM:</Text>
                    <Text style={styles.previewTotalVal}>{formatMoney(customTotalSale)}</Text>
                  </View>
                </View>

                <Button
                  label="Insertar Ítem Personalizado"
                  variant="primary"
                  size="lg"
                  icon={<Ionicons name="checkmark-done" size={18} color={Colors.textInverse} />}
                  onPress={handleInsertCustom}
                  style={{ marginTop: Spacing.md }}
                  testID="confirm-insert-custom-item"
                />
              </View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    maxHeight: '92%',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    ...Shadows.modal,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    marginBottom: Spacing.sm,
  },
  modalTitle: {
    ...Typography.title,
    color: Colors.secondary,
  },
  modalSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    padding: Spacing.xs,
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    padding: 3,
    marginBottom: Spacing.md,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: Radii.sm,
    gap: 6,
    minHeight: 44,
  },
  tabBtnActive: {
    backgroundColor: Colors.surface,
    ...Shadows.card,
  },
  tabBtnText: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  tabBtnTextActive: {
    color: Colors.primaryHover,
    fontWeight: '700',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    minHeight: 48,
    marginBottom: Spacing.xs,
    gap: Spacing.sm,
  },
  searchBarFocused: {
    borderColor: Colors.primary,
  },
  searchInput: {
    flex: 1,
    ...Typography.body,
    color: Colors.text,
    borderWidth: 0,
    backgroundColor: 'transparent',
    paddingVertical: 0,
    ...(Platform.OS === 'web'
      ? ({ outlineStyle: 'none', outlineWidth: 0, boxShadow: 'none' } as any)
      : {}),
  },
  catalogItemsList: {
    maxHeight: 220,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    marginBottom: Spacing.sm,
  },
  catalogItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceSubtle,
  },
  catalogItemRowSelected: {
    backgroundColor: Colors.primaryLight,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  itemBadgeRow: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 2,
  },
  itemTitle: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  itemCost: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.secondary,
  },
  itemUnit: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
  },
  emptyBox: {
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    marginVertical: Spacing.sm,
    gap: 6,
  },
  emptyTitle: {
    ...Typography.bodyBold,
    color: Colors.secondary,
  },
  emptySubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
    maxWidth: 260,
  },
  selectedAdjustmentCard: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    borderRadius: Radii.md,
    padding: Spacing.md,
    marginTop: Spacing.xs,
  },
  adjustmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.sm,
  },
  adjustmentTitle: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.secondary,
    flex: 1,
  },
  previewBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.sm,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: Spacing.xs,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  previewLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  previewVal: {
    ...Typography.bodyBold,
    fontSize: 12,
    color: Colors.secondary,
  },
  previewTotalRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    marginTop: 4,
    paddingTop: 4,
  },
  previewTotalLabel: {
    ...Typography.caption,
    fontWeight: '800',
    color: Colors.primaryHover,
  },
  previewTotalVal: {
    ...Typography.title,
    fontSize: 14,
    color: Colors.primaryHover,
  },
  fieldLabel: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: Spacing.sm,
  },
  categoryPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  categoryPillActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  categoryPillTextActive: {
    color: Colors.primaryHover,
    fontWeight: '700',
  },
  unitPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  unitPillActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  unitPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  unitPillTextActive: {
    color: Colors.primaryHover,
    fontWeight: '700',
  },
  saveCatalogCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    marginVertical: Spacing.xs,
  },
  checkboxLabel: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.secondary,
  },
  checkboxHint: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
});
