// src/components/budgets/BudgetFinancialSummary.tsx
// Panel financiero oscuro (slate 900) con el cierre del presupuesto y el margen proyectado.
// Cumple RN-001: si el rol no tiene permiso de márgenes, no se renderizan cifras financieras.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';
import { formatMoney, type TaxTotals } from '@/lib/budget-math';

export interface BudgetFinancialSummaryProps {
  taxCalculations: TaxTotals;
  taxScheme: 'aiu' | 'iva' | 'exempt';
  vatPercentage: number;
  itemCount: number;
  chapterCount: number;
  canViewFinancials: boolean;
}

export function BudgetFinancialSummary({
  taxCalculations,
  taxScheme,
  vatPercentage,
  itemCount,
  chapterCount,
  canViewFinancials,
}: BudgetFinancialSummaryProps) {
  if (!canViewFinancials) {
    return (
      <View style={styles.panel} testID="budget-financial-summary-masked">
        <View style={styles.panelHeaderRow}>
          <Ionicons name="eye-off-outline" size={16} color="#94A3B8" />
          <Text style={styles.panelHeader}>Resumen financiero</Text>
        </View>
        <Text style={styles.maskedText}>
          Modo Residente: precios, márgenes y totales enmascarados según RBAC.
        </Text>
      </View>
    );
  }

  const rows = [
    {
      key: 'direct',
      label: 'Costo directo acumulado',
      value: formatMoney(taxCalculations.directCost),
    },
    ...(taxScheme === 'aiu'
      ? [
          {
            key: 'aiu',
            label: 'A + I + U (Administración, Imprevistos, Utilidad)',
            value: formatMoney(
              taxCalculations.adminAmount +
                taxCalculations.contingencyAmount +
                taxCalculations.utilityAmount
            ),
          },
        ]
      : []),
    ...(taxScheme === 'exempt'
      ? [{ key: 'vat', label: 'Impuestos (IVA)', value: 'Desactivados / Exento ($0)' }]
      : [
          {
            key: 'vat',
            label:
              taxScheme === 'aiu'
                ? `IVA (${vatPercentage}% s/ Utilidad)`
                : `IVA (${vatPercentage}% s/ Subtotal venta)`,
            value: formatMoney(taxCalculations.taxAmount),
          },
        ]),
  ];

  return (
    <View style={styles.panel} testID="budget-financial-summary">
      <View style={styles.panelHeaderRow}>
        <Ionicons name="receipt-outline" size={16} color={Colors.primary} />
        <Text style={styles.panelHeader}>Resumen financiero</Text>
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaText}>
          {chapterCount} {chapterCount === 1 ? 'sección' : 'secciones'} · {itemCount}{' '}
          {itemCount === 1 ? 'ítem' : 'ítems'}
        </Text>
      </View>

      <View style={styles.rowsBlock}>
        {rows.map((row) => (
          <View key={row.key} style={styles.row}>
            <Text style={styles.rowLabel}>{row.label}</Text>
            <Text style={styles.rowValue}>{row.value}</Text>
          </View>
        ))}
      </View>

      <View style={styles.grandBlock}>
        <Text style={styles.grandLabel}>Total presupuestado</Text>
        <Text style={styles.grandValue} testID="budget-grand-total">
          {formatMoney(taxCalculations.grandTotal)}
        </Text>
      </View>

      <View style={styles.profitBlock} testID="budget-profit-block">
        <View style={styles.profitRow}>
          <Ionicons name="trending-up" size={14} color="#34D399" />
          <Text style={styles.profitLabel}>Margen bruto proyectado</Text>
        </View>
        <Text style={styles.profitValue}>
          {taxCalculations.marginPercentage}% · {formatMoney(taxCalculations.profit)}
        </Text>
        {taxCalculations.commissionPercentage > 0 && (
          <Text style={styles.netProfitText}>
            Utilidad neta tras comisión ({taxCalculations.commissionPercentage}%):{' '}
            {taxCalculations.netMarginPercentage}% · {formatMoney(taxCalculations.netProfit)}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: Colors.secondary,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  panelHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  panelHeader: {
    ...Typography.title,
    fontSize: 14,
    color: Colors.textInverse,
  },
  metaRow: {
    marginBottom: Spacing.xs,
  },
  metaText: {
    ...Typography.caption,
    fontSize: 11,
    color: '#94A3B8',
  },
  rowsBlock: {
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  rowLabel: {
    ...Typography.caption,
    fontSize: 11,
    color: '#94A3B8',
    flexShrink: 1,
  },
  rowValue: {
    ...Typography.bodyBold,
    fontSize: 12,
    color: Colors.textInverse,
  },
  grandBlock: {
    borderTopWidth: 1,
    borderTopColor: '#334155',
    marginTop: Spacing.xs,
    paddingTop: Spacing.sm,
  },
  grandLabel: {
    ...Typography.caption,
    fontSize: 11,
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  grandValue: {
    ...Typography.display,
    fontSize: 22,
    color: Colors.primary,
    marginTop: 2,
  },
  profitBlock: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderRadius: Radii.sm,
    padding: Spacing.sm,
    marginTop: Spacing.xs,
  },
  profitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  profitLabel: {
    ...Typography.caption,
    fontSize: 11,
    color: '#34D399',
  },
  profitValue: {
    ...Typography.title,
    fontSize: 14,
    color: '#34D399',
    marginTop: 2,
  },
  netProfitText: {
    ...Typography.caption,
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 4,
  },
  maskedText: {
    ...Typography.caption,
    color: '#94A3B8',
    textAlign: 'center',
    paddingVertical: Spacing.sm,
  },
});
