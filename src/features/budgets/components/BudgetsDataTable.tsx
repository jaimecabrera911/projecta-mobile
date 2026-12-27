// src/components/budgets/BudgetsDataTable.tsx
// Tabla de datos responsiva con paginación para la vista Lista de Presupuestos.
import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { isBudgetLocked, useBudgetStore, type Budget } from '@/stores/budget-store';
import { useAuthStore } from '@/stores/auth-store';
import { formatMoney } from '@/lib/budget-math';
import { Colors, Radii, Spacing } from '@/theme/tokens';
import {
  DataTablePaginationFooter,
  TableRowActionsMenu,
  type TableRowAction,
} from '@/components/ui';

export interface BudgetsDataTableProps {
  budgets: Budget[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  canEdit: boolean;
  onPress: (budget: Budget) => void;
  onEdit: (budget: Budget) => void;
  onViewProposal: (budget: Budget) => void;
  onSaveAsTemplate?: (budget: Budget) => void;
  onDelete?: (budget: Budget) => void;
  onOpenMenu?: (budget: Budget) => void;
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: number) => void;
}

const STATUS_LABELS: Record<Budget['status'], string> = {
  approved: 'APROBADO',
  sent: 'ENVIADO',
  frozen: 'CONGELADO',
  draft: 'BORRADOR',
};

const SCHEME_LABELS: Record<Budget['tax_scheme'], string> = {
  aiu: 'AIU',
  iva: 'IVA',
  exempt: 'EXENTO',
};

