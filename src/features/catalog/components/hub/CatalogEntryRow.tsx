// Fila del catálogo unificado: muestra, ítem, tipo, especificación, proveedores, rango de precio y acciones.
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { CatalogEntry } from '@/lib/catalog-api';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { groupLabel, KIND_LABELS, formatCop, priceRangeLabel, specLines } from '../../catalog-hub';
import { Hub } from './hub-theme';

interface Props {
  entry: CatalogEntry;
  wide: boolean;
  expanded: boolean;
  canManage: boolean;
  /** Puede ver costos y precios de proveedor (budgets.margins.view). */
  canSeePrice: boolean;
  onToggle: (id: string) => void;
  onEdit: (entry: CatalogEntry) => void;
  onDelete: (entry: CatalogEntry) => void;
}

export function Swatch({ entry, size = 44 }: { entry: CatalogEntry; size?: number }) {
  const hasColor = !!entry.swatchHex;
  return (
    <View
      style={[
        styles.swatch,
        { width: size, height: size, backgroundColor: entry.swatchHex ?? Colors.surfaceSubtle },
      ]}
      accessibilityLabel={hasColor ? `Muestra de color ${entry.color ?? ''}`.trim() : 'Sin muestra de color'}
      testID={`catalog-swatch-${entry.id}`}
    >
      {!hasColor && (
        <Ionicons
          name={entry.kind === 'acabado' ? 'color-palette-outline' : 'cube-outline'}
          size={size * 0.5}
          color={Colors.textSecondary}
        />
      )}
    </View>
  );
}

function KindTag({ entry }: { entry: CatalogEntry }) {
  const acabado = entry.kind === 'acabado';
  return (
    <View
      style={[styles.kindTag, { backgroundColor: acabado ? Hub.clayTint : Hub.insumoBg }]}
      testID={`catalog-kind-${entry.id}`}
    >
      <Text style={[styles.kindText, { color: acabado ? Hub.clayText : Hub.insumoText }]}>
        {KIND_LABELS[entry.kind]}
      </Text>
    </View>
  );
}

function SuppliersCell({ entry }: { entry: CatalogEntry }) {
  const main = entry.offers.find((o) => o.isPreferred) ?? entry.offers[0];
  if (!main) return <Text style={styles.muted}>Sin proveedores</Text>;
  const extra = entry.offers.length - 1;
  return (
    <View style={{ gap: 4 }}>
      <View style={styles.mainSupplier}>
        <Ionicons name={main.isPreferred ? 'star' : 'star-outline'} size={15} color={Hub.clay} />
        <Text style={styles.supplierName} numberOfLines={1}>{main.supplierName}</Text>
      </View>
      {extra > 0 && (
        <View style={styles.moreChip}>
          <Ionicons name="storefront-outline" size={13} color={Colors.textSecondary} />
          <Text style={styles.moreText}>+{extra} más ({entry.offers.length})</Text>
        </View>
      )}
    </View>
  );
}

function PriceCell({ entry, align, canSeePrice }: { entry: CatalogEntry; align: 'left' | 'right'; canSeePrice: boolean }) {
  const range = priceRangeLabel(entry);
  // Sin proveedores se muestra el costo de referencia del ítem, marcado para no confundirlo con una cotización.
  if (!range && entry.offers.length === 0 && canSeePrice && entry.unitCost > 0) {
    return (
      <View style={{ alignItems: align === 'right' ? 'flex-end' : 'flex-start', gap: 2 }} testID={`catalog-price-${entry.id}`}>
        <Text style={styles.refPrice}>{formatCop(entry.unitCost)} / {entry.unit}</Text>
        <View style={styles.refTag} testID={`catalog-price-reference-${entry.id}`}>
          <Text style={styles.refTagText}>Referencia</Text>
        </View>
      </View>
    );
  }
  if (!range) {
    return (
      <Text style={[styles.muted, { textAlign: align }]} testID={`catalog-price-${entry.id}`}>
        {entry.offers.length ? 'Precio restringido' : 'Sin precio de proveedor'} · {entry.unit}
      </Text>
    );
  }
  return (
    <View style={{ alignItems: align === 'right' ? 'flex-end' : 'flex-start' }} testID={`catalog-price-${entry.id}`}>
      <Text style={styles.range}>{range}</Text>
      <Text style={styles.since}>Desde {formatCop(entry.priceMin ?? 0)} / {entry.unit}</Text>
    </View>
  );
}

function Actions({ entry, onEdit, onDelete }: Pick<Props, 'entry' | 'onEdit' | 'onDelete'>) {
  return (
    <View style={styles.actions}>
      <TouchableOpacity
        style={styles.iconBtn}
        onPress={() => onEdit(entry)}
        accessibilityRole="button"
        accessibilityLabel={`Editar ${entry.name}`}
        testID={`catalog-edit-${entry.id}`}
      >
        <Ionicons name="create-outline" size={20} color={Colors.text} />
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.iconBtn, styles.iconBtnDanger]}
        onPress={() => onDelete(entry)}
        accessibilityRole="button"
        accessibilityLabel={`Eliminar ${entry.name}`}
        testID={`catalog-delete-${entry.id}`}
      >
        <Ionicons name="trash-outline" size={20} color={Colors.dangerDark} />
      </TouchableOpacity>
    </View>
  );
}

