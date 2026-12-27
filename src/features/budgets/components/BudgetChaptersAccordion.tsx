// src/components/budgets/BudgetChaptersAccordion.tsx
// Secciones (capítulos) del presupuesto con acordeón y tabla de partidas.
// Cabecera de capítulo: nombre, nº de ítems, costo directo, subtotal y acciones.
// En pantallas anchas cada partida es una fila de tabla con columnas
// Ítem y Especificación · Cantidad · Costo Unit. · Margen · Total ítem · Acciones.
// En pantallas estrechas (<720px) la tabla colapsa a tarjetas apiladas para evitar
// scroll horizontal y mantener la lectura de obra (Operate Mode).
// RN-001: sin permiso de márgenes no se renderizan columnas de costo, margen ni total.

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';
import {
  calcSchemeLine,
  effectiveMarkupPercentage,
  formatMoney,
  round2,
  type BudgetPricingConfig,
} from '@/lib/budget-math';
import type { Budget, BudgetItem } from '@/stores/budget-store';
import type { CatalogItem } from '@/stores/catalog-store';

export interface BudgetChaptersAccordionProps {
  budget: Budget;
  expandedChapterIds: string[];
  canEdit: boolean;
  canViewFinancials: boolean;
  pricing?: BudgetPricingConfig;
  catalogItems: CatalogItem[];
  onToggleChapter: (chapterId: string) => void;
  onRenameChapter: (chapterId: string) => void;
  onAddItem: (chapterId: string) => void;
  onDeleteChapter: (chapterId: string, chapterName: string) => void;
  onMoveChapter: (chapterId: string, direction: 'up' | 'down') => void;
  onEditItem: (item: BudgetItem, chapterId: string, chapterName: string) => void;
  onDuplicateItem: (item: BudgetItem, chapterId: string) => void;
  onDeleteItem: (chapterId: string, itemId: string) => void;
  onMoveItem: (chapterId: string, itemId: string, direction: 'up' | 'down') => void;
}

const TABLE_BREAKPOINT = 720;

const COL_DESC = 240;
const COL_QTY = 78;
const COL_COST = 118;
const COL_MARGIN = 96;
const COL_TOTAL = 122;
const COL_ACTIONS = 152;

