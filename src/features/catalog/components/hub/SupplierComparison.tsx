// Comparativa de proveedores de un ítem: precio, entrega, pedido mínimo y disponibilidad.
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import type { CatalogEntry, CatalogOfferEntry } from '@/lib/catalog-api';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { availabilityLabel, formatCop, leadTimeLabel, minOrderLabel } from '../../catalog-hub';
import { Hub } from './hub-theme';

interface Props {
  entry: CatalogEntry;
  wide: boolean;
  canManage: boolean;
  canSeePrice: boolean;
  onAssociate: (entry: CatalogEntry) => void;
  onSetPreferred: (entry: CatalogEntry, offer: CatalogOfferEntry) => void;
}

const AVAIL_COLORS = {
  in_stock: { bg: Hub.stockBg, fg: Hub.stockText },
  on_request: { bg: Hub.lowBg, fg: Hub.lowText },
  out_of_stock: { bg: Hub.outBg, fg: Hub.outText },
} as const;

function AvailabilityPill({ offer, testID }: { offer: CatalogOfferEntry; testID: string }) {
  const c = AVAIL_COLORS[offer.availability];
  return (
    <View style={[styles.pill, { backgroundColor: c.bg }]} testID={testID}>
      <Text style={[styles.pillText, { color: c.fg }]}>{availabilityLabel(offer)}</Text>
    </View>
  );
}

