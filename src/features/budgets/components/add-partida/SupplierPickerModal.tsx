// Selector múltiple de proveedores. Replica el patrón de SearchableSelect: panel en Modal transparente
// anclado al disparador con measureInWindow, búsqueda interna, cierre con backdrop/Escape y filas >= 48dp.
import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
  type HostInstance,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { Hub } from '@/features/catalog/components/hub/hub-theme';
import { supplierCategoryLabel, type Supplier } from '@/lib/supplier-api';
import type { AssignedSupplier } from './types';

interface SupplierPickerModalProps {
  selected: AssignedSupplier[];
  suppliers: Supplier[];
  onChange: (next: AssignedSupplier[]) => void;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  canBrowse: boolean;
  disabled?: boolean;
  testID: string;
}

const PANEL_MAX_HEIGHT = 360;
const GAP = 4;

type Anchor = { x: number; y: number; w: number; h: number };

export function SupplierPickerModal({
  selected,
  suppliers,
  onChange,
  loading = false,
  error = null,
  onRetry,
  canBrowse,
  disabled = false,
  testID,
}: SupplierPickerModalProps) {
  const triggerRef = useRef<HostInstance>(null);
  const { width: winW, height: winH } = useWindowDimensions();
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<AssignedSupplier[]>([]);

  const isOpen = anchor !== null;

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('es-CO');
    if (!q) return suppliers;
    return suppliers.filter((s) => {
      const label = supplierCategoryLabel(s).toLocaleLowerCase('es-CO');
      return (
        s.name.toLocaleLowerCase('es-CO').includes(q) || label.includes(q)
      );
    });
  }, [suppliers, search]);

  if (!canBrowse) {
    return (
      <Text style={styles.noAccess}>
        Tu rol no tiene acceso al directorio de proveedores.
      </Text>
    );
  }

  const open = () => {
    if (disabled) return;
    triggerRef.current?.measureInWindow((x, y, w, h) => {
      setSearch('');
      setDraft(selected);
      setAnchor({ x, y, w, h });
    });
  };

  const close = () => setAnchor(null);

  const confirm = () => {
    onChange(draft);
    close();
  };

  const isDraftSelected = (id: string) => draft.some((s) => s.id === id);

  const toggle = (supplier: Supplier) => {
    setDraft((prev) => {
      if (prev.some((s) => s.id === supplier.id)) {
        return prev.filter((s) => s.id !== supplier.id);
      }
      return [
        ...prev,
        { id: supplier.id, name: supplier.name, category: supplierCategoryLabel(supplier) },
      ];
    });
  };

  let panelStyle: {
    left: number;
    width: number;
    top?: number;
    bottom?: number;
    maxHeight: number;
  } | null = null;
  if (anchor) {
    const width = Math.min(Math.max(anchor.w, 300), winW - 2 * Spacing.sm);
    const left = Math.max(Spacing.sm, Math.min(anchor.x, winW - width - Spacing.sm));
    const below = winH - (anchor.y + anchor.h) - GAP - Spacing.sm;
    const above = anchor.y - GAP - Spacing.sm;
    panelStyle =
      below >= 220 || below >= above
        ? {
            left,
            width,
            top: anchor.y + anchor.h + GAP,
            maxHeight: Math.min(PANEL_MAX_HEIGHT, Math.max(180, below)),
          }
        : {
            left,
            width,
            bottom: winH - anchor.y + GAP,
            maxHeight: Math.min(PANEL_MAX_HEIGHT, Math.max(180, above)),
          };
  }

  return (
    <View testID={testID}>
      <View ref={triggerRef} collapsable={false}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={
            selected.length > 0
              ? `Agregar otro proveedor. ${selected.length} seleccionados.`
              : 'Agregar proveedor'
          }
          accessibilityState={{ expanded: isOpen, disabled }}
          disabled={disabled}
          onPress={open}
          style={[styles.trigger, isOpen && styles.triggerOpen, disabled && styles.triggerDisabled]}
          testID={`${testID}-trigger`}
        >
          <Ionicons
            name="add-circle-outline"
            size={20}
            color={disabled ? Colors.textMuted : Hub.clay}
          />
          <Text style={[styles.triggerText, disabled && styles.triggerTextDisabled]}>
            {selected.length > 0 ? 'Agregar otro proveedor' : 'Agregar proveedor'}
          </Text>
          <Ionicons
            name={isOpen ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={Colors.textSecondary}
          />
        </TouchableOpacity>
      </View>

      <Modal visible={isOpen} transparent animationType="none" onRequestClose={close}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityLabel="Cerrar proveedores"
          testID={`${testID}-backdrop`}
        />
        {panelStyle && (
          <View style={[styles.panel, panelStyle]} testID={`${testID}-dropdown`}>
            <View style={styles.searchRow}>
              <Ionicons name="search" size={18} color={Colors.textMuted} />
              <TextInput
                autoFocus
                value={search}
                onChangeText={setSearch}
                placeholder="Buscar proveedor por nombre o categoría"
                placeholderTextColor={Colors.textMuted}
                style={styles.searchInput}
                accessibilityLabel="Buscar proveedor"
                testID={`${testID}-search`}
              />
              {search.length > 0 ? (
                <TouchableOpacity
                  onPress={() => setSearch('')}
                  style={styles.searchClear}
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar búsqueda de proveedores"
                  testID={`${testID}-search-clear`}
                >
                  <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={styles.options}
              testID={`${testID}-options`}
            >
              {loading ? (
                <View style={styles.stateBox}>
                  <ActivityIndicator size="small" color={Hub.clay} />
                  <Text style={styles.stateText}>Cargando proveedores...</Text>
                </View>
              ) : error ? (
                <View style={styles.stateBox}>
                  <Text style={styles.errorText}>{error}</Text>
                  {onRetry ? (
                    <TouchableOpacity
                      onPress={onRetry}
                      style={styles.retryBtn}
                      accessibilityRole="button"
                      testID={`${testID}-retry`}
                    >
                      <Text style={styles.retryText}>Reintentar</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : filtered.length === 0 ? (
                <Text style={styles.empty}>
                  {suppliers.length === 0
                    ? 'No hay proveedores registrados.'
                    : 'No hay resultados para tu búsqueda.'}
                </Text>
              ) : (
                filtered.map((supplier) => {
                  const isSelected = isDraftSelected(supplier.id);
                  return (
                    <TouchableOpacity
                      key={supplier.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isSelected }}
                      accessibilityLabel={`${supplier.name}, ${supplierCategoryLabel(supplier)}`}
                      onPress={() => toggle(supplier)}
                      style={[styles.option, isSelected && styles.optionSelected]}
                      testID={`${testID}-option-${supplier.id}`}
                    >
                      <Ionicons
                        name={isSelected ? 'checkbox' : 'square-outline'}
                        size={22}
                        color={isSelected ? Hub.clay : Colors.textMuted}
                      />
                      <View style={styles.optionTextGroup}>
                        <Text
                          style={[styles.optionText, isSelected && styles.optionTextSelected]}
                          numberOfLines={1}
                        >
                          {supplier.name}
                        </Text>
                        <Text style={styles.optionMeta} numberOfLines={1}>
                          {supplierCategoryLabel(supplier)}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>

            <View style={styles.footerRow}>
              <TouchableOpacity
                onPress={() => setDraft([])}
                disabled={draft.length === 0}
                style={[styles.clearBtn, draft.length === 0 && styles.clearBtnDisabled]}
                accessibilityRole="button"
                accessibilityLabel="Quitar todos los proveedores"
                testID={`${testID}-clear`}
              >
                <Text
                  style={[styles.clearBtnText, draft.length === 0 && styles.clearBtnTextDisabled]}
                >
                  Limpiar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={confirm}
                style={styles.confirmBtn}
                accessibilityRole="button"
                accessibilityLabel={`Confirmar ${draft.length} proveedores`}
                testID={`${testID}-confirm`}
              >
                <Text style={styles.confirmBtnText}>Listo ({draft.length})</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  noAccess: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  trigger: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.borderMedium,
    backgroundColor: Colors.surface,
  },
  triggerOpen: {
    borderColor: Hub.clay,
    borderStyle: 'solid',
    backgroundColor: Hub.clayTint,
  },
  triggerDisabled: {
    backgroundColor: Colors.surfaceSubtle,
    borderColor: Colors.border,
  },
  triggerText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
    flex: 1,
  },
  triggerTextDisabled: {
    color: Colors.textSecondary,
  },
  panel: {
    position: 'absolute',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    borderWidth: 1,
    overflow: 'hidden',
    ...Shadows.modal,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  searchInput: {
    ...Typography.body,
    color: Colors.text,
    flex: 1,
    minHeight: 44,
    ...(Platform.OS === 'web'
      ? ({ outlineStyle: 'none', outlineWidth: 0, boxShadow: 'none' } as object)
      : null),
  },
  searchClear: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  options: {
    flexGrow: 0,
    flexShrink: 1,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 52,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  optionSelected: {
    backgroundColor: Hub.clayTint,
  },
  optionTextGroup: {
    flex: 1,
    minWidth: 0,
  },
  optionText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  optionTextSelected: {
    color: Hub.clayText,
  },
  optionMeta: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  stateBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    padding: Spacing.lg,
  },
  stateText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.dangerDark,
    textAlign: 'center',
  },
  retryBtn: {
    minHeight: 48,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    backgroundColor: Colors.surface,
  },
  retryText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Hub.clayText,
  },
  empty: {
    ...Typography.body,
    color: Colors.textSecondary,
    padding: Spacing.lg,
    textAlign: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  clearBtn: {
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  clearBtnDisabled: {
    backgroundColor: Colors.surfaceSubtle,
  },
  clearBtnText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  clearBtnTextDisabled: {
    color: Colors.textSecondary,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.md,
    backgroundColor: Hub.clay,
  },
  confirmBtnText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.textInverse,
  },
});
