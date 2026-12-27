// Barra de búsqueda y filtros: texto, tipo y desplegables de categoría (árbol), proveedor y disponibilidad.
import { matchesSearch, supplierTitle } from '@/lib/search';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import type { CatalogGroup, CatalogKind, OfferAvailability } from '@/lib/catalog-api';
import type { Supplier } from '@/lib/supplier-api';
import { SelectChip } from '@/components/ui/SelectChip';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { ancestorPath } from '../../catalog-hub';
import type { CatalogHubFilters } from '../../hooks/use-catalog-hub';
import { DropdownOption, FilterDropdown } from './FilterDropdown';
import { GroupTree, TreeControls, useGroupTreeControls } from './GroupTree';
import { Hub } from './hub-theme';

interface Props {
  filters: CatalogHubFilters;
  onChange: (patch: Partial<CatalogHubFilters>) => void;
  onClear: () => void;
  hasActiveFilters: boolean;
  suppliers: Supplier[];
  groups: CatalogGroup[];
  /** Abre el administrador de grupos (solo con permiso). */
  onManageGroups?: () => void;
  shown: number;
  total: number;
  wide: boolean;
}

const KINDS: { value: CatalogKind | 'all'; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'acabado', label: 'Acabados' },
  { value: 'insumo', label: 'Insumos' },
];

const CATEGORY_CHIPS: { value: CatalogHubFilters['category']; label: string }[] = [
  { value: 'all', label: 'Todos los tipos' },
  { value: 'material', label: 'Materiales' },
  { value: 'labor', label: 'Mano de Obra' },
  { value: 'equipment', label: 'Equipos' },
  { value: 'subcontract', label: 'Subcontratos' },
];

const AVAILABILITY: { value: OfferAvailability | 'all'; label: string; short: string }[] = [
  { value: 'all', label: 'Toda disponibilidad', short: 'Toda' },
  { value: 'in_stock', label: 'En stock', short: 'En stock' },
  { value: 'on_request', label: 'Bajo pedido', short: 'Bajo pedido' },
  { value: 'out_of_stock', label: 'Agotado', short: 'Agotado' },
];

function SearchField({ value, onChangeText, placeholder, testID, autoFocus }: { value: string; onChangeText: (v: string) => void; placeholder: string; testID: string; autoFocus?: boolean }) {
  return (
    <View style={styles.searchWrap}>
      <Ionicons name="search" size={18} color={Colors.textMuted} />
      <TextInput
        style={styles.searchInput}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        value={value}
        onChangeText={onChangeText}
        autoFocus={autoFocus}
        accessibilityLabel={placeholder}
        testID={testID}
      />
      {value.length > 0 && (
        <TouchableOpacity onPress={() => onChangeText('')} accessibilityLabel="Borrar búsqueda" style={styles.clearBtn} testID={`${testID}-clear`}>
          <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
        </TouchableOpacity>
      )}
    </View>
  );
}

