import { useCallback, useEffect, useState } from 'react';
import { notify } from '@/lib/notify';
import { commentsApi, targetKey, type Comment, type CommentTarget } from '../api';

const msg = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

export function useComments(target: CommentTarget) {
  const key = targetKey(target);
  const [items, setItems] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reinicia el hilo al cambiar de tarjeta antes de pedir el nuevo
    setLoading(true);
    setItems([]);
    setError('');
    commentsApi
      .list(target)
      .then((r) => !cancelled && setItems(r.items))
      .catch((e) => !cancelled && setError(msg(e, 'No se pudieron cargar los comentarios')))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // `target` se identifica por `key`; el objeto se recrea en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const run = useCallback(async (fn: () => Promise<void>, fallback: string) => {
    setSaving(true);
    try {
      await fn();
      return true;
    } catch (e) {
      notify(msg(e, fallback), 'danger');
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const add = (body: string) =>
    run(async () => {
      const created = await commentsApi.create(target, body);
      setItems((prev) => [...prev, created]);
    }, 'No se pudo publicar el comentario');

  const edit = (id: string, body: string) =>
    run(async () => {
      const updated = await commentsApi.update(id, body);
      setItems((prev) => prev.map((c) => (c.id === id ? updated : c)));
    }, 'No se pudo guardar el comentario');

  const remove = (id: string) =>
    run(async () => {
      await commentsApi.remove(id);
      setItems((prev) => prev.filter((c) => c.id !== id));
    }, 'No se pudo eliminar el comentario');

  return { items, loading, saving, error, add, edit, remove };
}
