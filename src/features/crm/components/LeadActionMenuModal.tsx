// src/components/leads/LeadActionMenuModal.tsx
// Modal de menú de acciones rápidas (tipo Bottom Sheet / Action Sheet) al mantener presionada una card del CRM.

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
import { Badge, XStack, YStack } from '@/components/ui';
import { type Lead, LEAD_STAGES_CONFIG } from '@/stores/lead-store';
import { formatMoney } from '@/lib/budget-math';

export interface LeadActionMenuModalProps {
  visible: boolean;
  lead: Lead | null;
  onClose: () => void;
  onEdit: (lead: Lead) => void;
  onWhatsApp: (lead: Lead) => void;
  onCall: (lead: Lead) => void;
  onVisit: (leadId: string) => void;
  onComments?: (lead: Lead) => void;
  onOpenDesign?: (lead: Lead) => void;
  onOpenProject?: (lead: Lead) => void;
  hasProject?: boolean;
  onAssign?: (lead: Lead) => void;
  onCreateBudget: (lead: Lead) => void;
  onDelete: (lead: Lead) => void;
  testID?: string;
}

export function LeadActionMenuModal({
  visible,
  lead,
  onClose,
  onEdit,
  onWhatsApp,
  onCall,
  onVisit,
  onComments,
  onOpenDesign,
  onOpenProject,
  hasProject = false,
  onAssign,
  onCreateBudget,
  onDelete,
  testID = 'lead-action-menu-modal',
}: LeadActionMenuModalProps) {
  if (!visible || !lead) return null;

  const stageConfig = LEAD_STAGES_CONFIG[lead.stage] || { label: lead.stage, color: Colors.primary };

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
            <YStack style={styles.sheetCard} testID={`${testID}-card`}>
              {/* Barra superior de arrastre / Handle */}
              <View style={styles.dragHandle} />

              {/* Cabecera del Prospecto */}
              <XStack style={styles.header}>
                <View style={{ flex: 1, marginRight: Spacing.sm }}>
                  <Text style={styles.leadName} numberOfLines={1}>
                    {lead.name}
                  </Text>
                  <XStack style={styles.metaRow}>
                    <Text style={styles.projectType}>{lead.project_type}</Text>
                    {lead.estimated_budget ? (
                      <>
                        <Text style={styles.bulletSeparator}>·</Text>
                        <Text style={styles.budgetValue}>{formatMoney(lead.estimated_budget)}</Text>
                      </>
                    ) : null}
                  </XStack>
                </View>

                <Badge
                  label={stageConfig.label}
                  variant="primary"
                />
              </XStack>

              <View style={styles.divider} />

              {/* Lista de Acciones Rápidas */}
              <YStack style={styles.actionsList}>
                {/* 1. Editar Datos del Lead */}
                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => {
                    onClose();
                    onEdit(lead);
                  }}
                  testID="lead-action-edit"
                  accessibilityLabel="Editar datos y estado del prospecto"
                >
                  <View style={[styles.iconContainer, styles.iconContainerEdit]}>
                    <Ionicons name="create-outline" size={18} color={Colors.secondary} />
                  </View>
                  <View style={styles.actionTextGroup}>
                    <Text style={styles.actionTitle}>Editar Datos del Prospecto</Text>
                    <Text style={styles.actionSubtitle}>
                      Modifica información de contacto, presupuesto estimado y etapa.
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                </TouchableOpacity>

                {onAssign && (
                  <TouchableOpacity
                    style={styles.actionItem}
                    onPress={() => {
                      onClose();
                      onAssign(lead);
                    }}
                    testID="lead-action-assign"
                    accessibilityLabel="Asignar vendedor al prospecto"
                  >
                    <View style={[styles.iconContainer, styles.iconContainerEdit]}>
                      <Ionicons name="person-add-outline" size={18} color={Colors.secondary} />
                    </View>
                    <View style={styles.actionTextGroup}>
                      <Text style={styles.actionTitle}>Asignar Vendedor</Text>
                      <Text style={styles.actionSubtitle}>
                        Define el responsable comercial (ventas o administrativa).
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                  </TouchableOpacity>
                )}

                {/* 2. Enviar WhatsApp */}
                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => {
                    onClose();
                    onWhatsApp(lead);
                  }}
                  testID="lead-action-whatsapp"
                  accessibilityLabel="Enviar mensaje por WhatsApp"
                >
                  <View style={[styles.iconContainer, styles.iconContainerWhatsApp]}>
                    <Ionicons name="logo-whatsapp" size={18} color="#059669" />
                  </View>
                  <View style={styles.actionTextGroup}>
                    <Text style={styles.actionTitle}>Enviar Mensaje por WhatsApp</Text>
                    <Text style={styles.actionSubtitle}>
                      {lead.phone || 'Sin número registrado'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                </TouchableOpacity>

                {/* 3. Llamar por Teléfono */}
                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => {
                    onClose();
                    onCall(lead);
                  }}
                  testID="lead-action-call"
                  accessibilityLabel="Llamar al cliente"
                >
                  <View style={[styles.iconContainer, styles.iconContainerCall]}>
                    <Ionicons name="call-outline" size={18} color="#0284C7" />
                  </View>
                  <View style={styles.actionTextGroup}>
                    <Text style={styles.actionTitle}>Llamar al Cliente</Text>
                    <Text style={styles.actionSubtitle}>
                      Llamada celular directa
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                </TouchableOpacity>

                {/* 4. Visita Técnica y Levantamiento */}
                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => {
                    onClose();
                    onVisit(lead.id);
                  }}
                  testID="lead-action-visit"
                  accessibilityLabel="Registrar visita técnica y fotos"
                >
                  <View style={[styles.iconContainer, styles.iconContainerVisit]}>
                    <Ionicons name="camera-outline" size={18} color={Colors.primary} />
                  </View>
                  <View style={styles.actionTextGroup}>
                    <Text style={styles.actionTitle}>Visita Técnica y Levantamiento</Text>
                    <Text style={styles.actionSubtitle}>
                      {lead.visit_photos?.length
                        ? `${lead.visit_photos.length} fotos adjuntas · Ver registro`
                        : 'Tomar fotos del estado actual y notas'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                </TouchableOpacity>

                {/* Comentarios del equipo sobre la tarjeta */}
                {onComments && (
                  <TouchableOpacity
                    style={styles.actionItem}
                    onPress={() => {
                      onClose();
                      onComments(lead);
                    }}
                    testID="lead-action-comments"
                    accessibilityLabel="Ver y escribir comentarios del prospecto"
                  >
                    <View style={[styles.iconContainer, styles.iconContainerEdit]}>
                      <Ionicons name="chatbubbles-outline" size={18} color={Colors.secondary} />
                    </View>
                    <View style={styles.actionTextGroup}>
                      <Text style={styles.actionTitle}>Comentarios</Text>
                      <Text style={styles.actionSubtitle}>Notas del equipo sobre este prospecto</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                  </TouchableOpacity>
                )}

                {/* 5. Crear o Abrir Proyecto (CRM -> Proyecto -> Diseños) */}
                {onOpenProject && (
                  <TouchableOpacity
                    style={styles.actionItem}
                    onPress={() => {
                      onClose();
                      onOpenProject(lead);
                    }}
                    testID="lead-action-project"
                    accessibilityLabel={
                      hasProject ? 'Ver proyecto y diseños' : 'Crear proyecto desde este prospecto'
                    }
                  >
                    <View style={[styles.iconContainer, styles.iconContainerDesign]}>
                      <Ionicons
                        name={hasProject ? 'folder-open-outline' : 'add-circle-outline'}
                        size={18}
                        color={Colors.primary}
                      />
                    </View>
                    <View style={styles.actionTextGroup}>
                      <Text style={styles.actionTitle}>
                        {hasProject ? 'Ver Proyecto / Diseños' : 'Crear Proyecto'}
                      </Text>
                      <Text style={styles.actionSubtitle}>
                        {hasProject
                          ? 'Abre el expediente del proyecto y sus diseños vinculados'
                          : 'Crea el proyecto padre y arranca los diseños iniciales'}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                  </TouchableOpacity>
                )}

                {/* 6. Módulo de Diseño & Especificaciones Técnicas */}
                {onOpenDesign && (
                  <TouchableOpacity
                    style={styles.actionItem}
                    onPress={() => {
                      onClose();
                      onOpenDesign(lead);
                    }}
                    testID="lead-action-design"
                    accessibilityLabel="Abrir módulo de diseño y especificaciones"
                  >
                    <View style={[styles.iconContainer, styles.iconContainerDesign]}>
                      <Ionicons name="shapes-outline" size={18} color={Colors.primary} />
                    </View>
                    <View style={styles.actionTextGroup}>
                      <Text style={styles.actionTitle}>Diseño & Especificaciones</Text>
                      <Text style={styles.actionSubtitle}>
                        Medidas, planos, módulos de carpintería y acabados
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                  </TouchableOpacity>
                )}

                {/* 6. Crear Presupuesto (HU-06) */}
                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => {
                    onClose();
                    onCreateBudget(lead);
                  }}
                  testID="lead-action-budget"
                  accessibilityLabel="Crear presupuesto para este prospecto"
                >
                  <View style={[styles.iconContainer, styles.iconContainerBudget]}>
                    <Ionicons name="calculator-outline" size={18} color={Colors.primaryHover} />
                  </View>
                  <View style={styles.actionTextGroup}>
                    <Text style={styles.actionTitle}>Crear Presupuesto de Obra</Text>
                    <Text style={styles.actionSubtitle}>
                      Genera cotización y avanza el prospecto a &quot;En Presupuesto&quot;.
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                </TouchableOpacity>

                {/* 6. Eliminar Prospecto */}
                <TouchableOpacity
                  style={[styles.actionItem, styles.actionItemDelete]}
                  onPress={() => {
                    onClose();
                    onDelete(lead);
                  }}
                  testID="lead-action-delete"
                  accessibilityLabel="Eliminar este prospecto"
                >
                  <View style={[styles.iconContainer, styles.iconContainerDelete]}>
                    <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                  </View>
                  <View style={styles.actionTextGroup}>
                    <Text style={[styles.actionTitle, styles.actionTitleDelete]}>
                      Eliminar Prospecto
                    </Text>
                    <Text style={styles.actionSubtitle}>
                      Remueve este cliente del embudo comercial de forma irreversible.
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.danger} />
                </TouchableOpacity>
              </YStack>

              {/* Botón Cerrar */}
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={onClose}
                testID="lead-action-close-btn"
                accessibilityLabel="Cerrar opciones"
              >
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
            </YStack>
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
  leadName: {
    ...Typography.title,
    fontSize: 16,
    color: Colors.secondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  projectType: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  bulletSeparator: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  budgetValue: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.successDark,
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
    paddingVertical: 10,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radii.md,
    minHeight: 50,
  },
  actionItemDelete: {
    backgroundColor: '#FEF2F2',
    marginTop: 4,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  iconContainerEdit: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  iconContainerWhatsApp: {
    backgroundColor: '#ECFDF5',
  },
  iconContainerCall: {
    backgroundColor: '#E0F2FE',
  },
  iconContainerVisit: {
    backgroundColor: '#EFF6FF',
  },
  iconContainerDesign: {
    backgroundColor: '#FFF7ED',
  },
  iconContainerBudget: {
    backgroundColor: Colors.primaryLight,
  },
  iconContainerDelete: {
    backgroundColor: '#FEE2E2',
  },
  actionTextGroup: {
    flex: 1,
  },
  actionTitle: {
    ...Typography.bodyBold,
    fontSize: 13,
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
