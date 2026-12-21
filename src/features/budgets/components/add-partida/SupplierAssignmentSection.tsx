// Asignación de proveedores del ítem: lista de asignados, ofertas del catálogo (una o varias)
// y selector múltiple del directorio. Un ítem puede quedar sin proveedor.
import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { Hub } from '@/features/catalog/components/hub/hub-theme';
import type { CatalogOfferEntry } from '@/lib/catalog-api';
import { availabilityLabel, formatCop, leadTimeLabel } from '@/features/catalog/catalog-hub';
import type { Supplier } from '@/lib/supplier-api';
import { SupplierPickerModal } from './SupplierPickerModal';
import type { AssignedSupplier } from './types';

interface SupplierAssignmentSectionProps {
  selected: AssignedSupplier[];
  onChange: (next: AssignedSupplier[]) => void;
  suppliers: Supplier[];
  suppliersLoading?: boolean;
  suppliersError?: string | null;
  onRetrySuppliers?: () => void;
  canBrowseSuppliers: boolean;
  offers?: CatalogOfferEntry[];
  canViewPrices: boolean;
  unit?: string;
  /** Proveedor cuya oferta está aplicada como costo base (opcional). */
  appliedPriceSupplierId?: string | null;
  onUseOfferPrice?: (offer: CatalogOfferEntry) => void;
  testID: string;
}