export function SupplierComparison({ entry, wide, canManage, canSeePrice, onAssociate, onSetPreferred }: Props) {
  const hasReference = canSeePrice && entry.unitCost > 0;
  const { offers } = entry;
  return (
    <View style={styles.panel} testID={`catalog-comparison-${entry.id}`}>
      <View style={styles.panelHeader}>
        <View style={styles.panelTitleRow}>
          <Ionicons name="git-compare-outline" size={18} color={Colors.textSecondary} />
          <Text style={styles.panelTitle}>
            Comparativa de proveedores para {entry.name} ({offers.length})
          </Text>
        </View>
        {canManage && (
          <TouchableOpacity
            style={styles.associateBtn}
            onPress={() => onAssociate(entry)}
            accessibilityRole="button"
            testID={`catalog-associate-${entry.id}`}
          >
            <Ionicons name="add" size={18} color={Colors.text} />
            <Text style={styles.associateText}>Asociar proveedor</Text>
          </TouchableOpacity>
        )}
      </View>

      {hasReference && (
        <View style={styles.reference} testID={`catalog-reference-${entry.id}`}>
          <Ionicons name="pricetag-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.referenceText}>
            Referencia interna: {formatCop(entry.unitCost)} / {entry.unit}
            {offers.length === 0 ? '. Se usa en presupuestos hasta que haya un proveedor.' : ''}
          </Text>
        </View>
      )}

      {offers.length === 0 ? (
        <Text style={styles.empty} testID={`catalog-comparison-empty-${entry.id}`}>
          Este ítem aún no tiene proveedores. Asocia uno para comparar precios y tiempos de entrega.
        </Text>
      ) : wide ? (
        <View style={styles.table}>
          <View style={[styles.tr, styles.thead]}>
            <Text style={[styles.th, styles.cSupplier]}>Proveedor</Text>
            <Text style={[styles.th, styles.cSku]}>SKU proveedor</Text>
            <Text style={[styles.th, styles.cLead]}>Entrega</Text>
            <Text style={[styles.th, styles.cMin]}>Pedido mín.</Text>
            <Text style={[styles.th, styles.cAvail]}>Disponibilidad</Text>
            <Text style={[styles.th, styles.cPrice]}>Precio / {entry.unit}</Text>
            <Text style={[styles.th, styles.cAction]}>Acción</Text>
          </View>
          {offers.map((o, i) => (
            <View
              key={o.offeringId}
              style={[styles.tr, i < offers.length - 1 && styles.trDivider]}
              testID={`catalog-offer-${o.offeringId}`}
            >
              <View style={[styles.cSupplier, styles.supplierCell]}>
                <Text style={styles.supplierName}>{o.supplierName}</Text>
                {o.isPreferred && <Badge label="Principal" variant="primary" size="sm" />}
                {o.isBestPrice && <Badge label="Mejor precio" variant="success" size="sm" />}
              </View>
              <Text style={[styles.mono, styles.cSku]}>{o.supplierSku ?? '\u2014'}</Text>
              <Text style={[styles.cell, styles.cLead]}>{leadTimeLabel(o.leadTimeDays)}</Text>
              <Text style={[styles.cell, styles.cMin]}>{minOrderLabel(o.minOrderQty, entry.unit)}</Text>
              <View style={styles.cAvail}>
                <AvailabilityPill offer={o} testID={`catalog-offer-avail-${o.offeringId}`} />
              </View>
              <Text style={[styles.price, o.isBestPrice && styles.priceBest, styles.cPrice]}>
                {o.unitPrice !== undefined ? formatCop(o.unitPrice) : '\u2014'}
              </Text>
              <View style={styles.cAction}>
                {canManage && !o.isPreferred && (
                  <TouchableOpacity
                    style={styles.linkBtn}
                    onPress={() => onSetPreferred(entry, o)}
                    accessibilityRole="button"
                    testID={`catalog-set-preferred-${o.offeringId}`}
                  >
                    <Text style={styles.linkText}>Fijar principal</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.stack}>
          {offers.map((o) => (
            <View key={o.offeringId} style={styles.offerCard} testID={`catalog-offer-${o.offeringId}`}>
              <View style={styles.offerTop}>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.supplierName}>{o.supplierName}</Text>
                  <View style={styles.tagRow}>
                    {o.isPreferred && <Badge label="Principal" variant="primary" size="sm" />}
                    {o.isBestPrice && <Badge label="Mejor precio" variant="success" size="sm" />}
                  </View>
                </View>
                <Text style={[styles.price, o.isBestPrice && styles.priceBest]}>
                  {o.unitPrice !== undefined ? formatCop(o.unitPrice) : '\u2014'}
                </Text>
              </View>
              <View style={styles.offerMeta}>
                <Text style={styles.metaText}>Entrega: {leadTimeLabel(o.leadTimeDays)}</Text>
                <Text style={styles.metaText}>Mínimo: {minOrderLabel(o.minOrderQty, entry.unit)}</Text>
                {o.supplierSku ? <Text style={styles.metaMono}>{o.supplierSku}</Text> : null}
              </View>
              <View style={styles.offerFoot}>
                <AvailabilityPill offer={o} testID={`catalog-offer-avail-${o.offeringId}`} />
                {canManage && !o.isPreferred && (
                  <TouchableOpacity
                    style={styles.linkBtnMobile}
                    onPress={() => onSetPreferred(entry, o)}
                    accessibilityRole="button"
                    testID={`catalog-set-preferred-${o.offeringId}`}
                  >
                    <Text style={styles.linkText}>Fijar principal</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: Hub.rowExpanded, padding: Spacing.lg, gap: Spacing.md },
  panelHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.md, flexWrap: 'wrap' },
  panelTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexShrink: 1 },
  panelTitle: { ...Typography.bodyBold, color: Colors.text, flexShrink: 1 },
  associateBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, paddingHorizontal: Spacing.lg,
    borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.borderMedium, backgroundColor: Colors.surface,
  },
  associateText: { ...Typography.bodyBold, color: Colors.text },
  reference: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radii.md, backgroundColor: Colors.surfaceSubtle, alignSelf: 'flex-start' },
  referenceText: { ...Typography.caption, color: Colors.textSecondary, flexShrink: 1 },
  empty: { ...Typography.body, color: Colors.textSecondary },
  table: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.md, backgroundColor: Colors.surface, overflow: 'hidden' },
  tr: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, minHeight: 52 },
  trDivider: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  thead: { backgroundColor: Colors.surfaceSubtle, borderBottomWidth: 1, borderBottomColor: Colors.border, minHeight: 40, paddingVertical: Spacing.sm },
  th: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '700' },
  cSupplier: { flex: 3 },
  cSku: { flex: 2 },
  cLead: { flex: 1.3 },
  cMin: { flex: 1.3 },
  cAvail: { flex: 1.8 },
  cPrice: { flex: 1.5, textAlign: 'right' },
  cAction: { flex: 1.5, alignItems: 'flex-end' },
  supplierCell: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' },
  supplierName: { ...Typography.bodyBold, color: Colors.text },
  cell: { ...Typography.body, color: Colors.textSecondary },
  mono: { ...Typography.mono, color: Colors.textSecondary, fontFamily: 'monospace' },
  price: { ...Typography.bodyBold, color: Colors.text, fontVariant: ['tabular-nums'] },
  priceBest: { color: Hub.best },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: Radii.full },
  pillText: { ...Typography.caption, fontWeight: '700' },
  linkBtn: { minHeight: 48, justifyContent: 'center', paddingHorizontal: Spacing.sm },
  linkText: { ...Typography.bodyBold, color: Hub.clayText },
  stack: { gap: Spacing.sm },
  offerCard: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.md, padding: Spacing.md, gap: Spacing.sm },
  offerTop: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  tagRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  offerMeta: { flexDirection: 'row', gap: Spacing.lg, flexWrap: 'wrap' },
  metaText: { ...Typography.caption, color: Colors.textSecondary },
  metaMono: { ...Typography.caption, color: Colors.textSecondary, fontFamily: 'monospace' },
  offerFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  linkBtnMobile: { minHeight: 48, justifyContent: 'center' },
});
