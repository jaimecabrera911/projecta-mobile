// Qué verá en el menú quien tenga este rol.
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { visibleModules } from '@/features/platform/role-modules';
import { Colors, Spacing, Typography } from '@/theme/tokens';

export function RoleModulesPreview({ permissions, testID }: { permissions: string[]; testID: string }) {
  const modules = visibleModules(permissions);
  return (
    <Text style={styles.text} testID={testID}>
      {modules.length ? `Verá: ${modules.join(', ')}.` : 'No verá ningún módulo.'}
    </Text>
  );
}

const styles = StyleSheet.create({ text: { ...Typography.caption, color: Colors.primaryHover, marginTop: Spacing.xs } });
