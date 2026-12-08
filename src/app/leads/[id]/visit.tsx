// src/app/leads/[id]/visit.tsx
// HU-04: Visita Técnica y Levantamiento Inicial con Ergonomía de Campo Móvil (Operate Mode).
// Diseño modernizado por pestañas ("Diagnóstico y Medidas" vs. "Fotos en Obra"), selector de plantillas ágil
// y barra de guardado flotante en la zona del pulgar (Thumb Zone).
import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { AuthenticatedImage, Button, Toast, Badge, Card, XStack, YStack } from '@/components/ui';
import { TenTapNotesEditor, type TenTapNotesEditorRef } from '@/components/ui/TenTapNotesEditor';
import { DatePickerModal, formatReadableDate } from '@/components/ui/DatePickerModal';
import { useLeadStore, type VisitPhoto } from '@/stores/lead-store';
import { useCrmStore, getCrmErrorMessage } from '@/stores/crm-store';
import { useAuthStore } from '@/stores/auth-store';
import { captureOrPickPhoto } from '@/lib/image-utils';
import { safeBack } from '@/lib/navigation';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function TechnicalVisitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { leads, updateLeadVisit, addVisitPhoto, updateLead } = useLeadStore();
  const fetchCRMData = useCrmStore((s) => s.fetchCRMData);
  const fetchDealSurvey = useCrmStore((s) => s.fetchDealSurvey);
  const saveDealSurvey = useCrmStore((s) => s.saveDealSurvey);
  const uploadDealSurveyPhoto = useCrmStore((s) => s.uploadDealSurveyPhoto);
  const deleteDealSurveyPhoto = useCrmStore((s) => s.deleteDealSurveyPhoto);
  const isLoadingSurvey = useCrmStore((s) => s.surveyLoading);
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const canViewDeals = hasPermission('crm.deals.view');
  const canManageDeals = hasPermission('crm.deals.manage');
  const canViewClients = hasPermission('crm.clients.view');
  const canViewBranches = hasPermission('branches.view');
  const canViewActivities = hasPermission('crm.activities.view');

  const lead = leads.find((l) => l.id === id);
  const isBackendDeal = Boolean(id && UUID_REGEX.test(id));

  // Pestaña activa del formulario: 'notes' (Diagnóstico) o 'photos' (Evidencias)
  const [activeTab, setActiveTab] = useState<'notes' | 'photos'>('notes');

  // Estados principales de la visita
  const editorRef = useRef<TenTapNotesEditorRef | null>(null);
  const todayStr = new Date().toISOString().split('T')[0];
  const [visitDate, setVisitDate] = useState(lead?.visit_date || todayStr);
  const [notesInitialContent, setNotesInitialContent] = useState(lead?.visit_notes || '');
  const [editorHydrationKey, setEditorHydrationKey] = useState(0);
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [selectedArea, setSelectedArea] = useState<VisitPhoto['area']>('Cocina');
  const [isCapturing, setIsCapturing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingPhotoId, setDeletingPhotoId] = useState<string | null>(null);

  // Modales
  const [lightboxPhoto, setLightboxPhoto] = useState<VisitPhoto | null>(null);

  // Toast feedback
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'info' | 'warning' | 'danger'>('success');

  const showToast = (message: string, type: 'success' | 'info' | 'warning' | 'danger' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setToastVisible(true);
  };

  // Cargar datos del CRM si se entra por enlace directo sin estado hidratado
  useEffect(() => {
    if (!lead && isBackendDeal && canViewDeals) {
      void fetchCRMData({
        silent: true,
        canViewBranches,
        canViewClients: canViewClients || canViewDeals,
        canViewDeals,
        canViewActivities,
      });
    }
  }, [lead, isBackendDeal, canViewDeals, canViewBranches, canViewClients, canViewActivities, fetchCRMData]);

  // Hidratar levantamiento técnico y galería desde el backend
  useEffect(() => {
    if (!id || !isBackendDeal || !canViewDeals) return;
    let active = true;
    fetchDealSurvey(id)
      .then((survey) => {
        if (!active) return;
        if (survey.visitDate) {
          setVisitDate(survey.visitDate);
        }
        setNotesInitialContent(survey.notes || '');
        setEditorHydrationKey((prev) => prev + 1);
      })
      .catch((err) => {
        if (!active) return;
        showToast(getCrmErrorMessage(err, 'No se pudo cargar el levantamiento desde el servidor.'), 'warning');
      });
    return () => {
      active = false;
    };
  }, [id, isBackendDeal, canViewDeals, fetchDealSurvey]);

  if (!lead) {
    if (isLoadingSurvey) {
      return (
        <View style={styles.notFoundContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.notFoundText}>Cargando levantamiento técnico...</Text>
        </View>
      );
    }
    return (
      <View style={styles.notFoundContainer}>
        <Text style={styles.notFoundText}>Prospecto no encontrado</Text>
        <Button label="Volver al CRM" variant="outline" onPress={() => safeBack('/(tabs)')} />
      </View>
    );
  }

  const areaOptions: VisitPhoto['area'][] = ['Cocina', 'Baño', 'Pisos', 'Fachada', 'General'];

  // Captura fotográfica con compresión móvil (<800KB) y carga al backend
  const handleTakePic = async (source: 'camera' | 'library') => {
    if (isBackendDeal && !canManageDeals) {
      showToast('No tienes permiso para adjuntar fotos al levantamiento.', 'warning');
      return;
    }

    setIsCapturing(true);
    try {
      const uri = await captureOrPickPhoto({ source, maxDimension: 1200, quality: 0.7 });
      if (!uri) return;

      const caption = `Estado actual - ${selectedArea}`;
      if (isBackendDeal) {
        await uploadDealSurveyPhoto(lead.id, {
          uri,
          area: selectedArea,
          caption,
        });
      } else {
        addVisitPhoto(lead.id, {
          url: uri,
          area: selectedArea,
          caption,
        });
      }
      showToast('Fotografía agregada al levantamiento', 'success');
    } catch (err) {
      showToast(getCrmErrorMessage(err, 'No se pudo subir la fotografía al servidor.'), 'danger');
    } finally {
      setIsCapturing(false);
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    if (isBackendDeal && !canManageDeals) {
      showToast('No tienes permiso para eliminar fotografías del levantamiento.', 'warning');
      return;
    }

    setDeletingPhotoId(photoId);
    try {
      if (isBackendDeal) {
        await deleteDealSurveyPhoto(lead.id, photoId);
      } else {
        const updated = (lead.visit_photos || []).filter((p) => p.id !== photoId);
        updateLead(lead.id, { visit_photos: updated });
      }
      if (lightboxPhoto?.id === photoId) setLightboxPhoto(null);
      showToast('Fotografía eliminada', 'info');
    } catch (err) {
      showToast(getCrmErrorMessage(err, 'No se pudo eliminar la fotografía.'), 'danger');
    } finally {
      setDeletingPhotoId(null);
    }
  };

  // Guardado de la visita técnica
  const handleSaveVisit = async () => {
    if (isSaving) return;
    if (isBackendDeal && !canManageDeals) {
      showToast('No tienes permiso para guardar cambios en el levantamiento.', 'warning');
      return;
    }

    setIsSaving(true);
    let finalNotes = notesInitialContent || lead.visit_notes || '';
    if (editorRef.current?.getHTML) {
      try {
        finalNotes = await editorRef.current.getHTML();
      } catch {
        finalNotes = notesInitialContent || lead.visit_notes || '';
      }
    }

    try {
      if (isBackendDeal) {
        await saveDealSurvey(lead.id, {
          visitDate,
          notes: finalNotes,
          moveToSiteVisit: lead.stage === 'new',
        });
      } else {
        updateLeadVisit(lead.id, visitDate, finalNotes);
      }
      showToast('Levantamiento técnico guardado exitosamente', 'success');
      setTimeout(() => {
        safeBack('/(tabs)');
      }, 650);
    } catch (err) {
      showToast(getCrmErrorMessage(err, 'No se pudo guardar el levantamiento técnico.'), 'danger');
      setIsSaving(false);
    }
  };

  // Fechas rápidas
  const handleSetQuickDate = (daysAhead: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    const dateStr = d.toISOString().split('T')[0];
    setVisitDate(dateStr);
    showToast(`Fecha programada: ${formatReadableDate(dateStr)}`, 'info');
  };

  const photoCount = Math.max(lead.visit_photos?.length || 0, lead.visit_photos_count || 0);

  return (
    <View style={styles.container}>
      {/* 1. Cabecera Moderna con Botón Volver y Guardar Rápido */}
      <XStack style={styles.header}>
        <TouchableOpacity
          onPress={() => safeBack('/(tabs)')}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Volver al CRM"
          testID="visit-back-btn"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>

        <YStack style={styles.headerTitleGroup}>
          <Text style={styles.headerTitle}>Levantamiento Técnico</Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {lead.name} · {lead.project_type}
          </Text>
        </YStack>

        <TouchableOpacity
          onPress={handleSaveVisit}
          disabled={isSaving}
          style={[styles.headerSaveBtn, isSaving && styles.disabledBtn]}
          accessibilityRole="button"
          accessibilityLabel="Guardar visita técnica"
          testID="visit-header-save-btn"
        >
          {isSaving ? (
            <ActivityIndicator size="small" color={Colors.textInverse} />
          ) : (
            <Ionicons name="checkmark-done" size={18} color={Colors.textInverse} />
          )}
          <Text style={styles.headerSaveBtnText}>{isSaving ? 'Guardando...' : 'Guardar'}</Text>
        </TouchableOpacity>
      </XStack>

      {/* 2. Tarjeta Resumen Compacta del Prospecto y Selector de Fecha */}
      <Card elevated={false} style={styles.leadSummaryCard}>
        <View style={styles.leadMainInfo}>
          <XStack style={styles.leadHeaderRow}>
            <Badge
              label={lead.project_type}
              variant="primary"
              size="sm"
              icon={<Ionicons name="construct" size={12} color={Colors.primary} />}
            />
            <XStack style={styles.leadContactRow}>
              <Ionicons name="call-outline" size={13} color={Colors.infoSky} />
              <Text style={styles.leadPhoneText}>{lead.phone}</Text>
            </XStack>
          </XStack>

          <XStack style={styles.leadAddressRow}>
            <Ionicons name="location-outline" size={14} color={Colors.textSecondary} />
            <Text style={styles.leadAddressText} numberOfLines={1}>
              {lead.address}
            </Text>
          </XStack>
        </View>

        {/* Fila Integrada de Fecha Programada con Acceso a Calendario */}
        <View style={styles.dateSelectorContainer}>
          <TouchableOpacity
            onPress={() => setCalendarVisible(true)}
            style={styles.datePickerTriggerBtn}
            accessibilityRole="button"
            accessibilityLabel="Abrir calendario para programar visita"
            testID="open-calendar-btn"
          >
            <View style={styles.dateTriggerIconWrap}>
              <Ionicons name="calendar" size={16} color={Colors.primary} />
            </View>
            <View style={styles.dateTriggerTextGroup}>
              <Text style={styles.dateLabel}>Fecha Programada</Text>
              <Text style={styles.dateFormattedValue}>{formatReadableDate(visitDate)}</Text>
            </View>
            <View style={styles.calendarChangeBadge}>
              <Ionicons name="calendar-outline" size={13} color={Colors.primaryHover} />
              <Text style={styles.calendarChangeBadgeText}>Cambiar</Text>
            </View>
          </TouchableOpacity>

          <XStack style={styles.dateQuickPresetsRow}>
            <TouchableOpacity
              onPress={() => handleSetQuickDate(0)}
              style={[styles.quickDatePill, visitDate === todayStr && styles.quickDatePillActive]}
              testID="quick-date-today"
            >
              <Text style={[styles.quickDateText, visitDate === todayStr && styles.quickDateTextActive]}>
                Hoy
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleSetQuickDate(1)}
              style={styles.quickDatePill}
              testID="quick-date-tomorrow"
            >
              <Text style={styles.quickDateText}>Mañana</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setCalendarVisible(true)}
              style={styles.calendarPillBtn}
              testID="quick-date-calendar"
            >
              <Ionicons name="calendar" size={13} color={Colors.primary} />
              <Text style={styles.calendarPillText}>Abrir Calendario</Text>
            </TouchableOpacity>
          </XStack>
        </View>
      </Card>

      {/* 3. Control Segmentado de Pestañas (Operate Mode >= 48dp) */}
      <XStack style={styles.tabBarContainer}>
        <TouchableOpacity
          onPress={() => setActiveTab('notes')}
          style={[styles.segmentTab, activeTab === 'notes' && styles.segmentTabActive]}
          accessibilityRole="tab"
          accessibilityLabel="Diagnóstico y Medidas"
          testID="tab-btn-notes"
        >
          <Ionicons
            name="document-text"
            size={18}
            color={activeTab === 'notes' ? Colors.primary : Colors.textMuted}
          />
          <Text style={[styles.segmentTabText, activeTab === 'notes' && styles.segmentTabTextActive]}>
            Diagnóstico y Medidas
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('photos')}
          style={[styles.segmentTab, activeTab === 'photos' && styles.segmentTabActive]}
          accessibilityRole="tab"
          accessibilityLabel="Fotos en Obra"
          testID="tab-btn-photos"
        >
          <Ionicons
            name="camera"
            size={18}
            color={activeTab === 'photos' ? Colors.primary : Colors.textMuted}
          />
          <Text style={[styles.segmentTabText, activeTab === 'photos' && styles.segmentTabTextActive]}>
            Fotos de Obra
          </Text>
          {photoCount > 0 && (
            <Badge
              label={String(photoCount)}
              variant={activeTab === 'photos' ? 'primary' : 'neutral'}
              size="sm"
            />
          )}
        </TouchableOpacity>
      </XStack>

      {/* 4. Contenido Dinámico por Pestaña */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {isLoadingSurvey && (
          <XStack style={styles.syncBanner}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.syncBannerText}>Sincronizando levantamiento desde el servidor...</Text>
          </XStack>
        )}

        {/* PESTAÑA 1: DIAGNÓSTICO Y MEDIDAS (TENTAP EDITOR, siempre montado para conservar cambios entre pestañas) */}
        <View style={[styles.tabContentBlock, activeTab !== 'notes' && styles.hiddenTab]}>
          <View style={styles.editorContainer}>
            <TenTapNotesEditor
              key={`survey-editor-${lead.id}-${editorHydrationKey}`}
              ref={editorRef}
              initialContent={notesInitialContent}
              minHeight={420}
              testID="visit-notes-tentap-editor"
            />
          </View>
        </View>

        {activeTab === 'photos' && (
          /* PESTAÑA 2: FOTOS EN OBRA Y EVIDENCIAS POR ZONA */
          <View style={styles.tabContentBlock}>
            {/* Barra de Acciones de Captura Rápida */}
            <View style={styles.photoActionsBar}>
              <Button
                label={isCapturing ? 'Procesando...' : 'Tomar Foto en Obra'}
                variant="primary"
                size="md"
                loading={isCapturing}
                icon={<Ionicons name="camera" size={18} color={Colors.textInverse} />}
                onPress={() => handleTakePic('camera')}
                style={styles.cameraPrimaryBtn}
                testID="visit-take-camera-btn"
              />
              <Button
                label="Galería"
                variant="outline"
                size="md"
                icon={<Ionicons name="images-outline" size={18} color={Colors.secondary} />}
                onPress={() => handleTakePic('library')}
                style={styles.gallerySecondaryBtn}
                testID="visit-pick-gallery-btn"
              />
            </View>

            {/* Selector de Área / Zona de Trabajo */}
            <View style={styles.areaFilterContainer}>
              <Text style={styles.areaFilterLabel}>Área o Ambiente de la Foto:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.areaChipsScroll}
              >
                {areaOptions.map((area) => {
                  const isSelected = selectedArea === area;
                  const countInArea = (lead.visit_photos || []).filter((p) => p.area === area).length;

                  return (
                    <TouchableOpacity
                      key={area}
                      onPress={() => setSelectedArea(area)}
                      style={[styles.areaChip, isSelected && styles.areaChipSelected]}
                      testID={`area-chip-${area}`}
                    >
                      <Text style={[styles.areaChipText, isSelected && styles.areaChipTextSelected]}>
                        {area}
                      </Text>
                      {countInArea > 0 && (
                        <View style={[styles.areaCountBadge, isSelected && styles.areaCountBadgeSelected]}>
                          <Text style={[styles.areaCountText, isSelected && styles.areaCountTextSelected]}>
                            {countInArea}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Galería Fotográfica de Evidencias */}
            {lead.visit_photos.length === 0 ? (
              <View style={styles.emptyGalleryBox}>
                <View style={styles.emptyIconCircle}>
                  <Ionicons name="camera-reverse-outline" size={32} color={Colors.primary} />
                </View>
                <Text style={styles.emptyGalleryTitle}>Sin fotos registradas aún</Text>
                <Text style={styles.emptyGallerySubtitle}>
                  Captura imágenes de muros, tuberías y estado actual para fundamentar las cantidades del presupuesto.
                </Text>
                <Button
                  label="Abrir Cámara de Obra"
                  variant="primary"
                  size="sm"
                  icon={<Ionicons name="camera" size={16} color={Colors.textInverse} />}
                  onPress={() => handleTakePic('camera')}
                  style={{ marginTop: Spacing.sm }}
                />
              </View>
            ) : (
              <View style={styles.photosGrid}>
                {lead.visit_photos.map((photo) => (
                  <View key={photo.id} style={styles.photoCard}>
                    <TouchableOpacity
                      activeOpacity={0.88}
                      onPress={() => setLightboxPhoto(photo)}
                      style={styles.photoImgWrapper}
                    >
                      <AuthenticatedImage
                        uri={photo.url}
                        requiresAuth={Boolean(photo.requiresAuth)}
                        style={styles.photoImg}
                        testID={`survey-photo-img-${photo.id}`}
                      />
                      <View style={styles.photoAreaBadge}>
                        <Text style={styles.photoAreaBadgeText}>{photo.area}</Text>
                      </View>
                    </TouchableOpacity>

                    <View style={styles.photoFooterBar}>
                      <Text style={styles.photoFooterCaption} numberOfLines={1}>
                        {photo.caption || `Estado actual - ${photo.area}`}
                      </Text>
                      <TouchableOpacity
                        onPress={() => handleDeletePhoto(photo.id)}
                        disabled={deletingPhotoId === photo.id}
                        style={styles.photoDeleteIconButton}
                        accessibilityLabel="Eliminar fotografía"
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        testID={`delete-photo-${photo.id}`}
                      >
                        {deletingPhotoId === photo.id ? (
                          <ActivityIndicator size="small" color={Colors.danger} />
                        ) : (
                          <Ionicons name="trash-outline" size={15} color={Colors.danger} />
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* 5. Barra Flotante de Guardado en la Zona del Pulgar (Thumb Zone) */}
      <View style={styles.floatingBottomBar}>
        <Button
          label={isSaving ? 'Guardando Levantamiento...' : 'Guardar Levantamiento Técnico'}
          variant="secondary"
          size="lg"
          loading={isSaving}
          disabled={isSaving}
          icon={<Ionicons name="save" size={20} color={Colors.textInverse} />}
          onPress={handleSaveVisit}
          style={styles.floatingSaveBtn}
          testID="visit-bottom-save-btn"
        />
      </View>

      {/* Modal Lightbox para Ver Foto Ampliada */}
      {lightboxPhoto && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setLightboxPhoto(null)}>
          <View style={styles.lightboxOverlay}>
            <View style={styles.lightboxHeader}>
              <Text style={styles.lightboxTitle}>{lightboxPhoto.area} - Estado Actual</Text>
              <TouchableOpacity onPress={() => setLightboxPhoto(null)} style={styles.lightboxCloseBtn}>
                <Ionicons name="close" size={24} color={Colors.textInverse} />
              </TouchableOpacity>
            </View>
            <AuthenticatedImage
              uri={lightboxPhoto.url}
              requiresAuth={Boolean(lightboxPhoto.requiresAuth)}
              style={styles.lightboxImage}
              resizeMode="contain"
              testID="visit-lightbox-image"
            />
            {lightboxPhoto.caption ? (
              <View style={styles.lightboxCaptionBox}>
                <Text style={styles.lightboxCaptionText}>{lightboxPhoto.caption}</Text>
              </View>
            ) : null}
          </View>
        </Modal>
      )}

      {/* Modal de Calendario Interactivo */}
      <DatePickerModal
        visible={calendarVisible}
        value={visitDate}
        onChange={(newDate) => {
          setVisitDate(newDate);
          showToast(`Fecha programada: ${formatReadableDate(newDate)}`, 'info');
        }}
        onClose={() => setCalendarVisible(false)}
        testID="visit-date-picker-modal"
      />

      {/* Toast no bloqueante */}
      <Toast
        visible={toastVisible}
        message={toastMessage}
        type={toastType}
        onDismiss={() => setToastVisible(false)}
        testID="visit-screen-toast"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  backBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radii.sm,
  },
  headerTitleGroup: {
    flex: 1,
  },
  headerTitle: {
    ...Typography.title,
    color: Colors.secondary,
    fontWeight: '800',
    fontSize: 17,
  },
  headerSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 12,
  },
  headerSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.md,
    minHeight: 36,
  },
  headerSaveBtnText: {
    ...Typography.caption,
    color: Colors.textInverse,
    fontWeight: '800',
  },
  notFoundContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  notFoundText: {
    ...Typography.title,
    color: Colors.textMuted,
    marginBottom: Spacing.md,
  },
  leadSummaryCard: {
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 8,
  },
  leadMainInfo: {
    gap: 4,
  },
  leadHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  projectTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  projectTypeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  leadContactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  leadPhoneText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  leadAddressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  leadAddressText: {
    fontSize: 13,
    color: Colors.textSecondary,
    flex: 1,
  },
  dateSelectorContainer: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
    gap: 8,
  },
  datePickerTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 8,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dateTriggerIconWrap: {
    width: 32,
    height: 32,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateTriggerTextGroup: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  dateFormattedValue: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.secondary,
  },
  calendarChangeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  calendarChangeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  dateQuickPresetsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quickDatePill: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.full,
  },
  quickDatePillActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  quickDateText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  quickDateTextActive: {
    color: Colors.primaryHover,
  },
  calendarPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.full,
  },
  calendarPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  tabBarContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  segmentTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    minHeight: 48,
  },
  segmentTabActive: {
    borderBottomColor: Colors.primary,
  },
  segmentTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  segmentTabTextActive: {
    color: Colors.primary,
    fontWeight: '800',
  },
  photoCounterBadge: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.full,
  },
  photoCounterBadgeActive: {
    backgroundColor: Colors.primaryLight,
  },
  photoCounterText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  photoCounterTextActive: {
    color: Colors.primaryHover,
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: 110, // Espacio para la barra de guardado flotante
  },
  tabContentBlock: {
    gap: Spacing.sm,
  },
  hiddenTab: {
    display: 'none',
  },
  disabledBtn: {
    opacity: 0.65,
  },
  syncBanner: {
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radii.md,
    marginBottom: Spacing.sm,
  },
  syncBannerText: {
    ...Typography.caption,
    color: Colors.primaryHover,
    fontWeight: '600',
  },
  editorContainer: {
    marginTop: 2,
  },
  photoActionsBar: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  cameraPrimaryBtn: {
    flex: 1.4,
  },
  gallerySecondaryBtn: {
    flex: 1,
  },
  areaFilterContainer: {
    gap: 6,
    marginVertical: 4,
  },
  areaFilterLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  areaChipsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  areaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  areaChipSelected: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  areaChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  areaChipTextSelected: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  areaCountBadge: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: Radii.full,
  },
  areaCountBadgeSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  areaCountText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  areaCountTextSelected: {
    color: Colors.textInverse,
  },
  emptyGalleryBox: {
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginVertical: Spacing.sm,
    gap: 6,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  emptyGalleryTitle: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
    fontWeight: '800',
  },
  emptyGallerySubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 17,
  },
  photosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  photoCard: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  photoImgWrapper: {
    position: 'relative',
    height: 125,
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  photoAreaBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  photoAreaBadgeText: {
    fontSize: 10,
    color: Colors.textInverse,
    fontWeight: '800',
  },
  photoFooterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: Colors.surface,
  },
  photoFooterCaption: {
    fontSize: 11,
    color: Colors.textSecondary,
    flex: 1,
    marginRight: 6,
  },
  photoDeleteIconButton: {
    padding: 3,
  },
  floatingBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    ...Shadows.modal,
  },
  floatingSaveBtn: {
    width: '100%',
    minHeight: 48,
  },
  lightboxOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.94)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lightboxHeader: {
    position: 'absolute',
    top: 40,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
  },
  lightboxTitle: {
    ...Typography.title,
    color: Colors.textInverse,
    fontWeight: '800',
  },
  lightboxCloseBtn: {
    padding: Spacing.xs,
  },
  lightboxImage: {
    width: '94%',
    height: '72%',
  },
  lightboxCaptionBox: {
    position: 'absolute',
    bottom: 40,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderRadius: Radii.md,
  },
  lightboxCaptionText: {
    ...Typography.body,
    color: Colors.textInverse,
    textAlign: 'center',
  },
});
