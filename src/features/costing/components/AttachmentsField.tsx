// Lista de adjuntos de un gasto. Sin `onChange` es de solo lectura.
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage';
import { Button } from '@/components/ui/Button';
import { captureOrPickPhoto } from '@/lib/image-utils';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { isPdf, isRemote, MAX_ATTACHMENTS, openFile, photoAttachment, pickFiles, type Attachment } from '../attachments';

interface Props {
  items: Attachment[];
  onChange?: (items: Attachment[]) => void;
  /** Amplía una imagen. */
  onPreview?: (uri: string) => void;
  testID: string;
  /** Rótulo del primer adjunto; `null` cuando ninguno es obligatorio. */
  primaryLabel?: string | null;
}

export function AttachmentsField({ items, onChange, onPreview, testID, primaryLabel = 'Comprobante' }: Props) {
  const [busy, setBusy] = useState(false);
  const full = items.length >= MAX_ATTACHMENTS;

  const add = async (pick: () => Promise<Attachment[]>) => {
    setBusy(true);
    const found = await pick();
    setBusy(false);
    if (found.length) onChange?.([...items, ...found].slice(0, MAX_ATTACHMENTS));
  };
  const photo = (source: 'camera' | 'library') => async () => {
    const uri = await captureOrPickPhoto({ source, maxDimension: 1200 });
    return uri ? [photoAttachment(uri)] : [];
  };
  const buttons = [
    { key: 'camera', label: 'Tomar foto', icon: 'camera-outline' as const, pick: photo('camera') },
    { key: 'gallery', label: 'Galería', icon: 'images-outline' as const, pick: photo('library') },
    { key: 'file', label: 'Archivo o PDF', icon: 'attach-outline' as const, pick: pickFiles },
  ];

  return (
    <View style={styles.wrap} testID={testID}>
      {items.length > 0 && (
        <View style={styles.grid}>
          {items.map((item, index) => (
            <View key={`${item.uri}-${index}`} style={styles.tile}>
              <TouchableOpacity
                style={styles.preview}
                accessibilityLabel={`Ver ${item.name}`}
                testID={`${testID}-open-${index}`}
                onPress={() => (!isPdf(item) && onPreview ? onPreview(item.uri) : void openFile(item))}
              >
                {isPdf(item) ? (
                  <Ionicons name="document-text-outline" size={36} color={Colors.danger} />
                ) : (
                  <AuthenticatedImage uri={item.uri} requiresAuth={isRemote(item)} style={styles.image} />
                )}
              </TouchableOpacity>
              <Text style={[styles.caption, index === 0 && primaryLabel && styles.main]} numberOfLines={1}>
                {index === 0 && primaryLabel ? primaryLabel : item.name}
              </Text>
              {onChange && (
                <TouchableOpacity
                  style={styles.remove}
                  accessibilityLabel={`Quitar ${item.name}`}
                  testID={`${testID}-remove-${index}`}
                  onPress={() => onChange(items.filter((_, i) => i !== index))}
                >
                  <Ionicons name="close-circle" size={24} color={Colors.danger} />
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>
      )}
      {onChange && !full && (
        <View style={styles.grid}>
          {buttons.map((b) => (
            <Button
              key={b.key}
              testID={`${testID}-${b.key}`}
              label={b.label}
              variant="outline"
              size="md"
              disabled={busy}
              icon={<Ionicons name={b.icon} size={18} color={Colors.secondary} />}
              onPress={() => void add(b.pick)}
            />
          ))}
        </View>
      )}
      {onChange && (
        <Text style={styles.caption}>
          {items.length} de {MAX_ATTACHMENTS}.{primaryLabel ? ' El primero es el comprobante obligatorio.' : ' Fotos o PDF.'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.sm, marginBottom: Spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  tile: { width: 104, gap: 2 },
  preview: { width: 104, height: 104, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surfaceSubtle },
  image: { width: 104, height: 104 },
  remove: { position: 'absolute', top: -8, right: -8, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  caption: { ...Typography.caption, color: Colors.textSecondary },
  main: { color: Colors.primaryHover, fontWeight: '700' },
});
