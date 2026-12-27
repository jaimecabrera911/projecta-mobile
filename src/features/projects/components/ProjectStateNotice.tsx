// Aviso en las pantallas de registro cuando la obra no está en ejecución.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { PROJECT_STATUS } from '@/features/projects/lifecycle';
import { useProjectStore } from '@/stores/project-store';
import { Spacing } from '@/theme/tokens';

export function ProjectStateNotice() {
  const status = useProjectStore((s) => s.projects.find((p) => p.id === s.activeProjectId)?.status);
  if (!status || status === 'active') return null;
  const meta = PROJECT_STATUS[status];
  return (
    <View style={styles.wrap} testID="project-state-notice">
      <Badge label={`Obra en estado ${meta.code}: ${meta.label}. Algunos registros pueden estar bloqueados.`} variant="warning" />
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { paddingHorizontal: Spacing.md, paddingTop: Spacing.sm } });
