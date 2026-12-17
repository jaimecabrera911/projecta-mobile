// Hoja inferior de confirmación de salida: evita cerrar el turno por un toque accidental.
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { elapsedLabel } from '../format';

interface Props {
  visible: boolean;
  projectName: string;
  since: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmOutSheet({ visible, projectName, since, onCancel, onConfirm }: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel} testID="timeclock-confirm-backdrop" />
      <View style={styles.sheet} testID="timeclock-confirm-sheet">
        <Text style={styles.title}>¿Marcar salida?</Text>
        <Text style={styles.body}>
          {projectName ? `${projectName}. ` : ''}
          {since ? `Llevas ${elapsedLabel(since)} en este turno.` : 'Se cerrará tu turno actual.'}
        </Text>
        <View style={styles.actions}>
          <Button testID="timeclock-confirm-cancel" label="Seguir trabajando" variant="outline" size="lg" onPress={onCancel} style={{ flex: 1 }} />
          <Button testID="timeclock-confirm-ok" label="Marcar salida" variant="danger" size="lg" onPress={onConfirm} style={{ flex: 1 }} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.backdrop },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xxl,
    borderTopRightRadius: Radii.xxl,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  title: { ...Typography.headline, color: Colors.text },
  body: { ...Typography.body, color: Colors.textSecondary },
  actions: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.sm },
});
