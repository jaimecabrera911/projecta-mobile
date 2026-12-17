// Fila de un turno: persona/obra, rango, horas, estado, avisos, evidencia y acciones opcionales.
import React from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import { photoEndpoint, type TimeEntry } from '../api';
import { flagLabel, fmtDateTime, fmtHours, fmtMoney, mapsUrl } from '../format';

interface Props {
  entry: TimeEntry;
  /** Muestra a la persona en vez de la obra (vista de aprobación). */
  showPerson?: boolean;
  onApprove?: (id: string) => void;
  onEdit?: (entry: TimeEntry) => void;
  /** Muestra fotos y ubicación de evidencia (solo en la vista de aprobación). */
  showEvidence?: boolean;
}

function LocationLink({ id, kind, at }: { id: string; kind: string; at: { lat: number; lng: number } }) {
  return (
    <TouchableOpacity
      testID={`timeclock-location-${kind}-${id}`}
      accessibilityRole="link"
      onPress={() => void Linking.openURL(mapsUrl(at))}
      style={styles.link}
    >
      <Text style={styles.linkText}>Ver ubicación de {kind === 'in' ? 'entrada' : 'salida'}</Text>
    </TouchableOpacity>
  );
}

export function EntryRow({ entry, showPerson, onApprove, onEdit, showEvidence }: Props) {
  const approved = entry.status === 'approved';
  const costVisible = entry.cost !== undefined;
  const noRate = costVisible && entry.hourlyCost === null;
  return (
    <View style={styles.row} testID={`timeclock-entry-${entry.id}`}>
      <View style={styles.head}>
        <Text style={styles.title}>{showPerson ? entry.userName : entry.projectName}</Text>
        <Badge
          size="sm"
          label={approved ? 'Aprobado' : entry.status === 'open' ? 'En curso' : 'Pendiente'}
          variant={approved ? 'success' : entry.status === 'open' ? 'primary' : 'warning'}
          testID={`timeclock-entry-status-${entry.id}`}
        />
      </View>
      <Text style={styles.sub}>
        {fmtDateTime(entry.clockInAt)} - {entry.clockOutAt ? fmtDateTime(entry.clockOutAt) : 'en curso'} · {fmtHours(entry.hours)}
        {entry.breakMinutes ? ` (descanso ${entry.breakMinutes} min)` : ''}
        {costVisible && entry.cost !== null && !noRate ? ` · ${fmtMoney(entry.cost ?? 0)}` : ''}
      </Text>
      {noRate && <Text style={styles.flag} testID={`timeclock-no-rate-${entry.id}`}>Sin tarifa: el costo de este turno cuenta como 0</Text>}
      {entry.flags.map((f) => (
        <Text key={f} style={styles.flag}>{flagLabel(f)}</Text>
      ))}
      {showEvidence && (
        <>
          {(entry.hasPhotoIn || entry.hasPhotoOut) && (
            <View style={styles.photos}>
              {entry.hasPhotoIn && <AuthenticatedImage requiresAuth uri={photoEndpoint(entry.id, 'in')} style={styles.photo} testID={`timeclock-photo-in-${entry.id}`} />}
              {entry.hasPhotoOut && <AuthenticatedImage requiresAuth uri={photoEndpoint(entry.id, 'out')} style={styles.photo} testID={`timeclock-photo-out-${entry.id}`} />}
            </View>
          )}
          {entry.inLocation && <LocationLink id={entry.id} kind="in" at={entry.inLocation} />}
          {entry.outLocation && <LocationLink id={entry.id} kind="out" at={entry.outLocation} />}
        </>
      )}
      {(onApprove || onEdit) && entry.status === 'pending' && (
        <View style={styles.actions}>
          {onEdit && (
            <Button testID={`timeclock-edit-btn-${entry.id}`} label="Corregir" variant="outline" size="md" onPress={() => onEdit(entry)} />
          )}
          {onApprove && (
            <Button testID={`timeclock-approve-btn-${entry.id}`} label="Aprobar" variant="success" size="md" onPress={() => onApprove(entry.id)} />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: Spacing.xs },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.sm },
  title: { ...Typography.title, color: Colors.text, flex: 1 },
  sub: { ...Typography.caption, color: Colors.textSecondary },
  flag: { ...Typography.caption, color: Colors.warningDark },
  link: { minHeight: 48, justifyContent: 'center' },
  linkText: { ...Typography.caption, color: Colors.info, textDecorationLine: 'underline' },
  photos: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.xs },
  photo: { width: 72, height: 72, borderRadius: 8 },
  actions: { flexDirection: 'row', gap: Spacing.sm, justifyContent: 'flex-end', marginTop: Spacing.xs },
});
