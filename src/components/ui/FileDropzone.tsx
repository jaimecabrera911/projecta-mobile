// Zona para soltar archivos (web) o elegirlos, con la lista de lo adjuntado.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View, type HostInstance } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { Button } from './Button';

export interface FileItem {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

interface Props {
  items: FileItem[];
  hint: string;
  onPick: () => void;
  onTakePhoto?: () => void;
  /** Archivos soltados en la web. */
  onDrop: (files: File[]) => void;
  onRemove: (index: number) => void;
  onOpen: (item: FileItem) => void;
  testID: string;
}

export const formatFileSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

const kind = (type: string) =>
  type.startsWith('image/')
    ? { label: 'Imagen', icon: 'image-outline' as const, color: Colors.secondary }
    : type === 'application/pdf'
      ? { label: 'PDF', icon: 'document-text-outline' as const, color: Colors.danger }
      : { label: 'Documento', icon: 'document-outline' as const, color: Colors.secondary };

export function FileDropzone({ items, hint, onPick, onTakePhoto, onDrop, onRemove, onOpen, testID }: Props) {
  const zone = useRef<HostInstance>(null);
  const [over, setOver] = useState(false);
  const dropRef = useRef(onDrop);
  useEffect(() => {
    dropRef.current = onDrop;
  }, [onDrop]);

  // React Native no expone el arrastre de archivos: en la web se escucha sobre el nodo.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = zone.current as unknown as HTMLElement | null;
    if (!node) return;
    const hover = (e: Event) => {
      e.preventDefault();
      setOver(true);
    };
    const leave = () => setOver(false);
    const drop = (e: DragEvent) => {
      e.preventDefault();
      setOver(false);
      const files = [...(e.dataTransfer?.files ?? [])];
      if (files.length) dropRef.current(files);
    };
    node.addEventListener('dragover', hover);
    node.addEventListener('dragleave', leave);
    node.addEventListener('drop', drop);
    return () => {
      node.removeEventListener('dragover', hover);
      node.removeEventListener('dragleave', leave);
      node.removeEventListener('drop', drop);
    };
  }, []);

  return (
    <View style={styles.wrap} testID={testID}>
      <View ref={zone} collapsable={false} style={[styles.zone, over && styles.zoneOver]} testID={`${testID}-zone`}>
        <Ionicons name="cloud-upload-outline" size={28} color={Colors.primaryHover} />
        <View style={styles.copy}>
          <Text style={styles.title}>
            {Platform.OS === 'web' ? 'Arrastra fotos, planos o certificados aquí' : 'Adjunta fotos, planos o certificados'}
          </Text>
          <Text style={styles.hint}>{hint}</Text>
        </View>
        {onTakePhoto && Platform.OS !== 'web' && (
          <Button testID={`${testID}-camera`} label="Tomar foto" variant="outline" onPress={onTakePhoto} />
        )}
        <Button testID={`${testID}-pick`} label="Seleccionar archivos" variant="outline" onPress={onPick} />
      </View>
      <View style={styles.list}>
        {items.map((item, index) => {
          const meta = kind(item.type);
          return (
            <View key={`${item.uri}-${index}`} style={styles.file} testID={`${testID}-file-${index}`}>
              <Ionicons name={meta.icon} size={24} color={meta.color} />
              <TouchableOpacity style={styles.fileCopy} onPress={() => onOpen(item)} accessibilityLabel={`Abrir ${item.name}`} testID={`${testID}-open-${index}`}>
                <Text style={styles.title} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.hint}>{item.size ? `${formatFileSize(item.size)} · ${meta.label}` : meta.label}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.remove} onPress={() => onRemove(index)} accessibilityLabel={`Quitar ${item.name}`} testID={`${testID}-remove-${index}`}>
                <Ionicons name="close" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.sm },
  zone: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    borderRadius: Radii.lg,
  },
  zoneOver: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  copy: { flexGrow: 1, flexBasis: 220 },
  title: { ...Typography.bodyBold, color: Colors.text },
  hint: { ...Typography.caption, color: Colors.textSecondary },
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  file: {
    flexGrow: 1,
    flexBasis: 280,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingLeft: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
  },
  fileCopy: { flex: 1, minHeight: 48, justifyContent: 'center', paddingVertical: Spacing.xs },
  remove: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
