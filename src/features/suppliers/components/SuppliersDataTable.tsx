// src/features/suppliers/components/SuppliersDataTable.tsx
// Directorio de proveedores en formato tabla con paginación en cliente y acciones por fila.
import React from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { DataTablePaginationFooter } from "@/components/ui/DataTablePaginationFooter";
import {
  TableRowActionsMenu,
  type TableRowAction,
} from "@/components/ui/TableRowActionsMenu";
import { usePagination } from "@/hooks/use-pagination";
import { supplierCategoryLabel, type Supplier } from "@/lib/supplier-api";
import { Colors, Radii, Spacing, Typography } from "@/theme/tokens";

const WIDE_BREAKPOINT = 720;
const XWIDE_BREAKPOINT = 1040;

export interface SuppliersDataTableProps {
  suppliers: Supplier[];
  /** Cambia cuando cambian búsqueda o filtros: vuelve a la página 1. */
  resetKey: string;
  /** Puede editar y eliminar proveedores. */
  canManage: boolean;
  onOpen: (supplier: Supplier) => void;
  onEdit: (supplier: Supplier) => void;
  onDelete: (supplier: Supplier) => void;
  onWhatsApp: (phone?: string) => void;
}

function documentLine(s: Supplier): string {
  return s.taxId ? `${s.documentType ?? "Doc"}: ${s.taxId}` : "Sin documento";
}

function locationLine(s: Supplier): string {
  return (
    [s.cityName, s.departmentName].filter(Boolean).join(", ") || "Sin ubicación"
  );
}

function narrowContactLine(s: Supplier): string {
  return [s.phone, s.email].filter(Boolean).join(" · ") || "Sin contacto";
}

function rowActions(
  s: Supplier,
  {
    canManage,
    onEdit,
    onDelete,
    onWhatsApp,
  }: Pick<
    SuppliersDataTableProps,
    "canManage" | "onEdit" | "onDelete" | "onWhatsApp"
  >,
): TableRowAction[] {
  const actions: TableRowAction[] = [];
  if (s.phone) {
    actions.push({
      key: "whatsapp",
      label: "WhatsApp",
      icon: "logo-whatsapp",
      tone: "success",
      onPress: () => onWhatsApp(s.phone),
    });
  }
  if (canManage) {
    actions.push({
      key: "edit",
      label: "Editar",
      icon: "create-outline",
      tone: "primary",
      onPress: () => onEdit(s),
    });
    actions.push({
      key: "delete",
      label: "Eliminar",
      icon: "trash-outline",
      tone: "danger",
      destructive: true,
      onPress: () => onDelete(s),
    });
  }
  return actions;
}

