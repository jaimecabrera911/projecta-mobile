// Campos de cantidad, unidad, valor unitario e impuesto con cálculo rápido del total pagado.
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '@/components/ui/Input';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { formatMoney } from '@/lib/budget-math';
import {
  calcExpenseCostBreakdown,
  parseCurrencyInput,
  parseDecimalInput,
} from '../expense-cost';

export interface ExpenseCostValues {
  quantity: string;
  unit: string;
  unitPrice: string;
  taxEnabled: boolean;
  taxPercentage: string;
}

interface ExpenseCostFieldsProps {
  values: ExpenseCostValues;
  onChange: (patch: Partial<ExpenseCostValues>) => void;
  disabled?: boolean;
  testIDPrefix: string;
}

export function ExpenseCostFields({
  values,
  onChange,
  disabled = false,
  testIDPrefix,
}: ExpenseCostFieldsProps) {
  const breakdown = calcExpenseCostBreakdown({
    quantity: parseDecimalInput(values.quantity),
    unitPrice: parseCurrencyInput(values.unitPrice),
    taxEnabled: values.taxEnabled,
    taxPercentage: parseDecimalInput(values.taxPercentage),
  });
  const quantityLabel = values.quantity.trim() || '0';
  const unitLabel = values.unit.trim();

  return (
    <View style={styles.wrap} testID={testIDPrefix}>
      <View style={styles.row}>
        <View style={styles.colQty}>
          <Input
            label="Cantidad *"
            keyboardType="decimal-pad"
            value={values.quantity}
            onChangeText={(v) => onChange({ quantity: v.replace(/[^\d.,]/g, '') })}
            placeholder="1"
            editable={!disabled}
            testID={`${testIDPrefix}-qty-input`}
          />
        </View>
        <View style={styles.colUnit}>
          <Input
            label="Unidad de medida *"
            value={values.unit}
            onChangeText={(v) => onChange({ unit: v })}
            placeholder="un, m², kg, gl..."
            editable={!disabled}
            testID={`${testIDPrefix}-unit-input`}
          />
        </View>
      </View>

      <Input
        label="Valor unitario antes de impuestos (COP) *"
        keyboardType="numeric"
        value={values.unitPrice}
        onChangeText={(v) => onChange({ unitPrice: v.replace(/[^\d]/g, '') })}
        placeholder="0"
        editable={!disabled}
        testID={`${testIDPrefix}-unit-price-input`}
      />

      <TouchableOpacity
        onPress={() => !disabled && onChange({ taxEnabled: !values.taxEnabled })}
        style={styles.taxRow}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: values.taxEnabled, disabled }}
        accessibilityLabel="La factura incluye impuesto IVA"
        testID={`${testIDPrefix}-tax-toggle`}
      >
        <Ionicons
          name={values.taxEnabled ? 'checkbox' : 'square-outline'}
          size={24}
          color={values.taxEnabled ? Colors.primary : Colors.textMuted}
        />
        <View style={styles.taxTextGroup}>
          <Text style={styles.taxLabel}>La factura incluye impuesto (IVA)</Text>
          <Text style={styles.taxHint}>
            Se suma al subtotal para calcular el total pagado.
          </Text>
        </View>
      </TouchableOpacity>

      {values.taxEnabled ? (
        <Input
          label="% Impuesto"
          keyboardType="decimal-pad"
          value={values.taxPercentage}
          onChangeText={(v) => onChange({ taxPercentage: v.replace(/[^\d.,]/g, '') })}
          placeholder="19"
          editable={!disabled}
          testID={`${testIDPrefix}-tax-pct-input`}
        />
      ) : null}

      <View style={styles.summary} testID={`${testIDPrefix}-total-summary`}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>
            Subtotal ({quantityLabel} {unitLabel || 'un'} ×{' '}
            {formatMoney(breakdown.unitPrice)})
          </Text>
          <Text style={styles.summaryValue}>
            {formatMoney(breakdown.subtotal)}
          </Text>
        </View>
        {values.taxEnabled ? (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              Impuesto ({breakdown.taxPercentage}%)
            </Text>
            <Text style={styles.summaryValue}>
              {formatMoney(breakdown.taxAmount)}
            </Text>
          </View>
        ) : null}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total a pagar</Text>
          <Text style={styles.totalValue} testID={`${testIDPrefix}-total-value`}>
            {formatMoney(breakdown.total)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  colQty: {
    flex: 0.8,
  },
  colUnit: {
    flex: 1.2,
  },
  taxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 48,
    paddingVertical: Spacing.xs,
  },
  taxTextGroup: {
    flex: 1,
  },
  taxLabel: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  taxHint: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  summary: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  summaryLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    flex: 1,
  },
  summaryValue: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
    fontVariant: ['tabular-nums'],
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
    marginTop: Spacing.xs,
  },
  totalLabel: {
    ...Typography.bodyBold,
    fontSize: 14,
    color: Colors.text,
  },
  totalValue: {
    ...Typography.title,
    fontSize: 17,
    fontWeight: '800',
    color: Colors.secondary,
    fontVariant: ['tabular-nums'],
  },
});
