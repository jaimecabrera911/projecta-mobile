// Firma de una de las partes: se dibuja o se adjunta, igual que en el resto de la app.
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SignatureInput } from '@/features/budgets/components/SignatureInput';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

interface Props {
  title: string;
  caption: string;
  onChange: (signature: string | null) => void;
  onDrawingChange: (drawing: boolean) => void;
  testID: string;
}

export function ActSignature({ title, caption, onChange, onDrawingChange, testID }: Props) {
  // Remontar el componente es la forma de vaciar el lienzo.
  const [version, setVersion] = useState(0);
  return (
    <View style={styles.box} testID={testID}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <TouchableOpacity
          style={styles.clear}
          accessibilityRole="button"
          testID={`${testID}-clear`}
          onPress={() => {
            setVersion((v) => v + 1);
            onChange(null);
          }}
        >
          <Text style={styles.clearText}>Limpiar firma</Text>
        </TouchableOpacity>
      </View>
      <SignatureInput key={version} testID={`${testID}-input`} onChange={onChange} onDrawingChange={onDrawingChange} />
      <Text style={styles.caption}>{caption}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexGrow: 1, flexBasis: 300, gap: Spacing.xs, borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.lg, padding: Spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...Typography.bodyBold, color: Colors.text, flex: 1 },
  clear: { minHeight: 48, justifyContent: 'center', paddingHorizontal: Spacing.sm },
  clearText: { ...Typography.caption, color: Colors.textSecondary },
  caption: { ...Typography.caption, color: Colors.textSecondary },
});
