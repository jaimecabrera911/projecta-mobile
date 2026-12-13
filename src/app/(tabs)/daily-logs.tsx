// src/app/(tabs)/daily-logs.tsx
// Tab 4: Bitácora Diaria de Obra (Daily Logs) con Fotos y Privacidad.
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SelectChip } from '@/components/ui/SelectChip';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage';
import { useDailyLogStore, type DailyLogEntry, type WeatherType } from '@/stores/daily-log-store';
import { useProjectStore } from '@/stores/project-store';
import { useAuthStore } from '@/stores/auth-store';
import { captureOrPickPhoto } from '@/lib/image-utils';
import { buildProjectSelector } from '@/lib/project-selector';

const WEATHER_OPTIONS = [
  { value: 'sunny', label: 'Soleado' },
  { value: 'rainy', label: 'Lluvioso' },
  { value: 'cloudy', label: 'Nublado' },
];

interface PendingPhoto {
  id: string;
  uri: string;
  caption: string;
}

export default function DailyLogsScreen() {
  const {
    logs,
    isLoading,
    isSaving,
    error,
    fetchDailyLogs,
    createLogRemote,
    updateLogRemote,
    setLogVisibilityRemote,
    deleteLogRemote,
  } = useDailyLogStore();
  const { activeProjectId, projects, isLoading: projectsLoading, error: projectsError, setActiveProjectId, fetchProjects } = useProjectStore();
  const user = useAuthStore((s) => s.user);
  const activeTenant = useAuthStore((s) => s.activeTenant);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canViewProjects = hasPermission('projects.view');
  const canViewDailyLogs = hasPermission('dailylogs.view');
  const canCreate = canViewDailyLogs;
  const canDelete = hasPermission('dailylogs.manage');

  const activeProject = projects.find((p) => p.id === activeProjectId);
  const [projectSearch, setProjectSearch] = useState('');
  const [projectDropdownVisible, setProjectDropdownVisible] = useState(false);
  const dropdownProjects = useMemo(() => buildProjectSelector(projects, projectSearch).dropdown, [projects, projectSearch]);

  const [formVisible, setFormVisible] = useState(false);
  const [editingLog, setEditingLog] = useState<DailyLogEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DailyLogEntry | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  // Estados del Formulario
  const [weather, setWeather] = useState<WeatherType>('sunny');
  const [officials, setOfficials] = useState('3');
  const [helpers, setHelpers] = useState('2');
  const [downtimeHours, setDowntimeHours] = useState('0');
  const [downtimeReason, setDowntimeReason] = useState('');
  const [notes, setNotes] = useState('');
  const [visibleToClient, setVisibleToClient] = useState(true);
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  useEffect(() => {
    if (canViewProjects) {
      void fetchProjects();
    }
  }, [canViewProjects, fetchProjects]);

  useEffect(() => {
    if (!activeProjectId || !canViewDailyLogs) return;
    void fetchDailyLogs(activeProjectId);
  }, [activeProjectId, canViewDailyLogs, fetchDailyLogs]);

  const resetForm = () => {
    setWeather('sunny');
    setOfficials('3');
    setHelpers('2');
    setDowntimeHours('0');
    setDowntimeReason('');
    setNotes('');
    setVisibleToClient(true);
    setPendingPhotos([]);
    setFormError(null);
  };

  const openCreateForm = () => {
    setEditingLog(null);
    resetForm();
    setFormVisible(true);
  };

  const openEditForm = (log: DailyLogEntry) => {
    setEditingLog(log);
    setWeather(log.weather);
    setOfficials(String(log.officials_count));
    setHelpers(String(log.helpers_count));
    setDowntimeHours(String(log.downtime_hours));
    setDowntimeReason(log.downtime_reason);
    setNotes(log.notes);
    setVisibleToClient(log.visible_to_client);
    setPendingPhotos([]);
    setFormError(null);
    setFormVisible(true);
  };

  const closeForm = () => {
    setFormVisible(false);
    setEditingLog(null);
    resetForm();
  };

  const handleAddPhoto = async (source: 'camera' | 'library') => {
    setIsCapturing(true);
    const uri = await captureOrPickPhoto({ source, maxDimension: 1200, quality: 0.7 });
    setIsCapturing(false);
    if (uri) {
      setPendingPhotos((prev) => [
        ...prev,
        { id: `photo_${Date.now()}_${prev.length}`, uri, caption: 'Foto de avance diario' },
      ]);
    }
  };

  const handleSaveLog = async () => {
    if (!notes.trim()) {
      setFormError('Describe las actividades y avances de la jornada antes de guardar.');
      return;
    }
    if (!activeProjectId) {
      setFormError('Selecciona una obra activa para registrar la bitácora.');
      return;
    }

    const offCount = parseInt(officials, 10) || 0;
    const helpCount = parseInt(helpers, 10) || 0;
    const downtime = parseFloat(downtimeHours) || 0;
    const input = {
      date: new Date().toISOString().split('T')[0],
      weather,
      officialsCount: offCount,
      helpersCount: helpCount,
      downtimeHours: weather === 'rainy' ? downtime : 0,
      downtimeReason: weather === 'rainy' ? downtimeReason.trim() : '',
      notes: notes.trim(),
      visibleToClient,
      authorName: user?.name || 'Usuario',
      authorRole: activeTenant?.role || 'Miembro',
    };

    setFormError(null);
    try {
      if (editingLog) {
        await updateLogRemote(activeProjectId, editingLog.id, { ...input, date: editingLog.date }, pendingPhotos);
      } else {
        await createLogRemote(activeProjectId, input, pendingPhotos);
      }
      closeForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar la bitácora.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !activeProjectId) return;
    try {
      await deleteLogRemote(activeProjectId, deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      // El store ya expone el mensaje de error en el banner superior.
      setDeleteTarget(null);
    }
  };

  const handleRefresh = () => {
    if (activeProjectId) void fetchDailyLogs(activeProjectId);
  };

  const isEditing = Boolean(editingLog);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" onScrollBeginDrag={() => setProjectDropdownVisible(false)}>
        <View style={styles.topBanner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>Bitácora Diaria</Text>
            <Text style={styles.bannerSubtitle}>
              {activeProject ? activeProject.name : 'Selecciona una obra para documentar avances'}
            </Text>
          </View>
          {canCreate && activeProjectId && (
            <TouchableOpacity
              onPress={openCreateForm}
              style={styles.addEntryBtn}
              testID="daily-log-new-btn"
              accessibilityLabel="Nueva entrada de bitácora"
            >
              <Ionicons name="add" size={20} color={Colors.textInverse} />
              <Text style={styles.addEntryBtnText}>Nueva</Text>
            </TouchableOpacity>
          )}
        </View>

        <Input
          testID="daily-log-project-search"
          placeholder="Buscar y seleccionar obra"
          value={projectSearch}
          onFocus={() => setProjectDropdownVisible(true)}
          onChangeText={(value) => {
            setProjectSearch(value);
            setProjectDropdownVisible(true);
          }}
          leftAccessory={<Ionicons name="search" size={18} color={Colors.textMuted} />}
        />
        {projectDropdownVisible && (
          <View style={styles.projectDropdown} testID="daily-log-project-dropdown">
            {projectsLoading && <View style={styles.dropdownState}><ActivityIndicator color={Colors.primary} /><Text style={styles.dropdownText}>Cargando obras...</Text></View>}
            {projectsError && <View style={styles.dropdownState}><Text style={styles.errorBannerText}>{projectsError}</Text><Button label="Reintentar" size="sm" variant="outline" onPress={() => void fetchProjects()} /></View>}
            {!projectsLoading && !projectsError && dropdownProjects.map((project) => (
              <TouchableOpacity
                key={project.id}
                testID={`daily-log-project-option-${project.id}`}
                accessibilityRole="button"
                accessibilityLabel={`Seleccionar obra ${project.name}`}
                onPress={() => {
                  setActiveProjectId(project.id);
                  setProjectSearch('');
                  setProjectDropdownVisible(false);
                }}
                style={styles.projectOption}
              >
                <Text style={styles.projectOptionText}>{project.name}</Text>
              </TouchableOpacity>
            ))}
            {!projectsLoading && !projectsError && dropdownProjects.length === 0 && <Text style={styles.dropdownText}>{projectSearch.trim() ? 'No hay obras que coincidan.' : 'No hay obras disponibles.'}</Text>}
          </View>
        )}

        {error && (
          <View style={styles.errorBanner} testID="daily-log-error-banner">
            <Ionicons name="alert-circle" size={16} color={Colors.danger} />
            <Text style={styles.errorBannerText}>{error}</Text>
            <TouchableOpacity onPress={handleRefresh} style={styles.retryBtn} testID="daily-log-retry-btn">
              <Text style={styles.retryText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        )}

        {!activeProjectId && (
          <Card style={styles.emptyCard} testID="daily-log-no-project">
            <Ionicons name="business-outline" size={36} color={Colors.textMuted} />
            <Text style={styles.emptyText}>Selecciona una obra para ver su bitácora.</Text>
          </Card>
        )}

        {activeProjectId && isLoading && (
          <View style={styles.loadingBox} testID="daily-log-loading">
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Cargando bitácora...</Text>
          </View>
        )}

        {activeProjectId && !isLoading && logs.length === 0 && (
          <Card style={styles.emptyCard} testID="daily-log-empty">
            <Ionicons name="camera-outline" size={36} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>Sin entradas de bitácora</Text>
            <Text style={styles.emptyText}>
              Registra la primera jornada con clima, cuadrilla y fotos de avance.
            </Text>
          </Card>
        )}

        {logs.map((log) => (
          <Card key={log.id} style={styles.logCard} testID={`daily-log-card-${log.id}`}>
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
                <View style={{ flex: 1 }}>
                  <Text style={styles.logDate}>{log.date}</Text>
                  <Text style={styles.logAuthor} numberOfLines={1}>
                    Por {log.author_name} ({log.author_role})
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() =>
                  setLogVisibilityRemote(activeProjectId, log.id, !log.visible_to_client)
                }
                style={[
                  styles.visibilityToggle,
                  log.visible_to_client ? styles.visPublic : styles.visPrivate,
                ]}
                testID={`daily-log-visibility-${log.id}`}
                accessibilityLabel={
                  log.visible_to_client
                    ? 'Ocultar al cliente esta entrada'
                    : 'Hacer visible al cliente esta entrada'
                }
              >
                <Ionicons
                  name={log.visible_to_client ? 'eye-outline' : 'eye-off-outline'}
                  size={16}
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

            <View style={styles.crewInfoRow}>
              <View style={styles.crewTag}>
                <Ionicons name="people" size={13} color={Colors.secondary} />
                <Text style={styles.crewText}>
                  {log.officials_count} Oficiales · {log.helpers_count} Ayudantes (Total:{' '}
                  {log.total_workers})
                </Text>
              </View>
              {log.downtime_hours > 0 && (
                <View style={styles.downtimeTag}>
                  <Ionicons name="alert-circle" size={13} color={Colors.danger} />
                  <Text style={styles.downtimeText}>Paro de {log.downtime_hours}h por clima</Text>
                </View>
              )}
            </View>

            <Text style={styles.logNotes}>{log.notes}</Text>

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
                    testID={`daily-log-photo-${photo.id}`}
                  >
                    <AuthenticatedImage
                      uri={photo.url}
                      requiresAuth
                      style={styles.photoThumb}
                      testID={`daily-log-photo-img-${photo.id}`}
                    />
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

            {(canCreate || canDelete) && (
              <View style={styles.cardActions}>
                {canCreate && (
                  <TouchableOpacity
                    onPress={() => openEditForm(log)}
                    style={styles.actionBtn}
                    testID={`daily-log-edit-${log.id}`}
                    accessibilityLabel="Editar entrada de bitácora"
                  >
                    <Ionicons name="pencil" size={18} color={Colors.secondary} />
                  </TouchableOpacity>
                )}
                {canDelete && (
                  <TouchableOpacity
                    onPress={() => setDeleteTarget(log)}
                    style={[styles.actionBtn, styles.actionBtnDanger]}
                    testID={`daily-log-delete-${log.id}`}
                    accessibilityLabel="Eliminar entrada de bitácora"
                  >
                    <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                  </TouchableOpacity>
                )}
              </View>
            )}
          </Card>
        ))}
      </ScrollView>

      {/* Modal Formulario: Nueva / Editar Bitácora */}
      <Modal
        visible={formVisible}
        animationType="fade"
        transparent
        presentationStyle="overFullScreen"
        onRequestClose={closeForm}
      >
        <View style={styles.logModalBackdrop}>
        <View style={styles.logModalSheet} testID="daily-log-form-modal">
          <View style={styles.modalHeader}>
            <View style={styles.modalTitleGroup}>
              <View style={styles.modalTitleIcon}><Ionicons name="journal-outline" size={22} color={Colors.primary} /></View>
              <View><Text style={styles.modalTitle}>{isEditing ? 'Editar Bitácora' : 'Nueva Bitácora'}</Text><Text style={styles.modalSubtitle}>Registra el avance de la jornada</Text></View>
            </View>
            <TouchableOpacity
              onPress={closeForm}
              style={styles.modalCloseBtn}
              testID="daily-log-form-close-btn"
            >
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false}>
            {formError && (
              <View style={styles.formErrorBanner} testID="daily-log-form-error">
                <Ionicons name="alert-circle" size={16} color={Colors.danger} />
                <Text style={styles.errorBannerText}>{formError}</Text>
              </View>
            )}

            <SelectChip
              label="Condición Climática de la Jornada"
              options={WEATHER_OPTIONS}
              selectedValue={weather}
              onSelect={(val) => setWeather(val as WeatherType)}
              testID="daily-log-weather-chip"
            />

            <View style={styles.formRow}>
              <View style={{ flex: 1, marginRight: Spacing.sm }}>
                <Input
                  label="Oficiales"
                  keyboardType="numeric"
                  value={officials}
                  onChangeText={setOfficials}
                  placeholder="3"
                  testID="daily-log-officials-input"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Input
                  label="Ayudantes"
                  keyboardType="numeric"
                  value={helpers}
                  onChangeText={setHelpers}
                  placeholder="2"
                  testID="daily-log-helpers-input"
                />
              </View>
            </View>

            {weather === 'rainy' && (
              <View style={styles.downtimeBox}>
                <Input
                  label="Horas de Paro por Lluvia"
                  keyboardType="numeric"
                  value={downtimeHours}
                  onChangeText={setDowntimeHours}
                  placeholder="2"
                  testID="daily-log-downtime-input"
                />
                <Input
                  label="Causa del Paro"
                  value={downtimeReason}
                  onChangeText={setDowntimeReason}
                  placeholder="Ej: Fuerte aguacero impidió cargue exterior..."
                  testID="daily-log-downtime-reason-input"
                />
              </View>
            )}

            <Input
              label="Notas y Avances de la Jornada"
              required
              multiline
              numberOfLines={4}
              value={notes}
              onChangeText={setNotes}
              placeholder="Describe las tareas ejecutadas hoy, materiales recibidos o imprevistos..."
              style={styles.multilineInput}
              testID="daily-log-notes-input"
            />

            {isEditing && editingLog && editingLog.photos.length > 0 && (
              <View style={styles.photoCaptureSection}>
                <Text style={styles.formSectionLabel}>Fotos ya guardadas</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.previewGrid}>
                    {editingLog.photos.map((photo) => (
                      <View key={photo.id} style={styles.previewThumbBox}>
                        <AuthenticatedImage
                          uri={photo.url}
                          requiresAuth
                          style={styles.previewThumb}
                          testID={`daily-log-edit-photo-${photo.id}`}
                        />
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </View>
            )}

            <View style={styles.photoCaptureSection}>
              <Text style={styles.formSectionLabel}>Agregar Fotos de Avance</Text>
              <View style={styles.photoActionButtons}>
                <Button
                  label="Cámara"
                  size="sm"
                  variant="primary"
                  icon={<Ionicons name="camera" size={16} color={Colors.textInverse} />}
                  onPress={() => handleAddPhoto('camera')}
                  loading={isCapturing}
                  style={{ flex: 1, marginRight: Spacing.xs }}
                  testID="daily-log-camera-btn"
                />
                <Button
                  label="Galería"
                  size="sm"
                  variant="outline"
                  icon={<Ionicons name="image" size={16} color={Colors.secondary} />}
                  onPress={() => handleAddPhoto('library')}
                  style={{ flex: 1 }}
                  testID="daily-log-gallery-btn"
                />
              </View>

              {pendingPhotos.length > 0 && (
                <View style={styles.previewGrid}>
                  {pendingPhotos.map((ph) => (
                    <View key={ph.id} style={styles.previewThumbBox}>
                      <AuthenticatedImage
                        uri={ph.uri}
                        style={styles.previewThumb}
                        testID={`daily-log-pending-photo-${ph.id}`}
                      />
                      <TouchableOpacity
                        onPress={() =>
                          setPendingPhotos((prev) => prev.filter((p) => p.id !== ph.id))
                        }
                        style={styles.removePhotoBtn}
                        testID={`daily-log-remove-photo-${ph.id}`}
                        accessibilityLabel="Quitar foto"
                      >
                        <Ionicons name="trash" size={12} color={Colors.textInverse} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>

            <TouchableOpacity
              onPress={() => setVisibleToClient(!visibleToClient)}
              style={styles.privacyCheckboxRow}
              testID="daily-log-privacy-toggle"
            >
              <Ionicons
                name={visibleToClient ? 'checkbox' : 'square-outline'}
                size={24}
                color={visibleToClient ? Colors.primary : Colors.textMuted}
              />
              <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                <Text style={styles.privacyCheckTitle}>Visible para el Cliente en su Portal</Text>
                <Text style={styles.privacyCheckSub}>
                  Si se desmarca, esta entrada solo será visible para el equipo interno de obra.
                </Text>
              </View>
            </TouchableOpacity>

            <Button
              label={
                isSaving
                  ? 'Guardando bitácora...'
                  : isEditing
                  ? 'Guardar Cambios'
                  : 'Guardar Entrada en Bitácora'
              }
              variant="primary"
              size="lg"
              onPress={handleSaveLog}
              disabled={isSaving}
              style={{ marginTop: Spacing.lg, marginBottom: Spacing.xxl }}
              testID="daily-log-save-btn"
            />
          </ScrollView>
        </View>
        </View>
      </Modal>

      {/* Modal Confirmar Eliminación */}
      <Modal
        visible={Boolean(deleteTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteTarget(null)}
      >
        <View style={styles.confirmBackdrop}>
          <View style={styles.confirmCard} testID="daily-log-delete-modal">
            <View style={styles.confirmIconBox}>
              <Ionicons name="trash-outline" size={26} color={Colors.danger} />
            </View>
            <Text style={styles.confirmTitle}>Eliminar entrada de bitácora</Text>
            <Text style={styles.confirmText}>
              {deleteTarget
                ? `Se eliminará la entrada del ${deleteTarget.date} y sus fotos. Esta acción no se puede deshacer.`
                : ''}
            </Text>
            <View style={styles.confirmActions}>
              <Button
                label="Cancelar"
                variant="outline"
                onPress={() => setDeleteTarget(null)}
                disabled={isSaving}
                style={{ flex: 1 }}
                testID="daily-log-delete-cancel-btn"
              />
              <Button
                label={isSaving ? 'Eliminando...' : 'Eliminar'}
                variant="danger"
                onPress={handleConfirmDelete}
                disabled={isSaving}
                style={{ flex: 1 }}
                testID="daily-log-delete-confirm-btn"
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Lightbox de Foto */}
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
            testID="daily-log-lightbox-close-btn"
          >
            <Ionicons name="close" size={24} color={Colors.textInverse} />
          </TouchableOpacity>
          {selectedPhoto && (
            <AuthenticatedImage
              uri={selectedPhoto}
              requiresAuth
              resizeMode="contain"
              style={styles.lightboxImage}
              testID="daily-log-lightbox-image"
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
    minHeight: 48,
    borderRadius: Radii.md,
    gap: 4,
    ...Shadows.fab,
  },
  addEntryBtnText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.textInverse,
  },
  projectDropdown: {
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
  },
  dropdownState: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  dropdownText: { ...Typography.body, color: Colors.textSecondary, padding: Spacing.md },
  projectOption: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  projectOptionText: { ...Typography.body, color: Colors.text },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.dangerLight,
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  errorBannerText: {
    ...Typography.caption,
    color: Colors.danger,
    flex: 1,
  },
  retryBtn: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
  },
  retryText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.danger,
  },
  formErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.dangerLight,
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
    gap: Spacing.sm,
  },
  loadingText: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
    gap: Spacing.xs,
  },
  emptyTitle: {
    ...Typography.bodyBold,
    color: Colors.text,
  },
  emptyText: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  logCard: {
    marginBottom: Spacing.md,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.xs,
    gap: Spacing.sm,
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
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
    minHeight: 48,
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
    fontSize: 11,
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
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  actionBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    backgroundColor: Colors.surface,
  },
  actionBtnDanger: {
    borderColor: Colors.dangerLight,
  },
  logModalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.backdrop,
  },
  logModalSheet: {
    width: '100%',
    maxWidth: 760,
    maxHeight: '86%',
    borderRadius: Radii.xl,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    ...Shadows.modal,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  modalTitleIcon: { width: 42, height: 42, borderRadius: Radii.full, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryLight },
  modalSubtitle: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  modalCloseBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  formScroll: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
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
    padding: 6,
  },
  privacyCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    minHeight: 48,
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
  confirmBackdrop: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    alignItems: 'center',
  },
  confirmIconBox: {
    width: 56,
    height: 56,
    borderRadius: Radii.full,
    backgroundColor: Colors.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  confirmTitle: {
    ...Typography.headline,
    fontSize: 17,
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  confirmText: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    width: '100%',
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
