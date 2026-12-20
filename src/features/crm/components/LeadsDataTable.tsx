// src/components/leads/LeadsDataTable.tsx
// Tabla de datos responsiva con paginación para la vista Lista de Leads / Tratos del CRM.
import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LEAD_STAGES_CONFIG, type Lead } from '@/stores/lead-store';
import { formatMoney } from '@/lib/budget-math';
import { Colors, Radii, Spacing } from '@/theme/tokens';
import {
  DataTablePaginationFooter,
  TableRowActionsMenu,
  XStack,
} from '@/components/ui';

function getInitials(fullName: string): string {
  if (!fullName) return 'LD';
  const clean = fullName.replace(/^(dr|dra|ing|arq|lic|sr|sra)\.?\s+/i, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fullName.slice(0, 2).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export interface LeadsDataTableProps {
  leads: Lead[];
  designLeadIds?: Set<string>;
  projectLeadIds?: Set<string>;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onCall: (phone: string) => void;
  onWhatsApp: (
    phone: string,
    clientName: string,
    projectType: string,
    address: string
  ) => void;
  onVisit: (leadId: string) => void;
  onOpenDesign?: (lead: Lead) => void;
  onOpenProject?: (lead: Lead) => void;
  onEdit: (lead: Lead) => void;
  onChangeStage: (lead: Lead) => void;
  onDelete: (lead: Lead) => void;
  onOpenMenu: (lead: Lead) => void;
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: number) => void;
}

export function LeadsDataTable({
  leads,
  designLeadIds,
  projectLeadIds,
  page,
  limit,
  total,
  totalPages,
  onCall,
  onWhatsApp,
  onVisit,
  onOpenDesign,
  onOpenProject,
  onEdit,
  onChangeStage,
  onDelete,
  onOpenMenu,
  onPageChange,
  onLimitChange,
}: LeadsDataTableProps) {
  const { width: viewportWidth } = useWindowDimensions();
  const tableMinWidth = Math.max(880, viewportWidth - Spacing.md * 2);

  return (
    <View style={styles.wrapper} testID="leads-datatable">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator
        contentContainerStyle={styles.horizontalContent}
      >
        <View style={[styles.tableBox, { minWidth: tableMinWidth }]}>
          {/* Cabecera */}
          <View style={styles.headerRow}>
            <View style={[styles.cell, styles.colLead]}>
              <Text style={styles.headerCellText}>Prospecto / Cliente</Text>
            </View>
            <View style={[styles.cell, styles.colType]}>
              <Text style={styles.headerCellText}>Proyecto</Text>
            </View>
            <View style={[styles.cell, styles.colStage]}>
              <Text style={styles.headerCellText}>Etapa</Text>
            </View>
            <View style={[styles.cell, styles.colBudget]}>
              <Text style={styles.headerCellText}>Valor Estimado</Text>
            </View>
            <View style={[styles.cell, styles.colDate]}>
              <Text style={styles.headerCellText}>Visita / Fecha</Text>
            </View>
            <View style={[styles.cell, styles.colPhone]}>
              <Text style={styles.headerCellText}>Teléfono</Text>
            </View>
            <View style={[styles.cell, styles.colActions]}>
              <Text style={[styles.headerCellText, styles.rightText]}>Acciones</Text>
            </View>
          </View>

          {/* Filas */}
          {leads.map((lead, idx) => {
            const stageCfg = LEAD_STAGES_CONFIG[lead.stage];
            const photosCount = Math.max(
              lead.visit_photos?.length || 0,
              lead.visit_photos_count || 0
            );
            const dateLabel =
              lead.visit_date ||
              (lead.created_at ? lead.created_at.split('T')[0] : 'Por agendar');
            const isAlt = idx % 2 === 1;

            return (
              <View
                key={lead.id}
                style={[styles.dataRow, isAlt && styles.dataRowAlt]}
                testID={`lead-row-${lead.id}`}
              >
                {/* Prospecto */}
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => onEdit(lead)}
                  onLongPress={() => onOpenMenu(lead)}
                  style={[styles.cell, styles.colLead, styles.leadCellTouchable]}
                  accessibilityRole="button"
                  accessibilityLabel={`Prospecto ${lead.name}`}
                  testID={`lead-row-open-${lead.id}`}
                >
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{getInitials(lead.name)}</Text>
                  </View>
                  <View style={styles.leadInfo}>
                    <Text style={styles.leadName} numberOfLines={1}>
                      {lead.code ? `${lead.code} · ${lead.name}` : lead.name}
                    </Text>
                    <Text style={styles.leadAddress} numberOfLines={1}>
                      {lead.address}
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Tipo de proyecto */}
                <View style={[styles.cell, styles.colType]}>
                  <View style={styles.typePill}>
                    <Text style={styles.typePillText} numberOfLines={1}>
                      {lead.project_type}
                    </Text>
                  </View>
                </View>

                {/* Etapa (clickeable para cambiar etapa) */}
                <View style={[styles.cell, styles.colStage]}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => onChangeStage(lead)}
                    style={[styles.stagePill, { backgroundColor: stageCfg.bg }]}
                    accessibilityRole="button"
                    accessibilityLabel={`Cambiar etapa de ${lead.name}`}
                    testID={`lead-row-stage-${lead.id}`}
                  >
                    <Text
                      style={[styles.stagePillText, { color: stageCfg.color }]}
                      numberOfLines={1}
                    >
                      {stageCfg.label}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Valor Estimado */}
                <View style={[styles.cell, styles.colBudget]}>
                  <Text
                    style={
                      lead.estimated_budget ? styles.budgetText : styles.budgetMuted
                    }
                    numberOfLines={1}
                  >
                    {lead.estimated_budget
                      ? formatMoney(lead.estimated_budget)
                      : 'Por cotizar'}
                  </Text>
                </View>

                {/* Fecha / Visita */}
                <View style={[styles.cell, styles.colDate]}>
                  <XStack style={styles.dateRow}>
                    <Ionicons
                      name="calendar-outline"
                      size={14}
                      color={Colors.warningDark}
                    />
                    <Text style={styles.dateText} numberOfLines={1}>
                      {dateLabel}
                    </Text>
                  </XStack>
                </View>

                {/* Teléfono */}
                <View style={[styles.cell, styles.colPhone]}>
                  <Text
                    style={lead.phone ? styles.phoneText : styles.mutedDash}
                    numberOfLines={1}
                  >
                    {lead.phone || '—'}
                  </Text>
                </View>

                {/* Acciones */}
                <View style={[styles.cell, styles.colActions, styles.actionsCell]}>
                  <TableRowActionsMenu
                    actions={[
                      {
                        key: 'visit',
                        label: 'Levantamiento técnico',
                        icon: 'camera-outline',
                        iosIcon: 'camera',
                        tone: 'primary',
                        badgeCount: photosCount,
                        onPress: () => onVisit(lead.id),
                      },
                      ...(onOpenProject
                        ? [
                            {
                              key: 'project',
                              label: projectLeadIds?.has(lead.id)
                                ? 'Ver Proyecto / Diseños'
                                : 'Crear Proyecto',
                              icon: (projectLeadIds?.has(lead.id)
                                ? 'folder-open-outline'
                                : 'add-circle-outline') as
                                | 'folder-open-outline'
                                | 'add-circle-outline',
                              iosIcon: 'folder' as const,
                              tone: 'primary' as const,
                              onPress: () => onOpenProject(lead),
                            },
                          ]
                        : []),
                      ...(onOpenDesign
                        ? [
                            {
                              key: 'design',
                              label: designLeadIds?.has(lead.id)
                                ? 'Ver proyecto de diseño'
                                : 'Nuevo proyecto de diseño',
                              icon: 'shapes-outline' as const,
                              iosIcon: 'square.grid.2x2' as const,
                              tone: 'primary' as const,
                              onPress: () => onOpenDesign(lead),
                            },
                          ]
                        : []),
                      {
                        key: 'whatsapp',
                        label: 'Enviar WhatsApp',
                        icon: 'logo-whatsapp',
                        iosIcon: 'message',
                        tone: 'success',
                        disabled: !lead.phone,
                        onPress: () =>
                          onWhatsApp(
                            lead.phone,
                            lead.name,
                            lead.project_type,
                            lead.address
                          ),
                      },
                      {
                        key: 'call',
                        label: 'Llamar al cliente',
                        icon: 'call-outline',
                        iosIcon: 'phone',
                        disabled: !lead.phone,
                        onPress: () => onCall(lead.phone),
                      },
                      {
                        key: 'edit',
                        label: 'Editar prospecto',
                        icon: 'create-outline',
                        iosIcon: 'pencil',
                        onPress: () => onEdit(lead),
                      },
                      {
                        key: 'stage',
                        label: 'Cambiar etapa',
                        icon: 'swap-horizontal-outline',
                        iosIcon: 'arrow.left.arrow.right',
                        onPress: () => onChangeStage(lead),
                      },
                      {
                        key: 'more',
                        label: 'Más opciones',
                        icon: 'options-outline',
                        iosIcon: 'ellipsis.circle',
                        onPress: () => onOpenMenu(lead),
                      },
                      {
                        key: 'delete',
                        label: 'Eliminar prospecto',
                        icon: 'trash-outline',
                        iosIcon: 'trash',
                        destructive: true,
                        onPress: () => onDelete(lead),
                      },
                    ]}
                    accessibilityLabel={`Acciones para ${lead.name}`}
                    testID={`lead-row-actions-${lead.id}`}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <DataTablePaginationFooter
        page={page}
        limit={limit}
        total={total}
        totalPages={totalPages}
        itemLabelSingular="prospecto"
        itemLabelPlural="prospectos"
        testIDPrefix="leads"
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Platform.select({
      web: {
        boxShadow: '0 2px 12px -2px rgba(15, 23, 42, 0.06)',
      },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
      },
    }),
  },
  horizontalContent: {
    flexGrow: 1,
  },
  tableBox: {
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: Spacing.sm,
    minHeight: 44,
  },
  headerCellText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  rightText: {
    textAlign: 'right',
  },
  dataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    minHeight: 64,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceSubtle,
    backgroundColor: Colors.surface,
  },
  dataRowAlt: {
    backgroundColor: '#FAFBFD',
  },
  cell: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs + 2,
    justifyContent: 'center',
  },
  colLead: {
    flex: 2.2,
    minWidth: 215,
  },
  colType: {
    flex: 1.2,
    minWidth: 130,
  },
  colStage: {
    flex: 1.2,
    minWidth: 135,
  },
  colBudget: {
    flex: 1.1,
    minWidth: 120,
  },
  colDate: {
    flex: 1.1,
    minWidth: 115,
  },
  colPhone: {
    flex: 1.2,
    minWidth: 125,
  },
  colActions: {
    flex: 0.7,
    minWidth: 88,
  },
  leadCellTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: Spacing.sm,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.primaryHover,
  },
  leadInfo: {
    flex: 1,
    gap: 2,
  },
  leadName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  leadAddress: {
    fontSize: 11.5,
    color: Colors.textMuted,
  },
  typePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  typePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#047857',
  },
  stagePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.full,
  },
  stagePillText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  budgetText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.successDark,
  },
  budgetMuted: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  dateRow: {
    alignItems: 'center',
    gap: 5,
  },
  dateText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.warningDark,
  },
  phoneText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  mutedDash: {
    fontSize: 13,
    color: Colors.textLight,
  },
  actionsCell: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
