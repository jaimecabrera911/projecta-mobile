// Tarjeta de resumen de cobros por obra para la pantalla /payments.
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { formatMoney } from '@/lib/budget-math';
import { formatAgreementDate } from '@/lib/payment-agreements';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import type { PaymentsOverviewItem } from '../types';

export interface PaymentsOverviewCardProps {
  item: PaymentsOverviewItem;
  onPress: () => void;
}

export function PaymentsOverviewCard({ item, onPress }: PaymentsOverviewCardProps) {
  const { project } = item;
  const isOverdue = item.overdueAmount > 0;
  const isCollected =
    item.contractTotal > 0 && item.pendingBalance <= 0.004 && item.overdueAmount <= 0.004;
  const statusBadge = isOverdue
    ? { label: `${item.overdueCount} vencido${item.overdueCount === 1 ? '' : 's'}`, variant: 'danger' as const }
    : isCollected
      ? { label: 'Cobrado', variant: 'success' as const }
      : item.pendingBalance > 0
        ? { label: 'Pendiente', variant: 'warning' as const }
        : { label: 'Sin saldo', variant: 'neutral' as const };

  const progressWidth = Math.max(0, Math.min(100, item.progressPercentage));

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={styles.card}
      testID={`payments-overview-card-${project.id}`}
      accessibilityRole="button"
      accessibilityLabel={`Ver cobros de ${project.name}`}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerTitles}>
          <Text style={styles.projectName} numberOfLines={1}>
            {project.name}
          </Text>
          <Text style={styles.projectSubtitle} numberOfLines={1}>
            {project.clientName || 'Sin cliente'}
            {project.code ? ` · ${project.code}` : ''}
          </Text>
        </View>
        <Badge label={statusBadge.label} variant={statusBadge.variant} size="sm" />
      </View>

      <View style={styles.metricsGrid}>
        <View style={styles.metricCell}>
          <Text style={styles.metricLabel}>CONTRATO</Text>
          <Text style={styles.metricValue}>{formatMoney(item.contractTotal)}</Text>
        </View>
        <View style={styles.metricCell}>
          <Text style={styles.metricLabel}>COBRADO</Text>
          <Text style={[styles.metricValue, { color: Colors.successDark }]}>
            {formatMoney(item.totalPaid)}
          </Text>
        </View>
        <View style={styles.metricCell}>
          <Text style={styles.metricLabel}>PENDIENTE</Text>
          <Text style={styles.metricValue}>{formatMoney(item.pendingBalance)}</Text>
        </View>
        <View style={styles.metricCell}>
          <Text style={styles.metricLabel}>VENCIDO</Text>
          <Text style={[styles.metricValue, isOverdue && { color: Colors.dangerDark }]}>
            {formatMoney(item.overdueAmount)}
          </Text>
        </View>
      </View>

      <View style={styles.progressRow}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressWidth}%` }]} />
        </View>
        <Text style={styles.progressText}>{item.progressPercentage}%</Text>
      </View>

      <View style={styles.footerRow}>
        <View style={styles.footerItem}>
          <Ionicons name="calendar-outline" size={13} color={Colors.textMuted} />
          <Text style={styles.footerText}>
            {item.nextDueDate
              ? `Próximo vencimiento: ${formatAgreementDate(item.nextDueDate)}`
              : 'Sin próximos vencimientos'}
          </Text>
        </View>
        <View style={styles.footerItem}>
          <Ionicons name="receipt-outline" size={13} color={Colors.textMuted} />
          <Text style={styles.footerText}>
            {item.paymentCount} abono{item.paymentCount === 1 ? '' : 's'}
          </Text>
        </View>
      </View>

      {item.creditBalance > 0 ? (
        <View style={styles.creditRow}>
          <Ionicons name="wallet-outline" size={13} color={Colors.info} />
          <Text style={styles.creditText}>
            Saldo a favor: {formatMoney(item.creditBalance)}
          </Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  headerTitles: {
    flex: 1,
  },
  projectName: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  projectSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
  },
  metricCell: {
    width: '50%',
    paddingBottom: Spacing.xs,
  },
  metricLabel: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '700',
  },
  metricValue: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  progressTrack: {
    flex: 1,
    height: 8,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.success,
    borderRadius: Radii.full,
  },
  progressText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
    minWidth: 40,
    textAlign: 'right',
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textMuted,
  },
  creditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: Spacing.xs,
  },
  creditText: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.infoHover,
  },
});
