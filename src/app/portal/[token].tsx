// HU-19 / HU-20: portal del cliente sin contraseña. Todos los datos vienen del servidor por token.
import { TextSheet } from '@/features/flow/TextSheet';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { SignSheet } from '@/features/portal/components/SignSheet';
import {
  BalanceSection,
  ChangeOrdersSection,
  CloseoutSection,
  ProgressSection,
  ProposalSection,
} from '@/features/portal/components/PortalSections';
import { usePortal } from '@/features/portal/hooks/use-portal';
import { Colors, Spacing, Typography } from '@/theme/tokens';

export default function ClientPortalScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { data, error, retry, signTarget, setSignTarget, signing, sign, pushBack } = usePortal(token);
  const [replyTarget, setReplyTarget] = useState<string | null>(null);

  if (!data) {
    return (
      <View style={styles.center} testID="portal-state">
        <Text style={styles.message}>{error ?? 'Cargando...'}</Text>
        {error && <Button testID="portal-retry-btn" label="Reintentar" variant="outline" onPress={retry} />}
      </View>
    );
  }

  const order = data.changeOrders.find((co) => co.id === signTarget);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} testID="portal-screen">
      <Text style={styles.company}>{data.company.name}</Text>
      <Text style={styles.client}>Hola, {data.client.name}</Text>
      {data.proposal && <ProposalSection
          proposal={data.proposal}
          onSign={() => setSignTarget('proposal')}
          onRequestChanges={() => setReplyTarget('proposal')}
        />}
      {data.balance && <BalanceSection balance={data.balance} />}
      {data.closeout && <CloseoutSection closeout={data.closeout} />}
      <ChangeOrdersSection orders={data.changeOrders} onSign={setSignTarget} onReject={setReplyTarget} />
      {data.project && <ProgressSection project={data.project} logs={data.dailyLogs} />}
      {replyTarget && (
        <TextSheet
          testID="portal-reply"
          title={replyTarget === 'proposal' ? 'Pedir cambios' : 'No aprobar el adicional'}
          fields={[
            { key: 'name', label: 'Tu nombre' },
            { key: 'comment', label: replyTarget === 'proposal' ? 'Qué quieres cambiar' : 'Por qué no lo apruebas', multiline: true },
          ]}
          submitLabel="Enviar"
          onClose={() => setReplyTarget(null)}
          onSubmit={(v) => pushBack(replyTarget, { name: v.name.trim(), comment: v.comment.trim() })}
        />
      )}
      {signTarget && (
        <SignSheet
          key={signTarget}
          title={order ? order.title : 'Aprobar propuesta'}
          busy={signing}
          onCancel={() => setSignTarget(null)}
          onSign={(signature) => void sign(signature)}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.md, paddingTop: Spacing.xl, width: '100%', maxWidth: 720, alignSelf: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md, padding: Spacing.lg },
  message: { ...Typography.body, color: Colors.text, textAlign: 'center' },
  company: { ...Typography.headline, color: Colors.secondary },
  client: { ...Typography.body, color: Colors.textSecondary, marginBottom: Spacing.md },
});
