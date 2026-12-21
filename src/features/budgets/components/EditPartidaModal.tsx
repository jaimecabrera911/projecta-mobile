// src/components/budgets/EditPartidaModal.tsx
// Modal para editar los detalles de una partida específica, especialmente su margen de utilidad (%).

import React, { useState } from 'react';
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
import {
  aiuMarkupPercentage,
  calcLine,
  effectiveMarkupPercentage,
  formatMoney,
  round2,
  type BudgetPricingConfig,
} from '@/lib/budget-math';
import type { BudgetItem } from '@/stores/budget-store';

export interface EditPartidaModalProps {
  visible: boolean;
  item: BudgetItem | null;
  chapterName: string;
  pricing?: BudgetPricingConfig;
  onClose: () => void;
  onSave: (updates: Partial<BudgetItem>) => void;
  canEditCost?: boolean;
  testID?: string;
}

const QUICK_MARGIN_PRESETS = [15, 20, 25, 30, 35, 40, 50];

interface EditPartidaContentProps {
  item: BudgetItem;
  chapterName: string;
  pricing?: BudgetPricingConfig;
  onClose: () => void;
  onSave: (updates: Partial<BudgetItem>) => void;
  canEditCost: boolean;
  testID: string;
}

function EditPartidaContent({
  item,
  chapterName,
  pricing,
  onClose,
  onSave,
  canEditCost,
  testID,
}: EditPartidaContentProps) {
  const isAiu = pricing?.taxScheme === 'aiu';
  const aiuMarkup = aiuMarkupPercentage(pricing);
  const [description, setDescription] = useState(item.description || '');
  const [code, setCode] = useState(item.code || '');
  const [quantity, setQuantity] = useState(String(item.quantity || 1));
  const [unit, setUnit] = useState(item.unit || 'un');
  const [unitCostInternal, setUnitCostInternal] = useState(String(item.unit_cost_internal || 0));
  const [marginPercentage, setMarginPercentage] = useState(String(item.margin_percentage ?? 25));
  const [errorMsg, setErrorMsg] = useState('');

  const qty = parseFloat(quantity) || 0;
  const cost = parseFloat(unitCostInternal) || 0;
  const margin = parseFloat(marginPercentage) || 0;
  const effectiveMargin = effectiveMarkupPercentage(pricing, margin);

  const lineTotals = calcLine({
    quantity: qty,
    unit_cost_internal: cost,
    margin_percentage: effectiveMargin,
  });
  const costTotal = lineTotals.directSubtotal;
  const unitSalePrice = lineTotals.unitSalePrice;
  const saleTotal = lineTotals.saleSubtotal;
  const profitTotal = round2(saleTotal - costTotal);

  const handleSelectPreset = (pct: number) => {
    setMarginPercentage(String(pct));
    setErrorMsg('');
  };

  const handleSave = () => {
    if (!description.trim()) {
      setErrorMsg('La descripción del ítem es obligatoria');
      return;
    }
    if (isNaN(qty) || qty <= 0) {
      setErrorMsg('Ingresa una cantidad válida mayor a cero');
      return;
    }
    if (isNaN(cost) || cost < 0) {
      setErrorMsg('El costo interno no puede ser negativo');
      return;
    }
    if (!isAiu && (isNaN(margin) || margin < 0)) {
      setErrorMsg('El margen de utilidad no puede ser negativo');
      return;
    }

    setErrorMsg('');
    onSave({
      code: code.trim() || undefined,
      description: description.trim(),
      quantity: qty,
      unit: unit.trim() || 'un',
      unit_cost_internal: cost,
      margin_percentage: margin,
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.overlay}
    >
      <View style={styles.modalCard} testID={`${testID}-card`}>
        {/* Header */}
        <View style={styles.modalHeader}>
          <View style={{ flex: 1, marginRight: Spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="create-outline" size={20} color={Colors.primary} />
              <Text style={styles.modalTitle}>
                {isAiu ? 'Ajustar Ítem' : 'Ajustar Ítem y Margen'}
              </Text>
            </View>
            <Text style={styles.modalSubtitle} numberOfLines={1}>
              {chapterName}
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

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: Spacing.md }}>
          {errorMsg ? (
            <View style={styles.errorAlert}>
              <Ionicons name="alert-circle" size={16} color={Colors.danger} />
              <Text style={styles.errorAlertText}>{errorMsg}</Text>
            </View>
          ) : null}

          {/* Descripción */}
          <Input
            label="Descripción del Ítem"
            value={description}
            onChangeText={(val) => {
              setDescription(val);
              setErrorMsg('');
            }}
            placeholder="Ej: Muro en bloque de concreto 10cm"
            testID="edit-partida-desc-input"
          />

          {/* Código */}
          <Input
            label="Código / Ref."
            value={code}
            onChangeText={setCode}
            placeholder="Ej: M-11 (opcional)"
            testID="edit-partida-code-input"
          />

          {/* Cantidad y Unidad */}
          <View style={styles.twoCols}>
            <View style={{ flex: 1 }}>
              <Input
                label="Cantidad"
                value={quantity}
                keyboardType="numeric"
                onChangeText={(val) => {
                  setQuantity(val);
                  setErrorMsg('');
                }}
                placeholder="1.0"
                testID="edit-partida-qty-input"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Input
                label="Unidad"
                value={unit}
                onChangeText={(val) => {
                  setUnit(val);
                  setErrorMsg('');
                }}
                placeholder="m2, un, ml, etc."
                testID="edit-partida-unit-input"
              />
            </View>
          </View>

          {/* Costo Directo Unitario */}
          {canEditCost && (
            <Input
              label="Costo Unitario Interno (COP)"
              value={unitCostInternal}
              keyboardType="numeric"
              onChangeText={(val) => {
                setUnitCostInternal(val);
                setErrorMsg('');
              }}
              placeholder="0"
              testID="edit-partida-cost-input"
            />
          )}

          {/* Sección de Margen de Utilidad / AIU */}
          {isAiu ? (
            <View style={styles.marginSection}>
              <View style={styles.marginHeader}>
                <Ionicons name="trending-up" size={16} color={Colors.primary} />
                <Text style={styles.marginSectionTitle}>Esquema AIU: A + I + U</Text>
              </View>
              <Text style={styles.marginSectionDesc}>
                El precio de venta usa el % global de Administración, Imprevistos y
                Utilidad del presupuesto ({aiuMarkup}%). El margen por ítem no aplica
                en AIU.
              </Text>
            </View>
          ) : (
            <View style={styles.marginSection}>
              <View style={styles.marginHeader}>
                <Ionicons name="trending-up" size={16} color={Colors.primary} />
                <Text style={styles.marginSectionTitle}>Margen de Utilidad del Ítem</Text>
              </View>
              <Text style={styles.marginSectionDesc}>
                Define el porcentaje de ganancia específico para este insumo o actividad.
              </Text>

              {/* Presets Rápidos */}
              <View style={styles.presetsGrid}>
                {QUICK_MARGIN_PRESETS.map((pct) => {
                  const isActive = Math.abs(margin - pct) < 0.01;
                  return (
                    <TouchableOpacity
                      key={pct}
                      onPress={() => handleSelectPreset(pct)}
                      style={[styles.presetChip, isActive && styles.presetChipActive]}
                      testID={`edit-margin-preset-${pct}`}
                    >
                      <Text style={[styles.presetChipText, isActive && styles.presetChipTextActive]}>
                        {pct}%
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Input Numérico para Margen */}
              <Input
                label="% Margen Personalizado"
                value={marginPercentage}
                keyboardType="numeric"
                onChangeText={(val) => {
                  setMarginPercentage(val);
                  setErrorMsg('');
                }}
                placeholder="25"
                testID="edit-partida-margin-input"
              />
            </View>
          )}

          {/* Simulación Financiera en Tiempo Real */}
          <View style={styles.previewCard}>
            <View style={styles.previewHeader}>
              <Ionicons name="calculator-outline" size={15} color={Colors.primary} />
              <Text style={styles.previewTitle}>Impacto en Presupuesto (Unitario y Subtotal)</Text>
            </View>

            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Costo Directo Total:</Text>
              <Text style={styles.previewValMuted}>{formatMoney(costTotal)}</Text>
            </View>

            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>
                Precio Venta Unitario ({effectiveMargin}% {isAiu ? 'A+I+U' : 'util.'}):
              </Text>
              <Text style={styles.previewVal}>{formatMoney(unitSalePrice)} / {unit}</Text>
            </View>

            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>
                {isAiu ? 'Utilidad A + I + U proyectada:' : 'Ganancia / Utilidad Proyectada:'}
              </Text>
              <Text style={styles.previewValProfit}>+{formatMoney(profitTotal)}</Text>
            </View>

            <View style={[styles.previewRow, styles.previewTotalRow]}>
              <Text style={styles.previewTotalLabel}>SUBTOTAL VENTA ÍTEM:</Text>
              <Text style={styles.previewTotalVal}>{formatMoney(saleTotal)}</Text>
            </View>
          </View>

          {/* Acciones */}
          <View style={styles.actionsRow}>
            <Button
              label="Cancelar"
              variant="outline"
              size="md"
              onPress={onClose}
              style={{ flex: 1 }}
              testID="btn-cancel-edit-partida"
            />
            <Button
              label="Guardar Cambios"
              variant="primary"
              size="md"
              icon={<Ionicons name="checkmark" size={17} color={Colors.textInverse} />}
              onPress={handleSave}
              style={{ flex: 1.5 }}
              testID="confirm-save-partida-btn"
            />
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

export function EditPartidaModal({
  visible,
  item,
  chapterName,
  pricing,
  onClose,
  onSave,
  canEditCost = true,
  testID = 'edit-partida-modal',
}: EditPartidaModalProps) {
  if (!visible || !item) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <EditPartidaContent
        key={item.id}
        item={item}
        chapterName={chapterName}
        pricing={pricing}
        onClose={onClose}
        onSave={onSave}
        canEditCost={canEditCost}
        testID={testID}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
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
    maxHeight: '92%',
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
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: Colors.danger,
    padding: Spacing.sm,
    borderRadius: Radii.sm,
    marginBottom: Spacing.sm,
  },
  errorAlertText: {
    ...Typography.caption,
    color: Colors.dangerDark,
    fontWeight: '600',
    flex: 1,
  },
  twoCols: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  marginSection: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    padding: Spacing.md,
    marginVertical: Spacing.xs,
  },
  marginHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  marginSectionTitle: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.secondary,
  },
  marginSectionDesc: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginBottom: Spacing.sm,
  },
  presetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: Spacing.sm,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    minWidth: 50,
    alignItems: 'center',
  },
  presetChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primaryHover,
  },
  presetChipText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  presetChipTextActive: {
    color: Colors.textInverse,
  },
  previewCard: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
    marginVertical: Spacing.sm,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  previewTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.secondary,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  previewLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  previewValMuted: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  previewVal: {
    ...Typography.caption,
    color: Colors.secondary,
    fontWeight: '700',
  },
  previewValProfit: {
    ...Typography.caption,
    color: Colors.successDark,
    fontWeight: '700',
  },
  previewTotalRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    marginTop: 6,
    paddingTop: 6,
  },
  previewTotalLabel: {
    ...Typography.caption,
    fontWeight: '800',
    color: Colors.primaryHover,
  },
  previewTotalVal: {
    ...Typography.title,
    fontSize: 14,
    color: Colors.primaryHover,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
});
