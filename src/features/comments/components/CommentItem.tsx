import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { initialsOf } from '@/features/schedule/components/schedule-assignees';
import { TaskDescriptionEditor } from '@/features/schedule/components/TaskDescriptionEditor';
import { fmtDateTime } from '@/features/timeclock/format';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import type { Comment } from '../api';
import { RichTextView } from './RichTextView';

interface Props {
  comment: Comment;
  mine: boolean;
  saving: boolean;
  onEdit: (id: string, body: string) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
}

type Mode = 'view' | 'edit' | 'confirmDelete';

export function CommentItem({ comment, mine, saving, onEdit, onDelete }: Props) {
  const [mode, setMode] = useState<Mode>('view');
  const [draft, setDraft] = useState(comment.body);
  const id = comment.id;

  const save = async () => {
    if (await onEdit(id, draft)) setMode('view');
  };

  return (
    <View style={styles.card} testID={`comment-${id}`}>
      <View style={styles.head}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{initialsOf(comment.authorName)}</Text></View>
        <View style={styles.headText}>
          <Text style={styles.author} numberOfLines={1} testID={`comment-author-${id}`}>{comment.authorName}</Text>
          <Text style={styles.date}>{fmtDateTime(comment.createdAt)}{comment.edited ? ' · editado' : ''}</Text>
        </View>
        {mine && mode === 'view' && (
          <View style={styles.actions}>
            <TouchableOpacity testID={`comment-edit-${id}`} accessibilityRole="button" accessibilityLabel="Editar comentario" onPress={() => { setDraft(comment.body); setMode('edit'); }} style={styles.iconBtn}>
              <Ionicons name="create-outline" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity testID={`comment-delete-${id}`} accessibilityRole="button" accessibilityLabel="Eliminar comentario" onPress={() => setMode('confirmDelete')} style={styles.iconBtn}>
              <Ionicons name="trash-outline" size={20} color={Colors.dangerDark} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {mode === 'edit' ? (
        <>
          <TaskDescriptionEditor key={`edit-${id}`} testID={`comment-editor-${id}`} initialHtml={comment.body} readOnly={saving} onChange={setDraft} height={300} />
          <View style={styles.row}>
            <Button testID={`comment-cancel-${id}`} label="Cancelar" variant="outline" size="sm" disabled={saving} onPress={() => setMode('view')} />
            <Button testID={`comment-save-${id}`} label="Guardar" size="sm" loading={saving} disabled={saving} onPress={() => void save()} />
          </View>
        </>
      ) : (
        <RichTextView html={comment.body} testID={`comment-body-${id}`} />
      )}

      {mode === 'confirmDelete' && (
        <View style={styles.confirm} testID={`comment-confirm-${id}`}>
          <Text style={styles.confirmText}>¿Eliminar este comentario?</Text>
          <View style={styles.row}>
            <Button testID={`comment-confirm-no-${id}`} label="No" variant="outline" size="sm" disabled={saving} onPress={() => setMode('view')} />
            <Button testID={`comment-confirm-yes-${id}`} label="Eliminar" variant="danger" size="sm" loading={saving} disabled={saving} onPress={() => void onDelete(id)} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.md, borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.lg, backgroundColor: Colors.surface, gap: Spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { ...Typography.caption, fontWeight: '800', color: Colors.primaryHover },
  headText: { flex: 1 },
  author: { ...Typography.bodyBold, color: Colors.text },
  date: { ...Typography.caption, color: Colors.textSecondary },
  actions: { flexDirection: 'row' },
  iconBtn: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.sm },
  confirm: { gap: Spacing.sm, padding: Spacing.sm, borderRadius: Radii.md, backgroundColor: Colors.surfaceSubtle },
  confirmText: { ...Typography.body, color: Colors.text },
});
