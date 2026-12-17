// src/components/budgets/BudgetActionMenuModal.tsx
// Modal de menú de acciones rápidas (tipo Bottom Sheet / Action Sheet) al mantener presionada una card de presupuesto.

import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { Badge } from '@/components/ui/Badge';
import { isBudgetLocked, type Budget } from '@/stores/budget-store';

export interface BudgetActionMenuModalProps {
  visible: boolean;
  budget: Budget | null;
  onClose: () => void;
  onEdit: (budget: Budget) => void;
  onViewProposal: (budget: Budget) => void;
  onSaveAsTemplate: (budget: Budget) => void;
  onDelete: (budget: Budget) => void;
  testID?: string;
}

export function BudgetActionMenuModal({
  visible,
  budget,
  onClose,
  onEdit,
  onViewProposal,
  onSaveAsTemplate,
  onDelete,
  testID = 'budget-action-menu-modal',
}: BudgetActionMenuModalProps) {
  if (!visible || !budget) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay} testID={`${testID}-overlay`}>
          <TouchableWithoutFeedback>
            <View style={styles.sheetCard} testID={`${testID}-card`}>
              {/* Barra superior de arrastre / Handle */}
              <View style={styles.dragHandle} />

              {/* Cabecera del Presupuesto Seleccionado */}
              <View style={styles.header}>
                <View style={{ flex: 1, marginRight: Spacing.sm }}>
                  <Text style={styles.budgetTitle} numberOfLines={1}>
                    {budget.title}
                  </Text>
                  <View style={styles.clientRow}>
                    <Ionicons name="person-outline" size={13} color={Colors.textMuted} />
                    <Text style={styles.clientName} numberOfLines={1}>
                      {budget.client_name}
                    </Text>
                  </View>
                </View>

                <Badge
                  label={budget.status === 'approved' ? 'Aprobado' : 'Borrador'}
                  variant={budget.status === 'approved' ? 'success' : 'warning'}
                />
              </View>

              <View style={styles.divider} />

              {/* Lista de Opciones Rápidas */}
              <View style={styles.actionsList}>
                {/* 1. Editar Presupuesto */}
                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => {
                    onClose();
                    onEdit(budget);
                  }}
                  testID="action-menu-edit"
                  accessibilityLabel="Editar ítems y secciones del presupuesto"
                >
                  <View style={[styles.iconContainer, styles.iconContainerEdit]}>
                    <Ionicons name="pencil" size={18} color={Colors.primary} />
                  </View>
                  <View style={styles.actionTextGroup}>
                    <Text style={styles.actionTitle}>Editar Presupuesto e Ítems</Text>
                    <Text style={styles.actionSubtitle}>
                      Modifica secciones, cantidades, insumos y márgenes de utilidad.
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                </TouchableOpacity>

                {/* 2. Propuesta Comercial & Firma */}
                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => {
                    onClose();
                    onViewProposal(budget);
                  }}
                  testID="action-menu-proposal"
                  accessibilityLabel="Ver propuesta comercial y firma digital"
                >
                  <View style={[styles.iconContainer, styles.iconContainerProposal]}>
                    <Ionicons name="document-text" size={18} color="#047857" />
                  </View>
                  <View style={styles.actionTextGroup}>
                    <Text style={styles.actionTitle}>Propuesta Comercial & Firma</Text>
                    <Text style={styles.actionSubtitle}>
                      Visualiza la cotización para el cliente y recolecta su firma digital.
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                </TouchableOpacity>

                {/* 3. Guardar como Plantilla */}
                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => {
                    onClose();
                    onSaveAsTemplate(budget);
                  }}
                  testID="action-menu-template"
                  accessibilityLabel="Guardar como plantilla maestra"
                >
                  <View style={[styles.iconContainer, styles.iconContainerTemplate]}>
                    <Ionicons name="copy-outline" size={18} color={Colors.secondary} />
                  </View>
                  <View style={styles.actionTextGroup}>
                    <Text style={styles.actionTitle}>Guardar como Plantilla de Obra</Text>
                    <Text style={styles.actionSubtitle}>
                      Guarda este modelo como base para cotizar proyectos similares.
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                </TouchableOpacity>

                {/* 4. Eliminar Presupuesto */}
                {!isBudgetLocked(budget) && (
                <TouchableOpacity
                  style={[styles.actionItem, styles.actionItemDelete]}
                  onPress={() => {
                    onClose();
                    onDelete(budget);
                  }}
                  testID="action-menu-delete"
                  accessibilityLabel="Eliminar este presupuesto"
                >
                  <View style={[styles.iconContainer, styles.iconContainerDelete]}>
                    <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                  </View>
                  <View style={styles.actionTextGroup}>
                    <Text style={[styles.actionTitle, styles.actionTitleDelete]}>
                      Eliminar Presupuesto
                    </Text>
                    <Text style={styles.actionSubtitle}>
                      Remueve permanentemente esta cotización de la lista activa.
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.danger} />
                </TouchableOpacity>
                )}
              </View>

              {/* Botón de Cancelar / Cerrar */}
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={onClose}
                testID="action-menu-close-btn"
                accessibilityLabel="Cerrar opciones"
              >
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheetCard: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
    ...Shadows.modal,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderMedium,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  budgetTitle: {
    ...Typography.title,
    fontSize: 16,
    color: Colors.secondary,
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  clientName: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.xs,
  },
  actionsList: {
    marginTop: Spacing.xs,
    gap: 2,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radii.md,
    minHeight: 52,
  },
  actionItemDelete: {
    backgroundColor: '#FEF2F2',
    marginTop: 4,
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  iconContainerEdit: {
    backgroundColor: '#EFF6FF',
  },
  iconContainerProposal: {
    backgroundColor: '#ECFDF5',
  },
  iconContainerTemplate: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  iconContainerDelete: {
    backgroundColor: '#FEE2E2',
  },
  actionTextGroup: {
    flex: 1,
  },
  actionTitle: {
    ...Typography.bodyBold,
    fontSize: 14,
    color: Colors.secondary,
  },
  actionTitleDelete: {
    color: Colors.dangerDark,
  },
  actionSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  cancelBtn: {
    marginTop: Spacing.md,
    paddingVertical: 12,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  cancelBtnText: {
    ...Typography.bodyBold,
    color: Colors.textSecondary,
    fontSize: 14,
  },
});
