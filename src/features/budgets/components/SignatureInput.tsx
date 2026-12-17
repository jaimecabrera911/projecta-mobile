// src/features/budgets/components/SignatureInput.tsx
// Captura de firma con dos modos: dibujarla (mouse / dedo) o adjuntar una imagen de la firma.
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { SignatureImage } from './SignatureImage';
import { SignaturePad } from './SignaturePad';

export interface SignatureInputProps {
  onChange: (dataUri: string | null) => void;
  onDrawingChange?: (drawing: boolean) => void;
  testID?: string;
}

type Mode = 'draw' | 'attach';

export function SignatureInput({ onChange, onDrawingChange, testID = 'signature-input' }: SignatureInputProps) {
  const [mode, setMode] = useState<Mode>('draw');
  const [attached, setAttached] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    setError(null);
    onChange(next === 'attach' ? attached : null);
  };

  const attach = async () => {
    setError(null);
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['image/png', 'image/jpeg', 'image/webp'],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.length) return;
      const img = await ImageManipulator.manipulateAsync(
        res.assets[0].uri,
        [{ resize: { width: 700 } }],
        { compress: 0.7, format: ImageManipulator.SaveFormat.PNG, base64: true }
      );
      if (!img.base64) throw new Error('No se pudo leer la imagen de la firma.');
      const uri = `data:image/png;base64,${img.base64}`;
      setAttached(uri);
      onChange(uri);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo adjuntar la firma.');
    }
  };

  return (
    <View style={styles.wrap} testID={testID}>
      <View style={styles.tabs}>
        <ModeTab label="Dibujar" icon="pencil" active={mode === 'draw'} onPress={() => switchMode('draw')} testID={`${testID}-tab-draw`} />
        <ModeTab label="Adjuntar imagen" icon="attach" active={mode === 'attach'} onPress={() => switchMode('attach')} testID={`${testID}-tab-attach`} />
      </View>

      {mode === 'draw' ? (
        <SignaturePad onChange={onChange} onDrawingChange={onDrawingChange} testID={`${testID}-pad`} />
      ) : attached ? (
        <View>
          <SignatureImage uri={attached} height={150} testID={`${testID}-preview`} />
          <TouchableOpacity
            onPress={() => {
              setAttached(null);
              onChange(null);
            }}
            style={styles.actionBtn}
            accessibilityRole="button"
            testID={`${testID}-remove-btn`}
          >
            <Ionicons name="trash-outline" size={16} color={Colors.primary} />
            <Text style={styles.actionText}>Quitar imagen</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          onPress={() => void attach()}
          style={styles.attachBox}
          accessibilityRole="button"
          accessibilityLabel="Adjuntar imagen de la firma"
          testID={`${testID}-attach-btn`}
        >
          <Ionicons name="cloud-upload-outline" size={26} color={Colors.textMuted} />
          <Text style={styles.attachText}>Adjuntar imagen de la firma</Text>
          <Text style={styles.attachHint}>PNG, JPG o WebP</Text>
        </TouchableOpacity>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function ModeTab({
  label,
  icon,
  active,
  onPress,
  testID,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.tab, active && styles.tabActive]}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      testID={testID}
    >
      <Ionicons name={icon} size={16} color={active ? Colors.primary : Colors.textSecondary} />
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.sm },
  tabs: { flexDirection: 'row', gap: Spacing.sm },
  tab: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  tabActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  tabText: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '700' },
  tabTextActive: { color: Colors.primary },
  attachBox: {
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  attachText: { ...Typography.body, color: Colors.text, fontWeight: '600' },
  attachHint: { ...Typography.caption, color: Colors.textMuted },
  actionBtn: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.xs },
  actionText: { ...Typography.caption, color: Colors.primary, fontWeight: '700' },
  error: { ...Typography.caption, color: Colors.dangerDark },
});
