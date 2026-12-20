// src/features/budgets/components/PaymentAgreementsModal.tsx
// Modal para definir hitos, porcentajes y vencimientos de los acuerdos de pago.
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { formatMoney } from '@/lib/budget-math';
import {
  countCalendarDays,
  describeAgreementSchedule,
  formatAgreementDate,
  parseIsoDate,
  paymentAgreementAmount,
  sumPaymentPercentages,
} from '@/lib/payment-agreements';
import type {
  BudgetPaymentAgreement,
  PaymentAgreementDueMode,
} from '@/stores/budget-store';

export interface PaymentAgreementsModalProps {
  visible: boolean;
  agreements: BudgetPaymentAgreement[];
  grandTotal: number;
  baseDate: string;
  isSigned: boolean;
  onClose: () => void;
  onSave: (agreements: BudgetPaymentAgreement[]) => void;
  testID?: string;
}

interface DraftRow {
  id: string;
  description: string;
  percentageText: string;
  dueMode: PaymentAgreementDueMode;
  dueDateText: string;
  calendarDaysText: string;
}

const DUE_MODE_OPTIONS: { value: PaymentAgreementDueMode; label: string }[] = [
  { value: 'none', label: 'Sin fecha' },
  { value: 'signing', label: 'Al firmar' },
  { value: 'calendar_days', label: 'Días calendario' },
  { value: 'date', label: 'Fecha fija' },
];

const toDraftRows = (agreements: BudgetPaymentAgreement[]): DraftRow[] =>
  agreements.map((a) => ({
    id: a.id,
    description: a.description,
    percentageText: String(a.percentage),
    dueMode: a.due_mode ?? 'none',
    dueDateText: a.due_date ?? '',
    calendarDaysText: a.calendar_days != null ? String(a.calendar_days) : '',
  }));

const parsePercentage = (text: string): number =>
  parseFloat(text.replace(',', '.')) || 0;

const parseDays = (text: string): number | null => {
  const clean = text.trim();
  if (!/^\d+$/.test(clean)) return null;
  const value = Number(clean);
  return Number.isSafeInteger(value) ? value : null;
};