export function SupplierAssignmentSection({
  selected,
  onChange,
  suppliers,
  suppliersLoading = false,
  suppliersError = null,
  onRetrySuppliers,
  canBrowseSuppliers,
  offers,
  canViewPrices,
  unit,
  appliedPriceSupplierId = null,
  onUseOfferPrice,
  testID,
}: SupplierAssignmentSectionProps) {
  const offerList = useMemo(() => offers ?? [], [offers]);
  const sortedOffers = useMemo(() => {
    return [...offerList].sort((a, b) => {
      if (a.isPreferred !== b.isPreferred) return a.isPreferred ? -1 : 1;
      const pa = typeof a.unitPrice === 'number' ? a.unitPrice : Number.POSITIVE_INFINITY;
      const pb = typeof b.unitPrice === 'number' ? b.unitPrice : Number.POSITIVE_INFINITY;
      if (pa !== pb) return pa - pb;
      const la = a.leadTimeDays ?? Number.POSITIVE_INFINITY;
      const lb = b.leadTimeDays ?? Number.POSITIVE_INFINITY;
      if (la !== lb) return la - lb;
      return a.supplierName.localeCompare(b.supplierName, 'es');
    });
  }, [offerList]);
  const countLabel =
    selected.length === 0
      ? 'Sin proveedor'
      : selected.length === 1
        ? '1 proveedor'
        : `${selected.length} proveedores`;

  const removeSupplier = (id: string) => {
    onChange(selected.filter((s) => s.id !== id));
  };

  const toggleOffer = (offer: CatalogOfferEntry) => {
    const exists = selected.some((s) => s.id === offer.supplierId);
    if (exists) {
      removeSupplier(offer.supplierId);
      return;
    }
    onChange([...selected, { id: offer.supplierId, name: offer.supplierName }]);
  };

  return (
    <View style={styles.section} testID={testID}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Proveedores</Text>
        <View style={[styles.countTag, selected.length > 0 && styles.countTagActive]}>
          <Text
            style={[styles.countText, selected.length > 0 && styles.countTextActive]}
            testID={`${testID}-count`}
          >
            {countLabel}
          </Text>
        </View>
      </View>
      <Text style={styles.helperText}>
        Opcional. Elegir un proveedor trae su precio; puedes asignar uno o varios.
      </Text>

      {selected.length === 0 ? (
        <View style={styles.emptyBox} testID={`${testID}-empty`}>
          <Ionicons name="storefront-outline" size={18} color={Colors.textSecondary} />
          <Text style={styles.emptyText}>Sin proveedor asignado</Text>
        </View>
      ) : (
        <View style={styles.listBox}>
          {selected.map((supplier, idx) => {
            const offer = offerList.find((o) => o.supplierId === supplier.id);
            const meta = offer
              ? [
                  availabilityLabel(offer),
                  offer.leadTimeDays !== undefined ? leadTimeLabel(offer.leadTimeDays) : null,
                ]
                  .filter(Boolean)
                  .join(' · ')
              : supplier.category || 'Proveedor';
            return (
              <View
                key={supplier.id}
                style={[styles.selectedRow, idx > 0 && styles.rowDivider]}
                testID={`${testID}-selected-${supplier.id}`}
              >
                <View style={styles.selectedIconBox}>
                  <Ionicons name="storefront-outline" size={16} color={Hub.clayText} />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.selectedName} numberOfLines={1}>
                    {supplier.name}
                  </Text>
                  <Text style={styles.rowMeta} numberOfLines={1}>
                    {meta}
                  </Text>
                  {appliedPriceSupplierId === supplier.id ? (
                    <View
                      style={styles.appliedPriceTag}
                      testID={`${testID}-selected-${supplier.id}-price-applied`}
                    >
                      <Ionicons name="checkmark-circle" size={12} color={Hub.clayText} />
                      <Text style={styles.appliedPriceText}>Precio aplicado</Text>
                    </View>
                  ) : null}
                </View>
                {offer && canViewPrices && typeof offer.unitPrice === 'number' ? (
                  <Text style={styles.priceText}>
                    {formatCop(offer.unitPrice)}
                    {unit ? ` / ${unit}` : ''}
                  </Text>
                ) : null}
                <TouchableOpacity
                  onPress={() => removeSupplier(supplier.id)}
                  style={styles.removeBtn}
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar proveedor ${supplier.name}`}
                  testID={`${testID}-selected-${supplier.id}-remove`}
                >
                  <Ionicons name="close" size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      )}

      {offerList.length > 0 ? (
        <View style={styles.offersBlock}>
          <View style={styles.offersHeader}>
            <Text style={styles.offersTitle}>Ofertas del catálogo ({offerList.length})</Text>
            <Text style={styles.offersHint}>Ordenadas por preferencia y precio</Text>
          </View>
          <View style={styles.listBox}>
            {sortedOffers.map((offer, idx) => {
              const isSelected = selected.some((s) => s.id === offer.supplierId);
              const isApplied = appliedPriceSupplierId === offer.supplierId;
              const meta = [
                availabilityLabel(offer),
                offer.leadTimeDays !== undefined ? leadTimeLabel(offer.leadTimeDays) : null,
                offer.supplierSku ? `Ref: ${offer.supplierSku}` : null,
              ]
                .filter(Boolean)
                .join(' · ');
              return (
                <View
                  key={offer.offeringId || offer.supplierId}
                  style={[
                    styles.offerRow,
                    idx > 0 && styles.rowDivider,
                    isSelected && styles.offerRowSelected,
                  ]}
                  testID={`${testID}-offer-${offer.supplierId}`}
                >
                  <TouchableOpacity
                    onPress={() => toggleOffer(offer)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={`${offer.supplierName}, ${meta}`}
                    style={styles.offerToggleArea}
                    testID={`${testID}-offer-${offer.supplierId}-toggle`}
                  >
                    <Ionicons
                      name={isSelected ? 'checkbox' : 'square-outline'}
                      size={22}
                      color={isSelected ? Hub.clay : Colors.textMuted}
                    />
                    <View style={styles.rowTextGroup}>
                      <Text
                        style={[styles.offerName, isSelected && styles.offerNameSelected]}
                        numberOfLines={1}
                      >
                        {offer.supplierName}
                      </Text>
                      <Text style={styles.rowMeta} numberOfLines={1}>
                        {meta}
                      </Text>
                      {offer.isPreferred || offer.isBestPrice ? (
                        <View style={styles.offerTagsRow}>
                          {offer.isPreferred ? (
                            <View style={[styles.offerTag, styles.offerTagPreferred]}>
                              <Ionicons name="star" size={10} color={Hub.clayText} />
                              <Text style={styles.offerTagPreferredText}>Preferido</Text>
                            </View>
                          ) : null}
                          {offer.isBestPrice ? (
                            <View style={[styles.offerTag, styles.offerTagBest]}>
                              <Text style={styles.offerTagBestText}>Mejor precio</Text>
                            </View>
                          ) : null}
                        </View>
                      ) : null}
                    </View>
                  </TouchableOpacity>

                  <View style={styles.offerRight}>
                    {canViewPrices && typeof offer.unitPrice === 'number' ? (
                      <>
                        <Text style={styles.priceText}>{formatCop(offer.unitPrice)}</Text>
                        {unit ? <Text style={styles.priceUnit}>/ {unit}</Text> : null}
                        {isApplied ? (
                          <View
                            style={styles.appliedPriceTag}
                            testID={`${testID}-offer-${offer.supplierId}-applied`}
                          >
                            <Ionicons
                              name="checkmark-circle"
                              size={12}
                              color={Hub.clayText}
                            />
                            <Text style={styles.appliedPriceText}>Precio aplicado</Text>
                          </View>
                        ) : onUseOfferPrice ? (
                          <TouchableOpacity
                            onPress={() => onUseOfferPrice(offer)}
                            style={styles.usePriceBtn}
                            accessibilityRole="button"
                            accessibilityLabel={`Usar el precio de ${offer.supplierName}`}
                            testID={`${testID}-offer-${offer.supplierId}-use-price`}
                          >
                            <Text style={styles.usePriceText}>Usar precio</Text>
                          </TouchableOpacity>
                        ) : null}
                      </>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      <SupplierPickerModal
        selected={selected}
        suppliers={suppliers}
        onChange={onChange}
        loading={suppliersLoading}
        error={suppliersError}
        onRetry={onRetrySuppliers}
        canBrowse={canBrowseSuppliers}
        disabled={suppliersLoading && suppliers.length === 0}
        testID={`${testID}-picker`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  countTag: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceSubtle,
  },
  countTagActive: {
    backgroundColor: Hub.clayTint,
  },
  countText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  countTextActive: {
    color: Hub.clayText,
  },
  helperText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  emptyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSubtle,
    marginTop: Spacing.xs,
  },
  emptyText: {
    ...Typography.body,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  listBox: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    marginTop: Spacing.xs,
  },
  selectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 52,
    paddingLeft: Spacing.sm,
    paddingRight: 2,
    backgroundColor: Colors.surface,
  },
  offerRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 60,
    paddingLeft: Spacing.md,
    backgroundColor: Colors.surface,
  },
  offerToggleArea: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 60,
    paddingVertical: Spacing.xs,
  },
  offerRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2,
    paddingLeft: Spacing.xs,
    paddingRight: Spacing.sm,
    minWidth: 96,
  },
  offerRowSelected: {
    backgroundColor: Hub.clayTint,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  selectedIconBox: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Hub.clayTint,
  },
  rowTextGroup: {
    flex: 1,
    minWidth: 0,
  },
  selectedName: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  offerName: {
    ...Typography.body,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    flexShrink: 1,
  },
  offerNameSelected: {
    fontWeight: '700',
    color: Hub.clayText,
  },
  offerTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 3,
  },
  offerTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.xs,
  },
  offerTagPreferred: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Hub.clay,
  },
  offerTagPreferredText: {
    ...Typography.caption,
    fontSize: 10.5,
    fontWeight: '700',
    color: Hub.clayText,
  },
  offerTagBest: {
    backgroundColor: Hub.stockBg,
  },
  offerTagBestText: {
    ...Typography.caption,
    fontSize: 10.5,
    fontWeight: '700',
    color: Hub.stockText,
  },
  rowMeta: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  priceText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  priceUnit: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'right',
  },
  appliedPriceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  appliedPriceText: {
    ...Typography.caption,
    fontSize: 10.5,
    fontWeight: '700',
    color: Hub.clayText,
  },
  usePriceBtn: {
    minHeight: 48,
    minWidth: 84,
    marginTop: 2,
    paddingHorizontal: Spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    backgroundColor: Colors.surface,
  },
  usePriceText: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: '700',
    color: Hub.clayText,
  },
  removeBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offersBlock: {
    marginTop: Spacing.sm,
    gap: Spacing.xs,
  },
  offersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  offersTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  offersHint: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
});
