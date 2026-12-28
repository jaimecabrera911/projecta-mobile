// Lista con su acción principal siempre arriba. Con `fill`, el encabezado queda fijo y solo la lista se desplaza.
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Colors, Spacing } from '@/theme/tokens';

interface Props {
  header?: React.ReactNode;
  action?: React.ReactNode;
  fill?: boolean;
  testID?: string;
  children: React.ReactNode;
}

export function ListLayout({ header, action, fill, testID, children }: Props) {
  if (!fill) {
    return (
      <View style={styles.stack} testID={testID}>
        {action}
        {children}
      </View>
    );
  }
  return (
    <View style={styles.screen} testID={testID}>
      <View style={styles.top}>
        <View style={styles.column}>
          {header}
          {action}
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.column}>{children}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Spacing.sm },
  screen: { flex: 1 },
  top: { padding: Spacing.lg, paddingBottom: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  scroll: { padding: Spacing.lg },
  column: { width: '100%', maxWidth: 720, alignSelf: 'center', gap: Spacing.sm },
});
