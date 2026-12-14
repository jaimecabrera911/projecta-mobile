// src/features/designs/components/GlbViewerModal.tsx
// Modal de pantalla completa para rotar, ampliar y explorar renders 3D (.glb).
import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { GlbViewer } from './GlbViewer';

export interface GlbViewerModalProps {
  visible: boolean;
  uri: string | null;
  title?: string;
  onClose: () => void;
}

export function GlbViewerModal({
  visible,
  uri,
  title = 'Render 3D (.glb)',
  onClose,
}: GlbViewerModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Ionicons name="cube" size={20} color={Colors.primary} />
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
          </View>
          <Text style={styles.hint}>
            Arrastra para rotar · Rueda/botones para ampliar · Clic derecho para mover
          </Text>
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
            accessibilityLabel="Cerrar visor 3D"
            testID="glb-viewer-close-btn"
          >
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.canvasWrap}>
          {uri && (
            <GlbViewer
              uri={uri}
              requiresAuth={uri.startsWith('/designs/') || uri.startsWith('/crm/')}
              interactive
              showControls
              testID="glb-modal-viewer"
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  title: {
    ...Typography.bodyBold,
    color: '#FFFFFF',
  },
  hint: {
    ...Typography.caption,
    color: '#94A3B8',
    flex: 1,
    textAlign: 'center',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  canvasWrap: {
    flex: 1,
  },
});
