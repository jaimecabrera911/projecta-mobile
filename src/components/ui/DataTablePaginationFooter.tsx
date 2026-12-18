// src/components/ui/DataTablePaginationFooter.tsx
// Pie de paginación reutilizable para vistas DataTable:
// "Filas por página [10 v]  Mostrando 1–10 de 12 ítems" a la izquierda y "< 1 2 >" a la derecha.
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing } from '@/theme/tokens';
import { ActionSheetMenu } from './ActionSheetMenu';

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50];
const MAX_PAGE_BUTTONS = 5;

export interface DataTablePaginationFooterProps {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  itemLabelSingular?: string;
  itemLabelPlural?: string;
  pageSizeOptions?: number[];
  testIDPrefix?: string;
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: number) => void;
}

function visiblePages(current: number, totalPages: number): number[] {
  const end = Math.min(totalPages, Math.max(1, current - 2) + MAX_PAGE_BUTTONS - 1);
  const start = Math.max(1, end - MAX_PAGE_BUTTONS + 1);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

export function DataTablePaginationFooter({
  page,
  limit,
  total,
  totalPages,
  itemLabelSingular = 'ítem',
  itemLabelPlural = 'ítems',
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  testIDPrefix = 'datatable',
  onPageChange,
  onLimitChange,
}: DataTablePaginationFooterProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const startItem = total === 0 ? 0 : (safePage - 1) * limit + 1;
  const endItem = Math.min(total, safePage * limit);
  const atStart = safePage <= 1;
  const atEnd = safePage >= safeTotalPages;

  return (
    <View style={styles.footer} testID={`${testIDPrefix}-pagination-footer`}>
      <View style={styles.leftGroup}>
        <View style={styles.sizeGroup}>
          <Text style={styles.sizeLabel}>Filas por página:</Text>
          <ActionSheetMenu
            testID={`${testIDPrefix}-page-size`}
            title="Filas por página"
            accessibilityLabel="Cambiar filas por página"
            actions={pageSizeOptions.map((opt) => ({
              key: String(opt),
              label: `${opt} filas`,
              icon: opt === limit ? 'checkmark-circle' : 'ellipse-outline',
              onPress: () => onLimitChange(opt),
            }))}
            trigger={
              <View style={styles.select}>
                <Text style={styles.selectText}>{limit}</Text>
                <Ionicons name="chevron-down" size={14} color={Colors.textSecondary} />
              </View>
            }
          />
        </View>

        <Text style={styles.summary} testID={`${testIDPrefix}-pagination-summary`}>
          Mostrando {startItem}–{endItem} de {total}{' '}
          {total === 1 ? itemLabelSingular : itemLabelPlural}
        </Text>
      </View>

      <View style={styles.pager}>
        <TouchableOpacity
          onPress={() => onPageChange(safePage - 1)}
          disabled={atStart}
          style={[styles.pageBtn, atStart && styles.pageBtnDisabled]}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel="Página anterior"
          testID={`${testIDPrefix}-page-prev`}
        >
          <Ionicons name="chevron-back" size={16} color={atStart ? Colors.textLight : Colors.text} />
        </TouchableOpacity>

        {visiblePages(safePage, safeTotalPages).map((num) => {
          const current = num === safePage;
          return (
            <TouchableOpacity
              key={num}
              onPress={() => onPageChange(num)}
              style={[styles.pageBtn, current && styles.pageBtnActive]}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={`Página ${num}`}
              accessibilityState={{ selected: current }}
              testID={`${testIDPrefix}-page-num-${num}`}
            >
              <Text style={[styles.pageText, current && styles.pageTextActive]}>{num}</Text>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          onPress={() => onPageChange(safePage + 1)}
          disabled={atEnd}
          style={[styles.pageBtn, atEnd && styles.pageBtnDisabled]}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel="Página siguiente"
          testID={`${testIDPrefix}-page-next`}
        >
          <Ionicons name="chevron-forward" size={16} color={atEnd ? Colors.textLight : Colors.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  leftGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  sizeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  sizeLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    minWidth: 64,
    minHeight: 40,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    backgroundColor: Colors.surface,
  },
  selectText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  summary: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pageBtn: {
    minWidth: 40,
    minHeight: 40,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBtnDisabled: {
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  pageBtnActive: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  pageText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  pageTextActive: {
    color: Colors.textInverse,
  },
});