export function CatalogEntryRow({ entry, wide, expanded, canManage, canSeePrice, onToggle, onEdit, onDelete }: Props) {
  const spec = specLines(entry);
  const chevron = (
    <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={20} color={Colors.textSecondary} />
  );
  const title = (
    <View style={{ flex: 1, gap: 3 }}>
      <Text style={styles.name}>{entry.name}</Text>
      {entry.code ? <Text style={styles.code}>{entry.code}</Text> : null}
      {entry.notes ? <Text style={styles.notes} numberOfLines={2}>{entry.notes}</Text> : null}
    </View>
  );

  if (!wide) {
    return (
      <View testID={`catalog-row-${entry.id}`} style={[styles.card, expanded && styles.cardOpen]}>
        <TouchableOpacity
          style={styles.cardMain}
          onPress={() => onToggle(entry.id)}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          testID={`catalog-toggle-${entry.id}`}
        >
          <Swatch entry={entry} />
          <View style={{ flex: 1, gap: Spacing.sm }}>
            <View style={styles.cardTitleRow}>
              {title}
              {chevron}
            </View>
            <View style={styles.cardTags}>
              <KindTag entry={entry} />
              <Text style={styles.group}>{groupLabel(entry)}</Text>
            </View>
            <Text style={styles.specPrimary}>{spec.primary}</Text>
            {spec.secondary ? <Text style={styles.specSecondary}>{spec.secondary}</Text> : null}
            <View style={styles.cardFoot}>
              <SuppliersCell entry={entry} />
              <PriceCell entry={entry} align="right" canSeePrice={canSeePrice} />
            </View>
          </View>
        </TouchableOpacity>
        {canManage && (
          <View style={styles.cardActions}>
            <Actions entry={entry} onEdit={onEdit} onDelete={onDelete} />
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.tr, expanded && styles.trOpen]}>
      {/* El área de la fila es el botón; las acciones quedan fuera para no anidar botones. */}
      <TouchableOpacity
        style={styles.trMain}
        onPress={() => onToggle(entry.id)}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        testID={`catalog-row-${entry.id}`}
      >
        <View style={styles.colChevron}>{chevron}</View>
        <View style={styles.colSwatch}><Swatch entry={entry} /></View>
        <View style={styles.colItem}>{title}</View>
        <View style={styles.colType}>
          <KindTag entry={entry} />
          <Text style={styles.group}>{groupLabel(entry)}</Text>
        </View>
        <View style={styles.colSpec}>
          <Text style={styles.specPrimary}>{spec.primary}</Text>
          {spec.secondary ? <Text style={styles.specSecondary}>{spec.secondary}</Text> : null}
        </View>
        <View style={styles.colSuppliers}><SuppliersCell entry={entry} /></View>
        <View style={styles.colPrice}><PriceCell entry={entry} align="right" canSeePrice={canSeePrice} /></View>
      </TouchableOpacity>
      <View style={styles.colActions}>
        {canManage ? <Actions entry={entry} onEdit={onEdit} onDelete={onDelete} /> : null}
      </View>
    </View>
  );
}

/** Anchos compartidos con el encabezado de la tabla. */
export const COLS = {
  chevron: { width: 28 },
  swatch: { width: 64 },
  item: { flex: 2.6 },
  type: { flex: 1.7 },
  spec: { flex: 2.2 },
  suppliers: { flex: 1.9 },
  price: { flex: 1.8 },
  actions: { width: 112 },
} as const;

const styles = StyleSheet.create({
  swatch: { borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  tr: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.lg, minHeight: 88, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  trOpen: { backgroundColor: Hub.rowExpanded },
  trMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  colChevron: COLS.chevron,
  colSwatch: COLS.swatch,
  colItem: { ...COLS.item, flexDirection: 'row' },
  colType: { ...COLS.type, gap: 4, alignItems: 'flex-start' },
  colSpec: { ...COLS.spec, gap: 2 },
  colSuppliers: COLS.suppliers,
  colPrice: { ...COLS.price, alignItems: 'flex-end' },
  colActions: { ...COLS.actions, alignItems: 'flex-end' },
  name: { ...Typography.bodyBold, fontSize: 15, color: Colors.text },
  code: { ...Typography.caption, fontFamily: 'monospace', color: Colors.textSecondary, alignSelf: 'flex-start', backgroundColor: Colors.surfaceSubtle, paddingHorizontal: 6, paddingVertical: 1, borderRadius: Radii.xs },
  notes: { ...Typography.caption, color: Colors.textMuted },
  kindTag: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: Radii.full },
  kindText: { ...Typography.caption, fontWeight: '700' },
  group: { ...Typography.caption, color: Colors.textSecondary },
  specPrimary: { ...Typography.body, color: Colors.text },
  specSecondary: { ...Typography.caption, color: Colors.textMuted },
  mainSupplier: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  supplierName: { ...Typography.bodyBold, color: Colors.text, flexShrink: 1 },
  moreChip: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radii.full, borderWidth: 1, borderColor: Colors.borderMedium },
  moreText: { ...Typography.caption, color: Colors.textSecondary },
  muted: { ...Typography.caption, color: Colors.textMuted },
  range: { ...Typography.bodyBold, color: Colors.text, fontVariant: ['tabular-nums'] },
  refPrice: { ...Typography.bodyBold, color: Colors.textSecondary, fontVariant: ['tabular-nums'] },
  refTag: { alignSelf: 'flex-end', paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radii.full, backgroundColor: Colors.surfaceSubtle, borderWidth: 1, borderColor: Colors.borderMedium },
  refTagText: { ...Typography.caption, fontWeight: '700', color: Colors.textSecondary },
  since: { ...Typography.caption, color: Hub.best, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: Spacing.sm },
  iconBtn: { width: 48, height: 48, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.borderMedium, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface },
  iconBtnDanger: { borderColor: Colors.dangerLight },
  card: { backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  cardOpen: { backgroundColor: Hub.rowExpanded },
  cardMain: { flexDirection: 'row', gap: Spacing.md, padding: Spacing.lg, minHeight: 48 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  cardTags: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' },
  cardFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: Spacing.md, marginTop: Spacing.xs },
  cardActions: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md, alignItems: 'flex-end' },
});
