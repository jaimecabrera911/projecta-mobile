// Hoja inferior con uno o dos campos de texto, para solicitudes y comentarios cortos.
import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

export interface SheetField {
  key: string;
  label: string;
  numeric?: boolean;
  multiline?: boolean;
}

interface Props {
  testID: string;
  title: string;
  help?: string;
  fields: SheetField[];
  submitLabel: string;
  onClose: () => void;
  /** Devuelve `false` para dejar la hoja abierta (falló el envío). */
  onSubmit: (values: Record<string, string>) => Promise<boolean>;
}

export function TextSheet({ testID, title, help, fields, submitLabel, onClose, onSubmit }: Props) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const complete = fields.every((f) => values[f.key]?.trim());

  const submit = async () => {
    setBusy(true);
    const done = await onSubmit(values);
    setBusy(false);
    if (done) onClose();
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet} testID={testID}>
          <Text style={styles.title}>{title}</Text>
          {help ? <Text style={styles.help}>{help}</Text> : null}
          {fields.map((f) => (
            <Input
              key={f.key}
              testID={`${testID}-${f.key}`}
              label={f.label}
              value={values[f.key] ?? ''}
              onChangeText={(text) => setValues((v) => ({ ...v, [f.key]: text }))}
              keyboardType={f.numeric ? 'numeric' : 'default'}
              multiline={f.multiline}
            />
          ))}
          <Button testID={`${testID}-submit`} label={busy ? 'Enviando...' : submitLabel} disabled={!complete || busy} onPress={() => void submit()} />
          <Button testID={`${testID}-cancel`} label="Cancelar" variant="ghost" onPress={onClose} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: Colors.backdrop },
  sheet: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.lg,
    borderTopRightRadius: Radii.lg,
  },
  title: { ...Typography.title, color: Colors.secondary },
  help: { ...Typography.body, color: Colors.textSecondary },
});
