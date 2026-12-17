// src/features/designs/components/SpaceFileCard.tsx
// Tarjeta de un archivo del espacio: imagen, render 3D (.glb) interactivo, o documento/video con icono.
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthenticatedImage } from '@/components/ui';
import type { DesignPhoto } from '@/stores/design-store';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { photoKind, type SpaceFileKind } from '../utils/space-files';
import { GlbViewer } from './GlbViewer';

const KIND_META: Record<SpaceFileKind, { label: string; icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }> = {
  image: { label: 'IMAGEN', icon: 'image-outline', color: '#047857', bg: '#ECFDF5' },
  pdf: { label: 'PDF', icon: 'document-text-outline', color: '#B91C1C', bg: '#FEF2F2' },
  excel: { label: 'EXCEL', icon: 'grid-outline', color: '#047857', bg: '#ECFDF5' },
  word: { label: 'WORD', icon: 'document-outline', color: Colors.infoHover, bg: Colors.infoLight },
  video: { label: 'VIDEO', icon: 'videocam-outline', color: '#6D28D9', bg: '#F5F3FF' },
  model: { label: 'RENDER 3D', icon: 'cube-outline', color: Colors.infoHover, bg: Colors.infoLight },
};

const LEGACY_LABEL: Partial<Record<DesignPhoto['type'], string>> = {
  site_before: 'FOTO OBRA',
  plan_2d: 'PLANO 2D',
};

export interface SpaceFileCardProps {
  photo: DesignPhoto;
  onPreviewImage: (uri: string) => void;
  onPreviewGlb: (uri: string, title: string) => void;
  onOpenFile: (photo: DesignPhoto) => void;
  onRemove: (photoId: string) => void;
}

export function SpaceFileCard({ photo, onPreviewImage, onPreviewGlb, onOpenFile, onRemove }: SpaceFileCardProps) {
  const kind = photoKind(photo);
  const meta = KIND_META[kind];
  const requiresAuth = photo.uri.startsWith('/designs/') || photo.uri.startsWith('/crm/');
  const label = LEGACY_LABEL[photo.type] ?? meta.label;

  const handlePress = () => {
    if (kind === 'model') onPreviewGlb(photo.uri, photo.title || 'Render 3D (.glb)');
    else if (kind === 'image') onPreviewImage(photo.uri);
    else onOpenFile(photo);
  };

  return (
    <View style={styles.card} testID={`space-file-${photo.id}`}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${photo.title || 'archivo'}`}
        testID={`space-file-open-${photo.id}`}
      >
        {kind === 'model' ? (
          <View style={styles.renderThumb} pointerEvents="none">
            <GlbViewer
              uri={photo.uri}
              requiresAuth={requiresAuth}
              interactive={false}
              showControls={false}
              testID={`render-preview-${photo.id}`}
            />
            <View style={styles.renderOverlay}>
              <Ionicons name="cube-outline" size={12} color="#FFFFFF" />
              <Text style={styles.renderOverlayText}>Toca para rotar y ampliar 3D</Text>
            </View>
          </View>
        ) : kind === 'image' ? (
          <AuthenticatedImage uri={photo.uri} requiresAuth={requiresAuth} style={styles.thumb} />
        ) : (
          <View style={[styles.iconThumb, { backgroundColor: meta.bg }]}>
            <Ionicons name={meta.icon} size={40} color={meta.color} />
            <Text style={[styles.iconThumbHint, { color: meta.color }]}>
              {kind === 'video' ? 'Toca para reproducir' : 'Toca para abrir'}
            </Text>
          </View>
        )}
      </TouchableOpacity>

      <View style={styles.info}>
        <View style={styles.badgeRow}>
          <View style={[styles.badge, { backgroundColor: meta.bg }]}>
            <Text style={[styles.badgeText, { color: meta.color }]}>{label}</Text>
          </View>
          <TouchableOpacity
            onPress={() => onRemove(photo.id)}
            style={styles.removeBtn}
            accessibilityRole="button"
            accessibilityLabel="Eliminar archivo"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            testID={`space-file-remove-${photo.id}`}
          >
            <Ionicons name="trash-outline" size={16} color="#EF4444" />
          </TouchableOpacity>
        </View>
        <Text style={styles.title} numberOfLines={1}>
          {photo.title || photo.fileName || 'Evidencia técnica'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  thumb: { width: '100%', height: 110, backgroundColor: Colors.surfaceSubtle },
  iconThumb: { height: 110, alignItems: 'center', justifyContent: 'center', gap: Spacing.xs },
  iconThumbHint: { ...Typography.caption, fontWeight: '700' },
  renderThumb: { height: 150, backgroundColor: '#0F172A', position: 'relative', overflow: 'hidden' },
  renderOverlay: {
    position: 'absolute',
    bottom: 6,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15,23,42,0.75)',
    borderRadius: Radii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  renderOverlayText: { fontSize: 10.5, fontWeight: '600', color: '#F8FAFC' },
  info: { padding: Spacing.sm },
  badgeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  badgeText: { fontSize: 9.5, fontWeight: '800' },
  removeBtn: { minWidth: 32, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  title: { ...Typography.caption, color: Colors.text, fontWeight: '600' },
});
