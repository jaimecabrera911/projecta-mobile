import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { TaskDescriptionEditor } from '@/features/schedule/components/TaskDescriptionEditor';
import { useAuthStore } from '@/stores/auth-store';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import type { CommentTarget } from '../api';
import { useComments } from '../hooks/use-comments';
import { CommentItem } from './CommentItem';

/** Hilo de comentarios de una tarjeta; el autor de cada comentario es el usuario de la sesión activa. */
export function CommentsThread({ target, testID = 'comments' }: { target: CommentTarget; testID?: string }) {
  const userId = useAuthStore((s) => s.user?.id);
  const { items, loading, saving, error, add, edit, remove } = useComments(target);
  const [draft, setDraft] = useState('');
  // Cambiar la clave remonta el editor vacío tras publicar.
  const [editorKey, setEditorKey] = useState(0);

  const publish = async () => {
    if (await add(draft)) {
      setDraft('');
      setEditorKey((k) => k + 1);
    }
  };

  return (
    <View style={styles.root} testID={testID}>
      <View style={styles.title}>
        <Ionicons name="chatbubbles-outline" size={22} color={Colors.text} />
        <Text style={styles.titleText}>Comentarios ({items.length})</Text>
      </View>

      {loading && <ActivityIndicator color={Colors.primary} testID={`${testID}-loading`} />}
      {Boolean(error) && <Text style={styles.error} testID={`${testID}-error`}>{error}</Text>}
      {!loading && !error && items.length === 0 && <Text style={styles.empty}>Aún no hay comentarios.</Text>}

      {items.map((c) => (
        <CommentItem key={c.id} comment={c} mine={Boolean(userId) && c.authorId === userId} saving={saving} onEdit={edit} onDelete={remove} />
      ))}

      <TaskDescriptionEditor key={editorKey} testID={`${testID}-editor`} initialHtml="" readOnly={saving} onChange={setDraft} height={300} />
      <Button
        testID={`${testID}-publish`}
        label={saving ? 'Publicando...' : 'Comentar'}
        loading={saving}
        disabled={saving || draft.replace(/<[^>]*>|&nbsp;|\s/g, '') === ''}
        onPress={() => void publish()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: Spacing.sm },
  title: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  titleText: { ...Typography.title, color: Colors.text },
  empty: { ...Typography.body, color: Colors.textSecondary },
  error: { ...Typography.body, color: Colors.dangerDark },
});
