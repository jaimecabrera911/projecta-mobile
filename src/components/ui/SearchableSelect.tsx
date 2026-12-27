// Selector con búsqueda. El panel de opciones se abre en un Modal anclado al campo (medido con
// measureInWindow), nunca dentro del flujo del formulario: en react-native-web cada View crea su propio
// contexto de apilamiento, así que un panel `position: absolute` queda tapado por los campos siguientes.
import { matchesSearch } from '@/lib/search';
import React, { useMemo, useRef, useState } from 'react';
import {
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

export interface SearchableSelectOption {
  value: string;
  label: string;
  /** Segunda línea; también se busca en ella. */
  description?: string;
}

/** Acción fija bajo la lista, por ejemplo crear lo que no se encontró. Recibe lo escrito. */
export interface SearchableSelectAction {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: (query: string) => string;
  onPress: (query: string) => void;
}

interface SearchableSelectProps {
  label: string;
  options: SearchableSelectOption[];
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  testID: string;
  actions?: SearchableSelectAction[];
  searchPlaceholder?: string;
}

const PANEL_MAX_HEIGHT = 320;
const GAP = 4;

type Anchor = { x: number; y: number; w: number; h: number };

export function SearchableSelect({
  label,
  options,
  value,
  placeholder,
  onChange,
  disabled = false,
  testID,
  actions,
  searchPlaceholder,
}: SearchableSelectProps) {
  const triggerRef = useRef<HostInstance>(null);
  const { width: winW, height: winH } = useWindowDimensions();
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [search, setSearch] = useState('');
  const isOpen = anchor !== null;
  const selected = options.find((option) => option.value === value);
  const filtered = useMemo(() => {
    return options.filter((option) => matchesSearch(search, option.label, option.description));
  }, [options, search]);

  const open = () => {
    if (disabled) return;
    triggerRef.current?.measureInWindow((x, y, w, h) => {
      setSearch('');
      setAnchor({ x, y, w, h });
    });
  };
  const close = () => setAnchor(null);

  // Debajo del campo si cabe; si no, arriba. Nunca fuera de la pantalla.
  let panelStyle: { left: number; width: number; top?: number; bottom?: number; maxHeight: number } | null = null;
  if (anchor) {
    const width = Math.min(anchor.w, winW - 2 * Spacing.sm);
    const left = Math.max(Spacing.sm, Math.min(anchor.x, winW - width - Spacing.sm));
    const below = winH - (anchor.y + anchor.h) - GAP - Spacing.sm;
    const above = anchor.y - GAP - Spacing.sm;
    panelStyle =
      below >= Math.min(PANEL_MAX_HEIGHT, 220) || below >= above
        ? { left, width, top: anchor.y + anchor.h + GAP, maxHeight: Math.min(PANEL_MAX_HEIGHT, Math.max(140, below)) }
        : { left, width, bottom: winH - anchor.y + GAP, maxHeight: Math.min(PANEL_MAX_HEIGHT, Math.max(140, above)) };
  }

  const shownText = value ? (selected?.label ?? value) : '';

  return (
    <View style={[styles.group, !label && styles.groupCompact]} testID={testID}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View ref={triggerRef} collapsable={false}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`${label || placeholder}: ${shownText || 'sin selección'}`}
          accessibilityState={{ expanded: isOpen, disabled }}
          disabled={disabled}
          onPress={open}
          style={[styles.field, isOpen && styles.fieldOpen, disabled && styles.fieldDisabled]}
          testID={`${testID}-trigger`}
        >
          <Text
            style={[styles.fieldText, !shownText && styles.fieldPlaceholder]}
            numberOfLines={1}
            testID={`${testID}-input`}
          >
            {shownText || placeholder}
          </Text>
          <Ionicons
            name={isOpen ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={disabled ? Colors.textMuted : Colors.primaryHover}
          />
        </TouchableOpacity>
      </View>

      <Modal visible={isOpen} transparent animationType="none" onRequestClose={close}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityLabel="Cerrar opciones"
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
                placeholder={searchPlaceholder ?? (selected ? selected.label : placeholder)}
                placeholderTextColor={Colors.textMuted}
                style={styles.searchInput}
                accessibilityLabel={`Buscar en ${label || placeholder}`}
                testID={`${testID}-search`}
              />
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" style={styles.options}>
              {filtered.length === 0 ? (
                <Text style={styles.empty}>No hay resultados para tu búsqueda.</Text>
              ) : (
                filtered.map((option) => {
                  const isSelected = option.value === value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => {
                        onChange(option.value);
                        close();
                      }}
                      style={[styles.option, isSelected && styles.optionSelected]}
                      testID={`${testID}-option-${option.value}`}
                    >
                      <View style={styles.optionBody}>
                        <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                          {option.label}
                        </Text>
                        {option.description ? <Text style={styles.optionSub}>{option.description}</Text> : null}
                      </View>
                      {isSelected ? (
                        <Ionicons name="checkmark" size={20} color={Colors.primaryHover} />
                      ) : null}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
            {actions?.map((action) => (
              <TouchableOpacity
                key={action.key}
                style={styles.action}
                accessibilityRole="button"
                onPress={() => {
                  close();
                  action.onPress(search.trim());
                }}
                testID={`${testID}-action-${action.key}`}
              >
                <Ionicons name={action.icon} size={20} color={Colors.primaryHover} />
                <Text style={styles.actionText} numberOfLines={1}>{action.label(search.trim())}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: Spacing.md },
  groupCompact: { marginBottom: 0 },
  label: { ...Typography.bodyBold, color: Colors.text, fontSize: 13, marginBottom: Spacing.xs },
  field: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: Spacing.sm,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
  },
  fieldOpen: { borderColor: Colors.primary },
  fieldDisabled: { backgroundColor: Colors.surfaceSubtle },
  fieldText: { ...Typography.body, color: Colors.text, flex: 1 },
  fieldPlaceholder: { color: Colors.textMuted },
  panel: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'absolute',
    ...Shadows.modal,
  },
  searchRow: {
    alignItems: 'center',
    borderBottomColor: Colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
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
  options: { flexGrow: 0 },
  option: {
    alignItems: 'center',
    borderBottomColor: Colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: Spacing.md,
  },
  optionSelected: { backgroundColor: Colors.primaryLight },
  optionBody: { flex: 1, paddingVertical: Spacing.xs },
  optionText: { ...Typography.body, color: Colors.text },
  optionSub: { ...Typography.caption, color: Colors.textSecondary },
  action: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 48, paddingHorizontal: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.primaryLight },
  actionText: { ...Typography.bodyBold, color: Colors.primaryHover, flex: 1 },
  optionTextSelected: { color: Colors.primaryHover, fontWeight: '700' },
  empty: { ...Typography.body, color: Colors.textMuted, padding: Spacing.lg, textAlign: 'center' },
});
