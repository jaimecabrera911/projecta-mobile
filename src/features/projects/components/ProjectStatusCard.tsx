// Estado de la obra, siguiente paso permitido e historial de cambios.
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextSheet } from '@/features/flow/TextSheet';
import { canCancel, NEXT_STEPS, PROJECT_STATUS, toProjectStatus, type ProjectStatus } from '@/features/projects/lifecycle';
import { statusApi, type StatusChange } from '@/features/projects/status-api';
import { errorMessage } from '@/lib/error-message';
import { notify } from '@/lib/notify';
import { useAuthStore } from '@/stores/auth-store';
import { useProjectStore } from '@/stores/project-store';
import { Colors, Spacing, Typography } from '@/theme/tokens';

export function ProjectStatusCard({ projectId, status }: { projectId: string; status: ProjectStatus }) {
  const canManage = useAuthStore((s) => s.hasPermission('projects.manage'));
  const fetchProjects = useProjectStore((s) => s.fetchProjects);
  const [history, setHistory] = useState<StatusChange[]>([]);
  const [target, setTarget] = useState<{ to: ProjectStatus; action: string; milestone: string } | null>(null);
  const meta = PROJECT_STATUS[status];

  const load = useCallback(() => {
    statusApi.history(projectId).then((res) => setHistory(res.items), () => setHistory([]));
  }, [projectId]);
  useEffect(load, [load, status]);

  const steps = canCancel(status)
    ? [...NEXT_STEPS[status], { to: 'cancelled' as const, action: 'Cancelar obra', milestone: 'Acta de terminación anticipada o mutuo acuerdo' }]
    : NEXT_STEPS[status];

  return (
    <Card style={styles.card} testID="project-status">
      <View style={styles.row}>
        <Text style={styles.title}>Estado de la obra</Text>
        <Badge label={`${meta.code} · ${meta.label}`} variant={meta.variant} />
      </View>
      <Text style={styles.sub}>Fase: {meta.phase}</Text>
      {canManage && steps.length > 0 && (
        <View style={styles.actions}>
          {steps.map((step) => (
            <Button
              key={step.to}
              testID={`project-status-to-${step.to}`}
              label={step.action}
              variant={step.to === 'cancelled' ? 'ghost' : 'outline'}
              size="md"
              onPress={() => setTarget(step)}
            />
          ))}
        </View>
      )}
      {canManage && status === 'review' && <Text style={styles.sub}>Para pasar a Terminado usa «Entregar obra» (acta firmada).</Text>}
      {history.map((h) => (
        <Text key={h.id} style={styles.sub} testID={`project-status-history-${h.id}`}>
          {new Date(h.createdAt).toLocaleDateString('es-CO')} · {PROJECT_STATUS[toProjectStatus(h.to)].label} · {h.note}
          {h.userName ? ` (${h.userName})` : ''}
        </Text>
      ))}
      {target && (
        <TextSheet
          testID="project-status-sheet"
          title={target.action}
          fields={[{ key: 'note', label: `${target.milestone} (número, fecha u observación)`, multiline: true }]}
          submitLabel="Confirmar cambio"
          onClose={() => setTarget(null)}
          onSubmit={async (v) => {
            try {
              await statusApi.change(projectId, target.to, v.note.trim());
              await fetchProjects();
              load();
              notify('Estado actualizado.', 'success');
              return true;
            } catch (err) {
              notify(errorMessage(err), 'danger');
              return false;
            }
          }}
        />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.md, marginBottom: Spacing.md, gap: Spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  title: { ...Typography.title, color: Colors.secondary },
  sub: { ...Typography.caption, color: Colors.textSecondary },
});
