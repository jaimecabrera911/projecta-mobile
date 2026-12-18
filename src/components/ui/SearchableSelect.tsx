import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { Input } from './Input';

export interface SearchableSelectOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  label: string;
  options: SearchableSelectOption[];
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  testID: string;
}

export function SearchableSelect({
  label,
  options,
  value,
  placeholder,
  onChange,
  disabled = false,
  testID,
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const selected = options.find((option) => option.value === value);
  const filtered = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase('es-CO');
    if (!normalized) return options;
    return options.filter((option) =>
      option.label.toLocaleLowerCase('es-CO').includes(normalized),
    );
  }, [options, search]);

  const open = () => {
    if (disabled) return;
    setSearch('');
    setIsOpen(true);
  };

  return (
    <View style={[styles.group, !label && styles.groupCompact, isOpen && styles.groupOpen]} testID={testID}>
      <Input
        label={label}
        value={isOpen ? search : (value ? (selected?.label ?? value) : '')}
        placeholder={isOpen && selected ? selected.label : placeholder}
        editable={!disabled}
        onFocus={open}
        onChangeText={(text) => {
          setSearch(text);
          setIsOpen(true);
        }}
        rightAccessory={
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Abrir opciones de ${label.toLocaleLowerCase('es-CO')}`}
            disabled={disabled}
            onPress={open}
            style={styles.iconButton}
            testID={`${testID}-trigger`}
          >
            <Ionicons
              name={isOpen ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={disabled ? Colors.textMuted : Colors.primaryHover}
            />
          </TouchableOpacity>
        }
        testID={`${testID}-input`}
      />

      {isOpen && !disabled ? (
        <View style={[styles.dropdown, !label && styles.dropdownCompact]} testID={`${testID}-dropdown`}>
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
                      setSearch(option.label);
                      setIsOpen(false);
                    }}
                    style={[styles.option, isSelected && styles.optionSelected]}
                    testID={`${testID}-option-${option.value}`}
                  >
                    <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                      {option.label}
                    </Text>
                    {isSelected ? (
                      <Ionicons name="checkmark" size={20} color={Colors.primaryHover} />
                    ) : null}
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: Spacing.md, position: 'relative', zIndex: 1 },
  groupCompact: { marginBottom: 0 },
  groupOpen: { zIndex: 20 },
  iconButton: {
    alignItems: 'center',
    height: 48,
    justifyContent: 'center',
    width: 44,
  },
  dropdown: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    borderWidth: 1,
    left: 0,
    marginTop: -Spacing.sm,
    maxHeight: 260,
    position: 'absolute',
    right: 0,
    top: 72,
    zIndex: 10,
    ...Shadows.card,
  },
  dropdownCompact: { top: 52 },
  options: { maxHeight: 258 },
  option: {
    alignItems: 'center',
    borderBottomColor: Colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 52,
    paddingHorizontal: Spacing.sm,
  },
  optionSelected: { backgroundColor: Colors.primaryLight },
  optionText: { ...Typography.body, color: Colors.text, flex: 1 },
  optionTextSelected: { color: Colors.primaryHover, fontWeight: '700' },
  empty: { ...Typography.body, color: Colors.textMuted, padding: Spacing.lg, textAlign: 'center' },
});
