// src/components/ui/SelectChip.tsx
import React from 'react';
import {
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';

export interface ChipOption<T = string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

export interface SelectChipProps<T = string> {
  options: ChipOption<T>[];
  selectedValue: T;
  onSelect: (value: T) => void;
  label?: string;
  containerStyle?: StyleProp<ViewStyle>;
  scrollable?: boolean;
  testID?: string;
}

export function SelectChip<T extends string = string>({
  options,
  selectedValue,
  onSelect,
  label,
  containerStyle,
  scrollable = true,
  testID,
}: SelectChipProps<T>) {
  const renderChips = () =>
    options.map((option) => {
      const isSelected = option.value === selectedValue;
      return (
        <TouchableOpacity
          key={String(option.value)}
          testID={testID ? `${testID}-${String(option.value)}` : undefined}
          accessibilityRole="button"
          accessibilityState={{ selected: isSelected }}
          activeOpacity={0.75}
          onPress={() => onSelect(option.value)}
          style={[styles.chip, isSelected ? styles.chipSelected : styles.chipUnselected]}
        >
          {option.icon && <View style={styles.iconContainer}>{option.icon}</View>}
          <Text style={[styles.chipText, isSelected ? styles.chipTextSelected : styles.chipTextUnselected]}>
            {option.label}
          </Text>
        </TouchableOpacity>
      );
    });

  return (
    <View testID={testID} style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      {scrollable ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContainer}
        >
          {renderChips()}
        </ScrollView>
      ) : (
        <View style={styles.wrapContainer}>{renderChips()}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  label: {
    ...Typography.bodyBold,
    color: Colors.text,
    fontSize: 13,
    marginBottom: Spacing.xs,
  },
  scrollContainer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  wrapContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radii.full,
    borderWidth: 1.5,
  },
  chipSelected: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  chipUnselected: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
  },
  iconContainer: {
    marginRight: Spacing.xs + 2,
  },
  chipText: {
    ...Typography.caption,
    fontWeight: '700',
  },
  chipTextSelected: {
    color: Colors.primaryHover,
  },
  chipTextUnselected: {
    color: Colors.textSecondary,
  },
});
