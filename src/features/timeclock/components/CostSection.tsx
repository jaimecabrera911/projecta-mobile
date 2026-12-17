// Costo real de mano de obra aprobada de la obra elegida (solo con timeclock.costs.view).
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import type { CostSummary } from '../api';
import { fmtHours, fmtMoney } from '../format';

export function CostSection({ projectName, cost }: { projectName: string; cost: CostSummary | null }) {
  const missing = cost?.people.filter((p) => p.withoutRate) ?? [];
  return (
    <Card testID="timeclock-cost" style={styles.card}>
      <Text style={styles.heading}>Mano de obra aprobada · {projectName || 'Selecciona una obra'}</Text>
      {!cost || cost.people.length === 0 ? (
        <Text style={styles.empty}>Aún no hay horas aprobadas en esta obra.</Text>
      ) : (
        <>
          {cost.people.map((p) => (
            <Text key={p.userId} style={styles.line}>
              {p.name}: {fmtHours(p.hours)} · {fmtMoney(p.cost)}
              {p.withoutRate ? '  (sin tarifa en algún turno)' : ''}
            </Text>
          ))}
          <Text style={styles.total} testID="timeclock-cost-total">
            Total: {fmtHours(cost.totalHours)} · {fmtMoney(cost.totalCost)}
          </Text>
          {missing.length > 0 && (
            <Text style={styles.warn} testID="timeclock-cost-warning">
              El total está subestimado: {missing.map((m) => m.name).join(', ')} tiene turnos sin tarifa (cuentan como 0).
              Asigna su costo por hora abajo.
            </Text>
          )}
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.xs },
  heading: { ...Typography.title, color: Colors.text },
  empty: { ...Typography.caption, color: Colors.textMuted },
  line: { ...Typography.caption, color: Colors.textSecondary },
  total: { ...Typography.title, color: Colors.successDark, marginTop: Spacing.xs },
  warn: { ...Typography.caption, color: Colors.warningDark },
});
