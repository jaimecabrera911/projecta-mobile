import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { RichNote } from '@/components/ui/RichNote';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatMoney } from '@/lib/budget-math';
import { API_BASE_URL } from '@/lib/api-config';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import type { PortalData } from '../api';

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, strong && styles.strong]}>{label}</Text>
      <Text style={[styles.value, strong && styles.strong]}>{value}</Text>
    </View>
  );
}

export function ProposalSection({
  proposal,
  onSign,
  onRequestChanges,
}: {
  proposal: NonNullable<PortalData['proposal']>;
  onSign: () => void;
  onRequestChanges: () => void;
}) {
  const signed = Boolean(proposal.signedAt);
  return (
    <Card style={styles.card} testID="portal-proposal">
      <Text style={styles.heading}>{proposal.title}</Text>
      <Badge label={signed ? 'Aprobada' : 'Pendiente de firma'} variant={signed ? 'success' : 'warning'} />
      {proposal.chapters.map((chapter) => (
        <View key={chapter.name} style={styles.block}>
          <Text style={styles.strong}>{chapter.name}</Text>
          {chapter.items.map((item, i) => (
            <Row key={`${item.description}-${i}`} label={`${item.description} (${item.quantity} ${item.unit})`} value={formatMoney(item.total)} />
          ))}
        </View>
      ))}
      <View style={styles.block}>
        <Row label="Subtotal" value={formatMoney(proposal.subtotal)} />
        <Row label={proposal.taxLabel} value={formatMoney(proposal.taxAmount)} />
        <Row label="Total" value={formatMoney(proposal.total)} strong />
      </View>
      {proposal.paymentAgreements.length > 0 && (
        <View style={styles.block}>
          <Text style={styles.strong}>Condiciones de pago</Text>
          {proposal.paymentAgreements.map((a, i) => (
            <Row key={`${a.description}-${i}`} label={`${a.percentage}% · ${a.description}`} value={formatMoney(a.amount)} />
          ))}
        </View>
      )}
      {signed ? (
        <Text style={styles.label}>
          Firmada por {proposal.signerName} el {new Date(proposal.signedAt as string).toLocaleDateString('es-CO')}
        </Text>
      ) : (
        <>
          {proposal.changesRequestedAt ? (
            <Text style={styles.label}>Recibimos tu solicitud de cambios. Te enviaremos una nueva versión.</Text>
          ) : null}
          <Button testID="portal-sign-proposal-btn" label="Revisar y firmar" size="lg" onPress={onSign} />
          <Button testID="portal-request-changes-btn" label="Pedir cambios" variant="outline" onPress={onRequestChanges} />
        </>
      )}
    </Card>
  );
}

export function BalanceSection({ balance }: { balance: NonNullable<PortalData['balance']> }) {
  return (
    <Card style={styles.card} testID="portal-balance">
      <Text style={styles.heading}>Estado de cuenta</Text>
      <Row label="Valor contratado" value={formatMoney(balance.contractTotal)} />
      <Row label="Abonado" value={formatMoney(balance.paidTotal)} />
      <Row label="Saldo pendiente" value={formatMoney(balance.pendingTotal)} strong />
      {balance.payments.map((p, i) => (
        <Row key={`${p.date}-${i}`} label={`${p.date} · ${p.method}`} value={formatMoney(p.amount)} />
      ))}
    </Card>
  );
}

export function ChangeOrdersSection({
  orders,
  onSign,
  onReject,
}: {
  orders: PortalData['changeOrders'];
  onSign: (id: string) => void;
  onReject: (id: string) => void;
}) {
  if (orders.length === 0) return null;
  return (
    <Card style={styles.card} testID="portal-change-orders">
      <Text style={styles.heading}>Adicionales</Text>
      {orders.map((order) => (
        <View key={order.id} style={styles.block}>
          <Row label={order.title} value={formatMoney(order.saleAmount)} strong />
          <Text style={styles.label}>{order.description}</Text>
          {order.status === 'pending_signature' ? (
            <>
              <Button testID={`portal-sign-co-${order.id}`} label="Firmar y aprobar" onPress={() => onSign(order.id)} />
              <Button testID={`portal-reject-co-${order.id}`} label="No aprobar" variant="ghost" onPress={() => onReject(order.id)} />
            </>
          ) : (
            <Badge
              label={order.status === 'approved' ? 'Aprobado' : 'No aprobado'}
              variant={order.status === 'approved' ? 'success' : 'warning'}
            />
          )}
        </View>
      ))}
    </Card>
  );
}

export function ProgressSection({ project, logs }: { project: NonNullable<PortalData['project']>; logs: PortalData['dailyLogs'] }) {
  return (
    <Card style={styles.card} testID="portal-progress">
      <Text style={styles.heading}>{project.name}</Text>
      <Text style={styles.label}>{project.address}</Text>
      <Row label="Avance" value={`${Math.round(project.progressPct)}%`} strong />
      {logs.length === 0 && <Text style={styles.label}>Aún no hay reportes de avance.</Text>}
      {logs.map((log) => (
        <View key={log.id} style={styles.block} testID={`portal-log-${log.id}`}>
          <Text style={styles.strong}>{log.date}</Text>
          <Text style={styles.label}>{log.notes}</Text>
          <View style={styles.photos}>
            {log.photos.map((photo) => (
              <Image
                key={photo.id}
                source={{ uri: `${API_BASE_URL}${photo.url}` }}
                style={styles.photo}
                accessibilityLabel={photo.caption || 'Foto de avance'}
              />
            ))}
          </View>
        </View>
      ))}
    </Card>
  );
}

export function CloseoutSection({ closeout }: { closeout: NonNullable<PortalData['closeout']> }) {
  return (
    <Card style={styles.card} testID="portal-closeout">
      <Text style={styles.heading}>Obra entregada</Text>
      <Text style={styles.label}>
        Recibida por {closeout.signerName} el {new Date(closeout.deliveredAt).toLocaleDateString('es-CO')}.
      </Text>
      <RichNote note={closeout.deliveryNotes} testID="portal-closeout-notes" />
      <Row label="Garantía hasta" value={new Date(closeout.warrantyUntil).toLocaleDateString('es-CO')} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.md, marginBottom: Spacing.md, gap: Spacing.xs },
  heading: { ...Typography.title, color: Colors.secondary },
  block: { marginTop: Spacing.sm, gap: Spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm },
  label: { ...Typography.body, color: Colors.textSecondary, flexShrink: 1 },
  value: { ...Typography.body, color: Colors.text },
  strong: { ...Typography.bodyBold, color: Colors.text },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  photo: { width: 104, height: 104, borderRadius: Radii.sm, backgroundColor: Colors.surfaceSubtle },
});
