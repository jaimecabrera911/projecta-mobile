// src/app/designs/[id]/space/[spaceId].tsx
// Ficha Técnica del Espacio / Ambiente en ObraFlow Mobile (HU-Design).
// Navegación ergonómica por 4 pestañas:
// 1. Medidas & Puntos Técnicos (Cotas perimetrales + instalaciones)
// 2. Fotos de Obra & Planos 2D (con compresión forzada <800KB e inspección táctil a pantalla completa)
// 3. Distribución de Módulos (L x A x P, tipo de apertura, puertas/cajones)
// 4. Materiales, Herrajes & Acabados (con importación ágil desde el Catálogo Maestro)

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Modal,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/tokens';
import {
  useDesignStore,
  type ModuleCategory,
  type SpaceType,
} from '@/stores/design-store';
import { useDesignCatalogStore } from '@/stores/design-catalog-store';
import { captureOrPickPhoto } from '@/lib/image-utils';
import { safeBack } from '@/lib/navigation';
import { EditSpaceModal } from '@/components/designs/EditSpaceModal';
import { DeleteSpaceConfirmModal } from '@/components/designs/DeleteSpaceConfirmModal';
import { CuttingListTable } from '@/components/designs/CuttingListTable';
import { QuickCreateFinishForm } from '@/components/designs/QuickCreateFinishForm';
import { AuthenticatedImage } from '@/components/ui';
import { Toast } from '@/components/ui/Toast';
import { GlbViewer, GlbViewerModal, pickGlbFile } from '@/features/designs';