/** Contenido del desplegable de categoría: buscador de grupos y árbol expandible. */
function CategoryPanel({ groups, kind, selectedId, onPick, onManage }: { groups: CatalogGroup[]; kind: CatalogKind | 'all'; selectedId: string; onPick: (id: string) => void; onManage?: () => void }) {
  const [query, setQuery] = useState('');
  const controls = useGroupTreeControls(groups, 'selected', selectedId);
  return (
    <View style={{ maxHeight: 460 }}>
      <View style={styles.panelHead}>
        <View style={{ flex: 1 }}>
          <SearchField value={query} onChangeText={setQuery} placeholder="Buscar categoría" testID="catalog-category-search" autoFocus />
        </View>
        {controls.hasBranches && !query && (
          <TreeControls onExpandAll={controls.expandAll} onCollapseAll={controls.collapseAll} testIDPrefix="catalog-category-tree" />
        )}
      </View>
      <ScrollView contentContainerStyle={{ padding: Spacing.sm }} keyboardShouldPersistTaps="handled">
        {groups.length === 0 && (
          <Text style={styles.panelEmpty} testID="catalog-category-empty">
            Aún no hay categorías. Créalas al registrar un ítem o desde Administrar categorías.
          </Text>
        )}
        <GroupTree
          groups={groups}
          kind={kind}
          selectedId={selectedId}
          onSelect={onPick}
          allLabel={query ? undefined : 'Todas las categorías'}
          query={query}
          controls={controls}
          testIDPrefix="catalog-category-tree"
        />
      </ScrollView>
      {onManage && (
        <TouchableOpacity style={styles.manage} onPress={onManage} accessibilityRole="button" testID="catalog-manage-groups">
          <Ionicons name="settings-outline" size={18} color={Colors.text} />
          <Text style={styles.manageText}>Administrar categorías</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export function CatalogToolbar({ filters, onChange, onClear, hasActiveFilters, suppliers, groups, onManageGroups, shown, total, wide }: Props) {
  const [supplierQuery, setSupplierQuery] = useState('');
  const supplierName = suppliers.find((s) => s.id === filters.supplierId)?.name;
  const availability = AVAILABILITY.find((a) => a.value === filters.availability) ?? AVAILABILITY[0];
  const categoryLabel = filters.groupId
    ? ancestorPath(groups, filters.groupId).map((g) => g.name).join(' / ') || 'Todas'
    : 'Todas';
  const visibleSuppliers = useMemo(() => {
    return suppliers.filter((s) => matchesSearch(supplierQuery, s.name, s.tradeName, s.taxId));
  }, [suppliers, supplierQuery]);

  return (
    <View style={styles.box} testID="catalog-toolbar">
      <View style={[styles.row, !wide && styles.rowStack]}>
        <View style={wide ? { flex: 1.5 } : undefined}>
          <SearchField
            value={filters.search}
            onChangeText={(search) => onChange({ search })}
            placeholder="Buscar por nombre, SKU, marca o proveedor"
            testID="catalog-search-input"
          />
        </View>

        <View style={styles.segment} testID="catalog-kind-filter" accessibilityRole="tablist">
          {KINDS.map((k) => {
            const active = filters.kind === k.value;
            return (
              <TouchableOpacity
                key={k.value}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                onPress={() => onChange({ kind: k.value })}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                testID={`catalog-kind-${k.value}`}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{k.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <SelectChip
          testID="catalog-type-filter"
          options={CATEGORY_CHIPS}
          selectedValue={filters.category}
          onSelect={(category) => onChange({ category: category as CatalogHubFilters['category'] })}
          scrollable
        />

        <View style={[styles.dropdowns, wide && { flex: 2 }]}>
          <FilterDropdown
            style={styles.dropdown}
            label="Categoría"
            valueLabel={categoryLabel}
            active={!!filters.groupId}
            panelWidth={340}
            testID="catalog-category-filter"
          >
            {(close) => (
              <CategoryPanel
                groups={groups}
                kind={filters.kind}
                selectedId={filters.groupId}
                onPick={(id) => {
                  onChange({ groupId: id });
                  close();
                }}
                onManage={
                  onManageGroups
                    ? () => {
                        close();
                        onManageGroups();
                      }
                    : undefined
                }
              />
            )}
          </FilterDropdown>

          <FilterDropdown
            style={styles.dropdown}
            label="Proveedor"
            valueLabel={supplierName ?? 'Todos'}
            active={!!filters.supplierId}
            panelWidth={300}
            testID="catalog-supplier-filter"
          >
            {(close) => (
              <View style={{ maxHeight: 400 }}>
                {suppliers.length > 6 && (
                  <View style={styles.panelHead}>
                    <View style={{ flex: 1 }}>
                      <SearchField value={supplierQuery} onChangeText={setSupplierQuery} placeholder="Buscar proveedor" testID="catalog-supplier-search" />
                    </View>
                  </View>
                )}
                <ScrollView keyboardShouldPersistTaps="handled">
                  {!supplierQuery && (
                    <DropdownOption
                      label="Todos los proveedores"
                      selected={!filters.supplierId}
                      onPress={() => { onChange({ supplierId: '' }); close(); }}
                      testID="catalog-supplier-all"
                    />
                  )}
                  {visibleSuppliers.map((s) => (
                    <DropdownOption
                      key={s.id}
                      label={supplierTitle(s)}
                      selected={filters.supplierId === s.id}
                      onPress={() => { onChange({ supplierId: s.id }); close(); }}
                      testID={`catalog-supplier-${s.id}`}
                    />
                  ))}
                  {visibleSuppliers.length === 0 && <Text style={styles.panelEmpty}>Ningún proveedor coincide.</Text>}
                </ScrollView>
              </View>
            )}
          </FilterDropdown>

          <FilterDropdown
            style={styles.dropdown}
            label="Disponibilidad"
            valueLabel={availability.short}
            active={filters.availability !== 'all'}
            panelWidth={240}
            testID="catalog-availability-filter"
          >
            {(close) => (
              <View>
                {AVAILABILITY.map((a) => (
                  <DropdownOption
                    key={a.value}
                    label={a.label}
                    selected={filters.availability === a.value}
                    onPress={() => { onChange({ availability: a.value }); close(); }}
                    testID={`catalog-availability-${a.value}`}
                  />
                ))}
              </View>
            )}
          </FilterDropdown>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.hint}>
          Combina búsqueda, tipo, categoría, proveedor o disponibilidad para acotar el catálogo
        </Text>
        <View style={styles.countRow}>
          {hasActiveFilters && (
            <TouchableOpacity onPress={onClear} style={styles.resetBtn} accessibilityRole="button" testID="catalog-clear-filters">
              <Text style={styles.resetText}>Quitar filtros</Text>
            </TouchableOpacity>
          )}
          <Text style={styles.count} testID="catalog-count">
            Mostrando {shown} de {Math.max(total, shown)} {Math.max(total, shown) === 1 ? 'ítem' : 'ítems'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.xl, padding: Spacing.lg, gap: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  rowStack: { flexDirection: 'column', alignItems: 'stretch' },
  dropdowns: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' },
  dropdown: { flexGrow: 1, flexBasis: 150, minWidth: 150 },
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 48, paddingHorizontal: Spacing.md, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.borderMedium, backgroundColor: Colors.background },
  searchInput: { flex: 1, minHeight: 44, ...Typography.body, color: Colors.text },
  clearBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', padding: 3, borderRadius: Radii.md, backgroundColor: Colors.surfaceSubtle, borderWidth: 1, borderColor: Colors.border },
  segmentBtn: { flex: 1, minHeight: 44, minWidth: 88, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.md, borderRadius: Radii.sm },
  segmentBtnActive: { backgroundColor: Hub.ink },
  segmentText: { ...Typography.bodyBold, color: Colors.textSecondary },
  segmentTextActive: { color: Colors.textInverse },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.md, flexWrap: 'wrap', borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: Spacing.md },
  hint: { ...Typography.caption, color: Colors.textSecondary, flexShrink: 1 },
  countRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  count: { ...Typography.caption, color: Colors.textSecondary },
  resetBtn: { minHeight: 44, justifyContent: 'center' },
  resetText: { ...Typography.bodyBold, color: Hub.clayText },
  panelHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, padding: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  panelEmpty: { ...Typography.caption, color: Colors.textMuted, padding: Spacing.md },
  manage: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48, borderTopWidth: 1, borderTopColor: Colors.border },
  manageText: { ...Typography.bodyBold, color: Colors.text },
});
