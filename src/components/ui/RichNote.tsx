// Muestra una nota guardada: con formato si viene del editor enriquecido, o como texto.
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { Colors, Typography } from '@/theme/tokens';
import { RichTextEditor } from './RichTextEditor';

export const isRichNote = (note: string) => note.startsWith('<');

export function RichNote({ note, testID, height = 200 }: { note: string; testID: string; height?: number }) {
  if (!note) return null;
  if (!isRichNote(note)) {
    return (
      <Text style={styles.text} testID={testID}>
        {note}
      </Text>
    );
  }
  return <RichTextEditor key={note} initialHtml={note} readOnly height={height} testID={testID} />;
}

const styles = StyleSheet.create({ text: { ...Typography.body, color: Colors.textSecondary } });
