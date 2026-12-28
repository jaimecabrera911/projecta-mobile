// Bloque numerado del acta.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

interface Props {
  step: number;
  title: string;
  summary?: string;
  testID: string;
  children: React.ReactNode;
}

export function ActSection({ step, title, summary, testID, children }: Props) {
  return (
    <Card style={styles.card} testID={testID}>
      <View style={styles.header}>
        <View style={styles.step}>
          <Text style={styles.stepText}>{step}</Text>
        </View>
        <Text style={styles.title}>{title}</Text>
        {summary ? <Text style={styles.summary}>{summary}</Text> : null}
      </View>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.md, gap: Spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  step: { width: 28, height: 28, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryLight },
  stepText: { ...Typography.bodyBold, color: Colors.primaryHover },
  title: { ...Typography.title, color: Colors.secondary, flex: 1 },
  summary: { ...Typography.caption, color: Colors.textSecondary },
});
