// Tabla "Alcance y desglose por secciones" de la propuesta comercial.
// Muestra subtotal por sección y detalle de partidas con precio de venta al cliente
// (RN-001: nunca expone costo interno ni margen). En pantallas anchas usa columnas
// Descripción · Cantidad · Valor unitario · Total; en estrechas colapsa a dos columnas.
import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { Hub } from '@/features/catalog/components/hub/hub-theme';
import {
  calcSchemeLine,
  formatMoney,
  round2,
  type BudgetPricingConfig,
} from '@/lib/budget-math';
import type { BudgetChapter, BudgetItem } from '@/stores/budget-store';

export interface ProposalScopeTableProps {
  chapters: BudgetChapter[];
  pricing?: BudgetPricingConfig;
  testID?: string;
}

const TABLE_BREAKPOINT = 720;

const COL_QTY = 72;
const COL_UNIT = 112;
const COL_TOTAL = 122;
const COL_TOTAL_NARROW = 104;

interface ScopeLine {
  item: BudgetItem;
  unitSalePrice: number;
  saleSubtotal: number;
}

interface ScopeSection {
  chapter: BudgetChapter;
  lines: ScopeLine[];
  total: number;
}

function formatQuantity(quantity: number): string {
  const safe = Number.isFinite(quantity) ? quantity : 0;
  return safe.toLocaleString('es-CO', { maximumFractionDigits: 2 });
}

