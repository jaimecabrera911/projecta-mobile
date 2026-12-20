// Lista de abonos registrados (activos y anulados) con acciones de editar/anular.
import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { formatMoney } from '@/lib/budget-math';
import { formatAgreementDate } from '@/lib/payment-agreements';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import type { PaymentRecord } from '../types';

export interface PaymentsRecordsListProps {
  payments: PaymentRecord[];
  canManage: boolean;
  onEdit: (payment: PaymentRecord) => void;
  onVoid: (payment: PaymentRecord) => void;
}

export function PaymentsRecordsList({
  payments,
  canManage,
  onEdit,
  onVoid,
}: PaymentsRecordsListProps) {
  const sorted = useMemo(
    () =>
      [...payments].sort(
        (a, b) =>
          b.date.localeCompare(a.date) || (b.createdAt ?? '').localeCompare(a.createdAt ?? ''),
      ),
    [payments],
  );

  if (sorted.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Ionicons name="receipt-outline" size={28} color={Colors.textMuted} />
        <Text style={styles.emptyText}>Aún no hay abonos registrados para esta obra.</Text>
      </View>
    );
  }

  return (
    <View testID="payments-records-list">
      {sorted.map((payment) => {
        const isVoided = Boolean(payment.voidedAt);
        return (
          <View
            key={payment.id}
            style={[styles.card, isVoided && styles.cardVoided]}
            testID={`payment-record-${payment.id}`}
          >
            <View style={styles.row}>
              <View style={styles.iconWrap}>
                <Ionicons
                  name={isVoided ? 'ban-outline' : 'cash-outline'}
                  size={18}
                  color={isVoided ? Colors.textMuted : Colors.successDark}
                />
              </View>
              <View style={styles.rowBody}>
                <View style={styles.rowTitle}>
                  <Text style={styles.method}>{payment.method}</Text>
                  {isVoided ? <Badge label="Anulado" variant="danger" size="sm" /> : null}
                </View>
                <Text style={styles.meta}>
                  {formatAgreementDate(payment.date)}
                  {payment.bankName ? ` · ${payment.bankName}` : ''}
                  {payment.reference ? ` · ${payment.reference}` : ''}
                </Text>
                {isVoided && payment.voidReason ? (
                  <Text style={styles.voidReason}>Motivo: {payment.voidReason}</Text>
                ) : null}
              </View>
              <Text style={[styles.amount, isVoided && styles.amountVoided]}>
                {formatMoney(payment.amount)}
              </Text>
            </View>

            {canManage && !isVoided ? (
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  onPress={() => onEdit(payment)}
                  style={styles.actionBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Editar abono"
                  testID={`payment-record-edit-${payment.id}`}
                >
                  <Ionicons name="create-outline" size={16} color={Colors.secondary} />
                  <Text style={styles.actionText}>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onVoid(payment)}
                  style={styles.actionBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Anular abono"
                  testID={`payment-record-void-${payment.id}`}
                >
                  <Ionicons name="ban-outline" size={16} color={Colors.danger} />
                  <Text style={[styles.actionText, { color: Colors.dangerDark }]}>Anular</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    padding: Spacing.lg,
  },
  emptyText: {
    ...Typography.body,
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  cardVoided: {
    backgroundColor: Colors.surfaceSubtle,
    opacity: 0.85,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: Radii.full,
    backgroundColor: Colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  method: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  meta: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textMuted,
  },
  voidReason: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.dangerDark,
  },
  amount: {
    ...Typography.bodyBold,
    fontSize: 14,
    color: Colors.successDark,
  },
  amountVoided: {
    color: Colors.textMuted,
    textDecorationLine: 'line-through',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.xs,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 48,
    paddingHorizontal: Spacing.sm,
  },
  actionText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.secondary,
  },
});
