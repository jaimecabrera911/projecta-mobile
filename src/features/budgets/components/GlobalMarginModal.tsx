// src/components/budgets/GlobalMarginModal.tsx
// Modal ergonómico para fijar o ajustar el margen de utilidad a todas las partidas del presupuesto o plantilla.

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
  formatMoney,
  calcSchemeTotals,
  type BudgetLine,
  type BudgetPricingConfig,
} from '@/lib/budget-math';
import type { BudgetChapter } from '@/stores/budget-store';

export interface GlobalMarginModalProps {
  visible: boolean;
  chapters: BudgetChapter[];
  pricing?: BudgetPricingConfig;
  onClose: () => void;
  onApplyMargin: (newMargin: number) => void;
  testID?: string;
}

const QUICK_MARGIN_PRESETS = [15, 20, 25, 30, 35, 40, 45, 50];

export function GlobalMarginModal({
  visible,
  chapters,
  pricing,
  onClose,
  onApplyMargin,
  testID = 'global-margin-modal',
}: GlobalMarginModalProps) {
  const [selectedMargin, setSelectedMargin] = useState('25');
  const [errorMsg, setErrorMsg] = useState('');

  if (!visible) return null;

  const allItems = chapters.flatMap((c) => c.items);
  const totalItemsCount = allItems.length;

  const currentMarginNum = parseFloat(selectedMargin) || 0;

  // Simulación en tiempo real del nuevo total con el margen global seleccionado
  const simulatedLines: BudgetLine[] = allItems.map((it) => ({
    quantity: it.quantity,
    unit_cost_internal: it.unit_cost_internal,
    margin_percentage: currentMarginNum,
  }));
  const simulatedTotals = calcSchemeTotals(simulatedLines, pricing);

  const handleSelectPreset = (pct: number) => {
    setSelectedMargin(String(pct));
    setErrorMsg('');
  };

  const handleConfirm = () => {
    const val = parseFloat(selectedMargin);
    if (isNaN(val) || val < 0) {
      setErrorMsg('Ingresa un porcentaje de margen válido (ej. 25)');
      return;
    }
    setErrorMsg('');
    onApplyMargin(val);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={styles.modalCard} testID={`${testID}-card`}>
          {/* Cabecera */}
          <View style={styles.modalHeader}>
            <View style={{ flex: 1, marginRight: Spacing.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="trending-up" size={20} color={Colors.primary} />
                <Text style={styles.modalTitle}>Margen Global de Utilidad</Text>
              </View>
              <Text style={styles.modalSubtitle}>
                Aplica un mismo porcentaje de ganancia a todos los ítems de la obra.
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
            {/* Información del Alcance */}
            <View style={styles.scopeBox}>
              <Ionicons name="cube-outline" size={16} color={Colors.primary} />
              <Text style={styles.scopeText}>
                Se actualizarán <Text style={{ fontWeight: '700' }}>{totalItemsCount} ítems</Text> distribuidos en <Text style={{ fontWeight: '700' }}>{chapters.length} secciones</Text>.
              </Text>
            </View>

            {/* Presets Rápidos de Margen */}
            <Text style={styles.fieldLabel}>Porcentajes Estándar de Obra</Text>
            <View style={styles.presetsGrid}>
              {QUICK_MARGIN_PRESETS.map((pct) => {
                const isActive = Math.abs(currentMarginNum - pct) < 0.01;
                return (
                  <TouchableOpacity
                    key={pct}
                    onPress={() => handleSelectPreset(pct)}
                    style={[styles.presetChip, isActive && styles.presetChipActive]}
                    testID={`margin-preset-${pct}`}
                  >
                    <Text style={[styles.presetChipText, isActive && styles.presetChipTextActive]}>
                      {pct}%
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Input para Margen Personalizado */}
            <Input
              label="% Margen Personalizado"
              keyboardType="numeric"
              value={selectedMargin}
              onChangeText={(val) => {
                setSelectedMargin(val);
                setErrorMsg('');
              }}
              placeholder="Ej: 28"
              error={errorMsg}
              testID="input-custom-global-margin"
            />

            {/* Previsualización en Vivo del Impacto Financiero */}
            <View style={styles.simulationCard}>
              <View style={styles.simHeader}>
                <Ionicons name="stats-chart" size={15} color={Colors.successDark} />
                <Text style={styles.simTitle}>Simulación con {currentMarginNum}% de Margen</Text>
              </View>

              <View style={styles.simRow}>
                <Text style={styles.simLabel}>Costo Directo Base:</Text>
                <Text style={styles.simValMuted}>{formatMoney(simulatedTotals.directCost)}</Text>
              </View>

              <View style={styles.simRow}>
                <Text style={styles.simLabel}>Utilidad Bruta Proyectada:</Text>
                <Text style={styles.simValProfit}>
                  +{formatMoney(simulatedTotals.profit)} ({simulatedTotals.marginPercentage}%)
                </Text>
              </View>

              <View style={[styles.simRow, styles.simTotalRow]}>
                <Text style={styles.simTotalLabel}>NUEVO SUBTOTAL DE VENTA:</Text>
                <Text style={styles.simTotalVal}>{formatMoney(simulatedTotals.saleTotal)}</Text>
              </View>
            </View>

            {/* Botones de Acción */}
            <View style={styles.actionsRow}>
              <Button
                label="Cancelar"
                variant="outline"
                size="md"
                onPress={onClose}
                style={{ flex: 1 }}
              />
              <Button
                label={`Aplicar ${currentMarginNum}% a Todas`}
                variant="primary"
                size="md"
                icon={<Ionicons name="checkmark-done" size={17} color={Colors.textInverse} />}
                onPress={handleConfirm}
                style={{ flex: 1.5 }}
                testID="confirm-apply-global-margin"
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
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 500,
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
  scopeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
    borderRadius: Radii.sm,
    marginBottom: Spacing.md,
  },
  scopeText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontSize: 12,
  },
  fieldLabel: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  presetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: Spacing.md,
  },
  presetChip: {
    flex: 1,
    minWidth: '22%',
    paddingVertical: 10,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  presetChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  presetChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  presetChipTextActive: {
    color: Colors.primaryHover,
  },
  simulationCard: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: Radii.md,
    padding: Spacing.md,
    marginVertical: Spacing.sm,
  },
  simHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.xs,
  },
  simTitle: {
    ...Typography.caption,
    fontWeight: '800',
    color: '#065F46',
    fontSize: 12,
  },
  simRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  simLabel: {
    ...Typography.caption,
    color: '#047857',
  },
  simValMuted: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  simValProfit: {
    ...Typography.caption,
    fontWeight: '700',
    color: '#047857',
  },
  simTotalRow: {
    borderTopWidth: 1,
    borderTopColor: '#BBF7D0',
    marginTop: 6,
    paddingTop: 6,
  },
  simTotalLabel: {
    ...Typography.caption,
    fontWeight: '800',
    color: Colors.secondary,
  },
  simTotalVal: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.primaryHover,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
});
