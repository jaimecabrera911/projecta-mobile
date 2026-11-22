// src/app/(tabs)/daily-logs.tsx
// Tab 4: Bitácora Diaria de Obra (Daily Logs) con Fotos y Privacidad.
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SelectChip } from '@/components/ui/SelectChip';
import { useDailyLogStore, type WeatherType } from '@/stores/daily-log-store';
import { useProjectStore } from '@/stores/project-store';
import { useRoleStore } from '@/stores/role-store';
import { captureOrPickPhoto } from '@/lib/image-utils';

export default function DailyLogsScreen() {
  const { logs, addLog, toggleLogVisibility } = useDailyLogStore();
  const { activeProjectId } = useProjectStore();
  const { roleConfig } = useRoleStore();

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  // Estados del Formulario de Nueva Bitácora
  const [weather, setWeather] = useState<WeatherType>('sunny');
  const [officials, setOfficials] = useState('3');
  const [helpers, setHelpers] = useState('2');
  const [downtimeHours, setDowntimeHours] = useState('0');
  const [downtimeReason, setDowntimeReason] = useState('');
  const [notes, setNotes] = useState('');
  const [visibleToClient, setVisibleToClient] = useState(true);
  const [photos, setPhotos] = useState<{ id: string; url: string; caption?: string; created_at: string }[]>([]);
  const [isCapturing, setIsCapturing] = useState(false);

  const weatherOptions = [
    { value: 'sunny', label: 'Soleado' },
    { value: 'rainy', label: 'Lluvioso' },
    { value: 'cloudy', label: 'Nublado' },
  ];

  const handleAddPhoto = async (source: 'camera' | 'library') => {
    setIsCapturing(true);
    const uri = await captureOrPickPhoto({ source, maxDimension: 1200, quality: 0.7 });
    setIsCapturing(false);

    if (uri) {
      setPhotos((prev) => [
        ...prev,
        {
          id: `photo_${Date.now()}`,
          url: uri,
          caption: 'Foto de avance diario',
          created_at: new Date().toISOString(),
        },
      ]);
    }
  };

  const handleSaveLog = () => {
    if (!notes.trim()) {
      Alert.alert('Faltan datos', 'Por favor describe las actividades y avances de la jornada.');
      return;
    }

    const offCount = parseInt(officials, 10) || 0;
    const helpCount = parseInt(helpers, 10) || 0;

    addLog({
      project_id: activeProjectId,
      date: new Date().toISOString().split('T')[0],
      weather,
      officials_count: offCount,
      helpers_count: helpCount,
      total_workers: offCount + helpCount,
      downtime_hours: parseInt(downtimeHours, 10) || 0,
      downtime_reason: downtimeReason,
      notes: notes.trim(),
      visible_to_client: visibleToClient,
      author_name: roleConfig.name,
      author_role: roleConfig.label,
      photos,
    });

    // Resetear formulario
    setNotes('');
    setPhotos([]);
    setDowntimeHours('0');
    setDowntimeReason('');
    setModalVisible(false);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Banner Superior con Botón de Nueva Entrada */}
        <View style={styles.topBanner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>Bitácora Diaria de Obra</Text>
            <Text style={styles.bannerSubtitle}>
              Documenta cuadrilla, clima y avances fotográficos de la jornada
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setModalVisible(true)}
            style={styles.addEntryBtn}
            accessibilityLabel="Nueva entrada de bitácora"
          >
            <Ionicons name="add" size={20} color={Colors.textInverse} />
            <Text style={styles.addEntryBtnText}>Nueva</Text>
          </TouchableOpacity>
        </View>

        {/* Listado de Entradas de Bitácora */}
        {logs.map((log) => (
          <Card key={log.id} style={styles.logCard}>
            {/* Cabecera de la Entrada */}
            <View style={styles.logHeader}>
              <View style={styles.dateGroup}>
                <View style={styles.weatherIconBox}>
                  <Ionicons
                    name={
                      log.weather === 'sunny'
                        ? 'sunny'
                        : log.weather === 'rainy'
                        ? 'rainy'
                        : 'cloud'
                    }
                    size={18}
                    color={log.weather === 'sunny' ? '#D97706' : '#2563EB'}
                  />
                </View>
                <View>
                  <Text style={styles.logDate}>{log.date}</Text>
                  <Text style={styles.logAuthor}>
                    Por {log.author_name} ({log.author_role})
                  </Text>
                </View>
              </View>

              {/* Selector de Privacidad */}
              <TouchableOpacity
                onPress={() => toggleLogVisibility(log.id)}
                style={[
                  styles.visibilityToggle,
                  log.visible_to_client ? styles.visPublic : styles.visPrivate,
                ]}
              >
                <Ionicons
                  name={log.visible_to_client ? 'eye-outline' : 'eye-off-outline'}
                  size={14}
                  color={log.visible_to_client ? Colors.successDark : Colors.infoHover}
                />
                <Text
                  style={[
                    styles.visibilityText,
                    { color: log.visible_to_client ? Colors.successDark : Colors.infoHover },
                  ]}
                >
                  {log.visible_to_client ? 'Visible Cliente' : 'Uso Interno'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Cuadrilla y Paros */}
            <View style={styles.crewInfoRow}>
              <View style={styles.crewTag}>
                <Ionicons name="people" size={13} color={Colors.secondary} />
                <Text style={styles.crewText}>
                  {log.officials_count} Oficiales · {log.helpers_count} Ayudantes (Total: {log.total_workers})
                </Text>
              </View>
              {log.downtime_hours > 0 && (
                <View style={styles.downtimeTag}>
                  <Ionicons name="alert-circle" size={13} color={Colors.danger} />
                  <Text style={styles.downtimeText}>
                    Paro de {log.downtime_hours}h por clima
                  </Text>
                </View>
              )}
            </View>

            {/* Notas de la Jornada */}
            <Text style={styles.logNotes}>{log.notes}</Text>

            {/* Galería de Fotografías */}
            {log.photos.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.photosScroll}
                contentContainerStyle={styles.photosContainer}
              >
                {log.photos.map((photo) => (
                  <TouchableOpacity
                    key={photo.id}
                    onPress={() => setSelectedPhoto(photo.url)}
                    style={styles.photoThumbContainer}
                  >
                    <Image source={{ uri: photo.url }} style={styles.photoThumb} />
                    {photo.caption && (
                      <View style={styles.captionOverlay}>
                        <Text style={styles.captionText} numberOfLines={1}>
                          {photo.caption}
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </Card>
        ))}
      </ScrollView>

      {/* Modal Formulario de Nueva Bitácora */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nueva Bitácora de Obra</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false}>
            {/* Clima */}
            <SelectChip
              label="Condición Climática de la Jornada"
              options={weatherOptions}
              selectedValue={weather}
              onSelect={(val) => setWeather(val as WeatherType)}
            />

            {/* Cuadrilla */}
            <View style={styles.formRow}>
              <View style={{ flex: 1, marginRight: Spacing.sm }}>
                <Input
                  label="Oficiales"
                  keyboardType="numeric"
                  value={officials}
                  onChangeText={setOfficials}
                  placeholder="3"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Input
                  label="Ayudantes"
                  keyboardType="numeric"
                  value={helpers}
                  onChangeText={setHelpers}
                  placeholder="2"
                />
              </View>
            </View>

            {/* Paro por lluvia o fuerza mayor */}
            {weather === 'rainy' && (
              <View style={styles.downtimeBox}>
                <Input
                  label="Horas de Paro por Lluvia"
                  keyboardType="numeric"
                  value={downtimeHours}
                  onChangeText={setDowntimeHours}
                  placeholder="2"
                />
                <Input
                  label="Causa del Paro"
                  value={downtimeReason}
                  onChangeText={setDowntimeReason}
                  placeholder="Ej: Fuerte aguacero impidió cargue exterior..."
                />
              </View>
            )}

            {/* Notas Técnicas */}
            <Input
              label="Notas y Avances de la Jornada"
              required
              multiline
              numberOfLines={4}
              value={notes}
              onChangeText={setNotes}
              placeholder="Describe las tareas ejecutadas hoy, materiales recibidos o imprevistos..."
              style={styles.multilineInput}
            />

            {/* Fotografías de Avance */}
            <View style={styles.photoCaptureSection}>
              <Text style={styles.formSectionLabel}>Fotos de Avance de Obra</Text>
              <View style={styles.photoActionButtons}>
                <Button
                  label="Tomar Foto (Cámara)"
                  size="sm"
                  variant="primary"
                  icon={<Ionicons name="camera" size={16} color={Colors.textInverse} />}
                  onPress={() => handleAddPhoto('camera')}
                  loading={isCapturing}
                  style={{ flex: 1, marginRight: Spacing.xs }}
                />
                <Button
                  label="Galería"
                  size="sm"
                  variant="outline"
                  icon={<Ionicons name="image" size={16} color={Colors.secondary} />}
                  onPress={() => handleAddPhoto('library')}
                  style={{ flex: 1 }}
                />
              </View>

              {/* Vista previa de fotos adjuntadas */}
              {photos.length > 0 && (
                <View style={styles.previewGrid}>
                  {photos.map((ph) => (
                    <View key={ph.id} style={styles.previewThumbBox}>
                      <Image source={{ uri: ph.url }} style={styles.previewThumb} />
                      <TouchableOpacity
                        onPress={() => setPhotos((prev) => prev.filter((p) => p.id !== ph.id))}
                        style={styles.removePhotoBtn}
                      >
                        <Ionicons name="trash" size={12} color={Colors.textInverse} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* Selector de Privacidad para el Cliente */}
            <TouchableOpacity
              onPress={() => setVisibleToClient(!visibleToClient)}
              style={styles.privacyCheckboxRow}
            >
              <Ionicons
                name={visibleToClient ? 'checkbox' : 'square-outline'}
                size={22}
                color={visibleToClient ? Colors.primary : Colors.textMuted}
              />
              <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                <Text style={styles.privacyCheckTitle}>Visible para el Cliente en su Portal</Text>
                <Text style={styles.privacyCheckSub}>
                  Si se desmarca, esta entrada solo será visible para el equipo interno de obra.
                </Text>
              </View>
            </TouchableOpacity>

            {/* Guardar Entrada */}
            <Button
              label="Guardar Entrada en Bitácora"
              variant="primary"
              size="lg"
              onPress={handleSaveLog}
              style={{ marginTop: Spacing.lg, marginBottom: Spacing.xxl }}
            />
          </ScrollView>
        </View>
      </Modal>

      {/* Lightbox Modal de Foto de Bitácora */}
      <Modal
        visible={Boolean(selectedPhoto)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedPhoto(null)}
      >
        <View style={styles.lightboxContainer}>
          <TouchableOpacity
            style={styles.lightboxCloseBtn}
            onPress={() => setSelectedPhoto(null)}
          >
            <Ionicons name="close" size={24} color={Colors.textInverse} />
          </TouchableOpacity>
          {selectedPhoto && (
            <Image
              source={{ uri: selectedPhoto }}
              style={styles.lightboxImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: 40,
  },
  topBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  bannerTitle: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  bannerSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  addEntryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.md,
    gap: 4,
    ...Shadows.fab,
  },
  addEntryBtnText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.textInverse,
  },
  logCard: {
    marginBottom: Spacing.md,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.xs,
  },
  dateGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  weatherIconBox: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logDate: {
    ...Typography.bodyBold,
    color: Colors.text,
  },
  logAuthor: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textMuted,
  },
  visibilityToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radii.full,
    gap: 4,
  },
  visPublic: {
    backgroundColor: Colors.successLight,
  },
  visPrivate: {
    backgroundColor: '#EFF6FF',
  },
  visibilityText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '700',
  },
  crewInfoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginVertical: Spacing.xs,
  },
  crewTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radii.sm,
  },
  crewText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  downtimeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.dangerLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radii.sm,
  },
  downtimeText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.danger,
    fontWeight: '600',
  },
  logNotes: {
    ...Typography.body,
    color: Colors.text,
    lineHeight: 20,
    marginVertical: Spacing.xs,
  },
  photosScroll: {
    marginTop: Spacing.sm,
  },
  photosContainer: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  photoThumbContainer: {
    width: 140,
    height: 100,
    borderRadius: Radii.md,
    overflow: 'hidden',
    position: 'relative',
  },
  photoThumb: {
    width: '100%',
    height: '100%',
  },
  captionOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  captionText: {
    ...Typography.caption,
    fontSize: 9,
    color: Colors.textInverse,
  },
  modalContent: {
    flex: 1,
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  formScroll: {
    flex: 1,
  },
  formRow: {
    flexDirection: 'row',
  },
  downtimeBox: {
    backgroundColor: Colors.dangerLight,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    marginBottom: Spacing.md,
  },
  multilineInput: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  photoCaptureSection: {
    marginBottom: Spacing.md,
  },
  formSectionLabel: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  photoActionButtons: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
  },
  previewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  previewThumbBox: {
    position: 'relative',
    width: 80,
    height: 80,
    borderRadius: Radii.sm,
    overflow: 'hidden',
  },
  previewThumb: {
    width: '100%',
    height: '100%',
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(239,68,68,0.9)',
    borderRadius: Radii.full,
    padding: 4,
  },
  privacyCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    marginVertical: Spacing.sm,
  },
  privacyCheckTitle: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  privacyCheckSub: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
  },
  lightboxContainer: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  lightboxCloseBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: Radii.full,
    padding: Spacing.sm,
    zIndex: 10,
  },
  lightboxImage: {
    width: '100%',
    height: '80%',
    borderRadius: Radii.md,
  },
});
