// src/features/daily-logs/components/DailyLogDetailModal.tsx
// Modal de detalle completo de una entrada de Bitácora Diaria.
import React from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage';
import { Button } from '@/components/ui/Button';
import type { DailyLogEntry } from '@/stores/daily-log-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { downloadActPdf } from '@/features/delivery/api';
import { errorMessage } from '@/lib/error-message';
import { notify } from '@/lib/notify';

export interface DailyLogDetailModalProps {
  visible: boolean;
  log: DailyLogEntry | null;
  canEdit: boolean;
  onClose: () => void;
  onEdit: (log: DailyLogEntry) => void;
  onToggleVisibility: (log: DailyLogEntry) => void;
  onSelectPhoto: (url: string) => void;
}

function getWeatherLabel(weather: DailyLogEntry['weather']): string {
  switch (weather) {
    case 'sunny':
      return 'Soleado';
    case 'rainy':
      return 'Lluvioso';
    case 'cloudy':
      return 'Nublado';
  }
}

export function DailyLogDetailModal({
  visible,
  log,
  canEdit,
  onClose,
  onEdit,
  onToggleVisibility,
  onSelectPhoto,
}: DailyLogDetailModalProps) {
  if (!log) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} testID="daily-log-detail-modal">
          <View style={styles.header}>
            <View style={styles.headerIcon}>
              <Ionicons
                name={
                  log.weather === 'sunny'
                    ? 'sunny'
                    : log.weather === 'rainy'
                      ? 'rainy'
                      : 'cloud'
                }
                size={22}
                color={log.weather === 'sunny' ? '#D97706' : '#2563EB'}
              />
            </View>
            <View style={styles.headerTexts}>
              <Text style={styles.title}>Bitácora del {log.date}</Text>
              <Text style={styles.subtitle}>
                Registrado por {log.author_name} ({log.author_role})
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityLabel="Cerrar detalle"
              testID="daily-log-detail-close-btn"
            >
              <Ionicons name="close" size={22} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.metaGrid}>
              <View style={styles.metaCard}>
                <Text style={styles.metaLabel}>CLIMA</Text>
                <Text style={styles.metaValue}>{getWeatherLabel(log.weather)}</Text>
              </View>
              <View style={styles.metaCard}>
                <Text style={styles.metaLabel}>PERSONAL</Text>
                <Text style={styles.metaValue}>
                  {log.officials_count} Of. · {log.helpers_count} Ay. (Total: {log.total_workers})
                </Text>
              </View>
            </View>

            <View style={styles.visRow}>
              <View
                style={[
                  styles.visPill,
                  log.visible_to_client ? styles.visPublic : styles.visPrivate,
                ]}
              >
                <Ionicons
                  name={log.visible_to_client ? 'eye-outline' : 'eye-off-outline'}
                  size={15}
                  color={log.visible_to_client ? Colors.successDark : Colors.infoHover}
                />
                <Text
                  style={[
                    styles.visText,
                    { color: log.visible_to_client ? Colors.successDark : Colors.infoHover },
                  ]}
                >
                  {log.visible_to_client ? 'Visible para el Cliente' : 'Uso Interno'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => onToggleVisibility(log)}
                style={styles.toggleLinkBtn}
                testID="daily-log-detail-toggle-vis"
              >
                <Text style={styles.toggleLinkText}>Cambiar visibilidad</Text>
              </TouchableOpacity>
            </View>

            {log.downtime_hours > 0 && (
              <View style={styles.downtimeBox}>
                <View style={styles.downtimeHeader}>
                  <Ionicons name="alert-circle" size={16} color={Colors.dangerDark} />
                  <Text style={styles.downtimeTitle}>
                    Paro por clima: {log.downtime_hours} horas
                  </Text>
                </View>
                {log.downtime_reason ? (
                  <Text style={styles.downtimeReason}>{log.downtime_reason}</Text>
                ) : null}
              </View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>NOTAS Y AVANCES DE LA JORNADA</Text>
              <Text style={styles.notesFull}>{log.notes}</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>
                EVIDENCIAS FOTOGRÁFICAS ({log.photos.length})
              </Text>
              {log.photos.length === 0 ? (
                <Text style={styles.emptyPhotos}>Sin fotografías adjuntas.</Text>
              ) : (
                <View style={styles.photosGrid}>
                  {log.photos.map((photo) => (
                    <TouchableOpacity
                      key={photo.id}
                      activeOpacity={0.85}
                      onPress={() => onSelectPhoto(photo.url)}
                      style={styles.photoCard}
                      testID={`daily-log-detail-photo-${photo.id}`}
                    >
                      <AuthenticatedImage
                        uri={photo.url}
                        requiresAuth
                        style={styles.photoImg}
                      />
                      {photo.caption ? (
                        <Text style={styles.photoCaption} numberOfLines={1}>
                          {photo.caption}
                        </Text>
                      ) : null}
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Button label="Cerrar" variant="outline" onPress={onClose} style={styles.footerBtn} />
            {log.delivery_act_id && (
              <Button
                testID="daily-log-detail-act-btn"
                label={`Descargar ${log.delivery_act_number ?? 'acta'}`}
                variant="outline"
                style={styles.footerBtn}
                onPress={() =>
                  void downloadActPdf(log.project_id, { id: log.delivery_act_id!, number: log.delivery_act_number ?? 'acta' }).catch((err) =>
                    notify(errorMessage(err), 'danger')
                  )
                }
              />
            )}
            {canEdit && !log.delivery_act_id && (
              <Button
                label="Editar"
                variant="primary"
                onPress={() => {
                  onClose();
                  onEdit(log);
                }}
                icon={<Ionicons name="pencil" size={16} color={Colors.textInverse} />}
                style={styles.footerBtn}
                testID="daily-log-detail-edit-btn"
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  sheet: {
    width: '100%',
    maxWidth: 640,
    maxHeight: '90%',
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.modal,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTexts: { flex: 1 },
  title: { ...Typography.title, color: Colors.secondary },
  subtitle: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceSubtle,
  },
  body: { flex: 1 },
  bodyContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  metaGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  metaCard: {
    flex: 1,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 2,
  },
  metaLabel: {
    ...Typography.caption,
    fontSize: 10.5,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  metaValue: {
    ...Typography.bodyBold,
    color: Colors.text,
    fontSize: 13.5,
  },
  visRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  visPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  visPublic: {
    backgroundColor: Colors.successLight,
    borderColor: '#A7F3D0',
  },
  visPrivate: {
    backgroundColor: Colors.infoLight,
    borderColor: '#BFDBFE',
  },
  visText: {
    fontSize: 12,
    fontWeight: '700',
  },
  toggleLinkBtn: {
    paddingVertical: 6,
    paddingHorizontal: Spacing.sm,
  },
  toggleLinkText: {
    ...Typography.caption,
    color: Colors.primaryHover,
    fontWeight: '700',
  },
  downtimeBox: {
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: 4,
  },
  downtimeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  downtimeTitle: {
    ...Typography.bodyBold,
    color: Colors.dangerDark,
    fontSize: 13,
  },
  downtimeReason: {
    ...Typography.caption,
    color: Colors.dangerDark,
  },
  section: {
    gap: Spacing.xs,
  },
  sectionLabel: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  notesFull: {
    ...Typography.body,
    color: Colors.text,
    lineHeight: 22,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  emptyPhotos: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  photosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  photoCard: {
    width: 140,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceSubtle,
  },
  photoImg: {
    width: '100%',
    height: 100,
  },
  photoCaption: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textSecondary,
    padding: 6,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  footerBtn: {
    minWidth: 110,
  },
});
