// HU-02: Enlace público para captar prospectos.
import React from 'react';
import { View, Text, Modal, ScrollView, TouchableOpacity, StyleSheet, Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { Badge, Card, XStack } from '@/components/ui';
import { useCrmStore } from '@/stores/crm-store';
import { buildPublicQuoteLink } from '@/lib/api-config';

interface PublicCaptureModalProps {
  visible: boolean;
  onClose: () => void;
  onShowToast?: (message: string) => void;
}

export function PublicCaptureModal({ visible, onClose, onShowToast }: PublicCaptureModalProps) {
  const branches = useCrmStore((s) => s.branches);
  const defaultBranch = branches.find((b) => b.isDefault) ?? branches[0];
  const publicLink = buildPublicQuoteLink(defaultBranch?.id);

  const handleShareLink = async () => {
    try {
      await Share.share({
        message: `¡Hola! Solicita tu cotización de remodelación o construcción con nosotros directamente aquí: ${publicLink}`,
        url: publicLink,
        title: 'Formulario de Cotización Web - ObraFlow',
      });
    } catch {
      onShowToast?.('No se pudo abrir el menú de compartir');
    }
  };

  const handleCopyLink = async () => {
    try {
      await Clipboard.setStringAsync(publicLink);
      onShowToast?.('Enlace copiado al portapapeles');
    } catch {
      onShowToast?.('No se pudo copiar el enlace');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.sheetHeader}>
            <View style={styles.indicator} />
            <XStack style={styles.headerRow}>
              <View style={styles.headerTitles}>
                <Text style={styles.sheetTitle}>Captación Web de Prospectos</Text>
                <Text style={styles.sheetSubtitle}>
                  Conecta tus redes sociales y WhatsApp al CRM
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={styles.closeBtn}
                accessibilityRole="button"
                accessibilityLabel="Cerrar modal"
                testID="public-capture-close-btn"
              >
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </XStack>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Card del Enlace Público */}
            <Card elevated={false} style={styles.linkCard}>
              <XStack style={styles.badgeRow}>
                <Badge
                  label="ENLACE PÚBLICO ACTIVO"
                  variant="success"
                  size="sm"
                  icon={<View style={styles.liveDot} />}
                />
                <Text style={styles.badgeOrigin}>Canal: Web & Redes</Text>
              </XStack>

              <Text style={styles.linkInstruction}>
                Comparte este enlace en tu perfil de Instagram, biografía de TikTok, estados de
                WhatsApp o sitio web para recibir prospectos estructurados:
              </Text>

              <XStack style={styles.urlBox}>
                <Ionicons name="link" size={18} color={Colors.info} style={styles.urlIcon} />
                <Text style={styles.urlText} numberOfLines={1}>
                  {publicLink}
                </Text>
              </XStack>

              {/* Botones de acción del enlace */}
              <XStack style={styles.linkActions}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleCopyLink}
                  style={styles.actionBtn}
                  accessibilityLabel="Copiar enlace"
                  testID="copy-public-link-btn"
                >
                  <Ionicons name="copy-outline" size={18} color={Colors.secondary} />
                  <Text style={styles.actionBtnText}>Copiar Enlace</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleShareLink}
                  style={[styles.actionBtn, styles.actionBtnPrimary]}
                  accessibilityLabel="Compartir enlace"
                  testID="share-public-link-btn"
                >
                  <Ionicons name="share-social-outline" size={18} color={Colors.textInverse} />
                  <Text style={[styles.actionBtnText, styles.actionBtnTextInverse]}>
                    Compartir Enlace
                  </Text>
                </TouchableOpacity>
              </XStack>
            </Card>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xxl,
    borderTopRightRadius: Radii.xxl,
    maxHeight: '90%',
    ...Shadows.modal,
  },
  sheetHeader: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  indicator: {
    width: 44,
    height: 4,
    borderRadius: Radii.full,
    backgroundColor: Colors.borderMedium,
    alignSelf: 'center',
    marginBottom: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitles: {
    flex: 1,
    marginRight: Spacing.md,
  },
  sheetTitle: {
    ...Typography.headline,
    fontSize: 18,
    color: Colors.secondary,
  },
  sheetSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    minWidth: 48,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 40,
  },
  linkCard: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.lg,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: Radii.full,
    backgroundColor: Colors.success,
  },
  liveText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '800',
    color: Colors.successDark,
  },
  badgeOrigin: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
  },
  linkInstruction: {
    ...Typography.body,
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  urlBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    marginBottom: Spacing.md,
  },
  urlIcon: {
    marginRight: Spacing.xs,
  },
  urlText: {
    ...Typography.mono,
    color: Colors.info,
    flex: 1,
  },
  linkActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionBtn: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    paddingHorizontal: Spacing.sm,
  },
  actionBtnPrimary: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  actionBtnText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.secondary,
  },
  actionBtnTextInverse: {
    color: Colors.textInverse,
  },
});
