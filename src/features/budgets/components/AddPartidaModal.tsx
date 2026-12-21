// src/features/budgets/components/AddPartidaModal.tsx
// Modal para agregar un ítem al presupuesto: catálogo unificado de insumos y acabados,
// ítem personalizado, tipo de ítem y proveedores opcionales (ninguno, uno o varios).
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Hub } from '@/features/catalog/components/hub/hub-theme';
import {
  formatCop,
  groupLabel,
  KIND_LABELS,
  priceRangeLabel,
} from '@/features/catalog/catalog-hub';
import {
  catalogEntriesApi,
  type CatalogEntry,
  type CatalogKind,
  type CatalogOfferEntry,
} from '@/lib/catalog-api';
import {
  aiuMarkupPercentage,
  formatMoney,
  type BudgetPricingConfig,
} from '@/lib/budget-math';
import { supplierApi, type Supplier } from '@/lib/supplier-api';
import { useAuthStore } from '@/stores/auth-store';
import { Colors } from '@/theme/tokens';
import { SupplierAssignmentSection } from './add-partida/SupplierAssignmentSection';
import type { AssignedSupplier } from './add-partida/types';
import { styles } from './add-partida/add-partida-styles';

export type AddPartidaCategory = 'material' | 'labor' | 'equipment' | 'subcontract';

export interface AddPartidaInput {
  code?: string;
  catalog_item_id?: string;
  description: string;
  unit: string;
  quantity: number;
  unit_cost_internal: number;
  margin_percentage: number;
  category: AddPartidaCategory;
  kind?: CatalogKind;
  suppliers?: AssignedSupplier[];
}

export interface AddPartidaModalProps {
  visible: boolean;
  chapterName: string;
  pricing?: BudgetPricingConfig;
  onClose: () => void;
  onAddPartida: (partidaData: AddPartidaInput) => void;
  testID?: string;
}

const COMMON_UNITS = ['m²', 'un', 'ml', 'm³', 'glb', 'kg', 'pto', 'día'];
const CATALOG_RESULTS_LIMIT = 5;

const CATEGORY_OPTIONS: {
  value: AddPartidaCategory;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { value: 'material', label: 'Material', icon: 'cube-outline' },
  { value: 'labor', label: 'Mano de obra', icon: 'people-outline' },
  { value: 'equipment', label: 'Equipo', icon: 'construct-outline' },
  { value: 'subcontract', label: 'Subcontrato', icon: 'briefcase-outline' },
];

const KIND_OPTIONS: {
  value: CatalogKind;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  hint: string;
}[] = [
  {
    value: 'insumo',
    label: 'Insumo',
    icon: 'cube-outline',
    hint: 'Materiales y elementos de obra.',
  },
  {
    value: 'acabado',
    label: 'Acabado',
    icon: 'color-palette-outline',
    hint: 'Revestimientos y especificaciones de diseño.',
  },
];

