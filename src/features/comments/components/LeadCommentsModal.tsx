import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ResponsiveModalSurface } from '@/components/ui/ResponsiveModalSurface';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import { CommentsThread } from './CommentsThread';

interface Props {
  visible: boolean;
  /** El id del prospecto es el id del trato en el API. */
  leadId: string | null;
  leadName: string;
  onClose: () => void;
}

export function LeadCommentsModal({ visible, leadId, leadName, onClose }: Props) {
  if (!visible || !leadId) return null;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <ResponsiveModalSurface>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" testID="lead-comments-modal">
          <View style={styles.header}>
            <Text style={styles.name} numberOfLines={2}>{leadName}</Text>
            <TouchableOpacity testID="lead-comments-close" accessibilityRole="button" accessibilityLabel="Cerrar comentarios" onPress={onClose} style={styles.close}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>
          <CommentsThread target={{ kind: 'deal', dealId: leadId }} testID="lead-comments" />
        </ScrollView>
      </ResponsiveModalSurface>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, gap: Spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  name: { ...Typography.title, color: Colors.text, flex: 1 },
  close: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
