import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { useExpenseQueue } from './expense-queue';
import { useExpenseOwner } from './ExpenseQueueSync';

export function PendingExpensesBanner() {
  const owner = useExpenseOwner();
  const items = useExpenseQueue((s) => s.items);
  const flush = useExpenseQueue((s) => s.flush);
  const discard = useExpenseQueue((s) => s.discard);
  const mine = items.filter((i) => i.owner === owner);
  if (!owner || mine.length === 0) return null;
  const rejected = mine.filter((i) => i.rejected);
  return (
    <View style={styles.banner} testID="costing-pending-expenses">
      <TouchableOpacity
        style={styles.row}
        onPress={() => void flush(owner, true)}
        accessibilityRole="button"
        accessibilityLabel="Enviar gastos pendientes"
        testID="costing-pending-expenses-retry"
      >
        <Ionicons name="cloud-upload-outline" size={20} color={Colors.text} />
        <Text style={styles.text}>
          {mine.length === 1 ? '1 gasto pendiente de enviar' : `${mine.length} gastos pendientes de enviar`}. Toca para reintentar.
        </Text>
      </TouchableOpacity>
      {rejected.map((item) => (
        <View key={item.id} style={styles.row}>
          <Text style={styles.text}>
            {item.input.concept}: {item.rejected}
          </Text>
          <TouchableOpacity
            style={styles.discard}
            onPress={() => discard(item.id)}
            accessibilityRole="button"
            accessibilityLabel={`Descartar gasto ${item.input.concept}`}
            testID={`costing-pending-discard-${item.id}`}
          >
            <Text style={styles.discardText}>Descartar</Text>
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    backgroundColor: Colors.surfaceSubtle,
  },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  text: { ...Typography.body, flex: 1, color: Colors.text },
  discard: { minHeight: 48, justifyContent: 'center', paddingHorizontal: Spacing.sm },
  discardText: { ...Typography.bodyBold, color: Colors.dangerDark },
});
