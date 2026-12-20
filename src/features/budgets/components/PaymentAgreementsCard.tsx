// src/features/budgets/components/PaymentAgreementsCard.tsx
// Tarjeta de acuerdos de pago del presupuesto: hitos, porcentaje y valor calculado.
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { formatMoney } from '@/lib/budget-math';
import { describeAgreementSchedule, paymentAgreementAmount } from '@/lib/payment-agreements';
import type { BudgetPaymentAgreement } from '@/stores/budget-store';

export interface PaymentAgreementsCardProps {
  agreements: BudgetPaymentAgreement[];
  grandTotal: number;
  baseDate: string;
  canEdit: boolean;
  onEdit: () => void;
}

export function PaymentAgreementsCard({
  agreements,
  grandTotal,
  baseDate,
  canEdit,
  onEdit,
}: PaymentAgreementsCardProps) {
  return (
    <View style={styles.card} testID="payment-agreements-card">
      <View style={styles.headerRow}>
        <View style={styles.headerTitles}>
          <View style={styles.headerTitleRow}>
            <Ionicons name="wallet-outline" size={16} color={Colors.primary} />
            <Text style={styles.title}>Acuerdos de pago</Text>
          </View>
          <Text style={styles.subtitle}>Hitos y porcentajes del contrato</Text>
        </View>
        {canEdit && (
          <TouchableOpacity
            onPress={onEdit}
            style={styles.editBtn}
            testID="payment-agreements-edit-btn"
            accessibilityLabel="Editar acuerdos de pago"
          >
            <Ionicons name="create-outline" size={15} color={Colors.primary} />
            <Text style={styles.editBtnText}>Editar</Text>
          </TouchableOpacity>
        )}
      </View>

      {agreements.map((agreement, index) => {
        const schedule = describeAgreementSchedule(agreement, baseDate);
        return (
          <View
            key={agreement.id}
            style={styles.row}
            testID={`payment-agreement-row-${agreement.id}`}
          >
            <View style={styles.indexBadge}>
              <Text style={styles.indexText}>{index + 1}</Text>
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowDescription}>{agreement.description}</Text>
              <Text style={styles.rowMeta}>
                {agreement.percentage}% · {formatMoney(paymentAgreementAmount(agreement.percentage, grandTotal))}
              </Text>
              {schedule ? (
                <View style={styles.scheduleRow}>
                  <Ionicons name="calendar-outline" size={12} color={Colors.textMuted} />
                  <Text style={styles.scheduleText}>{schedule}</Text>
                </View>
              ) : null}
            </View>
          </View>
        );
      })}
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
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  subtitle: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
    minHeight: 48,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  editBtnText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  indexBadge: {
    width: 24,
    height: 24,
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
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowDescription: {
    ...Typography.body,
    fontSize: 13,
    color: Colors.text,
  },
  rowMeta: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  scheduleText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textMuted,
  },
});