function parseNumber(value: string): number {
  const parsed = parseFloat(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
}

type CatalogPriceSource =
  | { type: 'manual' }
  | { type: 'suggested' }
  | { type: 'offer'; supplierId: string };

function defaultPriceForEntry(
  entry: CatalogEntry,
  featuredSupplierId?: string
): { cost: number; source: CatalogPriceSource } {
  if (typeof entry.suggestedPrice === 'number') {
    return { cost: entry.suggestedPrice, source: { type: 'suggested' } };
  }
  const offer =
    entry.offers.find(
      (o) => o.supplierId === featuredSupplierId && typeof o.unitPrice === 'number'
    ) ?? entry.offers.find((o) => typeof o.unitPrice === 'number');
  if (offer && typeof offer.unitPrice === 'number') {
    return {
      cost: offer.unitPrice,
      source: { type: 'offer', supplierId: offer.supplierId },
    };
  }
  return { cost: entry.unitCost || 0, source: { type: 'manual' } };
}

function entryPriceSummary(entry: CatalogEntry): {
  primary: string;
  secondary?: string;
  reference?: boolean;
} {
  const range = priceRangeLabel(entry);
  if (range) {
    return {
      primary: range,
      secondary:
        typeof entry.priceMin === 'number'
          ? `Desde ${formatCop(entry.priceMin)} / ${entry.unit}`
          : `Por ${entry.unit}`,
    };
  }
  if (entry.offers.length === 0 && entry.unitCost > 0) {
    return {
      primary: `${formatCop(entry.unitCost)} / ${entry.unit}`,
      reference: true,
    };
  }
  if (entry.offers.length > 0) {
    return { primary: 'Precio restringido' };
  }
  return { primary: 'Sin precio' };
}

function KindBadge({ kind }: { kind: CatalogKind }) {
  return (
    <View
      style={[
        styles.kindBadge,
        kind === 'acabado' ? styles.kindBadgeAcabado : styles.kindBadgeInsumo,
      ]}
    >
      <Text
        style={[
          styles.kindBadgeText,
          kind === 'acabado' ? styles.kindBadgeTextAcabado : styles.kindBadgeTextInsumo,
        ]}
      >
        {KIND_LABELS[kind]}
      </Text>
    </View>
  );
}

function AddPartidaForm({
  chapterName,
  pricing,
  onClose,
  onAddPartida,
  testID,
}: Omit<AddPartidaModalProps, 'visible'> & { testID: string }) {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canViewMargins = hasPermission('budgets.margins.view');
  const canViewCatalog = hasPermission('catalog.view');
  const canManageCatalog = hasPermission('catalog.manage');
  const canViewSuppliers = hasPermission('suppliers.view');
  const isAiu = pricing?.taxScheme === 'aiu';
  const aiuMarkup = aiuMarkupPercentage(pricing);

  const [activeTab, setActiveTab] = useState<'catalog' | 'custom'>('catalog');
  const [kind, setKind] = useState<CatalogKind>('insumo');

  // Catálogo unificado
  const [entries, setEntries] = useState<CatalogEntry[]>([]);
  const [entriesLoading, setEntriesLoading] = useState(true);
  const [entriesError, setEntriesError] = useState<string | null>(null);
  const [catalogReloadKey, setCatalogReloadKey] = useState(0);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<CatalogEntry | null>(null);
  const [catalogQty, setCatalogQty] = useState('1');
  const [catalogQtyError, setCatalogQtyError] = useState('');
  const [catalogMargin, setCatalogMargin] = useState('25');
  const [catalogCost, setCatalogCost] = useState('');
  const [catalogPriceSource, setCatalogPriceSource] = useState<CatalogPriceSource>({
    type: 'manual',
  });
  const [catalogSuppliers, setCatalogSuppliers] = useState<AssignedSupplier[]>([]);

  // Directorio de proveedores
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [suppliersLoading, setSuppliersLoading] = useState(canViewSuppliers);
  const [suppliersError, setSuppliersError] = useState<string | null>(null);
  const [suppliersReloadKey, setSuppliersReloadKey] = useState(0);

  // Ítem personalizado
  const [customDesc, setCustomDesc] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [customCategory, setCustomCategory] = useState<AddPartidaCategory>('material');
  const [customUnit, setCustomUnit] = useState('un');
  const [customQty, setCustomQty] = useState('1');
  const [customCost, setCustomCost] = useState('0');
  const [customMargin, setCustomMargin] = useState('25');
  const [customSuppliers, setCustomSuppliers] = useState<AssignedSupplier[]>([]);
  const [saveToCatalog, setSaveToCatalog] = useState(false);
  const [customDescError, setCustomDescError] = useState('');
  const [customUnitError, setCustomUnitError] = useState('');
  const [customQtyError, setCustomQtyError] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!canViewCatalog) return;
    let cancelled = false;
    catalogEntriesApi
      .list({ kind })
      .then((data) => {
        if (cancelled) return;
        setEntries(data.filter((entry) => entry.kind === kind));
        setEntriesError(null);
        setEntriesLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setEntriesError(
          err instanceof Error ? err.message : 'No se pudo cargar el catálogo.'
        );
        setEntriesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [kind, canViewCatalog, catalogReloadKey]);

  useEffect(() => {
    if (!canViewSuppliers) return;
    let cancelled = false;
    supplierApi
      .listSuppliers({ includeInactive: false })
      .then((res) => {
        if (cancelled) return;
        setSuppliers((res.data || []).filter((s) => s.isActive !== false));
        setSuppliersError(null);
        setSuppliersLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setSuppliersError(
          err instanceof Error ? err.message : 'No se pudieron cargar los proveedores.'
        );
        setSuppliersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canViewSuppliers, suppliersReloadKey]);

  const retryCatalog = () => {
    setEntriesError(null);
    setEntriesLoading(true);
    setCatalogReloadKey((k) => k + 1);
  };

  const retrySuppliers = () => {
    setSuppliersError(null);
    setSuppliersLoading(true);
    setSuppliersReloadKey((k) => k + 1);
  };

  const filteredEntries = useMemo(() => {
    const q = catalogSearch.trim().toLocaleLowerCase('es-CO');
    const sorted = [...entries].sort((a, b) =>
      a.name.localeCompare(b.name, 'es', { sensitivity: 'base' })
    );
    if (!q) return sorted;
    return sorted.filter((entry) =>
      [
        entry.name,
        entry.code,
        entry.brand,
        entry.color,
        entry.finish,
        entry.groupPath,
        entry.groupName,
        entry.subgroup,
      ]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase('es-CO')
        .includes(q)
    );
  }, [entries, catalogSearch]);

  const visibleEntries = filteredEntries.slice(0, CATALOG_RESULTS_LIMIT);

  const handleKindChange = (next: CatalogKind) => {
    if (next === kind) return;
    setKind(next);
    setSelectedEntry(null);
    setCatalogSuppliers([]);
    setCatalogSearch('');
    setEntries([]);
    setEntriesError(null);
    setEntriesLoading(true);
    setCatalogQtyError('');
    setCatalogCost('');
    setCatalogPriceSource({ type: 'manual' });
    setSubmitError(null);
  };

  const handleSelectEntry = (entry: CatalogEntry) => {
    if (selectedEntry?.id === entry.id) return;
    const featured =
      entry.offers.find((o) => o.isPreferred) ??
      entry.offers.find((o) => o.isBestPrice) ??
      entry.offers.find((o) => typeof o.unitPrice === 'number');
    setSelectedEntry(entry);
    setCatalogQty('1');
    setCatalogMargin('25');
    const price =
      featured && typeof featured.unitPrice === 'number'
        ? {
            cost: featured.unitPrice,
            source: { type: 'offer' as const, supplierId: featured.supplierId },
          }
        : defaultPriceForEntry(entry);
    setCatalogCost(String(Math.round(price.cost)));
    setCatalogPriceSource(price.source);
    setCatalogSuppliers(
      featured ? [{ id: featured.supplierId, name: featured.supplierName }] : []
    );
    setCatalogQtyError('');
    setSubmitError(null);
  };

  const handleUseOfferPrice = (offer: CatalogOfferEntry) => {
    if (typeof offer.unitPrice !== 'number') return;
    setCatalogCost(String(Math.round(offer.unitPrice)));
    setCatalogPriceSource({ type: 'offer', supplierId: offer.supplierId });
    setCatalogSuppliers((prev) =>
      prev.some((s) => s.id === offer.supplierId)
        ? prev
        : [...prev, { id: offer.supplierId, name: offer.supplierName }]
    );
    setSubmitError(null);
  };

  const handleCatalogSuppliersChange = (next: AssignedSupplier[]) => {
    const prevIds = new Set(catalogSuppliers.map((s) => s.id));
    const nextIds = new Set(next.map((s) => s.id));
    const addedIds = next
      .filter((s) => !prevIds.has(s.id))
      .map((s) => s.id);
    const addedOffer = selectedEntry?.offers.find(
      (o) => addedIds.includes(o.supplierId) && typeof o.unitPrice === 'number'
    );
    setCatalogSuppliers(next);
    if (addedOffer && typeof addedOffer.unitPrice === 'number') {
      setCatalogCost(String(Math.round(addedOffer.unitPrice)));
      setCatalogPriceSource({ type: 'offer', supplierId: addedOffer.supplierId });
      return;
    }
    if (
      catalogPriceSource.type === 'offer' &&
      !nextIds.has(catalogPriceSource.supplierId)
    ) {
      setCatalogPriceSource({ type: 'manual' });
    }
  };

  const handleSwitchToCustomFromEmpty = () => {
    setCustomDesc(catalogSearch.trim());
    setCustomDescError('');
    setSubmitError(null);
    setActiveTab('custom');
  };

  const catalogQtyValue = parseNumber(catalogQty);
  const catalogCostValue = parseNumber(catalogCost);
  const catalogMarginValue = isAiu ? aiuMarkup : parseNumber(catalogMargin);
  const catalogUnitSale = catalogCostValue * (1 + catalogMarginValue / 100);
  const catalogTotalSale = catalogQtyValue * catalogUnitSale;

  const customQtyValue = parseNumber(customQty);
  const customCostValue = parseNumber(customCost);
  const customMarginValue = isAiu ? aiuMarkup : parseNumber(customMargin);
  const customUnitSale = customCostValue * (1 + customMarginValue / 100);
  const customTotalSale = customQtyValue * customUnitSale;

  const handleInsertFromCatalog = () => {
    if (!selectedEntry || isSaving) return;
    setSubmitError(null);
    const qty = parseNumber(catalogQty);
    if (qty <= 0) {
      setCatalogQtyError('Ingresa una cantidad mayor a cero.');
      return;
    }
    setCatalogQtyError('');
    const cost = parseNumber(catalogCost);
    const margin = isAiu ? 0 : parseNumber(catalogMargin);
    onAddPartida({
      ...(selectedEntry.code ? { code: selectedEntry.code } : {}),
      catalog_item_id: selectedEntry.id,
      description: selectedEntry.name,
      unit: selectedEntry.unit,
      quantity: qty,
      unit_cost_internal: cost,
      margin_percentage: margin,
      category: selectedEntry.category,
      kind: selectedEntry.kind,
      ...(catalogSuppliers.length > 0 ? { suppliers: catalogSuppliers } : {}),
    });
    onClose();
  };

  const handleInsertCustom = async () => {
    if (isSaving) return;
    setSubmitError(null);
    const desc = customDesc.trim();
    const unit = customUnit.trim();
    const qty = parseNumber(customQty);
    let hasError = false;
    if (!desc) {
      setCustomDescError('Ingresa la descripción del ítem.');
      hasError = true;
    } else {
      setCustomDescError('');
    }
    if (!unit) {
      setCustomUnitError('Indica la unidad de medida.');
      hasError = true;
    } else {
      setCustomUnitError('');
    }
    if (qty <= 0) {
      setCustomQtyError('Ingresa una cantidad mayor a cero.');
      hasError = true;
    } else {
      setCustomQtyError('');
    }
    if (hasError) return;

    const cost = parseNumber(customCost);
    const margin = isAiu ? 0 : parseNumber(customMargin);
    const code = customCode.trim();
    setIsSaving(true);
    try {
      if (saveToCatalog && canManageCatalog) {
        try {
          await catalogEntriesApi.create({
            ...(code ? { code } : {}),
            name: desc,
            kind,
            category: customCategory,
            unit,
            unitCost: cost,
            notes: 'Ítem registrado desde el presupuesto.',
          });
        } catch (err) {
          console.warn('No se pudo guardar el ítem en el catálogo maestro:', err);
        }
      }
      onAddPartida({
        ...(code ? { code } : {}),
        description: desc,
        unit,
        quantity: qty,
        unit_cost_internal: cost,
        margin_percentage: margin,
        category: customCategory,
        kind,
        ...(customSuppliers.length > 0 ? { suppliers: customSuppliers } : {}),
      });
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'No se pudo agregar el ítem.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const isCatalog = activeTab === 'catalog';
  const footerDisabled = isCatalog ? !selectedEntry || isSaving : isSaving;
  const currentKindOption = KIND_OPTIONS.find((k) => k.value === kind) ?? KIND_OPTIONS[0];
  const footerTotal = isCatalog ? catalogTotalSale : customTotalSale;
  const appliedPriceSupplier =
    catalogPriceSource.type === 'offer' && selectedEntry
      ? selectedEntry.offers.find(
          (o) => o.supplierId === catalogPriceSource.supplierId
        )
      : undefined;
  const catalogCostHelper =
    catalogPriceSource.type === 'suggested'
      ? 'Precio sugerido del catálogo. Puedes editarlo.'
      : catalogPriceSource.type === 'offer'
        ? appliedPriceSupplier?.supplierName
          ? `Precio aplicado de ${appliedPriceSupplier.supplierName}. Asignar o quitar otros proveedores no cambia este costo.`
          : 'Precio aplicado de una oferta del catálogo.'
        : 'Editado manualmente. Asignar o quitar proveedores no cambia este costo.';

  const renderCatalogContent = () => {
    if (!canViewCatalog) {
      return (
        <View style={styles.stateBox} testID="add-partida-catalog-denied">
          <Ionicons name="lock-closed-outline" size={28} color={Colors.textSecondary} />
          <Text style={styles.stateTitle}>Sin acceso al catálogo</Text>
          <Text style={styles.stateText}>
            Tu rol no tiene permiso para consultar el catálogo de insumos y acabados.
            Puedes agregar un ítem personalizado.
          </Text>
          <Button
            label="Crear ítem personalizado"
            variant="outline"
            size="md"
            onPress={() => setActiveTab('custom')}
            testID="add-partida-go-custom"
          />
        </View>
      );
    }

    const kindPlural = kind === 'acabado' ? 'acabados' : 'insumos';

    return (
      <>
        <View style={[styles.searchBar, searchFocused && styles.searchBarFocused]}>
          <Ionicons
            name="search-outline"
            size={18}
            color={searchFocused ? Hub.clay : Colors.textMuted}
          />
          <TextInput
            value={catalogSearch}
            onChangeText={(val) => {
              setCatalogSearch(val);
              if (submitError) setSubmitError(null);
            }}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder={
              kind === 'acabado'
                ? 'Buscar acabado por nombre, marca o referencia'
                : 'Buscar insumo por nombre, código o grupo'
            }
            placeholderTextColor={Colors.textMuted}
            style={styles.searchInput}
            accessibilityLabel="Buscar en el catálogo"
            testID="partida-search-input"
          />
          {catalogSearch.length > 0 ? (
            <TouchableOpacity
              onPress={() => setCatalogSearch('')}
              style={styles.searchClearBtn}
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
              testID="partida-search-clear"
            >
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {entriesError ? (
          <View style={styles.banner} testID="add-partida-catalog-error">
            <Ionicons name="alert-circle" size={18} color={Hub.outText} />
            <Text style={styles.bannerText}>{entriesError}</Text>
            <Button
              label="Reintentar"
              variant="outline"
              size="sm"
              onPress={retryCatalog}
              testID="add-partida-catalog-retry"
            />
          </View>
        ) : entriesLoading ? (
          <View style={styles.stateBox} testID="add-partida-catalog-loading">
            <ActivityIndicator size="small" color={Hub.clay} />
            <Text style={styles.stateText}>Cargando {kindPlural} del catálogo...</Text>
          </View>
        ) : filteredEntries.length === 0 ? (
          <View style={styles.stateBox} testID="add-partida-catalog-empty">
            <Ionicons name="search-outline" size={28} color={Colors.textSecondary} />
            <Text style={styles.stateTitle}>
              {catalogSearch.trim() ? 'Sin resultados' : `Aún no hay ${kindPlural}`}
            </Text>
            <Text style={styles.stateText}>
              {catalogSearch.trim()
                ? `Ningún ${kind === 'acabado' ? 'acabado' : 'insumo'} coincide con "${catalogSearch.trim()}". Puedes registrarlo como ítem personalizado.`
                : `No hay registros en el catálogo de ${kindPlural}. Créalo como ítem personalizado.`}
            </Text>
            <Button
              label="Crear como ítem personalizado"
              variant="outline"
              size="md"
              onPress={handleSwitchToCustomFromEmpty}
              testID="btn-switch-custom-from-empty"
            />
          </View>
        ) : (
          <>
            <View style={styles.resultsMetaRow}>
              <Text style={[styles.resultsMetaText, styles.resultsMetaCount]}>
                {filteredEntries.length > CATALOG_RESULTS_LIMIT
                  ? `Mostrando ${CATALOG_RESULTS_LIMIT} de ${filteredEntries.length} · escribe para afinar la búsqueda`
                  : `${filteredEntries.length} ${
                      filteredEntries.length === 1 ? 'resultado' : 'resultados'
                    }`}
              </Text>
              {canViewMargins ? (
                <Text style={styles.resultsMetaText}>Precios en COP</Text>
              ) : null}
            </View>
            <View style={styles.listBox}>
              {visibleEntries.map((entry, idx) => {
                const isSelected = selectedEntry?.id === entry.id;
                const spec = [entry.brand, entry.color].filter(Boolean).join(' · ');
                const finishLine = entry.finish || groupLabel(entry);
                const mainOffer =
                  entry.offers.find((o) => o.isPreferred) ??
                  entry.offers.find((o) => o.isBestPrice) ??
                  entry.offers[0];
                const supplierNames = mainOffer
                  ? [
                      mainOffer.supplierName,
                      ...entry.offers
                        .filter((o) => o.supplierId !== mainOffer.supplierId)
                        .map((o) => o.supplierName),
                    ]
                  : [];
                const supplierText =
                  supplierNames.length === 0
                    ? 'Sin proveedor'
                    : supplierNames.length <= 3
                      ? supplierNames.join(' · ')
                      : `${supplierNames.slice(0, 2).join(' · ')} +${supplierNames.length - 2}`;
                const price = canViewMargins ? entryPriceSummary(entry) : null;
                return (
                  <TouchableOpacity
                    key={entry.id}
                    onPress={() => handleSelectEntry(entry)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={`${entry.name}, ${KIND_LABELS[entry.kind]}`}
                    style={[
                      styles.entryRow,
                      idx > 0 && styles.entryRowDivider,
                      isSelected && styles.entryRowSelected,
                    ]}
                    testID={`catalog-option-${entry.id}`}
                  >
                    <View
                      style={[
                        styles.swatch,
                        entry.swatchHex ? { backgroundColor: entry.swatchHex } : null,
                      ]}
                    >
                      {!entry.swatchHex ? (
                        <Ionicons
                          name={
                            entry.kind === 'acabado'
                              ? 'color-palette-outline'
                              : 'cube-outline'
                          }
                          size={18}
                          color={Colors.textSecondary}
                        />
                      ) : null}
                    </View>
                    <View style={styles.entryTextGroup}>
                      <Text style={styles.entryName} numberOfLines={2}>
                        {entry.name}
                      </Text>
                      {spec || finishLine ? (
                        <Text style={styles.entrySpec} numberOfLines={1}>
                          {[spec, finishLine].filter(Boolean).join(' · ')}
                        </Text>
                      ) : null}
                      <View style={styles.entryMetaRow}>
                        {entry.code ? <Text style={styles.codeChip}>{entry.code}</Text> : null}
                        <View style={styles.supplierMeta}>
                          <Ionicons
                            name="storefront-outline"
                            size={13}
                            color={Colors.textSecondary}
                          />
                          <Text style={styles.supplierMetaText} numberOfLines={2}>
                            {supplierText}
                          </Text>
                        </View>
                      </View>
                    </View>
                    {price ? (
                      <View style={styles.entryPriceGroup}>
                        <Text style={styles.entryPrice} numberOfLines={1}>
                          {price.primary}
                        </Text>
                        {price.reference ? (
                          <Text style={styles.refTag}>Referencia</Text>
                        ) : price.secondary ? (
                          <Text style={styles.entryPriceSub} numberOfLines={1}>
                            {price.secondary}
                          </Text>
                        ) : null}
                      </View>
                    ) : null}
                    {isSelected ? (
                      <Ionicons name="checkmark-circle" size={20} color={Hub.clay} />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        {selectedEntry ? (
          <View style={styles.adjustBlock} testID="add-partida-adjust-block">
            <View style={styles.adjustHeaderRow}>
              <Ionicons name="options-outline" size={18} color={Hub.clay} />
              <View style={styles.adjustHeaderTextGroup}>
                <Text style={styles.adjustTitle} numberOfLines={1}>
                  {selectedEntry.name}
                </Text>
                <Text style={styles.adjustSubtitle} numberOfLines={1}>
                  {[
                    selectedEntry.code,
                    KIND_LABELS[selectedEntry.kind],
                    selectedEntry.unit,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
              <KindBadge kind={selectedEntry.kind} />
            </View>

            <View style={styles.twoCols}>
              <View style={styles.col}>
                <Input
                  label={`Cantidad (${selectedEntry.unit})`}
                  required
                  keyboardType="numeric"
                  value={catalogQty}
                  onChangeText={(val) => {
                    setCatalogQty(val);
                    if (catalogQtyError) setCatalogQtyError('');
                  }}
                  placeholder="1"
                  error={catalogQtyError}
                  testID="input-catalog-qty"
                />
              </View>
              {canViewMargins && !isAiu ? (
                <View style={styles.col}>
                  <Input
                    label="Margen de ganancia (%)"
                    keyboardType="numeric"
                    value={catalogMargin}
                    onChangeText={setCatalogMargin}
                    placeholder="25"
                    testID="input-catalog-margin"
                  />
                </View>
              ) : null}
            </View>

            {canViewMargins && isAiu ? (
              <Text style={styles.aiuNote}>
                Esquema AIU ({aiuMarkup}% A + I + U): el precio de venta se calcula
                sobre el costo directo y el margen por ítem no aplica.
              </Text>
            ) : null}

            {canViewMargins ? (
              <Input
                label="Costo unitario interno (COP)"
                keyboardType="numeric"
                value={catalogCost}
                onChangeText={(val) => {
                  setCatalogCost(val);
                  setCatalogPriceSource({ type: 'manual' });
                }}
                placeholder={String(
                  Math.round(defaultPriceForEntry(selectedEntry).cost)
                )}
                helper={catalogCostHelper}
                testID="input-catalog-cost"
              />
            ) : null}

            <SupplierAssignmentSection
              selected={catalogSuppliers}
              onChange={handleCatalogSuppliersChange}
              suppliers={suppliers}
              suppliersLoading={suppliersLoading}
              suppliersError={suppliersError}
              onRetrySuppliers={retrySuppliers}
              canBrowseSuppliers={canViewSuppliers}
              offers={selectedEntry.offers}
              canViewPrices={canViewMargins}
              unit={selectedEntry.unit}
              appliedPriceSupplierId={
                catalogPriceSource.type === 'offer'
                  ? catalogPriceSource.supplierId
                  : null
              }
              onUseOfferPrice={handleUseOfferPrice}
              testID="catalog-suppliers"
            />

            {canViewMargins ? (
              <View style={styles.previewBlock} testID="catalog-price-preview">
                <View style={styles.previewRow}>
                  <Text style={styles.previewLabel}>
                    Costo directo ({catalogQtyValue} {selectedEntry.unit})
                  </Text>
                  <Text style={styles.previewValue}>
                    {formatMoney(catalogQtyValue * catalogCostValue)}
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={styles.previewLabel}>Precio venta unitario</Text>
                  <Text style={styles.previewValue}>{formatMoney(catalogUnitSale)}</Text>
                </View>
                <View style={styles.previewTotalRow}>
                  <Text style={styles.previewTotalLabel}>Total venta del ítem</Text>
                  <Text style={styles.previewTotalValue}>
                    {formatMoney(catalogTotalSale)}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>
        ) : null}
      </>
    );
  };

  const renderCustomContent = () => (
    <View style={styles.customStack}>
      <Input
        label="Descripción del ítem"
        required
        value={customDesc}
        onChangeText={(val) => {
          setCustomDesc(val);
          if (customDescError) setCustomDescError('');
        }}
        placeholder={
          kind === 'acabado'
            ? 'Ej: Porcelanato 60x60 malla madera'
            : 'Ej: Demolición de mesón y retiro de escombros'
        }
        error={customDescError}
        testID="input-custom-desc"
      />

      <View style={styles.twoCols}>
        <View style={styles.col}>
          <Input
            label="Código o referencia"
            value={customCode}
            onChangeText={setCustomCode}
            placeholder="Ej: M-11 (opcional)"
            testID="input-custom-code"
          />
        </View>
        <View style={styles.col}>
          <Input
            label="Unidad de medida"
            required
            value={customUnit}
            onChangeText={(val) => {
              setCustomUnit(val);
              if (customUnitError) setCustomUnitError('');
            }}
            placeholder={kind === 'acabado' ? 'm²' : 'un'}
            error={customUnitError}
            testID="input-custom-unit"
          />
        </View>
      </View>

      <View style={styles.unitSection}>
        <Text style={styles.controlLabel}>Unidades frecuentes</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.unitsScroll}
        >
          {COMMON_UNITS.map((u) => {
            const active = customUnit.trim() === u;
            return (
              <TouchableOpacity
                key={u}
                onPress={() => {
                  setCustomUnit(u);
                  setCustomUnitError('');
                }}
                style={[styles.unitChip, active && styles.unitChipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Unidad ${u}`}
                testID={`custom-unit-${u}`}
              >
                <Text style={[styles.unitChipText, active && styles.unitChipTextActive]}>
                  {u}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.unitSection}>
        <Text style={styles.controlLabel}>Categoría del ítem</Text>
        <View style={styles.categoryGrid}>
          {CATEGORY_OPTIONS.map((cat) => {
            const active = customCategory === cat.value;
            return (
              <TouchableOpacity
                key={cat.value}
                onPress={() => setCustomCategory(cat.value)}
                style={[styles.categoryTile, active && styles.categoryTileActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                testID={`custom-cat-${cat.value}`}
              >
                <Ionicons
                  name={cat.icon}
                  size={17}
                  color={active ? Hub.clayText : Colors.textSecondary}
                />
                <Text
                  style={[
                    styles.categoryTileText,
                    active && styles.categoryTileTextActive,
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.twoCols}>
        <View style={styles.col}>
          <Input
            label="Cantidad"
            required
            keyboardType="numeric"
            value={customQty}
            onChangeText={(val) => {
              setCustomQty(val);
              if (customQtyError) setCustomQtyError('');
            }}
            placeholder="1"
            error={customQtyError}
            testID="input-custom-qty"
          />
        </View>
        {canViewMargins ? (
          <View style={styles.col}>
            <Input
              label="Costo unitario (COP)"
              keyboardType="numeric"
              value={customCost}
              onChangeText={setCustomCost}
              placeholder="0"
              testID="input-custom-cost"
            />
          </View>
        ) : null}
      </View>

      {canViewMargins && !isAiu ? (
        <Input
          label="Margen de ganancia (%)"
          keyboardType="numeric"
          value={customMargin}
          onChangeText={setCustomMargin}
          placeholder="25"
          testID="input-custom-margin"
        />
      ) : canViewMargins && isAiu ? (
        <Text style={styles.aiuNote}>
          Esquema AIU ({aiuMarkup}% A + I + U): el precio de venta se calcula sobre
          el costo directo y el margen por ítem no aplica.
        </Text>
      ) : (
        <Text style={styles.permissionNote}>
          Tu rol no tiene permiso para ver o editar costos y márgenes. El ítem se
          agregará sin esos valores visibles.
        </Text>
      )}

      <SupplierAssignmentSection
        selected={customSuppliers}
        onChange={setCustomSuppliers}
        suppliers={suppliers}
        suppliersLoading={suppliersLoading}
        suppliersError={suppliersError}
        onRetrySuppliers={retrySuppliers}
        canBrowseSuppliers={canViewSuppliers}
        canViewPrices={canViewMargins}
        testID="custom-suppliers"
      />

      {canManageCatalog ? (
        <TouchableOpacity
          onPress={() => setSaveToCatalog((v) => !v)}
          style={styles.saveCatalogRow}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: saveToCatalog }}
          accessibilityLabel="Guardar en el catálogo maestro"
          testID="checkbox-save-to-catalog"
        >
          <Ionicons
            name={saveToCatalog ? 'checkbox' : 'square-outline'}
            size={24}
            color={saveToCatalog ? Hub.clay : Colors.textMuted}
          />
          <View style={styles.saveCatalogTextGroup}>
            <Text style={styles.saveCatalogLabel}>Guardar en el catálogo maestro</Text>
            <Text style={styles.saveCatalogHint}>
              Quedará disponible para futuros presupuestos como{' '}
              {KIND_LABELS[kind].toLowerCase()}.
            </Text>
          </View>
        </TouchableOpacity>
      ) : null}

      {canViewMargins ? (
        <View style={styles.previewBlock} testID="custom-price-preview">
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>
              Costo directo ({customQtyValue} {customUnit.trim() || 'un'})
            </Text>
            <Text style={styles.previewValue}>
              {formatMoney(customQtyValue * customCostValue)}
            </Text>
          </View>
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>Precio venta unitario</Text>
            <Text style={styles.previewValue}>{formatMoney(customUnitSale)}</Text>
          </View>
          <View style={styles.previewTotalRow}>
            <Text style={styles.previewTotalLabel}>Total venta del ítem</Text>
            <Text style={styles.previewTotalValue}>{formatMoney(customTotalSale)}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.overlay}
    >
      <Pressable style={styles.backdrop} onPress={isSaving ? undefined : onClose} />
      <View style={styles.sheet} testID={`${testID}-card`}>
        <View style={styles.dragHandle} />

        <View style={styles.headerRow}>
          <View style={styles.headerTitleGroup}>
            <View style={styles.headerIconBox}>
              <Ionicons name="add-circle-outline" size={22} color={Hub.clay} />
            </View>
            <View style={styles.headerTextGroup}>
              <Text style={styles.title}>Agregar ítem</Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                Sección: <Text style={styles.subtitleStrong}>{chapterName}</Text>
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={onClose}
            disabled={isSaving}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Cerrar modal"
            testID={`${testID}-close-btn`}
          >
            <Ionicons name="close" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.controls}>
          <Text style={styles.controlLabel}>Tipo de ítem</Text>
          <View style={styles.kindSegment} accessibilityRole="tablist">
            {KIND_OPTIONS.map((opt) => {
              const active = opt.value === kind;
              return (
                <TouchableOpacity
                  key={opt.value}
                  onPress={() => handleKindChange(opt.value)}
                  style={[styles.kindSegmentBtn, active && styles.kindSegmentBtnActive]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${opt.label}. ${opt.hint}`}
                  testID={`partida-kind-${opt.value}`}
                >
                  <Ionicons
                    name={opt.icon}
                    size={18}
                    color={active ? Hub.clayText : Colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.kindSegmentText,
                      active && styles.kindSegmentTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={styles.kindHint}>{currentKindOption.hint}</Text>
        </View>

        <View style={styles.originTabs} accessibilityRole="tablist">
          <TouchableOpacity
            onPress={() => {
              setActiveTab('catalog');
              setSubmitError(null);
            }}
            style={[styles.originTab, isCatalog && styles.originTabActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: isCatalog }}
            testID="tab-search-catalog"
          >
            <Ionicons
              name="search-outline"
              size={16}
              color={isCatalog ? Hub.clayText : Colors.textSecondary}
            />
            <Text
              style={[styles.originTabText, isCatalog && styles.originTabTextActive]}
            >
              Catálogo
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              setActiveTab('custom');
              setSubmitError(null);
            }}
            style={[styles.originTab, !isCatalog && styles.originTabActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: !isCatalog }}
            testID="tab-custom-item"
          >
            <Ionicons
              name="create-outline"
              size={16}
              color={!isCatalog ? Hub.clayText : Colors.textSecondary}
            />
            <Text
              style={[styles.originTabText, !isCatalog && styles.originTabTextActive]}
            >
              Personalizado
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {submitError ? (
            <View style={styles.banner} testID={`${testID}-error`}>
              <Ionicons name="alert-circle" size={18} color={Hub.outText} />
              <Text style={styles.bannerText}>{submitError}</Text>
            </View>
          ) : null}
          {isCatalog ? renderCatalogContent() : renderCustomContent()}
        </ScrollView>

        <View style={styles.footer}>
          <View style={styles.footerSummary}>
            {canViewMargins ? (
              isCatalog && !selectedEntry ? (
                <>
                  <Text style={styles.footerCaption}>Catálogo</Text>
                  <Text style={styles.footerHint}>Selecciona un ítem para agregar.</Text>
                </>
              ) : (
                <>
                  <Text style={styles.footerCaption}>Total venta del ítem</Text>
                  <Text style={styles.footerTotal}>{formatMoney(footerTotal)}</Text>
                </>
              )
            ) : (
              <>
                <Text style={styles.footerCaption}>{chapterName}</Text>
                <Text style={styles.footerHint}>Se agregará un ítem nuevo.</Text>
              </>
            )}
          </View>

          <TouchableOpacity
            onPress={
              isCatalog ? handleInsertFromCatalog : () => void handleInsertCustom()
            }
            disabled={footerDisabled}
            activeOpacity={0.85}
            style={[styles.primaryBtn, footerDisabled && styles.primaryBtnDisabled]}
            accessibilityRole="button"
            accessibilityState={{ disabled: footerDisabled, busy: isSaving }}
            accessibilityLabel={
              isCatalog
                ? 'Agregar ítem del catálogo a la sección'
                : 'Agregar ítem personalizado a la sección'
            }
            testID={
              isCatalog
                ? 'confirm-insert-selected-catalog-item'
                : 'confirm-insert-custom-item'
            }
          >
            {isSaving ? (
              <ActivityIndicator size="small" color={Colors.textSecondary} />
            ) : (
              <Ionicons
                name="add"
                size={18}
                color={footerDisabled ? Colors.textSecondary : Colors.textInverse}
              />
            )}
            <Text
              style={[
                styles.primaryBtnText,
                footerDisabled && styles.primaryBtnTextDisabled,
              ]}
            >
              {isCatalog ? 'Agregar a la sección' : 'Agregar ítem'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

export function AddPartidaModal({
  visible,
  chapterName,
  pricing,
  onClose,
  onAddPartida,
  testID = 'add-partida-modal',
}: AddPartidaModalProps) {
  if (!visible) return null;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <AddPartidaForm
        chapterName={chapterName}
        pricing={pricing}
        onClose={onClose}
        onAddPartida={onAddPartida}
        testID={testID}
      />
    </Modal>
  );
}
