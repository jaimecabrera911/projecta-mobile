// src/components/ui/DataTablePaginationFooter.tsx
// Pie de paginación reutilizable para vistas DataTable (resumen, filas por página y navegación).
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing } from '@/theme/tokens';
import { XStack } from './index';

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50];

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

export function DataTablePaginationFooter({
  page,
  limit,
  total,
  totalPages,
  itemLabelSingular = 'registro',
  itemLabelPlural = 'registros',
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  testIDPrefix = 'datatable',
  onPageChange,
  onLimitChange,
}: DataTablePaginationFooterProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const startItem = total === 0 ? 0 : (safePage - 1) * limit + 1;
  const endItem = Math.min(total, safePage * limit);

  const visiblePageNumbers = (() => {
    const pages: number[] = [];
    const maxButtons = 5;
    let start = Math.max(1, safePage - 2);
    const end = Math.min(safeTotalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  })();

  return (
    <View style={styles.paginationFooter} testID={`${testIDPrefix}-pagination-footer`}>
      <View style={styles.paginationInfoRow}>
        <Text style={styles.paginationSummary} testID={`${testIDPrefix}-pagination-summary`}>
          Mostrando {startItem}–{endItem} de {total}{' '}
          {total === 1 ? itemLabelSingular : itemLabelPlural}
        </Text>

        <XStack style={styles.pageSizeGroup}>
          <Text style={styles.pageSizeLabel}>Filas:</Text>
          {pageSizeOptions.map((opt) => {
            const active = limit === opt;
            return (
              <TouchableOpacity
                key={opt}
                onPress={() => onLimitChange(opt)}
                style={[styles.pageSizePill, active && styles.pageSizePillActive]}
                accessibilityRole="button"
                accessibilityLabel={`Mostrar ${opt} filas por página`}
                testID={`${testIDPrefix}-page-size-${opt}`}
              >
                <Text style={[styles.pageSizeText, active && styles.pageSizeTextActive]}>
                  {opt}
                </Text>
              </TouchableOpacity>
            );
          })}
        </XStack>
      </View>

      <XStack style={styles.pageControlsRow}>
        <TouchableOpacity
          onPress={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          style={[styles.pageNavBtn, safePage <= 1 && styles.pageNavBtnDisabled]}
          accessibilityRole="button"
          accessibilityLabel="Página anterior"
          testID={`${testIDPrefix}-page-prev`}
        >
          <Ionicons
            name="chevron-back"
            size={16}
            color={safePage <= 1 ? Colors.textLight : Colors.text}
          />
          <Text style={[styles.pageNavText, safePage <= 1 && styles.pageNavTextDisabled]}>
            Anterior
          </Text>
        </TouchableOpacity>

        <XStack style={styles.pageNumbersGroup}>
          {visiblePageNumbers.map((num) => {
            const isCurrent = num === safePage;
            return (
              <TouchableOpacity
                key={num}
                onPress={() => onPageChange(num)}
                style={[styles.pageNumBtn, isCurrent && styles.pageNumBtnActive]}
                accessibilityRole="button"
                accessibilityLabel={`Página ${num}`}
                testID={`${testIDPrefix}-page-num-${num}`}
              >
                <Text style={[styles.pageNumText, isCurrent && styles.pageNumTextActive]}>
                  {num}
                </Text>
              </TouchableOpacity>
            );
          })}
        </XStack>

        <TouchableOpacity
          onPress={() => onPageChange(safePage + 1)}
          disabled={safePage >= safeTotalPages}
          style={[
            styles.pageNavBtn,
            safePage >= safeTotalPages && styles.pageNavBtnDisabled,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Página siguiente"
          testID={`${testIDPrefix}-page-next`}
        >
          <Text
            style={[
              styles.pageNavText,
              safePage >= safeTotalPages && styles.pageNavTextDisabled,
            ]}
          >
            Siguiente
          </Text>
          <Ionicons
            name="chevron-forward"
            size={16}
            color={safePage >= safeTotalPages ? Colors.textLight : Colors.text}
          />
        </TouchableOpacity>
      </XStack>
    </View>
  );
}

const styles = StyleSheet.create({
  paginationFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  paginationInfoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.md,
  },
  paginationSummary: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  pageSizeGroup: {
    alignItems: 'center',
    gap: 4,
  },
  pageSizeLabel: {
    fontSize: 12.5,
    color: Colors.textMuted,
    marginRight: 2,
  },
  pageSizePill: {
    minWidth: 36,
    minHeight: 34,
    paddingHorizontal: 8,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageSizePillActive: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  pageSizeText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  pageSizeTextActive: {
    color: Colors.textInverse,
  },
  pageControlsRow: {
    alignItems: 'center',
    gap: 6,
  },
  pageNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  pageNavBtnDisabled: {
    backgroundColor: Colors.surfaceSubtle,
    borderColor: Colors.surfaceSubtle,
  },
  pageNavText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  pageNavTextDisabled: {
    color: Colors.textLight,
  },
  pageNumbersGroup: {
    alignItems: 'center',
    gap: 4,
  },
  pageNumBtn: {
    minWidth: 38,
    minHeight: 38,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageNumBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  pageNumText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  pageNumTextActive: {
    color: Colors.textInverse,
  },
});
