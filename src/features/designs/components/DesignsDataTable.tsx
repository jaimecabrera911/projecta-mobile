// src/features/designs/components/DesignsDataTable.tsx
// Tabla de datos responsiva con paginación para el módulo Diseños, reutilizando DataTablePaginationFooter y TableRowActionsMenu.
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
import type { DesignProject } from '@/stores/design-store';
import { Colors, Radii, Spacing } from '@/theme/tokens';

function getInitials(fullName: string): string {
  if (!fullName) return 'DS';
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getStatusBadge(status?: string): {
  label: string;
  variant: 'success' | 'warning' | 'secondary';
} {
  if (status === 'approved') return { label: 'Aprobado', variant: 'success' };
  if (status === 'in_review') return { label: 'En revisión', variant: 'warning' };
  return { label: 'Borrador', variant: 'secondary' };
}

export interface DesignsDataTableProps {
  designs: DesignProject[];
  canManage: boolean;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onOpenDesign: (design: DesignProject) => void;
  onEditDesign: (design: DesignProject) => void;
  onDeleteDesign: (design: DesignProject) => void;
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: number) => void;
}

export function DesignsDataTable({
  designs,
  canManage,
  page,
  limit,
  total,
  totalPages,
  onOpenDesign,
  onEditDesign,
  onDeleteDesign,
  onPageChange,
  onLimitChange,
}: DesignsDataTableProps) {
  const { width: viewportWidth } = useWindowDimensions();
  const tableMinWidth = Math.max(860, viewportWidth - Spacing.md * 2);

  return (
    <View style={styles.wrapper} testID="designs-datatable">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator
        contentContainerStyle={styles.horizontalContent}
      >
        <View style={[styles.tableBox, { minWidth: tableMinWidth }]}>
          {/* Cabecera */}
          <View style={styles.headerRow}>
            <View style={[styles.cell, styles.colDesign]}>
              <Text style={styles.headerCellText}>Diseño / Cliente</Text>
            </View>
            <View style={[styles.cell, styles.colVersion]}>
              <Text style={styles.headerCellText}>Versión</Text>
            </View>
            <View style={[styles.cell, styles.colStatus]}>
              <Text style={styles.headerCellText}>Estado</Text>
            </View>
            <View style={[styles.cell, styles.colCount]}>
              <Text style={styles.headerCellText}>Espacios</Text>
            </View>
            <View style={[styles.cell, styles.colCount]}>
              <Text style={styles.headerCellText}>Módulos</Text>
            </View>
            <View style={[styles.cell, styles.colActions]}>
              <Text style={[styles.headerCellText, styles.rightText]}>Acciones</Text>
            </View>
          </View>

          {/* Filas */}
          {designs.map((design, idx) => {
            const activeVer =
              design.versions.find((v) => v.id === design.activeVersionId) ||
              design.versions[0];
            const spacesCount = activeVer ? activeVer.spaces.length : 0;
            const totalModules = activeVer
              ? activeVer.spaces.reduce((acc, sp) => acc + sp.modules.length, 0)
              : 0;
            const statusMeta = getStatusBadge(activeVer?.status);
            const versionLabel = `v${(activeVer?.versionNumber ?? 1).toFixed(1)}`;
            const subtitle = [design.clientName, design.clientAddress]
              .filter(Boolean)
              .join(' · ');
            const isAlt = idx % 2 === 1;

            return (
              <View
                key={design.id}
                style={[styles.dataRow, isAlt && styles.dataRowAlt]}
                testID={`design-row-${design.id}`}
              >
                {/* Diseño / Cliente */}
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => onOpenDesign(design)}
                  style={[styles.cell, styles.colDesign, styles.designCellTouchable]}
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir diseño ${design.projectName}`}
                  testID={`design-row-open-${design.id}`}
                >
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {getInitials(design.clientName || design.projectName)}
                    </Text>
                  </View>
                  <View style={styles.designInfo}>
                    <Text style={styles.designName} numberOfLines={1}>
                      {design.projectName}
                    </Text>
                    <Text style={styles.designMeta} numberOfLines={1}>
                      {subtitle || 'Cliente por confirmar'}
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Versión */}
                <View style={[styles.cell, styles.colVersion]}>
                  <View style={styles.versionPill}>
                    <Text style={styles.versionPillText}>{versionLabel}</Text>
                  </View>
                </View>

                {/* Estado */}
                <View style={[styles.cell, styles.colStatus]}>
                  <Badge label={statusMeta.label} variant={statusMeta.variant} size="sm" />
                </View>

                {/* Espacios */}
                <View style={[styles.cell, styles.colCount]}>
                  <View style={styles.countPill}>
                    <Ionicons name="cube-outline" size={14} color={Colors.primaryHover} />
                    <Text style={styles.countPillText}>{spacesCount}</Text>
                  </View>
                </View>

                {/* Módulos */}
                <View style={[styles.cell, styles.colCount]}>
                  <View style={[styles.countPill, styles.modulesPill]}>
                    <Ionicons name="grid-outline" size={14} color={Colors.successDark} />
                    <Text style={[styles.countPillText, styles.modulesPillText]}>
                      {totalModules}
                    </Text>
                  </View>
                </View>

                {/* Acciones */}
                <View style={[styles.cell, styles.colActions, styles.actionsCell]}>
                  <TableRowActionsMenu
                    actions={[
                      {
                        key: 'open',
                        label: 'Abrir diseño',
                        icon: 'shapes-outline',
                        iosIcon: 'square.grid.2x2',
                        tone: 'primary',
                        badgeCount: spacesCount,
                        onPress: () => onOpenDesign(design),
                      },
                      ...(canManage
                        ? [
                            {
                              key: 'edit',
                              label: 'Editar datos',
                              icon: 'create-outline' as const,
                              iosIcon: 'pencil' as const,
                              onPress: () => onEditDesign(design),
                            },
                            {
                              key: 'delete',
                              label: 'Eliminar diseño',
                              icon: 'trash-outline' as const,
                              iosIcon: 'trash' as const,
                              destructive: true,
                              onPress: () => onDeleteDesign(design),
                            },
                          ]
                        : []),
                    ]}
                    accessibilityLabel={`Acciones para ${design.projectName}`}
                    testID={`design-row-actions-${design.id}`}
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
        itemLabelSingular="diseño"
        itemLabelPlural="diseños"
        testIDPrefix="designs"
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
  colDesign: {
    flex: 2.8,
    minWidth: 260,
  },
  colVersion: {
    flex: 0.7,
    minWidth: 80,
  },
  colStatus: {
    flex: 1,
    minWidth: 110,
  },
  colCount: {
    flex: 0.8,
    minWidth: 90,
  },
  colActions: {
    flex: 0.7,
    minWidth: 80,
  },
  designCellTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: Spacing.sm,
    minHeight: 52,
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
  designInfo: {
    flex: 1,
    minWidth: 0,
  },
  designName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  designMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  versionPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  versionPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
  },
  countPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  modulesPill: {
    backgroundColor: '#ECFDF5',
  },
  modulesPillText: {
    color: Colors.successDark,
  },
  actionsCell: {
    alignItems: 'flex-end',
  },
});
