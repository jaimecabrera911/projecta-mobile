// src/components/budgets/BudgetFiscalSchemeCard.tsx
// Bloque "Esquema Fiscal e Impuestos" del constructor de presupuestos.
// Selector segmentado de régimen (AIU / IVA General / Exento) + métricas AIU + aviso normativo.

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';
import { formatMoney, type TaxScheme, type TaxTotals } from '@/lib/budget-math';
import type { Budget } from '@/stores/budget-store';

export interface BudgetFiscalSchemeCardProps {
  budget: Budget;
  taxCalculations: TaxTotals;
  canEdit: boolean;
  isWide: boolean;
  onSelectScheme: (scheme: TaxScheme) => void;
  onToggleTaxes: () => void;
  onOpenTaxSettings: () => void;
}

const SCHEME_TABS: { value: TaxScheme; label: string }[] = [
  { value: 'aiu', label: 'Esquema AIU' },
  { value: 'iva', label: 'Régimen IVA General' },
  { value: 'exempt', label: 'Sin Impuestos (0% / Exento)' },
];

export function BudgetFiscalSchemeCard({
  budget,
  taxCalculations,
  canEdit,
  isWide,
  onSelectScheme,
  onToggleTaxes,
  onOpenTaxSettings,
}: BudgetFiscalSchemeCardProps) {
  const isAiu = budget.tax_scheme === 'aiu';
  const isIva = budget.tax_scheme === 'iva';
  const isExempt = budget.tax_scheme === 'exempt';

  const metrics = isAiu
    ? [
        {
          key: 'admin',
          label: 'Administración (A)',
          pct: `${budget.admin_percentage}%`,
          amount: taxCalculations.adminAmount,
        },
        {
          key: 'contingency',
          label: 'Imprevistos (I)',
          pct: `${budget.contingency_percentage}%`,
          amount: taxCalculations.contingencyAmount,
        },
        {
          key: 'utility',
          label: 'Utilidad (U)',
          pct: `${budget.utility_percentage}%`,
          amount: taxCalculations.utilityAmount,
        },
        {
          key: 'vat',
          label: 'IVA (s/ Utilidad)',
          pct: `${budget.vat_percentage}%`,
          amount: taxCalculations.taxAmount,
          highlight: true,
        },
      ]
    : isIva
      ? [
          {
            key: 'scheme',
            label: 'Régimen Aplicado',
            pct: 'IVA General',
            amount: taxCalculations.subtotal,
          },
          {
            key: 'vat',
            label: '% Tarifa IVA',
            pct: `${budget.vat_percentage}%`,
            amount: taxCalculations.taxAmount,
            highlight: true,
          },
        ]
      : [
          {
            key: 'scheme',
            label: 'Régimen Aplicado',
            pct: 'Exento',
            amount: taxCalculations.grandTotal,
          },
        ];

  return (
    <View style={styles.card} testID="budget-fiscal-scheme-card">
      {/* Selector de régimen + acción de configuración */}
      <View style={[styles.topRow, !isWide && styles.topRowStacked]}>
        <View style={styles.tabsRow} testID="budget-tax-scheme-tabs">
          {SCHEME_TABS.map((tab) => {
            const isSelected = budget.tax_scheme === tab.value;
            return (
              <TouchableOpacity
                key={tab.value}
                onPress={() => onSelectScheme(tab.value)}
                style={[styles.tab, isSelected && styles.tabSelected]}
                testID={`budget-tax-tab-${tab.value}`}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={[styles.tabText, isSelected && styles.tabTextSelected]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {canEdit && (
          <TouchableOpacity
            onPress={onOpenTaxSettings}
            style={styles.configBtn}
            testID="btn-config-aiu-pct"
            accessibilityLabel="Configurar porcentajes AIU e IVA"
          >
            <Ionicons name="options-outline" size={15} color={Colors.secondary} />
            <Text style={styles.configBtnText}>
              {isAiu ? 'Configurar AIU / IVA' : isIva ? 'Configurar IVA' : 'Configurar AIU / IVA'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Métricas AIU / IVA */}
      <View style={styles.metricsGrid}>
        {metrics.map((m) => (
          <View
            key={m.key}
            style={[styles.metricCell, isWide ? styles.metricCellWide : styles.metricCellNarrow]}
            testID={`budget-metric-${m.key}`}
          >
            <Text style={styles.metricLabel} numberOfLines={1}>
              {m.label}
            </Text>
            <View style={styles.metricValueRow}>
              <Text style={[styles.metricPct, m.highlight && styles.metricPctHighlight]}>
                {m.pct}
              </Text>
              <Text style={styles.metricAmount}>{formatMoney(m.amount)}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Aviso normativo / didáctico */}
      {isAiu ? (
        <View style={styles.noticeStrip} testID="budget-aiu-notice">
          <View style={styles.noticeTextWrap}>
            <Ionicons name="information-circle" size={16} color={Colors.primary} />
            <Text style={styles.noticeText}>
              <Text style={styles.noticeStrong}>Base Gravable Especial (Art. 462-1 E.T. Colombia):</Text>{' '}
              En obra civil bajo esquema AIU el IVA se liquida únicamente sobre la Utilidad (
              {budget.utility_percentage}%), evitando tributar sobre costo directo o materiales.
            </Text>
          </View>
          <View style={styles.noticeStats}>
            <Text style={styles.noticeStatText}>
              Base Utilidad: <Text style={styles.noticeStatStrong}>{formatMoney(taxCalculations.utilityAmount)}</Text>
            </Text>
            <Text style={styles.noticeStatText}>
              IVA {budget.vat_percentage}%:{' '}
              <Text style={[styles.noticeStatStrong, { color: Colors.primaryHover }]}>
                {formatMoney(taxCalculations.taxAmount)}
              </Text>
            </Text>
          </View>
        </View>
      ) : isIva ? (
        <View style={[styles.noticeStrip, styles.noticeStripInfo]} testID="budget-iva-notice">
          <View style={styles.noticeTextWrap}>
            <Ionicons name="receipt-outline" size={16} color={Colors.info} />
            <Text style={styles.noticeText}>
              <Text style={styles.noticeStrong}>Régimen IVA General:</Text> el impuesto del{' '}
              {budget.vat_percentage}% se liquida sobre el 100% del subtotal presupuestado.
            </Text>
          </View>
          <View style={styles.noticeStats}>
            <Text style={styles.noticeStatText}>
              Subtotal venta: <Text style={styles.noticeStatStrong}>{formatMoney(taxCalculations.subtotal)}</Text>
            </Text>
          </View>
        </View>
      ) : (
        <View style={[styles.noticeStrip, styles.noticeStripSuccess]} testID="budget-exempt-notice">
          <View style={styles.noticeTextWrap}>
            <Ionicons name="shield-checkmark" size={16} color={Colors.successDark} />
            <Text style={[styles.noticeText, { color: Colors.successDeep }]}>
              <Text style={styles.noticeStrong}>Régimen Sin Impuestos / Operación Exenta:</Text> los impuestos están
              desactivados (0% IVA). El subtotal de obra corresponde al 100% del total contractual.
            </Text>
          </View>
          <View style={styles.noticeStats}>
            <Text style={styles.noticeStatText}>
              Total: <Text style={styles.noticeStatStrong}>{formatMoney(taxCalculations.grandTotal)}</Text>
            </Text>
          </View>
        </View>
      )}

      {canEdit && (
        <TouchableOpacity
          onPress={onToggleTaxes}
          style={styles.toggleBtn}
          testID="btn-toggle-taxes"
          accessibilityLabel="Alternar activación de impuestos"
        >
          <Ionicons
            name={isExempt ? 'power' : 'checkmark-circle'}
            size={14}
            color={isExempt ? Colors.successDark : Colors.textMuted}
          />
          <Text style={[styles.toggleBtnText, isExempt && styles.toggleBtnTextActive]}>
            {isExempt ? 'Activar Impuestos' : 'Desactivar Impuestos'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  topRowStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  tabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    padding: 4,
  },
  tab: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    borderWidth: 1.5,
    borderColor: 'transparent',
    minHeight: 34,
    justifyContent: 'center',
  },
  tabSelected: {
    backgroundColor: Colors.surface,
    borderColor: Colors.primary,
  },
  tabText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  tabTextSelected: {
    color: Colors.primaryHover,
  },
  configBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    backgroundColor: Colors.surface,
    minHeight: 38,
  },
  configBtnText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.secondary,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  metricCell: {
    paddingVertical: Spacing.sm,
    paddingRight: Spacing.sm,
  },
  metricCellWide: {
    width: '25%',
  },
  metricCellNarrow: {
    width: '50%',
  },
  metricLabel: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textMuted,
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.sm,
    marginTop: 2,
  },
  metricPct: {
    ...Typography.title,
    fontSize: 17,
    color: Colors.secondary,
  },
  metricPctHighlight: {
    color: Colors.primaryHover,
  },
  metricAmount: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  noticeStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    backgroundColor: Colors.primaryLight,
    borderLeftWidth: 3.5,
    borderLeftColor: Colors.primary,
    borderRadius: Radii.sm,
    padding: Spacing.sm,
    marginTop: Spacing.sm,
  },
  noticeStripInfo: {
    backgroundColor: Colors.infoLight,
    borderLeftColor: Colors.info,
  },
  noticeStripSuccess: {
    backgroundColor: Colors.successLight,
    borderLeftColor: Colors.success,
  },
  noticeTextWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    flexShrink: 1,
    flexGrow: 1,
    flexBasis: '60%',
  },
  noticeText: {
    ...Typography.caption,
    fontSize: 11,
    lineHeight: 16,
    color: Colors.textSecondary,
    flexShrink: 1,
  },
  noticeStrong: {
    fontWeight: '800',
    color: Colors.secondary,
  },
  noticeStats: {
    gap: 2,
  },
  noticeStatText: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  noticeStatStrong: {
    fontWeight: '700',
    color: Colors.secondary,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: Spacing.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
    minHeight: 34,
  },
  toggleBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  toggleBtnTextActive: {
    color: Colors.successDark,
  },
});
