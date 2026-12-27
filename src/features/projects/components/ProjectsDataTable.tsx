// src/features/projects/components/ProjectsDataTable.tsx
// Tabla de datos responsiva con paginación para el módulo Proyectos, reutilizando DataTablePaginationFooter y TableRowActionsMenu.
import { useAuthStore } from '@/stores/auth-store';
import React from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  Badge,
  DataTablePaginationFooter,
  TableRowActionsMenu,
} from '@/components/ui';
import { formatMoney } from '@/lib/budget-math';
import type { Project } from '@/stores/project-store';
import { Colors, Radii, Spacing } from '@/theme/tokens';

const STATUS_META: Record<
  Project['status'],
  { label: string; variant: 'success' | 'warning' | 'secondary' }
> = {
  active: { label: 'Activo', variant: 'success' },
  paused: { label: 'Pausado', variant: 'warning' },
  completed: { label: 'Finalizado', variant: 'secondary' },
};

function getInitials(fullName: string): string {
  if (!fullName) return 'PR';
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export interface ProjectsDataTableProps {
  projects: Project[];
  designsCountByProjectId: Map<string, number>;
  assigneeNameById: Map<string, string>;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  canManage?: boolean;
  onOpenProject: (project: Project) => void;
  onOpenCosting: (project: Project) => void;
  onOpenSchedule: (project: Project) => void;
  onEditProject?: (project: Project) => void;
  onDeleteProject?: (project: Project) => void;
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: number) => void;
}

