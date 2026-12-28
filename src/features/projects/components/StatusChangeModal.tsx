// Formulario de cambio de estado: fecha, documento de soporte y observaciones con formato.
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DateField } from '@/components/ui/DateField';
import { formatReadableDate } from '@/components/ui/DatePickerModal';
import { FormModal } from '@/components/ui/FormModal';
import { Input } from '@/components/ui/Input';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { PROJECT_STATUS, type ProjectStatus } from '@/features/projects/lifecycle';
import { toLocalDate } from '@/lib/date';
import { Colors, Spacing, Typography } from '@/theme/tokens';

export interface StatusStep {
  to: ProjectStatus;
  action: string;
  milestone: string;
}

interface Props {
  from: ProjectStatus;
  step: StatusStep;
  onClose: () => void;
  /** Recibe la nota en HTML. Devuelve `false` si falló, para no perder lo escrito. */
  onSubmit: (note: string) => Promise<boolean>;
}

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function StatusChangeModal({ from, step, onClose, onSubmit }: Props) {
  const [date, setDate] = useState(() => toLocalDate());
  const [documentNumber, setDocumentNumber] = useState('');
  const [observations, setObservations] = useState('');
  const [busy, setBusy] = useState(false);
  const cancels = step.to === 'cancelled';
  const needsReason = cancels || step.to === 'paused';
  const complete = observations.replace(/<[^>]*>|&nbsp;|\s/g, '') !== '';

  const submit = async () => {
    setBusy(true);
    const reference = documentNumber.trim() ? ` · Documento: ${escapeHtml(documentNumber.trim())}` : '';
    const header = `<p><strong>${escapeHtml(step.milestone)}</strong></p><p>Fecha: ${formatReadableDate(date)}${reference}</p>`;
    const done = await onSubmit(header + observations.replace(/<\/?html>/g, '').trim());
    setBusy(false);
    if (done) onClose();
  };

  return (
    <FormModal visible title={step.action} onClose={onClose} testID="project-status-sheet" maxWidth={640}>
      <View style={styles.form}>
        <View style={styles.transition} testID="project-status-transition">
          <Badge label={PROJECT_STATUS[from].label} variant={PROJECT_STATUS[from].variant} />
          <Ionicons name="arrow-forward" size={18} color={Colors.textSecondary} />
          <Badge label={PROJECT_STATUS[step.to].label} variant={PROJECT_STATUS[step.to].variant} />
        </View>
        <Text style={styles.help}>Soporte del cambio: {step.milestone}.</Text>
        {cancels && <Text style={styles.warning}>Cancelar la obra no se puede deshacer.</Text>}

        <View style={styles.row}>
          <View style={styles.column}>
            <DateField testID="project-status-sheet-date" label="Fecha *" value={date} onChange={setDate} />
          </View>
          <View style={styles.column}>
            <Input
              testID="project-status-sheet-document"
              label="Número de documento"
              placeholder="Opcional"
              value={documentNumber}
              onChangeText={setDocumentNumber}
              maxLength={60}
            />
          </View>
        </View>

        <Text style={styles.label}>{needsReason ? 'Motivo *' : 'Observaciones *'}</Text>
        <RichTextEditor
          testID="project-status-sheet-note"
          initialHtml=""
          readOnly={busy}
          onChange={setObservations}
          height={240}
          placeholder={needsReason ? 'Explica el motivo...' : 'Qué se verificó, pendientes, acuerdos...'}
        />

        <View style={styles.footer}>
          <Button testID="project-status-sheet-cancel" label="Volver" variant="outline" disabled={busy} onPress={onClose} />
          <Button
            testID="project-status-sheet-submit"
            label={step.action}
            variant={cancels ? 'danger' : 'primary'}
            loading={busy}
            disabled={!complete || busy}
            onPress={() => void submit()}
          />
        </View>
      </View>
    </FormModal>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.sm },
  transition: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm },
  help: { ...Typography.body, color: Colors.textSecondary },
  warning: { ...Typography.bodyBold, color: Colors.danger },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: Spacing.sm },
  column: { flexGrow: 1, flexBasis: 220 },
  label: { ...Typography.bodyBold, color: Colors.text },
  footer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: Spacing.sm, marginTop: Spacing.sm },
});