export function SuppliersDataTable({
  suppliers,
  resetKey,
  canManage,
  onOpen,
  onEdit,
  onDelete,
  onWhatsApp,
}: SuppliersDataTableProps) {
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;
  const xwide = width >= XWIDE_BREAKPOINT;
  const pagination = usePagination(suppliers, { resetKey });

  return (
    <View style={styles.table} testID="suppliers-table">
      <View style={styles.thead}>
        <Text style={[styles.th, styles.colName]}>Proveedor</Text>
        {wide && <Text style={[styles.th, styles.colCategory]}>Categoría</Text>}
        {xwide && (
          <Text style={[styles.th, styles.colLocation]}>Ubicación</Text>
        )}
        {wide && <Text style={[styles.th, styles.colContact]}>Contacto</Text>}
        <Text style={[styles.th, styles.colProducts]}>Productos</Text>
        {wide && <Text style={[styles.th, styles.colStatus]}>Estado</Text>}
        <Text style={[styles.th, styles.colActions, styles.thRight]}>
          Acciones
        </Text>
      </View>

      {pagination.pageItems.map((sup, index) => {
        const actions = rowActions(sup, {
          canManage,
          onEdit,
          onDelete,
          onWhatsApp,
        });
        return (
          <View
            key={sup.id}
            style={[
              styles.row,
              index % 2 === 1 && styles.rowAlt,
              !sup.isActive && styles.rowInactive,
            ]}
          >
            <TouchableOpacity
              style={styles.rowMain}
              onPress={() => onOpen(sup)}
              accessibilityRole="button"
              accessibilityLabel={`Proveedor ${sup.name}`}
              testID={`supplier-row-${sup.id}`}
            >
              <View style={styles.colName}>
                <Text style={styles.name} numberOfLines={1}>
                  {sup.tradeName ? `${sup.name} · ${sup.tradeName}` : sup.name}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {wide
                    ? documentLine(sup)
                    : `${supplierCategoryLabel(sup)} · ${narrowContactLine(sup)}`}
                </Text>
              </View>

              {wide && (
                <View style={styles.colCategory}>
                  <View style={styles.categoryTag}>
                    <Text style={styles.categoryText} numberOfLines={1}>
                      {supplierCategoryLabel(sup)}
                    </Text>
                  </View>
                </View>
              )}

              {xwide && (
                <Text
                  style={[styles.meta, styles.colLocation]}
                  numberOfLines={2}
                >
                  {locationLine(sup)}
                </Text>
              )}

              {wide && (
                <View style={styles.colContact}>
                  <Text style={styles.cellText} numberOfLines={1}>
                    {sup.phone || "Sin teléfono"}
                  </Text>
                  <Text style={styles.meta} numberOfLines={1}>
                    {sup.email || "Sin correo"}
                  </Text>
                </View>
              )}

              <View style={styles.colProducts}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{sup.offeringsCount}</Text>
                </View>
              </View>

              {wide && (
                <View style={styles.colStatus}>
                  <View
                    style={[
                      styles.statusTag,
                      sup.isActive ? styles.statusOn : styles.statusOff,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        sup.isActive
                          ? styles.statusTextOn
                          : styles.statusTextOff,
                      ]}
                    >
                      {sup.isActive ? "Activo" : "Inactivo"}
                    </Text>
                  </View>
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.colActions}>
              <TableRowActionsMenu
                actions={actions}
                testID={`supplier-actions-${sup.id}`}
              />
            </View>
          </View>
        );
      })}

      <DataTablePaginationFooter
        page={pagination.page}
        limit={pagination.limit}
        total={pagination.total}
        totalPages={pagination.totalPages}
        itemLabelSingular="proveedor"
        itemLabelPlural="proveedores"
        testIDPrefix="suppliers"
        onPageChange={pagination.setPage}
        onLimitChange={pagination.setLimit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
    backgroundColor: Colors.surface,
  },
  thead: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    minHeight: 44,
    backgroundColor: Colors.secondary,
  },
  th: { ...Typography.caption, fontWeight: "700", color: Colors.textInverse },
  thRight: { textAlign: "right" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    minHeight: 64,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  rowMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    minHeight: 64,
    minWidth: 0,
  },
  rowAlt: { backgroundColor: Colors.background },
  rowInactive: { opacity: 0.6 },
  colName: { flex: 3, minWidth: 0 },
  colCategory: { flex: 2, minWidth: 0, alignItems: "flex-start" },
  colLocation: { flex: 2, minWidth: 0 },
  colContact: { flex: 3, minWidth: 0 },
  colProducts: { flex: 1, minWidth: 64, alignItems: "flex-start" },
  colStatus: { flex: 1, minWidth: 80, alignItems: "flex-start" },
  colActions: {
    minWidth: 132,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  name: { ...Typography.bodyBold, color: Colors.secondary },
  meta: { ...Typography.caption, color: Colors.textSecondary },
  cellText: { ...Typography.caption, fontWeight: "600", color: Colors.text },
  categoryTag: {
    maxWidth: "100%",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceSubtle,
  },
  categoryText: {
    ...Typography.caption,
    fontWeight: "600",
    color: Colors.textSecondary,
  },
  badge: {
    minWidth: 28,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
  },
  badgeText: {
    ...Typography.caption,
    fontWeight: "700",
    color: Colors.primary,
  },
  statusTag: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  statusOn: { backgroundColor: Colors.successLight },
  statusOff: { backgroundColor: Colors.surfaceSubtle },
  statusText: { ...Typography.caption, fontWeight: "700" },
  statusTextOn: { color: Colors.successDark },
  statusTextOff: { color: Colors.textSecondary },
});
