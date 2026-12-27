import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SignatureInput } from '@/features/budgets/components/SignatureInput';
import { notify } from '@/lib/notify';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import type { PortalSignature } from '../api';

interface Props {
  title: string;
  busy: boolean;
  onCancel: () => void;
  onSign: (signature: PortalSignature) => void;
}

export function SignSheet({ title, busy, onCancel, onSign }: Props) {
  const [name, setName] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [signature, setSignature] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [drawing, setDrawing] = useState(false);

  const submit = () => {
    if (!name.trim() || !idNumber.trim() || !signature || !accepted) {
      notify('Completa nombre, documento y firma, y acepta las condiciones.', 'warning');
      return;
    }
    onSign({ signerName: name.trim(), signerIdNumber: idNumber.trim(), signaturePng: signature, termsAccepted: true });
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} testID="portal-sign-sheet">
          <ScrollView scrollEnabled={!drawing} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <Text style={styles.title}>{title}</Text>
            <Input testID="portal-sign-name" label="Nombre completo" required value={name} onChangeText={setName} />
            <Input testID="portal-sign-id" label="Cédula o NIT" required value={idNumber} onChangeText={setIdNumber} />
            <SignatureInput onChange={setSignature} onDrawingChange={setDrawing} testID="portal-signature" />
            <TouchableOpacity
              style={styles.terms}
              onPress={() => setAccepted(!accepted)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: accepted }}
              testID="portal-sign-terms"
            >
              <Ionicons name={accepted ? 'checkbox' : 'square-outline'} size={24} color={Colors.primary} />
              <Text style={styles.termsText}>Leí y acepto el alcance, el valor y las condiciones.</Text>
            </TouchableOpacity>
            <Button testID="portal-sign-submit" label="Firmar y aprobar" size="lg" loading={busy} disabled={busy} onPress={submit} />
            <Button testID="portal-sign-cancel" label="Cancelar" variant="outline" disabled={busy} onPress={onCancel} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.backdrop, justifyContent: 'flex-end' },
  sheet: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '92%',
    alignSelf: 'center',
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
  },
  content: { padding: Spacing.lg, gap: Spacing.sm },
  title: { ...Typography.headline, color: Colors.secondary },
  terms: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  termsText: { ...Typography.body, flex: 1, color: Colors.text },
});
