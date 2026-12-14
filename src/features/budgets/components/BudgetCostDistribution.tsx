// src/components/budgets/BudgetCostDistribution.tsx
// Distribución del costo directo por sección, con barras proporcionales al total.
// Solo se renderiza para roles con acceso a márgenes (RN-001).

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';
import { formatMoney } from '@/lib/budget-math';
import type { BudgetChapter } from '@/stores/budget-store';

export interface BudgetCostDistributionProps {
  chapters: BudgetChapter[];
  totalDirectCost: number;
  canViewFinancials: boolean;
}

const BAR_COLORS = [Colors.primary, Colors.info, Colors.success, Colors.warning, Colors.accentPurple, Colors.infoSky];

export function BudgetCostDistribution({
  chapters,
  totalDirectCost,
  canViewFinancials,
}: BudgetCostDistributionProps) {
  if (!canViewFinancials) return null;

  const rows = chapters.map((chapter) => {
    const direct = chapter.items.reduce(
      (acc, item) => acc + item.quantity * item.unit_cost_internal,
      0
    );
    return { id: chapter.id, name: chapter.name, direct };
  });

  const max = rows.reduce((acc, r) => Math.max(acc, r.direct), 0);

  return (
    <View style={styles.panel} testID="budget-cost-distribution">
      <View style={styles.headerRow}>
        <Text style={styles.header}>Distribución por sección</Text>
        <Text style={styles.headerMeta}>Costo directo</Text>
      </View>

      {max <= 0 ? (
        <Text style={styles.emptyText}>Sin costos registrados todavía.</Text>
      ) : (
        <View style={styles.list}>
          {rows.map((row, idx) => {
            const pct = totalDirectCost > 0 ? (row.direct / totalDirectCost) * 100 : 0;
            const width = `${Math.max((row.direct / max) * 100, row.direct > 0 ? 6 : 0)}%` as const;
            return (
              <View key={row.id} style={styles.row} testID={`distribution-row-${row.id}`}>
                <View style={styles.rowTop}>
                  <Text style={styles.rowName} numberOfLines={1}>
                    {row.name}
                  </Text>
                  <Text style={styles.rowValue}>
                    {formatMoney(row.direct)} · {pct.toFixed(1)}%
                  </Text>
                </View>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.fill,
                      { width, backgroundColor: BAR_COLORS[idx % BAR_COLORS.length] },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  header: {
    ...Typography.title,
    fontSize: 14,
    color: Colors.secondary,
  },
  headerMeta: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  list: {
    gap: Spacing.sm,
  },
  row: {
    gap: 4,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  rowName: {
    ...Typography.caption,
    fontSize: 12,
    color: Colors.text,
    flexShrink: 1,
  },
  rowValue: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textSecondary,
  },
  track: {
    height: 8,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  emptyText: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
});
