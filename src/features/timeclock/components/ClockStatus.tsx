// Estado del turno: en curso (con contador vivo), marcas sin enviar y foto adjunta.
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import type { TimeEntry } from '../api';
import { elapsedLabel, fmtDateTime } from '../format';

/** Hora actual que se refresca cada minuto (para el contador del turno). */
function useNow(everyMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}

interface Props {
  open: TimeEntry | null;
  localOpenSince: string | null;
  queuedCount: number;
  syncing: boolean;
  photoUri: string | null;
  onSync: () => void;
  onClearPhoto: () => void;
}

export function ClockStatus({ open, localOpenSince, queuedCount, syncing, photoUri, onSync, onClearPhoto }: Props) {
  const now = useNow();
  const since = open?.clockInAt ?? localOpenSince;
  return (
    <Card testID="timeclock-panel" style={styles.card}>
      <View style={[styles.status, since ? styles.statusOn : styles.statusOff]} testID="timeclock-status">
        <Ionicons name={since ? 'time' : 'time-outline'} size={26} color={since ? Colors.successDark : Colors.textMuted} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{since ? 'Turno en curso' : 'Sin turno abierto'}</Text>
          {since ? (
            <>
              <Text style={styles.elapsed} testID="timeclock-elapsed">{elapsedLabel(since, now)}</Text>
              <Text style={styles.sub}>
                {open ? open.projectName : 'Pendiente de sincronizar'} · desde {fmtDateTime(since)}
              </Text>
            </>
          ) : (
            <Text style={styles.sub}>Elige la obra y marca tu entrada.</Text>
          )}
        </View>
      </View>

      {since ? <Text style={styles.help} testID="timeclock-lock-help">Marca la salida para cambiar de obra.</Text> : null}

      {queuedCount > 0 && (
        <View style={styles.queued} testID="timeclock-queued">
          <Text style={styles.queuedText}>{queuedCount} marca(s) sin enviar; se reintenta automáticamente.</Text>
          <Button testID="timeclock-sync-btn" label="Sincronizar ahora" variant="outline" size="md" loading={syncing} onPress={onSync} />
        </View>
      )}

      {photoUri ? (
        <View style={styles.photo}>
          <Image source={{ uri: photoUri }} style={styles.thumb} testID="timeclock-photo-thumb" />
          <Text style={[styles.sub, { flex: 1 }]}>Foto lista para la próxima marca</Text>
          <Button testID="timeclock-photo-clear-btn" label="Quitar" variant="ghost" onPress={onClearPhoto} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.md },
  status: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md, borderRadius: Radii.lg },
  statusOn: { backgroundColor: Colors.successLight },
  statusOff: { backgroundColor: Colors.surfaceSubtle },
  title: { ...Typography.title, color: Colors.text },
  elapsed: { ...Typography.headline, color: Colors.successDark },
  sub: { ...Typography.caption, color: Colors.textSecondary },
  help: { ...Typography.caption, color: Colors.textMuted },
  queued: { gap: Spacing.sm, padding: Spacing.md, borderRadius: Radii.lg, backgroundColor: Colors.warningLight },
  queuedText: { ...Typography.caption, color: Colors.warningDark },
  photo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  thumb: { width: 48, height: 48, borderRadius: Radii.md },
});