export function PaymentAgreementsModal({
  visible,
  agreements,
  grandTotal,
  baseDate,
  isSigned,
  onClose,
  onSave,
  testID = 'payment-agreements-modal',
}: PaymentAgreementsModalProps) {
  const [rows, setRows] = useState<DraftRow[]>(() => toDraftRows(agreements));
  const [errorMsg, setErrorMsg] = useState('');
  const wasVisible = useRef(false);

  useEffect(() => {
    if (visible && !wasVisible.current) {
      setRows(toDraftRows(agreements));
      setErrorMsg('');
    }
    wasVisible.current = visible;
  }, [visible, agreements]);

  if (!visible) return null;

  const parsedRows = rows.map((row) => ({
    id: row.id,
    description: row.description.trim(),
    percentage: parsePercentage(row.percentageText),
  }));
  const totalPercentage = sumPaymentPercentages(parsedRows);
  const isTotalValid = Math.abs(totalPercentage - 100) < 0.01;

  const updateRow = (id: string, updates: Partial<DraftRow>) => {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...updates } : row)));
    if (errorMsg) setErrorMsg('');
  };

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: `pa_${Date.now()}_${prev.length + 1}`,
        description: '',
        percentageText: '',
        dueMode: 'none',
        dueDateText: '',
        calendarDaysText: '',
      },
    ]);
    if (errorMsg) setErrorMsg('');
  };

  const removeRow = (id: string) => {
    setRows((prev) => prev.filter((row) => row.id !== id));
    if (errorMsg) setErrorMsg('');
  };

  const handleSave = () => {
    if (parsedRows.length === 0) {
      setErrorMsg('Agrega al menos un acuerdo de pago.');
      return;
    }
    if (parsedRows.some((row) => !row.description)) {
      setErrorMsg('Cada acuerdo debe tener una descripción.');
      return;
    }
    if (parsedRows.some((row) => row.percentage <= 0 || row.percentage > 100)) {
      setErrorMsg('Cada porcentaje debe ser mayor a 0 y hasta 100.');
      return;
    }
    if (!isTotalValid) {
      setErrorMsg(`Los porcentajes deben sumar 100% (actual: ${totalPercentage}%).`);
      return;
    }

    const invalidDate = rows.some(
      (row) => row.dueMode === 'date' && parseIsoDate(row.dueDateText) === null,
    );
    if (invalidDate) {
      setErrorMsg('Ingresa fechas válidas con formato AAAA-MM-DD.');
      return;
    }
    const invalidDays = rows.some(
      (row) => row.dueMode === 'calendar_days' && parseDays(row.calendarDaysText) === null,
    );
    if (invalidDays) {
      setErrorMsg('Ingresa una cantidad entera de días calendario (0 o más).');
      return;
    }

    onSave(
      rows.map((row, index) => {
        const base: BudgetPaymentAgreement = {
          id: row.id,
          description: parsedRows[index].description,
          percentage: Math.round((parsedRows[index].percentage + Number.EPSILON) * 100) / 100,
          due_mode: row.dueMode,
        };
        if (row.dueMode === 'date') {
          return { ...base, due_date: row.dueDateText.trim() };
        }
        if (row.dueMode === 'calendar_days') {
          return { ...base, calendar_days: parseDays(row.calendarDaysText) ?? 0 };
        }
        return base;
      }),
    );
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={styles.modalCard} testID={`${testID}-card`}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1, marginRight: Spacing.sm }}>
              <View style={styles.modalTitleRow}>
                <Ionicons name="wallet-outline" size={20} color={Colors.primary} />
                <Text style={styles.modalTitle}>Acuerdos de Pago</Text>
              </View>
              <Text style={styles.modalSubtitle}>
                Define los hitos, su porcentaje y cuándo se cobran.
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityLabel="Cerrar modal"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              testID={`${testID}-close-btn`}
            >
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.baseBox}>
              <Ionicons name="calendar-outline" size={15} color={Colors.info} />
              <Text style={styles.baseText}>
                Fecha base: {formatAgreementDate(baseDate)} ·{' '}
                {isSigned ? 'fecha de firma de la propuesta' : 'hoy (se recalcula al firmar)'}
              </Text>
            </View>

            <View style={[styles.totalBox, !isTotalValid && styles.totalBoxInvalid]}>
              <Text style={styles.totalLabel}>Total asignado</Text>
              <Text style={[styles.totalValue, !isTotalValid && styles.totalValueInvalid]}>
                {totalPercentage}%
              </Text>
            </View>

            {rows.map((row, index) => {
              const pct = parsePercentage(row.percentageText);
              const days = parseDays(row.calendarDaysText);
              const preview: BudgetPaymentAgreement = {
                id: row.id,
                description: row.description,
                percentage: pct,
                due_mode: row.dueMode,
                due_date: row.dueDateText.trim() || undefined,
                calendar_days: days ?? undefined,
              };
              const schedule = describeAgreementSchedule(preview, baseDate);
              const isoDateCount =
                row.dueMode === 'date' && parseIsoDate(row.dueDateText)
                  ? countCalendarDays(baseDate, row.dueDateText.trim())
                  : null;

              return (
                <View key={row.id} style={styles.rowCard} testID={`${testID}-row-${index}`}>
                  <View style={styles.rowHeader}>
                    <Text style={styles.rowLabel}>Hito {index + 1}</Text>
                    <TouchableOpacity
                      onPress={() => removeRow(row.id)}
                      style={styles.removeBtn}
                      accessibilityLabel={`Eliminar hito ${index + 1}`}
                      testID={`${testID}-remove-${index}`}
                    >
                      <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                    </TouchableOpacity>
                  </View>

                  <Input
                    value={row.description}
                    onChangeText={(text) => updateRow(row.id, { description: text })}
                    placeholder="Ej: Anticipo al firmar"
                    testID={`${testID}-description-${index}`}
                  />

                  <View style={styles.percentageRow}>
                    <View style={styles.percentageInput}>
                      <Input
                        keyboardType="numeric"
                        value={row.percentageText}
                        onChangeText={(text) => updateRow(row.id, { percentageText: text })}
                        placeholder="40"
                        testID={`${testID}-percentage-${index}`}
                      />
                    </View>
                    <Text style={styles.percentageSuffix}>%</Text>
                    <Text style={styles.rowAmount}>
                      {formatMoney(paymentAgreementAmount(pct, grandTotal))}
                    </Text>
                  </View>

                  <Text style={styles.fieldLabel}>Vencimiento</Text>
                  <View style={styles.modeChipsRow}>
                    {DUE_MODE_OPTIONS.map((option) => {
                      const active = row.dueMode === option.value;
                      return (
                        <TouchableOpacity
                          key={option.value}
                          onPress={() => updateRow(row.id, { dueMode: option.value })}
                          style={[styles.modeChip, active && styles.modeChipActive]}
                          testID={`${testID}-mode-${index}-${option.value}`}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                        >
                          <Text
                            style={[styles.modeChipText, active && styles.modeChipTextActive]}
                          >
                            {option.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {row.dueMode === 'date' && (
                    <Input
                      label="Fecha (AAAA-MM-DD)"
                      value={row.dueDateText}
                      onChangeText={(text) => updateRow(row.id, { dueDateText: text })}
                      placeholder="2026-12-31"
                      testID={`${testID}-due-date-${index}`}
                    />
                  )}

                  {row.dueMode === 'calendar_days' && (
                    <Input
                      label="Días calendario desde la firma"
                      keyboardType="numeric"
                      value={row.calendarDaysText}
                      onChangeText={(text) =>
                        updateRow(row.id, { calendarDaysText: text })
                      }
                      placeholder="Ej: 30"
                      testID={`${testID}-calendar-days-${index}`}
                    />
                  )}

                  {schedule ? (
                    <Text style={styles.schedulePreview}>{schedule}</Text>
                  ) : null}
                  {isoDateCount !== null ? (
                    <Text style={styles.scheduleHint}>
                      {isoDateCount >= 0
                        ? `${isoDateCount} ${
                            isoDateCount === 1 ? 'día calendario' : 'días calendario'
                          } desde la firma`
                        : 'La fecha es anterior a la fecha base'}
                    </Text>
                  ) : null}
                </View>
              );
            })}

            <TouchableOpacity
              onPress={addRow}
              style={styles.addBtn}
              testID={`${testID}-add-btn`}
              accessibilityLabel="Agregar acuerdo de pago"
            >
              <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
              <Text style={styles.addBtnText}>Agregar hito</Text>
            </TouchableOpacity>

            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

            <View style={styles.actionsRow}>
              <Button
                label="Cancelar"
                variant="outline"
                size="md"
                onPress={onClose}
                style={{ flex: 1 }}
              />
              <Button
                label="Guardar Acuerdos"
                variant="primary"
                size="md"
                icon={<Ionicons name="checkmark-done" size={17} color={Colors.textInverse} />}
                onPress={handleSave}
                style={{ flex: 1.5 }}
                testID={`${testID}-save-btn`}
              />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    maxHeight: '90%',
    ...Shadows.modal,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modalTitle: {
    ...Typography.title,
    color: Colors.secondary,
  },
  modalSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    padding: Spacing.xs,
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  baseBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.infoLight,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
    marginBottom: Spacing.sm,
  },
  baseText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.infoHover,
    flexShrink: 1,
  },
  totalBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.successLight,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  totalBoxInvalid: {
    backgroundColor: Colors.dangerLight,
    borderColor: '#FCA5A5',
  },
  totalLabel: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  totalValue: {
    ...Typography.title,
    color: Colors.successDark,
  },
  totalValueInvalid: {
    color: Colors.dangerDark,
  },
  rowCard: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.surfaceSubtle,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  rowLabel: {
    ...Typography.caption,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  removeBtn: {
    minHeight: 48,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  percentageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  percentageInput: {
    flex: 1,
  },
  percentageSuffix: {
    ...Typography.bodyBold,
    color: Colors.textSecondary,
    marginRight: Spacing.sm,
    marginTop: -Spacing.md,
  },
  rowAmount: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: -Spacing.md,
  },
  fieldLabel: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  modeChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: Spacing.sm,
  },
  modeChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: Radii.sm,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  modeChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  modeChipText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  modeChipTextActive: {
    color: Colors.primaryHover,
  },
  schedulePreview: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.infoHover,
    marginTop: -Spacing.xs,
    marginBottom: Spacing.xs,
  },
  scheduleHint: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: -Spacing.xs,
    marginBottom: Spacing.xs,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 48,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.borderMedium,
    borderRadius: Radii.md,
    marginBottom: Spacing.sm,
  },
  addBtnText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.primaryHover,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.danger,
    marginBottom: Spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
});
