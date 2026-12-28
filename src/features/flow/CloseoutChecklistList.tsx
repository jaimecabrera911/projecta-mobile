// Lista de cierre: lo que debe estar resuelto antes de entregar la obra.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatMoney } from '@/lib/budget-math';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import type { CloseoutChecklist } from './api';

interface Item {
  id: string;
  label: string;
  done: boolean;
  /** Informa sin impedir la entrega. */
  optional?: boolean;
}

function checklistItems(c: CloseoutChecklist): Item[] {
  const items: Item[] = [];
  if (c.progressPercent !== null) {
    items.push({ id: 'progress', label: `Avance de obra: ${Math.floor(c.progressPercent)} % de 100 %`, done: c.progressPercent >= 100 });
  }
  items.push(
    { id: 'time', label: c.openTimeEntries ? `Entradas de reloj sin salida: ${c.openTimeEntries}` : 'Sin entradas de reloj abiertas', done: c.openTimeEntries === 0 },
    { id: 'changes', label: c.pendingChangeOrders ? `Órdenes de cambio por resolver: ${c.pendingChangeOrders}` : 'Sin órdenes de cambio por resolver', done: c.pendingChangeOrders === 0 },
    { id: 'expenses', label: c.pendingExpenses ? `Gastos por aprobar: ${c.pendingExpenses}` : 'Sin gastos por aprobar', done: c.pendingExpenses === 0 }
  );
  if (c.pendingBalance !== null) {
    const owes = c.pendingBalance > 0.005;
    items.push({
      id: 'balance',
      label: owes ? `Saldo por cobrar: ${formatMoney(c.pendingBalance)} (necesario para liquidar)` : 'Sin saldo por cobrar',
      done: !owes,
      optional: true,
    });
  }
  return items;
}



export function CloseoutChecklistList({ checklist }: { checklist: CloseoutChecklist }) {
  return (
    <View style={styles.list} testID="closeout-checklist">
      {checklistItems(checklist).map((item) => (
        <View key={item.id} style={styles.row} testID={`closeout-check-${item.id}`}>
          <Ionicons
            name={item.done ? 'checkmark-circle' : item.optional ? 'information-circle' : 'close-circle'}
            size={20}
            color={item.done ? Colors.successDark : item.optional ? Colors.textSecondary : Colors.danger}
          />
          <Text style={styles.text}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  text: { ...Typography.body, color: Colors.text, flex: 1 },
});
