// Decisión sobre un gasto (con motivo) e hilo de comentarios para pedir cambios.
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CommentsThread } from '@/features/comments/components/CommentsThread';
import { TextSheet } from '@/features/flow/TextSheet';
import { flowApi } from '@/features/flow/api';
import { errorMessage } from '@/lib/error-message';
import { notify } from '@/lib/notify';
import { useCostingStore, type ExpenseRecord } from '@/stores/costing-store';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

const STATUS = {
  approved: { label: 'Aprobado', variant: 'success' },
  pending: { label: 'Por aprobar', variant: 'warning' },
  rejected: { label: 'Rechazado', variant: 'danger' },
} as const;

interface Props {
  projectId: string;
  expense: ExpenseRecord;
  canManage: boolean;
  onReviewed: () => void;
}

export function ExpenseReviewPanel({ projectId, expense, canManage, onReviewed }: Props) {
  const refresh = useCostingStore((s) => s.fetchProjectCosting);
  const [rejecting, setRejecting] = useState(false);
  const status = expense.approval_status ?? 'approved';

  const review = async (decision: 'approve' | 'reject', reason?: string) => {
    try {
      await flowApi.reviewExpense(projectId, expense.id, decision, reason);
      await refresh(projectId);
      notify(decision === 'approve' ? 'Gasto aprobado.' : 'Gasto rechazado.', 'success');
      onReviewed();
      return true;
    } catch (err) {
      notify(errorMessage(err), 'danger');
      return false;
    }
  };

  return (
    <View style={styles.wrap} testID="expense-review">
      <View style={styles.row}>
        <Badge label={STATUS[status].label} variant={STATUS[status].variant} />
        {expense.reviewed_by_name ? (
          <Text style={styles.sub}>
            por {expense.reviewed_by_name}
            {expense.reviewed_at ? ` el ${new Date(expense.reviewed_at).toLocaleDateString('es-CO')}` : ''}
          </Text>
        ) : null}
      </View>
      {expense.review_reason ? (
        <Text style={styles.reason} testID="expense-review-reason">
          Motivo: {expense.review_reason}
        </Text>
      ) : null}
      {status === 'rejected' && <Text style={styles.sub}>Edita el gasto para corregirlo; volverá a quedar por aprobar.</Text>}
      {canManage && (
        <View style={styles.row}>
          {status !== 'approved' && <Button testID="expense-review-approve" label="Aprobar" variant="success" size="md" onPress={() => void review('approve')} />}
          {status !== 'rejected' && <Button testID="expense-review-reject" label="Rechazar" variant="outline" size="md" onPress={() => setRejecting(true)} />}
        </View>
      )}
      <CommentsThread testID="expense-comments" target={{ kind: 'expense', projectId, expenseId: expense.id }} />
      {rejecting && (
        <TextSheet
          testID="expense-reject-sheet"
          title="Rechazar gasto"
          fields={[{ key: 'reason', label: 'Motivo del rechazo', multiline: true }]}
          submitLabel="Rechazar gasto"
          onClose={() => setRejecting(false)}
          onSubmit={(v) => review('reject', v.reason.trim())}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.sm, marginTop: Spacing.md, paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.border },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm },
  sub: { ...Typography.caption, color: Colors.textSecondary },
  reason: { ...Typography.body, color: Colors.text, backgroundColor: Colors.surfaceSubtle, borderRadius: Radii.md, padding: Spacing.sm },
});
