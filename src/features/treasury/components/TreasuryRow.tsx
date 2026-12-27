// Fila de un medio o una cuenta, con editar, activar y eliminar (con confirmación).
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

interface Props {
  title: string;
  subtitle: string;
  active: boolean;
  onEdit?: () => void;
  onToggle?: () => void;
  onDelete?: () => void;
  testID: string;
}

export function TreasuryRow({ title, subtitle, active, onEdit, onToggle, onDelete, testID }: Props) {
  const [confirming, setConfirming] = useState(false);
  const action = (key: string, icon: keyof typeof Ionicons.glyphMap, label: string, onPress: () => void, color: string = Colors.primaryHover) => (
    <TouchableOpacity style={styles.action} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label} ${title}`} testID={`${testID}-${key}`}>
      <Ionicons name={icon} size={20} color={color} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.row} testID={testID}>
      <View style={styles.body}>
        <Text style={[styles.title, !active && styles.off]}>{title}</Text>
        <Text style={styles.subtitle}>
          {confirming ? 'Confirma para eliminar de forma definitiva.' : `${active ? 'Activo' : 'Inactivo'} · ${subtitle}`}
        </Text>
      </View>
      {confirming ? (
        <>
          {action('confirm', 'checkmark', 'Confirmar eliminación de', () => { setConfirming(false); onDelete?.(); }, Colors.danger)}
          {action('cancel', 'close', 'Cancelar eliminación de', () => setConfirming(false))}
        </>
      ) : (
        <>
          {onEdit && action('edit', 'pencil', 'Editar', onEdit)}
          {onToggle && action('toggle', active ? 'pause-circle-outline' : 'play-circle-outline', active ? 'Desactivar' : 'Activar', onToggle)}
          {onDelete && action('delete', 'trash-outline', 'Eliminar', () => setConfirming(true), Colors.danger)}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.md, paddingLeft: Spacing.md },
  body: { flex: 1, paddingVertical: Spacing.xs },
  title: { ...Typography.bodyBold, color: Colors.text },
  off: { color: Colors.textMuted },
  subtitle: { ...Typography.caption, color: Colors.textSecondary },
  action: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