export function BudgetChaptersAccordion({
  budget,
  expandedChapterIds,
  canEdit,
  canViewFinancials,
  pricing,
  catalogItems,
  onToggleChapter,
  onRenameChapter,
  onAddItem,
  onDeleteChapter,
  onMoveChapter,
  onEditItem,
  onDuplicateItem,
  onDeleteItem,
  onMoveItem,
}: BudgetChaptersAccordionProps) {
  const { width } = useWindowDimensions();
  const isTableLayout = width >= TABLE_BREAKPOINT;
  const isAiu = pricing?.taxScheme === 'aiu';
  const markupLabel = isAiu ? 'A+I+U' : 'Margen';

  const catalogById = React.useMemo(
    () => new Map(catalogItems.map((c) => [c.id, c])),
    [catalogItems]
  );

  const tableWidth =
    COL_DESC +
    COL_QTY +
    (canViewFinancials ? COL_COST + COL_MARGIN + COL_TOTAL : 0) +
    COL_ACTIONS;

  const renderItemActions = (
    item: BudgetItem,
    chapterId: string,
    chapterName: string,
    itemIdx: number,
    itemCount: number,
    compact: boolean
  ) => {
    if (!canEdit) return null;
    return (
      <View style={[styles.itemActionsRow, compact && styles.itemActionsRowCompact]}>
        {itemCount > 1 && (
          <>
            <TouchableOpacity
              onPress={() => onMoveItem(chapterId, item.id, 'up')}
              disabled={itemIdx === 0}
              style={[styles.actionBtn, compact && styles.actionBtnCompact, itemIdx === 0 && styles.reorderBtnDisabled]}
              testID={`item-move-up-${item.id}`}
              accessibilityLabel={`Subir ítem ${item.description}`}
            >
              <Ionicons name="chevron-up" size={15} color={Colors.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onMoveItem(chapterId, item.id, 'down')}
              disabled={itemIdx === itemCount - 1}
              style={[
                styles.actionBtn,
                compact && styles.actionBtnCompact,
                itemIdx === itemCount - 1 && styles.reorderBtnDisabled,
              ]}
              testID={`item-move-down-${item.id}`}
              accessibilityLabel={`Bajar ítem ${item.description}`}
            >
              <Ionicons name="chevron-down" size={15} color={Colors.textMuted} />
            </TouchableOpacity>
          </>
        )}
            <TouchableOpacity
              onPress={() => onEditItem(item, chapterId, chapterName)}
              style={[styles.actionBtn, compact && styles.actionBtnCompact]}
              testID={`edit-item-${item.id}`}
              accessibilityLabel={`Editar ítem ${item.description}`}
            >
              <Ionicons name="create-outline" size={15} color={Colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onDuplicateItem(item, chapterId)}
              style={[styles.actionBtn, compact && styles.actionBtnCompact]}
              testID={`duplicate-item-${item.id}`}
              accessibilityLabel={`Duplicar ítem ${item.description}`}
            >
              <Ionicons name="copy-outline" size={15} color={Colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onDeleteItem(chapterId, item.id)}
              style={[styles.actionBtn, compact && styles.actionBtnCompact]}
              testID={`item-delete-${item.id}`}
              accessibilityLabel={`Eliminar ${item.description}`}
            >
              <Ionicons name="trash-outline" size={15} color={Colors.danger} />
            </TouchableOpacity>

      </View>
    );
  };

  return (
    <View testID="budget-chapters-accordion">
      {budget.chapters.map((chapter, chapterIdx) => {
        const isExpanded = expandedChapterIds.includes(chapter.id);

        let directCost = 0;
        let subtotal = 0;
        for (const item of chapter.items) {
          const line = calcSchemeLine(item, pricing);
          directCost += line.directSubtotal;
          subtotal += line.saleSubtotal;
        }
        directCost = round2(directCost);
        subtotal = round2(subtotal);

        return (
          <View key={chapter.id} style={styles.chapterBox} testID={`chapter-${chapter.id}`}>
            {/* ================= CABECERA DE CAPÍTULO ================= */}
            <View style={styles.chapterHeader}>
              <TouchableOpacity
                onPress={() => onToggleChapter(chapter.id)}
                style={styles.chapterTitleArea}
                testID={`chapter-toggle-${chapter.id}`}
                accessibilityRole="button"
                accessibilityState={{ expanded: isExpanded }}
                accessibilityLabel={`${chapter.name}, ${isExpanded ? 'plegar' : 'desplegar'}`}
              >
                <Ionicons
                  name={isExpanded ? 'chevron-down' : 'chevron-forward'}
                  size={18}
                  color={Colors.info}
                />
                <View style={styles.chapterTitleTexts}>
                  <Text style={styles.chapterName} numberOfLines={1}>
                    {chapter.name}
                  </Text>
                  <Text style={styles.chapterMeta} numberOfLines={1}>
                    {chapter.items.length} {chapter.items.length === 1 ? 'ítem' : 'ítems'}
                    {canViewFinancials ? ` · Costo directo: ${formatMoney(directCost)}` : ''}
                  </Text>
                </View>
              </TouchableOpacity>

              <View style={styles.chapterHeaderRight}>
                {canViewFinancials && (
                  <View style={styles.chapterSubtotalBlock}>
                    <Text style={styles.chapterSubtotalLabel}>Subtotal/capítulo</Text>
                    <Text style={styles.chapterSubtotalValue}>{formatMoney(subtotal)}</Text>
                  </View>
                )}

                {canEdit && (
                  <View style={styles.chapterActions}>
                    <View style={styles.reorderGroup}>
                      <TouchableOpacity
                        onPress={() => onMoveChapter(chapter.id, 'up')}
                        disabled={chapterIdx === 0}
                        style={[styles.squareBtn, chapterIdx === 0 && styles.reorderBtnDisabled]}
                        testID={`chapter-move-up-${chapter.id}`}
                        accessibilityLabel={`Subir sección ${chapter.name}`}
                      >
                        <Ionicons name="chevron-up" size={16} color={Colors.textSecondary} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => onMoveChapter(chapter.id, 'down')}
                        disabled={chapterIdx === budget.chapters.length - 1}
                        style={[
                          styles.squareBtn,
                          chapterIdx === budget.chapters.length - 1 && styles.reorderBtnDisabled,
                        ]}
                        testID={`chapter-move-down-${chapter.id}`}
                        accessibilityLabel={`Bajar sección ${chapter.name}`}
                      >
                        <Ionicons name="chevron-down" size={16} color={Colors.textSecondary} />
                      </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                      onPress={() => onRenameChapter(chapter.id)}
                      style={styles.squareBtn}
                      testID={`chapter-rename-${chapter.id}`}
                      accessibilityLabel={`Renombrar sección ${chapter.name}`}
                    >
                      <Ionicons name="pencil-outline" size={16} color={Colors.textSecondary} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => onDeleteChapter(chapter.id, chapter.name)}
                      style={[styles.squareBtn, styles.dangerSquareBtn]}
                      testID={`chapter-delete-${chapter.id}`}
                      accessibilityLabel={`Eliminar sección ${chapter.name}`}
                    >
                      <Ionicons name="trash-outline" size={16} color={Colors.danger} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => onAddItem(chapter.id)}
                      style={styles.addItemBtn}
                      testID={`chapter-add-item-${chapter.id}`}
                      accessibilityLabel={`Agregar ítem a ${chapter.name}`}
                    >
                      <Ionicons name="add" size={15} color={Colors.primaryHover} />
                      <Text style={styles.addItemText}>Ítem</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>

            {/* ================= PARTIDAS ================= */}
            {isExpanded && (
              chapter.items.length === 0 ? (
                <Text style={styles.noItemsText}>Sección sin ítems registrados.</Text>
              ) : isTableLayout ? (
                /* ---------- Layout de tabla (pantallas anchas) ---------- */
                <View style={styles.tableWrap}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tableScrollContent}
                  >
                    <View style={[styles.table, { minWidth: tableWidth }]}>
                      <View style={styles.tableHeadRow}>
                        <Text style={[styles.headCell, styles.colDesc]}>Ítem y Especificación</Text>
                        <Text style={[styles.headCell, styles.colQty]}>Cantidad</Text>
                        {canViewFinancials && (
                          <>
                            <Text style={[styles.headCell, styles.colCost]}>Costo Unit.</Text>
                            <Text style={[styles.headCell, styles.colMargin]}>
                              {markupLabel}
                            </Text>
                            <Text style={[styles.headCell, styles.colTotal]}>Total ítem</Text>
                          </>
                        )}
                        <Text style={[styles.headCell, styles.colActions]}>Acciones</Text>
                      </View>

                      {chapter.items.map((item, itemIdx) => {
                        const line = calcSchemeLine(item, pricing);
                        const lineDirect = line.directSubtotal;
                        const lineTotal = line.saleSubtotal;
                        const markupPct = effectiveMarkupPercentage(
                          pricing,
                          item.margin_percentage
                        );
                        const catalogItem = item.catalog_item_id
                          ? catalogById.get(item.catalog_item_id)
                          : undefined;

                        const specParts: string[] = [];
                        if (item.code) specParts.push(item.code);
                        if (item.kind) specParts.push(item.kind === 'acabado' ? 'Acabado' : 'Insumo');
                        if (item.suppliers?.length) {
                          const names = item.suppliers.map((s) => s.name);
                          specParts.push(
                            names.length > 2
                              ? `${names.slice(0, 2).join(', ')} +${names.length - 2}`
                              : names.join(', ')
                          );
                        }
                        if (catalogItem?.suggested_supplier) {
                          specParts.push(`Marca: ${catalogItem.suggested_supplier}`);
                        }
                        if (catalogItem?.notes) specParts.push(`Ref: ${catalogItem.notes}`);

                        return (
                          <View key={item.id} style={styles.tableRow} testID={`item-row-${item.id}`}>
                            <View style={styles.colDesc}>
                              <TouchableOpacity
                                onPress={() => {
                                  if (canEdit) onEditItem(item, chapter.id, chapter.name);
                                }}
                                activeOpacity={canEdit ? 0.7 : 1}
                                testID={`item-open-${item.id}`}
                                style={styles.itemTitleButton}
                              >
                                <Text style={styles.itemDesc} numberOfLines={2}>
                                  {item.description}
                                </Text>
                                {specParts.length > 0 && (
                                  <Text style={styles.itemSpec} numberOfLines={2}>
                                    {specParts.join(' · ')}
                                  </Text>
                                )}
                              </TouchableOpacity>
                            </View>

                            <View style={styles.colQty}>
                              <Text style={styles.cellQty}>{item.quantity}</Text>
                              <Text style={styles.cellUnit} numberOfLines={1}>
                                {item.unit.toUpperCase()}
                              </Text>
                            </View>

                            {canViewFinancials && (
                              <>
                                <View style={styles.colCost}>
                                  <Text style={styles.cellCost}>
                                    <Text style={styles.cellCostCurrency}>$</Text>
                                    {Math.round(item.unit_cost_internal).toLocaleString('es-CO')}
                                  </Text>
                                  <Text style={styles.cellDirect}>Dir: {formatMoney(lineDirect)}</Text>
                                </View>

                                <View style={styles.colMargin}>
                                  <View style={styles.marginPillBadge}>
                                    <Ionicons name="trending-up" size={11} color={Colors.info} />
                                    <Text style={styles.itemMarginText}>{markupPct} %</Text>
                                  </View>
                                </View>

                                <View style={styles.colTotal}>
                                  <Text style={styles.cellTotal}>{formatMoney(lineTotal)}</Text>
                                </View>
                              </>
                            )}

                            <View style={styles.colActions}>
                              {renderItemActions(
                                item,
                                chapter.id,
                                chapter.name,
                                itemIdx,
                                chapter.items.length,
                                false
                              )}
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </ScrollView>
                </View>
              ) : (
                /* ---------- Layout de tarjetas (pantallas estrechas) ---------- */
                <View style={styles.cardsWrap}>
                  {chapter.items.map((item, itemIdx) => {
                    const line = calcSchemeLine(item, pricing);
                    const lineDirect = line.directSubtotal;
                    const lineTotal = line.saleSubtotal;
                    const markupPct = effectiveMarkupPercentage(
                      pricing,
                      item.margin_percentage
                    );
                    const catalogItem = item.catalog_item_id
                      ? catalogById.get(item.catalog_item_id)
                      : undefined;

                    const specParts: string[] = [];
                    if (item.code) specParts.push(item.code);
                    if (item.kind) specParts.push(item.kind === 'acabado' ? 'Acabado' : 'Insumo');
                    if (item.suppliers?.length) {
                      const names = item.suppliers.map((s) => s.name);
                      specParts.push(
                        names.length > 2
                          ? `${names.slice(0, 2).join(', ')} +${names.length - 2}`
                          : names.join(', ')
                      );
                    }
                    if (catalogItem?.suggested_supplier) {
                      specParts.push(`Marca: ${catalogItem.suggested_supplier}`);
                    }
                    if (catalogItem?.notes) specParts.push(`Ref: ${catalogItem.notes}`);

                    return (
                      <View key={item.id} style={styles.itemCard} testID={`item-row-${item.id}`}>
                        <View style={styles.itemCardTop}>
                          <TouchableOpacity
                            onPress={() => {
                              if (canEdit) onEditItem(item, chapter.id, chapter.name);
                            }}
                            activeOpacity={canEdit ? 0.7 : 1}
                            testID={`item-open-${item.id}`}
                            style={styles.itemCardInfo}
                          >
                            <Text style={styles.itemDesc}>{item.description}</Text>
                            {specParts.length > 0 && (
                              <Text style={styles.itemSpec}>{specParts.join(' · ')}</Text>
                            )}
                          </TouchableOpacity>

                          <View style={styles.itemQtyBox}>
                            <Text style={styles.itemQtyValue}>{item.quantity}</Text>
                            <Text style={styles.cellUnit}>{item.unit.toUpperCase()}</Text>
                          </View>
                        </View>

                        {canViewFinancials && (
                          <View style={styles.itemCardStats}>
                            <View style={styles.itemStat}>
                              <Text style={styles.itemStatLabel}>Costo unit.</Text>
                              <Text style={styles.itemStatValue}>
                                {formatMoney(item.unit_cost_internal)}
                              </Text>
                              <Text style={styles.itemStatSub}>Dir: {formatMoney(lineDirect)}</Text>
                            </View>
                            <View style={styles.itemStat}>
                              <Text style={styles.itemStatLabel}>{markupLabel}</Text>
                              <View style={styles.marginPillBadge}>
                                <Ionicons name="trending-up" size={11} color={Colors.info} />
                                <Text style={styles.itemMarginText}>{markupPct} %</Text>
                              </View>
                            </View>
                            <View style={styles.itemStat}>
                              <Text style={styles.itemStatLabel}>Total ítem</Text>
                              <Text style={styles.itemStatTotal}>{formatMoney(lineTotal)}</Text>
                            </View>
                          </View>
                        )}

                        {canEdit && chapter.items.length > 1 && (
                          <View style={styles.itemCardActions}>
                            {renderItemActions(
                              item,
                              chapter.id,
                              chapter.name,
                              itemIdx,
                              chapter.items.length,
                              true
                            )}
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chapterBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.sm,
    overflow: 'hidden',
  },
  chapterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  chapterTitleArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
    flexGrow: 1,
    minWidth: 180,
    minHeight: 40,
  },
  chapterTitleTexts: {
    flexShrink: 1,
  },
  chapterName: {
    ...Typography.title,
    fontSize: 14,
    color: Colors.secondary,
  },
  chapterMeta: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  chapterHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  chapterSubtotalBlock: {
    alignItems: 'flex-end',
  },
  chapterSubtotalLabel: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.textMuted,
  },
  chapterSubtotalValue: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.secondary,
  },
  chapterActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  reorderGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  squareBtn: {
    width: 32,
    height: 32,
    borderRadius: Radii.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  dangerSquareBtn: {
    backgroundColor: Colors.dangerLight,
    borderColor: '#FECACA',
  },
  reorderBtnDisabled: {
    opacity: 0.35,
  },
  addItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radii.xs,
    minHeight: 32,
  },
  addItemText: {
    ...Typography.caption,
    color: Colors.primaryHover,
    fontWeight: '700',
  },
  // ---- Layout tabla ----
  tableWrap: {
    backgroundColor: Colors.surface,
  },
  tableScrollContent: {
    flexGrow: 1,
    paddingBottom: 2,
  },
  table: {
    width: '100%',
  },
  tableHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingVertical: 7,
    paddingHorizontal: Spacing.sm,
  },
  headCell: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
  },
  colDesc: {
    flex: 1,
    minWidth: COL_DESC,
    paddingRight: Spacing.sm,
  },
  colQty: {
    width: COL_QTY,
    alignItems: 'center',
  },
  colCost: {
    width: COL_COST,
    alignItems: 'flex-end',
  },
  colMargin: {
    width: COL_MARGIN,
    alignItems: 'center',
  },
  colTotal: {
    width: COL_TOTAL,
    alignItems: 'flex-end',
    paddingRight: Spacing.xs,
  },
  colActions: {
    width: COL_ACTIONS,
    alignItems: 'center',
  },
  itemTitleButton: {
    width: '100%',
  },
  itemDesc: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  itemSpec: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  cellQty: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  cellUnit: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.textMuted,
  },
  cellCost: {
    ...Typography.bodyBold,
    fontSize: 12,
    color: Colors.secondary,
  },
  cellCostCurrency: {
    color: Colors.info,
  },
  cellDirect: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.textMuted,
  },
  cellTotal: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.secondary,
  },
  marginPillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.successLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  itemMarginText: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.successDark,
  },
  itemActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  itemActionsRowCompact: {
    gap: 4,
  },
  actionBtn: {
    width: 30,
    height: 30,
    borderRadius: Radii.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnCompact: {
    width: 34,
    height: 34,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  noItemsText: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontStyle: 'italic',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  // ---- Layout tarjetas (pantallas estrechas) ----
  cardsWrap: {
    padding: Spacing.sm,
    gap: Spacing.sm,
  },
  itemCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    padding: Spacing.sm,
    gap: Spacing.sm,
  },
  itemCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  itemCardInfo: {
    flex: 1,
  },
  itemQtyBox: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    minWidth: 54,
  },
  itemQtyValue: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  itemCardStats: {
    flexDirection: 'row',
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
  },
  itemStat: {
    flex: 1,
    gap: 2,
  },
  itemStatLabel: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  itemStatValue: {
    ...Typography.bodyBold,
    fontSize: 12,
    color: Colors.secondary,
  },
  itemStatSub: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.textMuted,
  },
  itemStatTotal: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.secondary,
  },
  itemCardActions: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
    justifyContent: 'flex-end',
  },
});
