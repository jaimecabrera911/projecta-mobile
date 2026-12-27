// Etiqueta con icono de las filas de turnos; si recibe `onPress` es un enlace táctil.
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

const TONES = {
  warning: { bg: Colors.warningLight, fg: Colors.warningDark },
  success: { bg: Colors.successLight, fg: Colors.successDark },
  info: { bg: Colors.infoLight, fg: Colors.infoHover },
  neutral: { bg: Colors.surfaceSubtle, fg: Colors.textSecondary },
};

interface Props {
  label: string;
  tone?: keyof typeof TONES;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  onPress?: () => void;
  testID?: string;
}

export function Chip({ label, tone = 'neutral', icon, onPress, testID }: Props) {
  const { bg, fg } = TONES[tone];
  const content = (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      {icon ? <Ionicons name={icon} size={14} color={fg} /> : null}
      <Text style={[styles.text, { color: fg }]}>{label}</Text>
    </View>
  );
  if (!onPress) return <View testID={testID}>{content}</View>;
  return (
    <TouchableOpacity testID={testID} accessibilityRole="link" onPress={onPress} style={styles.touch}>
      {content}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  touch: { minHeight: 48, justifyContent: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.full,
  },
  text: { ...Typography.caption, fontWeight: '700', flexShrink: 1 },
});
