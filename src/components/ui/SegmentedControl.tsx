// Control segmentado para elegir una entre pocas opciones.
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

export interface Segment<T extends string> {
  value: T;
  label: string;
  /** Colores del segmento elegido; por defecto, los de marca. */
  tone?: { background: string; text: string };
}

interface Props<T extends string> {
  options: Segment<T>[];
  value: T | null;
  onChange: (value: T) => void;
  testID: string;
}

export function SegmentedControl<T extends string>({ options, value, onChange, testID }: Props<T>) {
  return (
    <View style={styles.track} testID={testID} accessibilityRole="radiogroup">
      {options.map((option) => {
        const selected = option.value === value;
        const tone = option.tone ?? { background: Colors.surface, text: Colors.primaryHover };
        return (
          <TouchableOpacity
            key={option.value}
            style={[styles.segment, selected && { backgroundColor: tone.background }]}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            testID={`${testID}-${option.value}`}
          >
            <Text style={[styles.text, selected && { color: tone.text }]}>{option.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', alignSelf: 'flex-start', gap: 2, padding: 2, borderRadius: Radii.lg, backgroundColor: Colors.surfaceSubtle },
  segment: { minHeight: 48, justifyContent: 'center', paddingHorizontal: Spacing.md, borderRadius: Radii.md },
  text: { ...Typography.bodyBold, color: Colors.textSecondary },
});
