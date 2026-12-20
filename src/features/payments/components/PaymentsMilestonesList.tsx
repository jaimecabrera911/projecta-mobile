// Lista de hitos de pago (acuerdos del presupuesto) con su estado y saldo.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { formatMoney } from '@/lib/budget-math';
import { formatAgreementDate } from '@/lib/payment-agreements';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { MILESTONE_STATUS_META } from '../constants';
import type { PaymentMilestone } from '../types';

function dueLabel(milestone: PaymentMilestone): string {
  if (!milestone.dueDate) return 'Sin fecha definida';
  if (milestone.dueMode === 'signing') {
    return `Al firmar · ${formatAgreementDate(milestone.dueDate)}`;
  }
  return `Vence ${formatAgreementDate(milestone.dueDate)}`;
}

export function PaymentsMilestonesList({ milestones }: { milestones: PaymentMilestone[] }) {
  if (milestones.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>Esta obra no tiene hitos de pago definidos.</Text>
      </View>
    );
  }
  return (
    <View testID="payments-milestones-list">
      {milestones.map((milestone) => {
        const status = MILESTONE_STATUS_META[milestone.status];
        const progress =
          milestone.expectedAmount > 0
            ? Math.min(100, Math.round((milestone.paidAmount / milestone.expectedAmount) * 100))
            : 0;
        return (
          <View
            key={milestone.id}
            style={styles.card}
            testID={`payment-milestone-${milestone.id}`}
          >
            <View style={styles.headerRow}>
              <View style={styles.indexBadge}>
                <Text style={styles.indexText}>{milestone.order + 1}</Text>
              </View>
              <View style={styles.headerTitles}>
                <Text style={styles.description}>{milestone.description}</Text>
                <View style={styles.dueRow}>
                  <Ionicons name="calendar-outline" size={12} color={Colors.textMuted} />
                  <Text style={styles.dueText}>{dueLabel(milestone)}</Text>
                </View>
              </View>
              <Badge label={status.label} variant={status.variant} size="sm" />
            </View>

            <View style={styles.amountsRow}>
              <View style={styles.amountCell}>
                <Text style={styles.amountLabel}>ESPERADO ({milestone.percentage}%)</Text>
                <Text style={styles.amountVal}>{formatMoney(milestone.expectedAmount)}</Text>
              </View>
              <View style={styles.amountCell}>
                <Text style={styles.amountLabel}>COBRADO</Text>
                <Text style={[styles.amountVal, { color: Colors.successDark }]}>
                  {formatMoney(milestone.paidAmount)}
                </Text>
              </View>
              <View style={styles.amountCell}>
                <Text style={styles.amountLabel}>SALDO</Text>
                <Text
                  style={[
                    styles.amountVal,
                    milestone.balance > 0 && { color: Colors.secondary },
                  ]}
                >
                  {formatMoney(milestone.balance)}
                </Text>
              </View>
            </View>

            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyBox: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    padding: Spacing.md,
  },
  emptyText: {
    ...Typography.body,
    fontSize: 13,
    color: Colors.textMuted,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  indexBadge: {
    width: 26,
    height: 26,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexText: {
    ...Typography.caption,
    fontWeight: '800',
    color: Colors.primaryHover,
  },
  headerTitles: {
    flex: 1,
    gap: 2,
  },
  description: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  dueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dueText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textMuted,
  },
  amountsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    gap: Spacing.xs,
  },
  amountCell: {
    flex: 1,
    minWidth: 96,
  },
  amountLabel: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  amountVal: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  progressTrack: {
    height: 6,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    overflow: 'hidden',
    marginTop: Spacing.sm,
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.full,
    backgroundColor: Colors.success,
  },
});
