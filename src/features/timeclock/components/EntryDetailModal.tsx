// Detalle de un turno antes de aprobarlo: horario, avisos, evidencia y ubicación.
import React, { useMemo } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PointsMap } from '@/components/map/PointsMap';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage';
import { Button } from '@/components/ui/Button';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { photoEndpoint, type TimeEntry } from '../api';
import { flagLabel, fmtDateTime, fmtHours, fmtMoney } from '../format';
import { Chip } from './Chip';
import { entryPoints } from './entry-points';

interface Props {
  entry: TimeEntry;
  onClose: () => void;
  onApprove?: (id: string) => void;
  onEdit?: (entry: TimeEntry) => void;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

export function EntryDetailModal({ entry, onClose, onApprove, onEdit }: Props) {
  const points = useMemo(() => entryPoints(entry), [entry]);
  const noRate = entry.cost !== undefined && entry.hourlyCost === null;
  const status = entry.status === 'approved' ? 'Aprobado' : entry.status === 'open' ? 'En curso' : 'Pendiente';
  const photos = (['in', 'out'] as const).filter((k) => (k === 'in' ? entry.hasPhotoIn : entry.hasPhotoOut));

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} testID="timeclock-detail-modal">
          <View style={styles.head}>
            <View style={styles.headTexts}>
              <Text style={styles.title}>{entry.userName}</Text>
              <Text style={styles.label}>{entry.projectName}</Text>
            </View>
            <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar detalle" testID="timeclock-detail-close">
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            <Row label="Estado" value={status} />
            <Row label="Entrada" value={fmtDateTime(entry.clockInAt)} />
            <Row label="Salida" value={entry.clockOutAt ? fmtDateTime(entry.clockOutAt) : 'En curso'} />
            <Row label="Descanso" value={`${entry.breakMinutes} min`} />
            <Row label="Horas" value={fmtHours(entry.hours)} />
            {entry.cost !== undefined && <Row label="Costo del turno" value={noRate ? 'Sin tarifa' : fmtMoney(entry.cost ?? 0)} />}
            {entry.note ? <Row label="Nota" value={entry.note} /> : null}

            {(noRate || entry.flags.length > 0) && (
              <View style={styles.chips}>
                {noRate && <Chip label="Sin tarifa: el costo de este turno cuenta como 0" tone="warning" icon="information-circle-outline" />}
                {entry.flags.map((f) => (
                  <Chip key={f} label={flagLabel(f)} tone="warning" icon="alert-circle-outline" />
                ))}
              </View>
            )}

            <Text style={styles.section}>Fotos</Text>
            {photos.length === 0 ? (
              <Text style={styles.label}>Este turno no tiene fotos.</Text>
            ) : (
              <View style={styles.photos}>
                {photos.map((kind) => (
                  <View key={kind} style={styles.photoBox}>
                    <AuthenticatedImage requiresAuth uri={photoEndpoint(entry.id, kind)} style={styles.photo} testID={`timeclock-detail-photo-${kind}`} />
                    <Text style={styles.label}>{kind === 'in' ? 'Entrada' : 'Salida'}</Text>
                  </View>
                ))}
              </View>
            )}

            <Text style={styles.section}>Ubicación</Text>
            {points.length === 0 ? (
              <Text style={styles.label}>Este turno se registró sin GPS.</Text>
            ) : (
              <>
                <View style={styles.map}>
                  <PointsMap points={points} testID="timeclock-detail-map" />
                </View>
                <Text style={styles.label}>Verde: entrada. Naranja: salida.</Text>
              </>
            )}
          </ScrollView>

          {entry.status === 'pending' && (onApprove || onEdit) && (
            <View style={styles.actions}>
              {onEdit && (
                <Button
                  testID="timeclock-detail-edit"
                  label="Corregir"
                  variant="outline"
                  style={styles.action}
                  onPress={() => {
                    onClose();
                    onEdit(entry);
                  }}
                />
              )}
              {onApprove && (
                <Button
                  testID="timeclock-detail-approve"
                  label="Aprobar"
                  variant="success"
                  style={styles.action}
                  onPress={() => {
                    onClose();
                    onApprove(entry.id);
                  }}
                />
              )}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.backdrop, justifyContent: 'center', alignItems: 'center', padding: Spacing.md },
  sheet: { width: '100%', maxWidth: 640, maxHeight: '90%', backgroundColor: Colors.surface, borderRadius: Radii.lg, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  headTexts: { flex: 1 },
  title: { ...Typography.headline, color: Colors.text },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  body: { padding: Spacing.md, gap: Spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md },
  label: { ...Typography.body, color: Colors.textSecondary },
  value: { ...Typography.bodyBold, color: Colors.text, flexShrink: 1, textAlign: 'right' },
  section: { ...Typography.title, color: Colors.text, marginTop: Spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  photos: { flexDirection: 'row', gap: Spacing.md },
  photoBox: { flex: 1, alignItems: 'center', gap: Spacing.xs },
  photo: { width: '100%', height: 180, borderRadius: Radii.md, backgroundColor: Colors.surfaceSubtle },
  map: { height: 260, borderRadius: Radii.md, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border },
  actions: { flexDirection: 'row', gap: Spacing.sm, padding: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.border },
  action: { flex: 1 },
});