export default function SpaceDetailScreen() {
  const { id: projectId, spaceId } = useLocalSearchParams<{ id: string; spaceId: string }>();
  const {
    getProjectById,
    getActiveVersion,
    updateSpace,
    removeSpace,
    updateCuttingList,
    addModule,
    removeModule,
    addMaterial,
    removeMaterial,
    uploadAndAddPhoto,
    removePhoto,
  } = useDesignStore();
  const { presets, addPreset } = useDesignCatalogStore();

  const project = getProjectById(projectId);
  const activeVersion = getActiveVersion(projectId);
  const space = activeVersion?.spaces.find((s) => s.id === spaceId);

  // Pestaña activa: 'measures' | 'despiece' | 'photos' | 'modules' | 'materials'
  const [activeTab, setActiveTab] = useState<'measures' | 'despiece' | 'photos' | 'modules' | 'materials'>('measures');

  // Estados locales para edición de Medidas
  const [widthMm, setWidthMm] = useState(space ? space.dimensions.widthMm.toString() : '3000');
  const [heightMm, setHeightMm] = useState(space ? space.dimensions.heightMm.toString() : '2400');
  const [depthMm, setDepthMm] = useState(space ? (space.dimensions.depthMm || 600).toString() : '600');
  const [notes, setNotes] = useState(space ? space.dimensions.notes || '' : '');

  // Modales
  const [moduleModalVisible, setModuleModalVisible] = useState(false);
  const [editSpaceModalVisible, setEditSpaceModalVisible] = useState(false);
  const [deleteSpaceModalVisible, setDeleteSpaceModalVisible] = useState(false);

  // Modal de Fotos / Lightbox / Visor 3D GLB
  const [lightboxUri, setLightboxUri] = useState<string | null>(null);
  const [glbPreview, setGlbPreview] = useState<{ uri: string; title: string } | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // Modal de Catálogo para agregar material
  const [catalogModalVisible, setCatalogModalVisible] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCreateOpen, setCatalogCreateOpen] = useState(false);

  // Toast feedback (siempre flotante, nunca embebido en el scroll)
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  if (!project || !space) {
    return (
      <View style={styles.notFoundContainer}>
        <Text style={styles.notFoundText}>Espacio no encontrado</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => safeBack(`/designs/${projectId}` as any)}>
          <Text style={styles.backBtnText}>Volver al Proyecto</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Guardar medidas
  const handleSaveMeasures = () => {
    updateSpace(project.id, space.id, {
      dimensions: {
        ...space.dimensions,
        widthMm: parseInt(widthMm, 10) || 3000,
        heightMm: parseInt(heightMm, 10) || 2400,
        depthMm: parseInt(depthMm, 10) || 600,
        notes: notes.trim(),
      },
    });
    showToast('Medidas guardadas correctamente');
  };

  // Capturar foto o plano
  const handleAddPhoto = async (type: 'site_before' | 'plan_2d') => {
    if (isUploadingPhoto) return;
    try {
      const uri = await captureOrPickPhoto({ source: 'library' });
      if (!uri) return;
      setIsUploadingPhoto(true);
      await uploadAndAddPhoto(project.id, space.id, {
        uri,
        type,
        title: type === 'plan_2d' ? 'Plano / Boceto 2D' : 'Foto de Obra',
      });
      showToast('Imagen guardada correctamente');
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : 'No se pudo guardar la imagen.';
      showToast(msg);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // Cargar render 3D (.glb)
  const handleAddGlbRender = async () => {
    if (isUploadingPhoto) return;
    try {
      const picked = await pickGlbFile();
      if (!picked) return;
      setIsUploadingPhoto(true);
      await uploadAndAddPhoto(project.id, space.id, {
        uri: picked.uri,
        type: 'render_3d',
        title: picked.fileName.replace(/\.glb$/i, ''),
        fileName: picked.fileName,
        mimeType: picked.mimeType,
      });
      showToast('Render 3D (.glb) guardado correctamente');
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : 'No se pudo guardar el render 3D.';
      showToast(msg);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // Guardar módulo
  const handleSaveModule = (data: {
    name: string;
    category: ModuleCategory;
    widthMm: number;
    heightMm: number;
    depthMm: number;
    doorsCount: number;
    drawersCount: number;
    estimatedUnitCost: number;
  }) => {
    addModule(project.id, space.id, {
      name: data.name,
      category: data.category,
      widthMm: data.widthMm,
      heightMm: data.heightMm,
      depthMm: data.depthMm,
      openingType: data.drawersCount > 0 ? 'drawer' : 'hinge_double',
      doorsCount: data.doorsCount,
      drawersCount: data.drawersCount,
      estimatedUnitCost: data.estimatedUnitCost,
    });

    setModuleModalVisible(false);
    showToast('Módulo agregado');
  };

  // Manejadores de Edición y Eliminación del Espacio
  const handleSaveEditSpace = (data: {
    name: string;
    type: SpaceType;
    widthMm: number;
    heightMm: number;
    depthMm: number;
  }) => {
    updateSpace(project.id, space.id, {
      name: data.name,
      type: data.type,
      dimensions: {
        ...space.dimensions,
        widthMm: data.widthMm,
        heightMm: data.heightMm,
        depthMm: data.depthMm,
      },
    });
    setWidthMm(String(data.widthMm));
    setHeightMm(String(data.heightMm));
    setDepthMm(String(data.depthMm));
    setEditSpaceModalVisible(false);
    showToast('Espacio actualizado correctamente');
  };

  const handleConfirmDeleteSpace = () => {
    removeSpace(project.id, space.id);
    setDeleteSpaceModalVisible(false);
    showToast('Espacio eliminado');
    setTimeout(() => {
      safeBack(`/designs/${project.id}` as any);
    }, 400);
  };

  // Importar material del catálogo maestro
  const handleImportMaterial = (preset: typeof presets[0]) => {
    addMaterial(project.id, space.id, {
      category: preset.category,
      name: preset.name,
      brand: preset.brand,
      reference: preset.reference,
      colorFinish: preset.colorFinish,
      estimatedCost: preset.estimatedPrice,
    });
    setCatalogModalVisible(false);
    setCatalogCreateOpen(false);
    setCatalogSearch('');
    showToast(`${preset.name} agregado`);
  };

  const filteredCatalogPresets = presets.filter((preset) => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      preset.name.toLowerCase().includes(q) ||
      preset.brand.toLowerCase().includes(q) ||
      preset.reference.toLowerCase().includes(q) ||
      preset.colorFinish.toLowerCase().includes(q) ||
      preset.categoryLabel.toLowerCase().includes(q)
    );
  });

  return (
    <View style={styles.container}>
      {/* Toast flotante */}
      <Toast
        visible={!!toastMessage}
        message={toastMessage ?? ''}
        onDismiss={() => setToastMessage(null)}
        testID="space-detail-toast"
      />

      {/* Cabecera */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            onPress={() => safeBack(`/designs/${projectId}` as any)}
            style={styles.backBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Volver al detalle del proyecto"
          >
            <Ionicons name="arrow-back" size={22} color="#0F172A" />
          </TouchableOpacity>

          <View style={styles.headerTitles}>
            <Text style={styles.spaceTitle} numberOfLines={1}>
              {space.name}
            </Text>
            <Text style={styles.projectSubtitle}>{project.projectName}</Text>
          </View>

          {/* Botones de Edición y Eliminación del Espacio */}
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => setEditSpaceModalVisible(true)}
              style={styles.headerActionBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Editar nombre y cotas del espacio"
            >
              <Ionicons name="pencil-outline" size={16} color="#475569" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setDeleteSpaceModalVisible(true)}
              style={[styles.headerActionBtn, styles.headerActionDeleteBtn]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Eliminar este espacio"
            >
              <Ionicons name="trash-outline" size={16} color="#EF4444" />
            </TouchableOpacity>
          </View>
        </View>

        {/* 5 Pestañas Principales (Operate Mode: botones táctiles amplios) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          <TouchableOpacity
            onPress={() => setActiveTab('measures')}
            style={[styles.tabBtn, activeTab === 'measures' && styles.tabBtnActive]}
          >
            <Ionicons
              name="resize-outline"
              size={16}
              color={activeTab === 'measures' ? Colors.primary : '#64748B'}
            />
            <Text style={[styles.tabBtnText, activeTab === 'measures' && styles.tabBtnTextActive]}>
              Medidas
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('despiece')}
            style={[styles.tabBtn, activeTab === 'despiece' && styles.tabBtnActive]}
          >
            <Ionicons
              name="cut-outline"
              size={16}
              color={activeTab === 'despiece' ? Colors.primary : '#64748B'}
            />
            <Text style={[styles.tabBtnText, activeTab === 'despiece' && styles.tabBtnTextActive]}>
              Despiece & Cantos ({space.cuttingList?.length || 4})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('photos')}
            style={[styles.tabBtn, activeTab === 'photos' && styles.tabBtnActive]}
          >
            <Ionicons
              name="images-outline"
              size={16}
              color={activeTab === 'photos' ? Colors.primary : '#64748B'}
            />
            <Text style={[styles.tabBtnText, activeTab === 'photos' && styles.tabBtnTextActive]}>
              Fotos ({space.photos.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('modules')}
            style={[styles.tabBtn, activeTab === 'modules' && styles.tabBtnActive]}
          >
            <Ionicons
              name="grid-outline"
              size={16}
              color={activeTab === 'modules' ? Colors.primary : '#64748B'}
            />
            <Text style={[styles.tabBtnText, activeTab === 'modules' && styles.tabBtnTextActive]}>
              Módulos ({space.modules.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('materials')}
            style={[styles.tabBtn, activeTab === 'materials' && styles.tabBtnActive]}
          >
            <Ionicons
              name="color-palette-outline"
              size={16}
              color={activeTab === 'materials' ? Colors.primary : '#64748B'}
            />
            <Text style={[styles.tabBtnText, activeTab === 'materials' && styles.tabBtnTextActive]}>
              Acabados ({space.materials.length})
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Contenido según la pestaña activa */}
      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.mainContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ==================== PESTAÑA 1: MEDIDAS ==================== */}
        {activeTab === 'measures' && (
          <View style={styles.tabContent}>
            <View style={styles.cardSection}>
              <Text style={styles.cardSectionTitle}>Cotas Perimetrales de Obra</Text>
              <Text style={styles.cardSectionSubtitle}>
                Medidas libres para fabricación y verificación de descuadres.
              </Text>

              <View style={styles.dimsGrid}>
                <View style={styles.dimField}>
                  <Text style={styles.dimFieldLabel}>Ancho Libre (mm)</Text>
                  <TextInput
                    style={styles.dimFieldInput}
                    keyboardType="numeric"
                    value={widthMm}
                    onChangeText={setWidthMm}
                  />
                  <Text style={styles.dimConverted}>= {(parseInt(widthMm, 10) / 10 || 0).toFixed(1)} cm</Text>
                </View>

                <View style={styles.dimField}>
                  <Text style={styles.dimFieldLabel}>Altura Libre (mm)</Text>
                  <TextInput
                    style={styles.dimFieldInput}
                    keyboardType="numeric"
                    value={heightMm}
                    onChangeText={setHeightMm}
                  />
                  <Text style={styles.dimConverted}>= {(parseInt(heightMm, 10) / 10 || 0).toFixed(1)} cm</Text>
                </View>

                <View style={styles.dimField}>
                  <Text style={styles.dimFieldLabel}>Profundidad (mm)</Text>
                  <TextInput
                    style={styles.dimFieldInput}
                    keyboardType="numeric"
                    value={depthMm}
                    onChangeText={setDepthMm}
                  />
                  <Text style={styles.dimConverted}>= {(parseInt(depthMm, 10) / 10 || 0).toFixed(1)} cm</Text>
                </View>
              </View>

              <Text style={styles.dimFieldLabel}>Notas de Muro / Falsas Escuadras:</Text>
              <TextInput
                style={styles.notesInput}
                placeholder="Ej: Muro desplomado 8mm arriba. Mocheta en esquina derecha..."
                placeholderTextColor="#94A3B8"
                multiline
                numberOfLines={2}
                value={notes}
                onChangeText={setNotes}
              />
            </View>

            {/* Botón Guardar Medidas */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleSaveMeasures}
              style={styles.saveMainBtn}
              accessibilityRole="button"
              accessibilityLabel="Guardar medidas de obra"
            >
              <Ionicons name="save-outline" size={18} color="#FFFFFF" />
              <Text style={styles.saveMainBtnText}>Guardar Medidas</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ==================== PESTAÑA: DESPIECE & ENCHAPE ==================== */}
        {activeTab === 'despiece' && (
          <View style={styles.tabContent}>
            <View style={styles.cardSection}>
              <View style={styles.cardSectionHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardSectionTitle}>Listado de Despiece y Enchape de Cantos</Text>
                  <Text style={styles.cardSectionSubtitle}>
                    Hoja de cálculo interactiva de corte de tableros, sincronización en tiempo real y cálculo de metros lineales.
                  </Text>
                </View>
                <View style={styles.badgePiecesCount}>
                  <Text style={styles.badgePiecesCountText}>
                    {space.cuttingList?.length ?? 0} piezas
                  </Text>
                </View>
              </View>

              <CuttingListTable
                initialPieces={space.cuttingList}
                initialWasteFactor={space.wasteFactor || 1.16056}
                initialUnit={space.measurementUnit || 'mm'}
                onSave={(pieces, wasteFactor, unit) => {
                  updateCuttingList(project.id, space.id, pieces, wasteFactor, unit);
                  showToast('Despiece sincronizado');
                }}
                testID={`cutting-table-${space.id}`}
              />
            </View>
          </View>
        )}

        {/* ==================== PESTAÑA 2: FOTOS & PLANOS ==================== */}
        {activeTab === 'photos' && (
          <View style={styles.tabContent}>
            {/* Botones de Captura */}
            <View style={styles.photosActionRow}>
              <TouchableOpacity
                onPress={() => handleAddPhoto('site_before')}
                disabled={isUploadingPhoto}
                style={[styles.photoActionBtn, styles.photoActionSite, isUploadingPhoto && { opacity: 0.6 }]}
              >
                <Ionicons name="camera" size={18} color="#047857" />
                <Text style={styles.photoActionSiteText}>
                  {isUploadingPhoto ? 'Subiendo...' : 'Foto de Obra'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleAddPhoto('plan_2d')}
                disabled={isUploadingPhoto}
                style={[styles.photoActionBtn, styles.photoActionPlan, isUploadingPhoto && { opacity: 0.6 }]}
              >
                <Ionicons name="document-attach" size={18} color={Colors.primary} />
                <Text style={styles.photoActionPlanText}>
                  {isUploadingPhoto ? 'Subiendo...' : 'Plano / Boceto 2D'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleAddGlbRender}
                disabled={isUploadingPhoto}
                style={[styles.photoActionBtn, styles.photoActionRender, isUploadingPhoto && { opacity: 0.6 }]}
                testID="space-add-glb-btn"
              >
                <Ionicons name="cube-outline" size={18} color={Colors.infoHover} />
                <Text style={styles.photoActionRenderText}>
                  {isUploadingPhoto ? 'Subiendo...' : 'Render 3D (.glb)'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Galería de Fotos */}
            {space.photos.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="images-outline" size={40} color="#94A3B8" />
                <Text style={styles.emptyCardTitle}>No hay fotos o planos adjuntos</Text>
                <Text style={styles.emptyCardSubtitle}>
                  Toma fotos del muro actual o adjunta planos 2D para respaldo de la cotización.
                </Text>
              </View>
            ) : (
              <View style={styles.photosGrid}>
                {space.photos.map((photo) => {
                  const isRender3D = photo.type === 'render_3d';
                  return (
                  <View key={photo.id} style={styles.photoCard}>
                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={() => {
                        if (isRender3D) {
                          setGlbPreview({ uri: photo.uri, title: photo.title || 'Render 3D (.glb)' });
                        } else {
                          setLightboxUri(photo.uri);
                        }
                      }}
                    >
                      {isRender3D ? (
                        <View style={styles.renderThumb} pointerEvents="none">
                          <GlbViewer
                            uri={photo.uri}
                            requiresAuth={photo.uri.startsWith('/designs/') || photo.uri.startsWith('/crm/')}
                            interactive={false}
                            showControls={false}
                            testID={`render-preview-${photo.id}`}
                          />
                          <View style={styles.renderThumbOverlay}>
                            <Ionicons name="cube-outline" size={12} color="#FFFFFF" />
                            <Text style={styles.renderThumbText}>Toca para rotar y ampliar 3D</Text>
                          </View>
                        </View>
                      ) : (
                        <AuthenticatedImage
                          uri={photo.uri}
                          requiresAuth={photo.uri.startsWith('/designs/') || photo.uri.startsWith('/crm/')}
                          style={styles.photoThumb}
                        />
                      )}
                    </TouchableOpacity>

                    <View style={styles.photoInfo}>
                      <View style={styles.photoBadgeRow}>
                        <View
                          style={[
                            styles.photoBadge,
                            isRender3D
                              ? styles.badgeRender
                              : photo.type === 'plan_2d'
                                ? styles.badgePlan
                                : styles.badgeSite,
                          ]}
                        >
                          <Text
                            style={[
                              styles.photoBadgeText,
                              isRender3D
                                ? styles.badgeRenderText
                                : photo.type === 'plan_2d'
                                  ? styles.badgePlanText
                                  : styles.badgeSiteText,
                            ]}
                          >
                            {isRender3D ? 'RENDER 3D' : photo.type === 'plan_2d' ? 'PLANO 2D' : 'FOTO OBRA'}
                          </Text>
                        </View>

                        <TouchableOpacity
                          onPress={() => removePhoto(project.id, space.id, photo.id)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <Ionicons name="trash-outline" size={16} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.photoTitle} numberOfLines={1}>
                        {photo.title || 'Evidencia técnica'}
                      </Text>
                    </View>
                  </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* ==================== PESTAÑA 3: MÓDULOS ==================== */}
        {activeTab === 'modules' && (
          <View style={styles.tabContent}>
            <View style={styles.sectionHeaderRow}>
              <View>
                <Text style={styles.sectionTitle}>Distribución de Módulos</Text>
                <Text style={styles.sectionSubtitle}>
                  {space.modules.length} {space.modules.length === 1 ? 'módulo registrado' : 'módulos registrados'}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setModuleModalVisible(true)}
                style={styles.addPrimaryBtn}
              >
                <Ionicons name="add" size={18} color="#FFFFFF" />
                <Text style={styles.addPrimaryBtnText}>Nuevo Módulo</Text>
              </TouchableOpacity>
            </View>

            {space.modules.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="grid-outline" size={40} color="#94A3B8" />
                <Text style={styles.emptyCardTitle}>Sin módulos configurados</Text>
                <Text style={styles.emptyCardSubtitle}>
                  Registra los módulos de carpintería (ej. Mueble bajo, Torre de hornos, Cajonero).
                </Text>
              </View>
            ) : (
              space.modules.map((mod) => (
                <View key={mod.id} style={styles.moduleCard}>
                  <View style={styles.moduleHeader}>
                    <View style={styles.moduleIconBox}>
                      <Ionicons name="cube-outline" size={18} color={Colors.primary} />
                    </View>
                    <View style={styles.moduleTexts}>
                      <Text style={styles.moduleName}>{mod.name}</Text>
                      <Text style={styles.moduleDimensions}>
                        {(mod.widthMm / 10).toFixed(0)}cm L × {(mod.heightMm / 10).toFixed(0)}cm A × {(mod.depthMm / 10).toFixed(0)}cm P
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => removeModule(project.id, space.id, mod.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="trash-outline" size={17} color="#EF4444" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.moduleDetails}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Ionicons name="browsers-outline" size={13} color="#64748B" />
                      <Text style={styles.moduleDetailText}>
                        {mod.doorsCount} {mod.doorsCount === 1 ? 'Puerta' : 'Puertas'} · {mod.drawersCount} {mod.drawersCount === 1 ? 'Cajón' : 'Cajones'}
                      </Text>
                    </View>
                    {mod.estimatedUnitCost && (
                      <Text style={styles.moduleCostText}>
                        Est: $ {mod.estimatedUnitCost.toLocaleString('es-CO')}
                      </Text>
                    )}
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* ==================== PESTAÑA 4: MATERIALES & ACABADOS ==================== */}
        {activeTab === 'materials' && (
          <View style={styles.tabContent}>
            <View style={styles.sectionHeaderRow}>
              <View>
                <Text style={styles.sectionTitle}>Materiales & Acabados</Text>
                <Text style={styles.sectionSubtitle}>Tableros, mesones, herrajes y equipos</Text>
              </View>

              <TouchableOpacity
                onPress={() => setCatalogModalVisible(true)}
                style={styles.addPrimaryBtn}
                accessibilityRole="button"
              >
                <Ionicons name="add" size={18} color="#FFFFFF" />
                <Text style={styles.addPrimaryBtnText}>Catálogo</Text>
              </TouchableOpacity>
            </View>

            {space.materials.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="color-palette-outline" size={40} color="#94A3B8" />
                <Text style={styles.emptyCardTitle}>Sin materiales especificados</Text>
                <Text style={styles.emptyCardSubtitle}>
                  Selecciona del catálogo maestro tableros, cubiertas, herrajes de cierre suave o electrodomésticos.
                </Text>
              </View>
            ) : (
              space.materials.map((mat) => (
                <View key={mat.id} style={styles.materialCard}>
                  <View style={styles.materialHeader}>
                    <View style={styles.materialBadge}>
                      <Text style={styles.materialBadgeText}>
                        {mat.category.toUpperCase()}
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => removeMaterial(project.id, space.id, mat.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="trash-outline" size={17} color="#EF4444" />
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.materialName}>{mat.name}</Text>
                  <Text style={styles.materialSub}>
                    {mat.brand ? `Marca: ${mat.brand}` : ''} {mat.reference ? `· Ref: ${mat.reference}` : ''}
                  </Text>
                  {mat.colorFinish && (
                    <Text style={styles.materialColor}>Color / Acabado: {mat.colorFinish}</Text>
                  )}
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Modal Lightbox de Foto */}
      <Modal visible={!!lightboxUri} transparent animationType="fade" onRequestClose={() => setLightboxUri(null)}>
        <View style={styles.lightboxOverlay}>
          <TouchableOpacity
            style={styles.lightboxCloseBtn}
            onPress={() => setLightboxUri(null)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="close" size={28} color="#FFFFFF" />
          </TouchableOpacity>
          {lightboxUri && (
            <AuthenticatedImage
              uri={lightboxUri}
              requiresAuth={lightboxUri.startsWith('/designs/') || lightboxUri.startsWith('/crm/')}
              style={styles.lightboxImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>

      {/* Modal Visor 3D (.glb) */}
      <GlbViewerModal
        visible={Boolean(glbPreview)}
        uri={glbPreview?.uri ?? null}
        title={glbPreview?.title}
        onClose={() => setGlbPreview(null)}
      />

      {/* Modal Nuevo Módulo */}
      <NewModuleModal
        visible={moduleModalVisible}
        onClose={() => setModuleModalVisible(false)}
        onSave={handleSaveModule}
      />

      {/* Modal Selección desde Catálogo Maestro */}
      <Modal visible={catalogModalVisible} transparent animationType="fade" onRequestClose={() => setCatalogModalVisible(false)}>
        <View style={styles.catalogModalOverlay}>
          <View style={styles.catalogModalCard}>
            <View style={styles.catalogModalHeader}>
              <Text style={styles.catalogModalTitle}>Catálogo Maestro de Acabados</Text>
              <TouchableOpacity
                onPress={() => {
                  setCatalogModalVisible(false);
                  setCatalogCreateOpen(false);
                }}
              >
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.catalogTopBar}>
              <View style={styles.catalogSearchBox}>
                <Ionicons name="search-outline" size={16} color="#94A3B8" />
                <TextInput
                  style={styles.catalogSearchInput}
                  value={catalogSearch}
                  onChangeText={setCatalogSearch}
                  placeholder="Buscar acabado, marca o color..."
                  placeholderTextColor="#94A3B8"
                />
                {catalogSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setCatalogSearch('')}>
                    <Ionicons name="close-circle" size={16} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                onPress={() => setCatalogCreateOpen((prev) => !prev)}
                style={styles.catalogNewBtn}
                accessibilityRole="button"
                testID="modal-new-finish-btn"
              >
                <Ionicons name={catalogCreateOpen ? 'close' : 'add'} size={16} color="#FFFFFF" />
                <Text style={styles.catalogNewBtnText}>
                  {catalogCreateOpen ? 'Cerrar' : 'Nuevo'}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.catalogList}>
              {catalogCreateOpen && (
                <QuickCreateFinishForm
                  initialName={catalogSearch.trim()}
                  submitLabel="Crear y agregar"
                  onSubmit={(presetData) => {
                    const created = addPreset(presetData);
                    handleImportMaterial(created);
                  }}
                  onCancel={() => setCatalogCreateOpen(false)}
                />
              )}

              {filteredCatalogPresets.length === 0 && !catalogCreateOpen ? (
                <View style={styles.catalogEmptyBox}>
                  <Text style={styles.catalogEmptyText}>
                    No encontramos ese acabado en el catálogo.
                  </Text>
                  <TouchableOpacity
                    onPress={() => setCatalogCreateOpen(true)}
                    style={styles.catalogEmptyCreateBtn}
                    accessibilityRole="button"
                  >
                    <Ionicons name="add" size={16} color="#FFFFFF" />
                    <Text style={styles.catalogEmptyCreateText}>
                      {catalogSearch.trim()
                        ? `Crear "${catalogSearch.trim()}"`
                        : 'Crear nuevo acabado'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {filteredCatalogPresets.map((preset) => (
                <TouchableOpacity
                  key={preset.id}
                  style={styles.catalogItem}
                  onPress={() => handleImportMaterial(preset)}
                >
                  <View style={styles.catalogItemLeft}>
                    <View
                      style={[
                        styles.colorSampleBox,
                        { backgroundColor: preset.sampleColorHex || '#E2E8F0' },
                      ]}
                    />
                    <View>
                      <Text style={styles.catalogItemName}>{preset.name}</Text>
                      <Text style={styles.catalogItemRef}>
                        {preset.brand} · {preset.reference} ({preset.colorFinish})
                      </Text>
                      <Text style={styles.catalogItemCategory}>{preset.categoryLabel}</Text>
                    </View>
                  </View>
                  <Ionicons name="add-circle-outline" size={22} color={Colors.primary} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal para Editar Espacio */}
      <EditSpaceModal
        visible={editSpaceModalVisible}
        space={space}
        onClose={() => setEditSpaceModalVisible(false)}
        onSave={handleSaveEditSpace}
      />

      {/* Modal para Confirmar Eliminación de Espacio */}
      <DeleteSpaceConfirmModal
        visible={deleteSpaceModalVisible}
        space={space}
        onClose={() => setDeleteSpaceModalVisible(false)}
        onConfirm={handleConfirmDeleteSpace}
      />
    </View>
  );
}

// ==================== SUBCOMPONENTE MODAL DE MÓDULOS AISLADO ====================

interface NewModuleModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (data: {
    name: string;
    category: ModuleCategory;
    widthMm: number;
    heightMm: number;
    depthMm: number;
    doorsCount: number;
    drawersCount: number;
    estimatedUnitCost: number;
  }) => void;
}

function NewModuleModal({ visible, onClose, onSave }: NewModuleModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ModuleCategory>('base_cabinet');
  const [width, setWidth] = useState('800');
  const [height, setHeight] = useState('860');
  const [depth, setDepth] = useState('600');
  const [doors, setDoors] = useState('2');
  const [drawers, setDrawers] = useState('0');
  const [cost, setCost] = useState('450000');

  const handleClose = () => {
    setName('');
    setCategory('base_cabinet');
    setWidth('800');
    setHeight('860');
    setDepth('600');
    setDoors('2');
    setDrawers('0');
    setCost('450000');
    onClose();
  };

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Nombre requerido', 'Ingresa la descripción del módulo (ej. Mueble Bajo Fregadero).');
      return;
    }
    onSave({
      name: name.trim(),
      category,
      widthMm: parseInt(width, 10) || 800,
      heightMm: parseInt(height, 10) || 860,
      depthMm: parseInt(depth, 10) || 600,
      doorsCount: parseInt(doors, 10) || 0,
      drawersCount: parseInt(drawers, 10) || 0,
      estimatedUnitCost: parseInt(cost, 10) || 450000,
    });
    handleClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <View style={styles.modalSheet}>
          <View style={styles.modalHeaderRow}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.modalTitle}>Nuevo Módulo de Carpintería</Text>
              <Text style={styles.modalSubtitle}>Especifica dimensiones y configuración.</Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.modalCloseBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Cerrar modal"
            >
              <Ionicons name="close" size={22} color="#64748B" />
            </TouchableOpacity>
          </View>

          <Text style={styles.inputLabel}>Nombre del Módulo:</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="Ej: Mueble Bajo Lavaplatos, Cajonero, Alacena"
            placeholderTextColor="#94A3B8"
            value={name}
            onChangeText={setName}
            autoFocus
          />

          <Text style={styles.inputLabel}>Categoría:</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            {(['base_cabinet', 'upper_cabinet', 'tall_cabinet', 'island', 'vanity', 'closet_module'] as ModuleCategory[]).map((cat) => (
              <TouchableOpacity
                key={cat}
                onPress={() => setCategory(cat)}
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 6,
                  backgroundColor: category === cat ? '#FFF7ED' : '#F1F5F9',
                  borderWidth: 1,
                  borderColor: category === cat ? Colors.primary : 'transparent',
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '600', color: category === cat ? Colors.primary : '#64748B' }}>
                  {cat === 'base_cabinet'
                    ? 'Bajo'
                    : cat === 'upper_cabinet'
                    ? 'Alto'
                    : cat === 'tall_cabinet'
                    ? 'Torre'
                    : cat === 'island'
                    ? 'Isla'
                    : cat === 'vanity'
                    ? 'Vanity'
                    : 'Closet'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.dimsRow}>
            <View style={styles.dimInputBox}>
              <Text style={styles.dimLabel}>Ancho (mm)</Text>
              <TextInput style={styles.dimInput} keyboardType="numeric" value={width} onChangeText={setWidth} />
            </View>
            <View style={styles.dimInputBox}>
              <Text style={styles.dimLabel}>Alto (mm)</Text>
              <TextInput style={styles.dimInput} keyboardType="numeric" value={height} onChangeText={setHeight} />
            </View>
            <View style={styles.dimInputBox}>
              <Text style={styles.dimLabel}>Fondo (mm)</Text>
              <TextInput style={styles.dimInput} keyboardType="numeric" value={depth} onChangeText={setDepth} />
            </View>
          </View>

          <View style={styles.dimsRow}>
            <View style={styles.dimInputBox}>
              <Text style={styles.dimLabel}>Puertas</Text>
              <TextInput style={styles.dimInput} keyboardType="numeric" value={doors} onChangeText={setDoors} />
            </View>
            <View style={styles.dimInputBox}>
              <Text style={styles.dimLabel}>Cajones</Text>
              <TextInput style={styles.dimInput} keyboardType="numeric" value={drawers} onChangeText={setDrawers} />
            </View>
            <View style={styles.dimInputBox}>
              <Text style={styles.dimLabel}>Costo Est. ($)</Text>
              <TextInput style={styles.dimInput} keyboardType="numeric" value={cost} onChangeText={setCost} />
            </View>
          </View>

          <View style={styles.modalButtonsRow}>
            <TouchableOpacity onPress={handleClose} style={styles.modalCancelBtn}>
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSave} style={styles.modalConfirmBtn}>
              <Text style={styles.modalConfirmText}>Guardar Módulo</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  notFoundContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  notFoundText: {
    fontSize: 16,
    color: '#64748B',
    marginBottom: 16,
  },
  backBtnText: {
    color: '#0F172A',
    fontWeight: '700',
  },
  header: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingTop: Platform.OS === 'ios' ? 54 : 20,
    paddingHorizontal: 16,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  headerTitles: {
    flex: 1,
    marginLeft: 10,
  },
  spaceTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  projectSubtitle: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 8,
  },
  headerActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActionDeleteBtn: {
    backgroundColor: '#FEF2F2',
  },
  tabsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  tabBtn: {
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    minHeight: 46,
  },
  tabBtnActive: {
    borderBottomColor: Colors.primary,
  },
  tabBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
  },
  tabBtnTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  mainScroll: {
    flex: 1,
  },
  mainContent: {
    padding: 16,
    paddingBottom: 40,
  },
  tabContent: {
    gap: 14,
  },
  cardSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 12,
  },
  cardSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  cardSectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  cardSectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 4,
  },
  badgePiecesCount: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  badgePiecesCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3730A3',
  },
  dimsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  dimField: {
    flex: 1,
  },
  dimFieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 4,
  },
  dimFieldInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 8,
    height: 40,
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  dimConverted: {
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 2,
  },
  notesInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: '#0F172A',
    height: 60,
    textAlignVertical: 'top',
  },
  saveMainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    minHeight: 48,
    marginTop: 6,
  },
  saveMainBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  photosActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  photoActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 48,
  },
  photoActionSite: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  photoActionSiteText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#047857',
  },
  photoActionPlan: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
  },
  photoActionPlanText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.primary,
  },
  photoActionRender: {
    backgroundColor: Colors.infoLight,
    borderColor: '#BFDBFE',
  },
  photoActionRenderText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.infoHover,
  },
  renderThumb: {
    height: 150,
    backgroundColor: '#0F172A',
    position: 'relative',
    overflow: 'hidden',
  },
  renderThumbOverlay: {
    position: 'absolute',
    bottom: 8,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  renderThumbText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#F8FAFC',
    textAlign: 'center',
  },
  badgeRender: {
    backgroundColor: Colors.infoLight,
  },
  badgeRenderText: {
    color: Colors.infoHover,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 8,
    marginBottom: 4,
  },
  emptyCardSubtitle: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  photosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  photoCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  photoThumb: {
    width: '100%',
    height: 110,
    backgroundColor: '#F1F5F9',
  },
  photoInfo: {
    padding: 8,
  },
  photoBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  photoBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  photoBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  badgePlan: {
    backgroundColor: '#FFF7ED',
  },
  badgePlanText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: Colors.primary,
  },
  badgeSite: {
    backgroundColor: '#ECFDF5',
  },
  badgeSiteText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#047857',
  },
  photoTitle: {
    fontSize: 11.5,
    color: '#1E293B',
    fontWeight: '600',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
  },
  addPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addPrimaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  moduleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 8,
  },
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  moduleIconBox: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleTexts: {
    flex: 1,
  },
  moduleName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  moduleDimensions: {
    fontSize: 11.5,
    color: '#64748B',
  },
  moduleDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 6,
  },
  moduleDetailText: {
    fontSize: 11.5,
    color: '#475569',
  },
  moduleCostText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#047857',
  },
  materialCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 4,
  },
  materialHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  materialBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  materialBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  materialName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },
  materialSub: {
    fontSize: 12,
    color: '#64748B',
  },
  materialColor: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.primary,
  },
  lightboxOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lightboxCloseBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 9999,
  },
  lightboxImage: {
    width: '95%',
    height: '80%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  modalCloseBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    marginRight: -6,
    marginTop: -6,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 4,
  },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 40,
    fontSize: 13,
    color: '#0F172A',
    marginBottom: 12,
  },
  dimsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  dimInputBox: {
    flex: 1,
  },
  dimLabel: {
    fontSize: 10.5,
    color: '#64748B',
    marginBottom: 2,
  },
  dimInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 8,
    height: 38,
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
  },
  modalCancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  modalCancelText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  modalConfirmBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  modalConfirmText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  catalogModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  catalogModalCard: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '75%',
    padding: 18,
  },
  catalogModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  catalogModalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  catalogList: {
    flexGrow: 0,
  },
  catalogTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  catalogSearchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 10,
    minHeight: 42,
  },
  catalogSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    paddingVertical: 8,
  },
  catalogNewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    borderRadius: 10,
    minHeight: 42,
  },
  catalogNewBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  catalogEmptyBox: {
    paddingVertical: 20,
    alignItems: 'center',
    gap: 10,
  },
  catalogEmptyText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
  },
  catalogEmptyCreateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    borderRadius: 10,
    minHeight: 44,
  },
  catalogEmptyCreateText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  catalogItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  catalogItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  colorSampleBox: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  catalogItemName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  catalogItemRef: {
    fontSize: 11.5,
    color: '#64748B',
  },
  catalogItemCategory: {
    fontSize: 10,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 1,
  },
});
