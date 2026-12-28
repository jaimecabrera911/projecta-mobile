// Ventana para un formulario corto: título, cerrar y contenido con scroll.
import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

interface Props {
  title: string;
  visible: boolean;
  onClose: () => void;
  testID: string;
  children: React.ReactNode;
  maxWidth?: number;
}

export function FormModal({ title, visible, onClose, testID, children, maxWidth }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.card, maxWidth ? { maxWidth } : null]} testID={testID}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.close} accessibilityLabel="Cerrar" testID={`${testID}-close`}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', alignItems: 'center', padding: Spacing.md },
  card: { width: '100%', maxWidth: 480, maxHeight: '90%', backgroundColor: Colors.surface, borderRadius: Radii.xl, padding: Spacing.lg, ...Shadows.modal },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  title: { ...Typography.bodyBold, color: Colors.text, fontSize: 18, flex: 1 },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