export function ProjectsDataTable({
  projects,
  designsCountByProjectId,
  assigneeNameById,
  page,
  limit,
  total,
  totalPages,
  canManage = false,
  onOpenProject,
  onOpenCosting,
  onOpenSchedule,
  onEditProject,
  onDeleteProject,
  onPageChange,
  onLimitChange,
}: ProjectsDataTableProps) {
  const canViewMargins = useAuthStore((s) => s.hasPermission('budgets.margins.view'));
  const { width: viewportWidth } = useWindowDimensions();
  const tableMinWidth = Math.max(760, viewportWidth - Spacing.md * 2);

  return (
    <View style={styles.wrapper} testID="projects-datatable">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator
        contentContainerStyle={styles.horizontalContent}
      >
        <View style={[styles.tableBox, { minWidth: tableMinWidth }]}>
          {/* Cabecera */}
          <View style={styles.headerRow}>
            <View style={[styles.cell, styles.colCode]}>
              <Text style={styles.headerCellText}>Código</Text>
            </View>
            <View style={[styles.cell, styles.colProject]}>
              <Text style={styles.headerCellText}>Proyecto / Cliente</Text>
            </View>
            <View style={[styles.cell, styles.colType]}>
              <Text style={styles.headerCellText}>Tipo</Text>
            </View>
            <View style={[styles.cell, styles.colStatus]}>
              <Text style={styles.headerCellText}>Estado</Text>
            </View>
            <View style={[styles.cell, styles.colDesigns]}>
              <Text style={styles.headerCellText}>Diseños</Text>
            </View>
            <View style={[styles.cell, styles.colAssignee]}>
              <Text style={styles.headerCellText}>Responsable</Text>
            </View>
            <View style={[styles.cell, styles.colBudget]}>
              <Text style={styles.headerCellText}>Presupuesto</Text>
            </View>
            <View style={[styles.cell, styles.colActions]}>
              <Text style={[styles.headerCellText, styles.rightText]}>Acciones</Text>
            </View>
          </View>

          {/* Filas */}
          {projects.map((project, idx) => {
            const statusMeta = STATUS_META[project.status] ?? STATUS_META.active;
            const designsCount = designsCountByProjectId.get(project.id) ?? 0;
            const assigneeName = project.assigned_user_id
              ? assigneeNameById.get(project.assigned_user_id) ?? 'Sin asignar'
              : 'Sin asignar';
            const locationParts = [project.city, project.department].filter(Boolean);
            const subtitle = [
              project.client_name || 'Cliente por confirmar',
              locationParts.join(', '),
            ]
              .filter(Boolean)
              .join(' · ');
            const isAlt = idx % 2 === 1;

            return (
              <View
                key={project.id}
                style={[styles.dataRow, isAlt && styles.dataRowAlt]}
                testID={`project-row-${project.id}`}
              >
                {/* Código consecutivo */}
                <View style={[styles.cell, styles.colCode]}>
                  <View style={styles.codePill}>
                    <Text style={styles.codePillText} numberOfLines={1}>
                      {project.code || '—'}
                    </Text>
                  </View>
                </View>

                {/* Proyecto / Cliente */}
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => onOpenProject(project)}
                  style={[styles.cell, styles.colProject, styles.projectCellTouchable]}
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir proyecto ${project.name}`}
                  testID={`project-row-open-${project.id}`}
                >
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {getInitials(project.client_name || project.name)}
                    </Text>
                  </View>
                  <View style={styles.projectInfo}>
                    <Text style={styles.projectName} numberOfLines={1}>
                      {project.name}
                    </Text>
                    <Text style={styles.projectMeta} numberOfLines={1}>
                      {subtitle}
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Tipo */}
                <View style={[styles.cell, styles.colType]}>
                  {project.project_type ? (
                    <Badge label={project.project_type} variant="primary" size="sm" />
                  ) : (
                    <Text style={styles.mutedDash}>—</Text>
                  )}
                </View>

                {/* Estado */}
                <View style={[styles.cell, styles.colStatus]}>
                  <Badge label={statusMeta.label} variant={statusMeta.variant} size="sm" />
                </View>

                {/* Diseños */}
                <View style={[styles.cell, styles.colDesigns]}>
                  <View style={styles.designsPill}>
                    <Ionicons name="shapes-outline" size={14} color={Colors.primaryHover} />
                    <Text style={styles.designsPillText}>{designsCount}</Text>
                  </View>
                </View>

                {/* Responsable */}
                <View style={[styles.cell, styles.colAssignee]}>
                  <Text
                    style={
                      assigneeName === 'Sin asignar' ? styles.mutedText : styles.cellText
                    }
                    numberOfLines={1}
                  >
                    {assigneeName}
                  </Text>
                </View>

                {/* Presupuesto */}
                <View style={[styles.cell, styles.colBudget]}>
                  <Text
                    style={
                      project.total_contract_value > 0
                        ? styles.budgetText
                        : styles.mutedText
                    }
                    numberOfLines={1}
                  >
                    {!canViewMargins
                      ? 'Restringido'
                      : project.total_contract_value > 0
                        ? formatMoney(project.total_contract_value)
                        : 'Por definir'}
                  </Text>
                </View>

                {/* Acciones */}
                <View style={[styles.cell, styles.colActions, styles.actionsCell]}>
                  <TableRowActionsMenu
                    actions={[
                      {
                        key: 'open',
                        label: 'Ver detalle y diseños',
                        icon: 'folder-open-outline',
                        iosIcon: 'folder',
                        tone: 'primary',
                        badgeCount: designsCount,
                        onPress: () => onOpenProject(project),
                      },
                      {
                        key: 'schedule',
                        label: 'Ir a Cronograma',
                        icon: 'calendar-outline',
                        iosIcon: 'calendar',
                        onPress: () => onOpenSchedule(project),
                      },
                      {
                        key: 'costing',
                        label: 'Ir a Costos',
                        icon: 'business-outline',
                        iosIcon: 'chart.bar',
                        tone: 'success',
                        onPress: () => onOpenCosting(project),
                      },
                      ...(canManage && onEditProject
                        ? [
                            {
                              key: 'edit',
                              label: 'Editar proyecto',
                              icon: 'create-outline' as const,
                              iosIcon: 'pencil' as const,
                              onPress: () => onEditProject(project),
                            },
                          ]
                        : []),
                      ...(canManage && onDeleteProject
                        ? [
                            {
                              key: 'delete',
                              label: 'Eliminar proyecto',
                              icon: 'trash-outline' as const,
                              iosIcon: 'trash' as const,
                              destructive: true,
                              onPress: () => onDeleteProject(project),
                            },
                          ]
                        : []),
                    ]}
                    accessibilityLabel={`Acciones para ${project.name}`}
                    testID={`project-row-actions-${project.id}`}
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
        itemLabelSingular="proyecto"
        itemLabelPlural="proyectos"
        testIDPrefix="projects"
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
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  rightText: {
    textAlign: 'right',
  },
  dataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingHorizontal: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  dataRowAlt: {
    backgroundColor: '#F8FAFC',
  },
  cell: {
    paddingHorizontal: Spacing.xs,
    justifyContent: 'center',
  },
  colCode: {
    flex: 0.75,
    minWidth: 96,
  },
  colProject: {
    flex: 2.1,
    minWidth: 200,
  },
  colType: {
    flex: 0.9,
    minWidth: 100,
  },
  colStatus: {
    flex: 0.75,
    minWidth: 88,
  },
  colDesigns: {
    flex: 0.65,
    minWidth: 72,
  },
  colAssignee: {
    flex: 1,
    minWidth: 108,
  },
  colBudget: {
    flex: 0.95,
    minWidth: 104,
  },
  colActions: {
    flex: 0.6,
    minWidth: 70,
  },
  projectCellTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: Spacing.sm,
    minHeight: 52,
  },
  codePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  codePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.secondary,
    fontVariant: ['tabular-nums'],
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
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  projectInfo: {
    flex: 1,
    minWidth: 0,
  },
  projectName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  projectMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  designsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
  },
  designsPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  cellText: {
    fontSize: 13,
    color: Colors.text,
  },
  budgetText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  mutedText: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  mutedDash: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  actionsCell: {
    alignItems: 'flex-end',
  },
});