export function ProposalScopeTable({
  chapters,
  pricing,
  testID = 'proposal-scope-table',
}: ProposalScopeTableProps) {
  const { width } = useWindowDimensions();
  const isWide = width >= TABLE_BREAKPOINT;
  const [collapsedIds, setCollapsedIds] = useState<string[]>([]);

  const sections: ScopeSection[] = useMemo(
    () =>
      chapters.map((chapter) => {
        const lines: ScopeLine[] = chapter.items.map((item) => {
          const totals = calcSchemeLine(item, pricing);
          return {
            item,
            unitSalePrice: totals.unitSalePrice,
            saleSubtotal: totals.saleSubtotal,
          };
        });
        return {
          chapter,
          lines,
          total: round2(lines.reduce((acc, line) => acc + line.saleSubtotal, 0)),
        };
      }),
    [chapters, pricing]
  );

  const totalItems = chapters.reduce((acc, chapter) => acc + chapter.items.length, 0);
  const allCollapsed =
    sections.length > 0 && sections.every((s) => collapsedIds.includes(s.chapter.id));

  const toggleSection = (chapterId: string) => {
    setCollapsedIds((prev) =>
      prev.includes(chapterId)
        ? prev.filter((id) => id !== chapterId)
        : [...prev, chapterId]
    );
  };

  const toggleAll = () => {
    setCollapsedIds(allCollapsed ? [] : sections.map((s) => s.chapter.id));
  };

  return (
    <View style={styles.container} testID={testID}>
      <View style={styles.headingRow}>
        <View style={styles.headingText}>
          <Text style={styles.sectionTitle}>Alcance y desglose por secciones</Text>
          <Text style={styles.sectionMeta} testID={`${testID}-counts`}>
            {chapters.length} {chapters.length === 1 ? 'sección' : 'secciones'} ·{' '}
            {totalItems} {totalItems === 1 ? 'partida' : 'partidas'}
          </Text>
        </View>
        {sections.length > 0 ? (
          <TouchableOpacity
            onPress={toggleAll}
            style={styles.toggleAllBtn}
            accessibilityRole="button"
            accessibilityLabel={
              allCollapsed
                ? 'Mostrar el detalle de todas las secciones'
                : 'Ocultar el detalle de todas las secciones'
            }
            testID={`${testID}-toggle-all`}
          >
            <Ionicons
              name={allCollapsed ? 'chevron-down' : 'chevron-up'}
              size={14}
              color={Hub.clayText}
            />
            <Text style={styles.toggleAllText}>
              {allCollapsed ? 'Mostrar detalle' : 'Ocultar detalle'}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {sections.length === 0 ? (
        <View style={styles.emptyBox} testID={`${testID}-empty`}>
          <Ionicons name="document-text-outline" size={24} color={Colors.textSecondary} />
          <Text style={styles.emptyTitle}>Sin alcance registrado</Text>
          <Text style={styles.emptyText}>
            Esta propuesta todavía no tiene secciones ni partidas.
          </Text>
        </View>
      ) : (
        <View style={styles.tableSurface} testID={`${testID}-table`}>
          <View style={[styles.headRow, !isWide && styles.headRowNarrow]}>
            <Text style={[styles.headCell, styles.colDescHead]}>Descripción</Text>
            {isWide ? (
              <>
                <Text style={[styles.headCell, styles.colQty, styles.textRight]}>
                  Cantidad
                </Text>
                <Text style={[styles.headCell, styles.colUnit, styles.textRight]}>
                  Valor unitario
                </Text>
                <Text style={[styles.headCell, styles.colTotal, styles.textRight]}>
                  Total
                </Text>
              </>
            ) : (
              <Text
                style={[styles.headCell, styles.colTotalNarrow, styles.textRight]}
              >
                Total
              </Text>
            )}
          </View>

          {sections.map((section, sectionIdx) => {
            const { chapter, lines, total } = section;
            const collapsed = collapsedIds.includes(chapter.id);
            const itemLabel =
              chapter.items.length === 1 ? 'partida' : 'partidas';
            return (
              <View
                key={chapter.id}
                style={styles.sectionBlock}
                testID={`${testID}-section-${chapter.id}`}
              >
                <TouchableOpacity
                  onPress={() => toggleSection(chapter.id)}
                  style={styles.sectionRow}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: !collapsed }}
                  accessibilityLabel={`${chapter.name}. ${chapter.items.length} ${itemLabel}. Subtotal ${formatMoney(total)}.`}
                  testID={`${testID}-section-toggle-${chapter.id}`}
                >
                  <Text style={styles.sectionIndex}>
                    {String(sectionIdx + 1).padStart(2, '0')}
                  </Text>
                  <View style={styles.sectionInfo}>
                    <Text style={styles.sectionName}>{chapter.name}</Text>
                    <Text style={styles.sectionCount}>
                      {chapter.items.length} {itemLabel}
                    </Text>
                  </View>
                  <Text
                    style={styles.sectionTotal}
                    testID={`${testID}-section-total-${chapter.id}`}
                  >
                    {formatMoney(total)}
                  </Text>
                  <Ionicons
                    name={collapsed ? 'chevron-forward' : 'chevron-down'}
                    size={18}
                    color={Colors.textSecondary}
                  />
                </TouchableOpacity>

                {!collapsed ? (
                  chapter.items.length === 0 ? (
                    <View style={styles.noItemsRow}>
                      <Text style={styles.noItemsText}>
                        Esta sección no tiene partidas registradas.
                      </Text>
                    </View>
                  ) : (
                    lines.map(({ item, unitSalePrice, saleSubtotal }, lineIdx) => (
                      <View
                        key={item.id}
                        style={[
                          styles.itemRow,
                          lineIdx % 2 === 1 && styles.itemRowAlt,
                        ]}
                        testID={`${testID}-item-${item.id}`}
                      >
                        {isWide ? (
                          <>
                            <View style={styles.colDescCell}>
                              <Text style={styles.itemDesc}>{item.description}</Text>
                              {item.code || item.kind ? (
                                <View style={styles.itemMetaRow}>
                                  {item.code ? (
                                    <Text style={styles.itemCode}>{item.code}</Text>
                                  ) : null}
                                  {item.kind ? (
                                    <Text style={styles.itemKind}>
                                      {item.kind === 'acabado' ? 'Acabado' : 'Insumo'}
                                    </Text>
                                  ) : null}
                                </View>
                              ) : null}
                            </View>
                            <View style={[styles.colQty, styles.cellRight]}>
                              <Text style={styles.cellQty}>
                                {formatQuantity(item.quantity)}
                              </Text>
                              <Text style={styles.cellUnit}>{item.unit}</Text>
                            </View>
                            <Text
                              style={[
                                styles.colUnit,
                                styles.cellMoney,
                                styles.textRight,
                              ]}
                            >
                              {formatMoney(unitSalePrice)}
                            </Text>
                            <Text
                              style={[
                                styles.colTotal,
                                styles.cellTotal,
                                styles.textRight,
                              ]}
                              testID={`${testID}-item-total-${item.id}`}
                            >
                              {formatMoney(saleSubtotal)}
                            </Text>
                          </>
                        ) : (
                          <>
                            <View style={styles.itemNarrowMain}>
                              <Text style={styles.itemDesc}>{item.description}</Text>
                              <Text style={styles.itemNarrowMeta}>
                                {[
                                  item.code,
                                  item.kind
                                    ? item.kind === 'acabado'
                                      ? 'Acabado'
                                      : 'Insumo'
                                    : null,
                                  `${formatQuantity(item.quantity)} ${item.unit} × ${formatMoney(unitSalePrice)}`,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </Text>
                            </View>
                            <Text
                              style={[styles.cellTotal, styles.itemNarrowTotal]}
                              testID={`${testID}-item-total-${item.id}`}
                            >
                              {formatMoney(saleSubtotal)}
                            </Text>
                          </>
                        )}
                      </View>
                    ))
                  )
                ) : null}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  headingText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  sectionTitle: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  sectionMeta: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  toggleAllBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radii.md,
  },
  toggleAllText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Hub.clayText,
  },
  tableSurface: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.card,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.secondary,
  },
  headRowNarrow: {
    minHeight: 36,
  },
  headCell: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  colDescHead: {
    flex: 1,
    minWidth: 0,
  },
  colDescCell: {
    flex: 1,
    minWidth: 0,
    paddingRight: Spacing.sm,
  },
  colQty: {
    width: COL_QTY,
  },
  colUnit: {
    width: COL_UNIT,
  },
  colTotal: {
    width: COL_TOTAL,
  },
  colTotalNarrow: {
    width: COL_TOTAL_NARROW,
  },
  textRight: {
    textAlign: 'right',
  },
  cellRight: {
    alignItems: 'flex-end',
  },
  sectionBlock: {
    backgroundColor: Colors.surface,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 52,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.surfaceSubtle,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  sectionIndex: {
    ...Typography.mono,
    fontSize: 12,
    color: Hub.clayText,
    width: 22,
  },
  sectionInfo: {
    flex: 1,
    minWidth: 0,
    paddingVertical: Spacing.xs,
  },
  sectionName: {
    ...Typography.bodyBold,
    fontSize: 13.5,
    color: Colors.text,
  },
  sectionCount: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  sectionTotal: {
    ...Typography.bodyBold,
    fontSize: 13.5,
    fontWeight: '800',
    color: Hub.clayText,
    fontVariant: ['tabular-nums'],
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  itemRowAlt: {
    backgroundColor: Colors.background,
  },
  itemDesc: {
    ...Typography.body,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.text,
  },
  itemMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 3,
  },
  itemCode: {
    ...Typography.caption,
    fontFamily: 'monospace',
    fontSize: 11,
    color: Colors.textSecondary,
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.xs,
  },
  itemKind: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textSecondary,
  },
  cellQty: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
    fontVariant: ['tabular-nums'],
  },
  cellUnit: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textSecondary,
  },
  cellMoney: {
    ...Typography.body,
    fontSize: 13,
    color: Colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  cellTotal: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
    fontVariant: ['tabular-nums'],
  },
  itemNarrowMain: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  itemNarrowMeta: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  itemNarrowTotal: {
    width: COL_TOTAL_NARROW,
    textAlign: 'right',
    alignSelf: 'center',
  },
  noItemsRow: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  noItemsText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  emptyTitle: {
    ...Typography.bodyBold,
    color: Colors.text,
  },
  emptyText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
