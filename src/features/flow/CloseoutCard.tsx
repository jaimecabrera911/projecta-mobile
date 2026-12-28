// Entrega de obra en la ficha: requisitos, actas emitidas y acceso al acta.
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { RichNote } from '@/components/ui/RichNote';
import { AttachmentsField } from '@/features/costing/components/AttachmentsField';
import { deliveryApi, downloadActPdf, type DeliveryAct } from '@/features/delivery/api';
import { downloadCloseoutPdf } from '@/features/documents/api';
import type { ProjectStatus } from '@/features/projects/lifecycle';
import { formatMoney } from '@/lib/budget-math';
import { errorMessage } from '@/lib/error-message';
import { notify } from '@/lib/notify';
import { useAuthStore } from '@/stores/auth-store';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import { flowApi, type Closeout, type CloseoutChecklist } from './api';
import { CloseoutChecklistList } from './CloseoutChecklistList';

interface CloseoutCardProps {
  projectId: string;
  projectName: string;
  status: ProjectStatus;
}

export function CloseoutCard({ projectId, projectName, status }: CloseoutCardProps) {
  const canManage = useAuthStore((s) => s.hasPermission('projects.manage'));
  const canViewMargins = useAuthStore((s) => s.hasPermission('budgets.margins.view'));
  const [closeout, setCloseout] = useState<Closeout | null | undefined>(undefined);
  const [checklist, setChecklist] = useState<CloseoutChecklist>();
  const [acts, setActs] = useState<DeliveryAct[]>([]);
  const [draft, setDraft] = useState<DeliveryAct | null>(null);

  // Al volver del acta se recargan los datos.
  useFocusEffect(
    useCallback(() => {
      flowApi.getCloseout(projectId).then(
        (res) => {
          setCloseout(res.closeout);
          setChecklist(res.checklist);
        },
        () => setCloseout(undefined)
      );
      deliveryApi.list(projectId).then(
        (res) => {
          setActs(res.items);
          setDraft(res.draft);
        },
        () => setActs([])
      );
    }, [projectId, status])
  );

  const download = async (run: () => Promise<void>) => {
    try {
      await run();
    } catch (err) {
      notify(`No se pudo descargar el acta. ${errorMessage(err)}`, 'danger');
    }
  };

  if (closeout === undefined) return null;
  const open = !closeout && (status === 'active' || status === 'review');

  return (
    <Card style={styles.card} testID="project-closeout">
      <Text style={styles.title}>Entrega de obra</Text>
      {closeout && (
        <>
          <Text style={styles.text}>
            Recibida por {closeout.signerName} el {new Date(closeout.deliveredAt).toLocaleDateString('es-CO')}.
          </Text>
          <RichNote note={closeout.deliveryNotes} testID="project-closeout-notes" />
          <Text style={styles.text}>
            {closeout.warrantyMonths > 0
              ? `Garantía hasta el ${new Date(closeout.warrantyUntil).toLocaleDateString('es-CO')}.`
              : 'Sin garantía pactada.'}
          </Text>
          {canViewMargins && (
            <Text style={styles.strong}>
              Liquidación: contratado {formatMoney(closeout.settlement.contractTotal)}, abonado{' '}
              {formatMoney(closeout.settlement.paidTotal)}, saldo {formatMoney(closeout.settlement.pendingTotal)}.
            </Text>
          )}
        </>
      )}
      {acts.map((act) => (
        <View key={act.id} style={styles.act}>
          <Button
            testID={`project-act-${act.id}-pdf`}
            label={`${act.number} · ${act.type === 'final' ? 'Final' : 'Parcial'} · Descargar`}
            variant="outline"
            onPress={() => void download(() => downloadActPdf(projectId, act))}
          />
          {act.attachments.length > 0 && (
            <AttachmentsField
              testID={`project-act-${act.id}-files`}
              primaryLabel={null}
              items={act.attachments.map((a) => ({ uri: a.url, name: a.name, type: a.type }))}
            />
          )}
        </View>
      ))}
      {closeout && !acts.some((a) => a.type === 'final') && (
        <Button
          testID="project-closeout-pdf"
          label="Descargar acta"
          variant="outline"
          onPress={() => void download(() => downloadCloseoutPdf(projectId, projectName))}
        />
      )}
      {open && canManage && (
        <>
          {status === 'review' && checklist && <CloseoutChecklistList checklist={checklist} />}
          <Button
            testID="project-closeout-start"
            label={draft ? `Continuar acta ${draft.number}` : status === 'review' ? 'Elaborar acta de entrega' : 'Elaborar acta parcial'}
            onPress={() => router.push(`/delivery/${projectId}` as never)}
          />
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.md, marginBottom: Spacing.md, gap: Spacing.xs },
  title: { ...Typography.title, color: Colors.secondary },
  act: { gap: Spacing.sm },
  text: { ...Typography.body, color: Colors.textSecondary },
  strong: { ...Typography.bodyBold, color: Colors.text },
});
