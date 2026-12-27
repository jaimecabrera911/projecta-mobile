// Entrega de obra: acta firmada por el cliente, garantía y liquidación.
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SignSheet } from '@/features/portal/components/SignSheet';
import type { PortalSignature } from '@/features/portal/api';
import { formatMoney } from '@/lib/budget-math';
import { errorMessage } from '@/lib/error-message';
import { notify } from '@/lib/notify';
import { useAuthStore } from '@/stores/auth-store';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import { flowApi, type Closeout } from './api';
import { TextSheet } from './TextSheet';

export function CloseoutCard({ projectId, onClosed }: { projectId: string; onClosed: () => void }) {
  const canManage = useAuthStore((s) => s.hasPermission('projects.manage'));
  const canViewMargins = useAuthStore((s) => s.hasPermission('budgets.margins.view'));
  const [closeout, setCloseout] = useState<Closeout | null | undefined>(undefined);
  const [draft, setDraft] = useState<{ deliveryNotes: string; warrantyMonths: number } | null>(null);
  const [step, setStep] = useState<'notes' | 'sign' | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    flowApi
      .getCloseout(projectId)
      .then((res) => setCloseout(res.closeout))
      .catch(() => setCloseout(undefined));
  }, [projectId]);
  useEffect(load, [load]);

  const sign = async (signature: PortalSignature) => {
    if (!draft) return;
    setBusy(true);
    try {
      await flowApi.closeProject(projectId, {
        ...draft,
        signerName: signature.signerName,
        signerIdNumber: signature.signerIdNumber,
        clientSignature: signature.signaturePng,
      });
      setStep(null);
      notify('Obra entregada y cerrada.', 'success');
      load();
      onClosed();
    } catch (err) {
      notify(`No se cerró la obra. ${errorMessage(err)}`, 'danger');
    } finally {
      setBusy(false);
    }
  };

  if (closeout === undefined || (closeout === null && !canManage)) return null;

  return (
    <Card style={styles.card} testID="project-closeout">
      <Text style={styles.title}>Entrega de obra</Text>
      {closeout ? (
        <>
          <Text style={styles.text}>
            Recibida por {closeout.signerName} el {new Date(closeout.deliveredAt).toLocaleDateString('es-CO')}.
          </Text>
          <Text style={styles.text}>{closeout.deliveryNotes}</Text>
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
      ) : (
        <>
          <Text style={styles.text}>Registra el acta, la garantía y la firma de recibido del cliente.</Text>
          <Button testID="project-closeout-start" label="Entregar obra" variant="outline" onPress={() => setStep('notes')} />
        </>
      )}
      {step === 'notes' && (
        <TextSheet
          testID="closeout-notes"
          title="Acta de entrega"
          fields={[
            { key: 'deliveryNotes', label: 'Qué se entrega y observaciones', multiline: true },
            { key: 'warrantyMonths', label: 'Meses de garantía (0 a 120)', numeric: true },
          ]}
          submitLabel="Continuar a la firma"
          onClose={() => setStep((s) => (s === 'notes' ? null : s))}
          onSubmit={async (v) => {
            const months = Number(v.warrantyMonths);
            if (!Number.isInteger(months) || months < 0 || months > 120) {
              notify('La garantía debe ser un número de meses entre 0 y 120.', 'warning');
              return false;
            }
            setDraft({ deliveryNotes: v.deliveryNotes.trim(), warrantyMonths: months });
            setStep('sign');
            return false;
          }}
        />
      )}
      {step === 'sign' && <SignSheet title="Recibido a satisfacción" busy={busy} onCancel={() => setStep(null)} onSign={(s) => void sign(s)} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.md, marginBottom: Spacing.md, gap: Spacing.xs },
  title: { ...Typography.title, color: Colors.secondary },
  text: { ...Typography.body, color: Colors.textSecondary },
  strong: { ...Typography.bodyBold, color: Colors.text },
});