export function BudgetsDataTable({
  budgets,
  page,
  limit,
  total,
  totalPages,
  canEdit,
  onPress,
  onEdit,
  onViewProposal,
  onSaveAsTemplate,
  onDelete,
  onOpenMenu,
  onPageChange,
  onLimitChange,
}: BudgetsDataTableProps) {
  const getBudgetTotals = useBudgetStore((s) => s.getBudgetTotals);
  const canViewMargins = useAuthStore((s) => s.hasPermission('budgets.margins.view'));
  const { width: viewportWidth } = useWindowDimensions();
  const tableMinWidth = Math.max(920, viewportWidth - Spacing.md * 2);

  return (
    <View style={styles.wrapper} testID="budgets-datatable">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator
        contentContainerStyle={styles.horizontalContent}
      >
        <View style={[styles.tableBox, { minWidth: tableMinWidth }]}>
          {/* Cabecera */}
          <View style={styles.headerRow}>
            <View style={[styles.cell, styles.colCode]}>
              <Text style={styles.headerCellText}>Consecutivo</Text>
            </View>
            <View style={[styles.cell, styles.colTitle]}>
              <Text style={styles.headerCellText}>Presupuesto / Cliente</Text>
            </View>
            <View style={[styles.cell, styles.colScope]}>
              <Text style={styles.headerCellText}>Alcance</Text>
            </View>
            <View style={[styles.cell, styles.colScheme]}>
              <Text style={styles.headerCellText}>Esquema</Text>
            </View>
            <View style={[styles.cell, styles.colStatus]}>
              <Text style={styles.headerCellText}>Estado</Text>
            </View>
            <View style={[styles.cell, styles.colMoney]}>
              <Text style={[styles.headerCellText, styles.rightText]}>Costo Directo</Text>
            </View>
            <View style={[styles.cell, styles.colMoney]}>
              <Text style={[styles.headerCellText, styles.rightText]}>Precio Total</Text>
            </View>
            <View style={[styles.cell, styles.colMargin]}>
              <Text style={[styles.headerCellText, styles.rightText]}>Margen</Text>
            </View>
            <View style={[styles.cell, styles.colActions]}>
              <Text style={[styles.headerCellText, styles.rightText]}>Acciones</Text>
            </View>
          </View>

          {/* Filas */}
          {budgets.map((budget, idx) => {
            const totals = getBudgetTotals(budget.id);
            const chaptersCount = budget.chapters.length;
            const itemCount = budget.chapters.reduce((acc, ch) => acc + ch.items.length, 0);
            const isApproved = budget.status === 'approved';
            const isAiu = budget.tax_scheme === 'aiu';
            const isAlt = idx % 2 === 1;

            const actions: TableRowAction[] = [
              {
                key: 'edit',
                label: 'Editar ítems',
                icon: 'create-outline',
                iosIcon: 'pencil',
                tone: 'primary',
                onPress: () => onEdit(budget),
              },
              {
                key: 'proposal',
                label: 'Propuesta y firma',
                icon: 'document-text-outline',
                iosIcon: 'doc.text',
                onPress: () => onViewProposal(budget),
              },
              ...(canEdit && onSaveAsTemplate
                ? [
                    {
                      key: 'template',
                      label: 'Guardar como plantilla',
                      icon: 'copy-outline' as const,
                      iosIcon: 'doc.on.doc' as const,
                      onPress: () => onSaveAsTemplate(budget),
                    },
                  ]
                : []),
              ...(canEdit && onDelete && !isBudgetLocked(budget)
                ? [
                    {
                      key: 'delete',
                      label: 'Eliminar presupuesto',
                      icon: 'trash-outline' as const,
                      iosIcon: 'trash' as const,
                      destructive: true,
                      tone: 'danger' as const,
                      onPress: () => onDelete(budget),
                    },
                  ]
                : []),
              ...(onOpenMenu
                ? [
                    {
                      key: 'more',
                      label: 'Más opciones',
                      icon: 'options-outline' as const,
                      iosIcon: 'ellipsis.circle' as const,
                      onPress: () => onOpenMenu(budget),
                    },
                  ]
                : []),
            ];

            return (
              <View
                key={budget.id}
                style={[styles.dataRow, isAlt && styles.dataRowAlt]}
                testID={`budget-row-${budget.id}`}
              >
                {/* Consecutivo */}
                <View style={[styles.cell, styles.colCode]}>
                  <View style={styles.codePill}>
                    <Text style={styles.codePillText} numberOfLines={1}>
                      {budget.code || '—'}
                    </Text>
                  </View>
                  {budget.proposal_code ? (
                    <Text style={styles.proposalCodeText} numberOfLines={1}>
                      {budget.proposal_code}
                    </Text>
                  ) : null}
                </View>

                {/* Título + Cliente */}
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => onPress(budget)}
                  style={[styles.cell, styles.colTitle, styles.titleTouchable]}
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir presupuesto ${budget.title}`}
                  testID={`budget-row-open-${budget.id}`}
                >
                  <Text style={styles.rowTitle} numberOfLines={1}>
                    {budget.title}
                  </Text>
                  <View style={styles.rowSubline}>
                    <Ionicons name="person-outline" size={11} color="#64748B" />
                    <Text style={styles.rowClient} numberOfLines={1}>
                      {budget.client_name}
                    </Text>
                    <View style={styles.versionBadge}>
                      <Text style={styles.versionText}>v{budget.version}.0</Text>
                    </View>
                  </View>
                </TouchableOpacity>

                {/* Alcance */}
                <View style={[styles.cell, styles.colScope]}>
                  <Text style={styles.scopeText} numberOfLines={1}>
                    {chaptersCount} {chaptersCount === 1 ? 'Sección' : 'Secciones'} · {itemCount}{' '}
                    {itemCount === 1 ? 'Ítem' : 'Ítems'}
                  </Text>
                </View>

                {/* Esquema */}
                <View style={[styles.cell, styles.colScheme]}>
                  <View style={[styles.pill, isAiu ? styles.pillAiu : styles.pillDefault]}>
                    <Text
                      style={[
                        styles.pillText,
                        isAiu ? styles.pillAiuText : styles.pillDefaultText,
                      ]}
                    >
                      {SCHEME_LABELS[budget.tax_scheme] || budget.tax_scheme.toUpperCase()}
                    </Text>
                  </View>
                </View>

                {/* Estado */}
                <View style={[styles.cell, styles.colStatus]}>
                  <View
                    style={[
                      styles.pill,
                      isApproved ? styles.pillApproved : styles.pillDraft,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        isApproved ? styles.pillApprovedText : styles.pillDraftText,
                      ]}
                    >
                      {budget.status === 'sent' && budget.opened_at
                        ? 'ABIERTO'
                        : STATUS_LABELS[budget.status] || budget.status.toUpperCase()}
                    </Text>
                  </View>
                </View>

                {/* Costo Directo */}
                <View style={[styles.cell, styles.colMoney]}>
                  <Text style={[styles.costText, styles.rightText]} numberOfLines={1}>
                    {canViewMargins && totals
                      ? formatMoney(totals.directCost)
                      : '••••'}
                  </Text>
                </View>

                {/* Precio Total */}
                <View style={[styles.cell, styles.colMoney]}>
                  <Text style={[styles.totalText, styles.rightText]} numberOfLines={1}>
                    {canViewMargins && totals
                      ? formatMoney(totals.grandTotal)
                      : '••••'}
                  </Text>
                </View>

                {/* Margen Bruto */}
                <View style={[styles.cell, styles.colMargin]}>
                  {canViewMargins && totals ? (
                    <View style={styles.marginCol}>
                      <Text style={styles.marginPct}>{totals.marginPercentage}%</Text>
                      <Text style={styles.marginAmt} numberOfLines={1}>
                        ({formatMoney(totals.profit)})
                      </Text>
                    </View>
                  ) : (
                    <Text style={[styles.costText, styles.rightText]}>••••</Text>
                  )}
                </View>

                {/* Acciones */}
                <View style={[styles.cell, styles.colActions, styles.actionsCell]}>
                  <TableRowActionsMenu
                    actions={actions}
                    maxInline={3}
                    accessibilityLabel={`Acciones de ${budget.title}`}
                    testID={`budget-row-actions-${budget.id}`}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <DataTablePaginationFooter
        page={page}
        limit={limit}
        total={total}
        totalPages={totalPages}
        itemLabelSingular="presupuesto"
        itemLabelPlural="presupuestos"
        testIDPrefix="budgets"
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Platform.select({
      web: {
        boxShadow: '0 2px 12px -2px rgba(15, 23, 42, 0.06)',
      },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
      },
    }),
  },
  horizontalContent: {
    flexGrow: 1,
  },
  tableBox: {
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: Spacing.sm,
    minHeight: 44,
  },
  headerCellText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  rightText: {
    textAlign: 'right',
  },
  dataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    minHeight: 64,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceSubtle,
    backgroundColor: Colors.surface,
  },
  dataRowAlt: {
    backgroundColor: '#FAFBFD',
  },
  cell: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs + 2,
    justifyContent: 'center',
  },
  colCode: {
    flex: 0.9,
    minWidth: 112,
  },
  colTitle: {
    flex: 2.2,
    minWidth: 210,
  },
  codePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  codePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.secondary,
    fontVariant: ['tabular-nums'],
  },
  proposalCodeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primaryHover,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  colScope: {
    flex: 1.3,
    minWidth: 135,
  },
  colScheme: {
    flex: 0.75,
    minWidth: 78,
  },
  colStatus: {
    flex: 0.95,
    minWidth: 100,
  },
  colMoney: {
    flex: 1.05,
    minWidth: 115,
  },
  colMargin: {
    flex: 1.0,
    minWidth: 110,
    alignItems: 'flex-end',
  },
  colActions: {
    flex: 0.75,
    minWidth: 88,
  },
  titleTouchable: {
    alignItems: 'flex-start',
  },
  rowTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  rowSubline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rowClient: {
    fontSize: 12,
    color: '#64748B',
    maxWidth: 160,
  },
  versionBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  versionText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  scopeText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
  },
  pillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  pillAiu: {
    backgroundColor: '#FFF7ED',
  },
  pillAiuText: {
    color: '#C2410C',
  },
  pillDefault: {
    backgroundColor: '#EFF6FF',
  },
  pillDefaultText: {
    color: '#1D4ED8',
  },
  pillApproved: {
    backgroundColor: '#ECFDF5',
  },
  pillApprovedText: {
    color: '#047857',
  },
  pillDraft: {
    backgroundColor: '#FEF3C7',
  },
  pillDraftText: {
    color: '#B45309',
  },
  costText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#0F172A',
  },
  totalText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9A3412',
  },
  marginCol: {
    alignItems: 'flex-end',
  },
  marginPct: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#047857',
  },
  marginAmt: {
    fontSize: 10.5,
    color: '#059669',
  },
  actionsCell: {
    alignItems: 'flex-end',
  },
});
