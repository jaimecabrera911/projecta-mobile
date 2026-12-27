// Fila de un turno. En aprobación muestra persona, evidencia y acciones; en "Mis horas", la obra y el GPS.
import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage';
import { Button } from '@/components/ui/Button';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { photoEndpoint, type TimeEntry } from '../api';
import { flagLabel, fmtHours, fmtMoney, fmtRange, mapsUrl } from '../format';
import { Chip } from './Chip';

interface Props {
  entry: TimeEntry;
  /** Vista de aprobación: persona, avatar, fotos y ubicación. */
  review?: boolean;
  onApprove?: (id: string) => void;
  onEdit?: (entry: TimeEntry) => void;
}

const STATUS = {
  approved: { label: 'APROBADO', tone: 'success' },
  open: { label: 'EN CURSO', tone: 'info' },
  pending: { label: 'PENDIENTE', tone: 'warning' },
} as const;

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');

export function EntryRow({ entry, review, onApprove, onEdit }: Props) {
  const costVisible = entry.cost !== undefined;
  const noRate = costVisible && entry.hourlyCost === null;
  const missingGps = entry.flags.some((f) => f === 'no_gps_in' || f === 'no_gps_out');
  const fullGps = !missingGps && entry.inLocation !== null && entry.outLocation !== null;
  const status = <Chip label={STATUS[entry.status].label} tone={STATUS[entry.status].tone} testID={`timeclock-entry-status-${entry.id}`} />;

  return (
    <View style={styles.row} testID={`timeclock-entry-${entry.id}`}>
      {review && (
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials(entry.userName)}</Text>
        </View>
      )}
      <View style={styles.body}>
        <View style={styles.line}>
          <Text style={styles.title}>{review ? entry.userName : entry.projectName}</Text>
          {review && status}
        </View>
        <View style={styles.line}>
          <Ionicons name="time-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.sub}>{fmtRange(entry.clockInAt, entry.clockOutAt)}</Text>
          <Text style={styles.hours}>{fmtHours(entry.hours)}</Text>
          {entry.breakMinutes ? <Text style={styles.sub}>descanso {entry.breakMinutes} min</Text> : null}
          {costVisible && entry.cost !== null && !noRate ? <Text style={styles.sub}>{fmtMoney(entry.cost ?? 0)}</Text> : null}
          {!review && fullGps && <Chip label="GPS entrada y salida" tone="success" icon="location-outline" />}
          {!review && entry.flags.map((f) => <Chip key={f} label={flagLabel(f)} tone="warning" icon="alert-circle-outline" />)}
        </View>
        {review && (
          <View style={styles.line}>
            {noRate && (
              <Chip label="Sin tarifa: el costo de este turno cuenta como 0" tone="warning" icon="information-circle-outline" testID={`timeclock-no-rate-${entry.id}`} />
            )}
            {entry.flags.map((f) => (
              <Chip key={f} label={flagLabel(f)} tone="warning" icon="alert-circle-outline" />
            ))}
            {entry.inLocation && (
              <Chip label="Ubicación entrada" tone="info" icon="location-outline" testID={`timeclock-location-in-${entry.id}`} onPress={() => void Linking.openURL(mapsUrl(entry.inLocation!))} />
            )}
            {entry.outLocation && (
              <Chip label="Ubicación salida" tone="info" icon="location-outline" testID={`timeclock-location-out-${entry.id}`} onPress={() => void Linking.openURL(mapsUrl(entry.outLocation!))} />
            )}
          </View>
        )}
        {review && (entry.hasPhotoIn || entry.hasPhotoOut) && (
          <View style={styles.line}>
            {entry.hasPhotoIn && <AuthenticatedImage requiresAuth uri={photoEndpoint(entry.id, 'in')} style={styles.photo} testID={`timeclock-photo-in-${entry.id}`} />}
            {entry.hasPhotoOut && <AuthenticatedImage requiresAuth uri={photoEndpoint(entry.id, 'out')} style={styles.photo} testID={`timeclock-photo-out-${entry.id}`} />}
          </View>
        )}
      </View>
      {!review && status}
      {entry.status === 'pending' && (onApprove || onEdit) && (
        <View style={styles.actions}>
          {onEdit && (
            <Button testID={`timeclock-edit-btn-${entry.id}`} label="Corregir" variant="outline" size="md" icon={<Ionicons name="pencil-outline" size={16} color={Colors.text} />} onPress={() => onEdit(entry)} />
          )}
          {onApprove && (
            <Button testID={`timeclock-approve-btn-${entry.id}`} label="Aprobar" variant="success" size="md" icon={<Ionicons name="checkmark" size={16} color={Colors.textInverse} />} onPress={() => onApprove(entry.id)} />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  avatar: { width: 40, height: 40, borderRadius: Radii.full, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { ...Typography.caption, fontWeight: '700', color: Colors.warningDark },
  body: { flexGrow: 1, flexShrink: 1, flexBasis: 220, gap: Spacing.sm },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm },
  title: { ...Typography.title, color: Colors.text, flexShrink: 1 },
  sub: { ...Typography.caption, color: Colors.textSecondary },
  hours: {
    ...Typography.caption,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: Colors.text,
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.sm,
  },
  photo: { width: 72, height: 72, borderRadius: Radii.md },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginLeft: 'auto' },
});
