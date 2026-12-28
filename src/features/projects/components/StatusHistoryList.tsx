// Historial de estados: resumen por cambio y observaciones desplegables.
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { PROJECT_STATUS, toProjectStatus } from '@/features/projects/lifecycle';
import type { StatusChange } from '@/features/projects/status-api';
import { Colors, Spacing, Typography } from '@/theme/tokens';

export function StatusHistoryList({ history }: { history: StatusChange[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <>
      {history.map((h) => {
        const id = String(h.id);
        const rich = !!h.note?.startsWith('<');
        const open = openId === id;
        const summary = `${new Date(h.createdAt).toLocaleDateString('es-CO')} · ${PROJECT_STATUS[toProjectStatus(h.to)].label}${h.userName ? ` (${h.userName})` : ''}`;
        return (
          <View key={id} testID={`project-status-history-${id}`}>
            {rich ? (
              <TouchableOpacity
                style={styles.row}
                onPress={() => setOpenId(open ? null : id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                testID={`project-status-history-${id}-toggle`}
              >
                <Text style={styles.text}>{summary}</Text>
                <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={Colors.textSecondary} />
              </TouchableOpacity>
            ) : (
              <Text style={styles.text}>{[summary, h.note].filter(Boolean).join(' · ')}</Text>
            )}
            {rich && open && <RichTextEditor initialHtml={h.note ?? ''} readOnly height={200} testID={`project-status-history-${id}-note`} />}
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  text: { ...Typography.caption, color: Colors.textSecondary },
});
