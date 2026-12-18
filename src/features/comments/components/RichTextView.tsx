import React from 'react';
import { StyleSheet, View } from 'react-native';
import { EnrichedText } from 'react-native-enriched-html';
import { Colors, Typography } from '@/theme/tokens';

/** Muestra el HTML de un comentario con el mismo motor y estilos que el editor. */
export function RichTextView({ html, testID }: { html: string; testID: string }) {
  return (
    <View testID={testID}>
      <EnrichedText style={styles.text}>{html}</EnrichedText>
    </View>
  );
}

const styles = StyleSheet.create({
  text: { ...Typography.body, color: Colors.text },
});
