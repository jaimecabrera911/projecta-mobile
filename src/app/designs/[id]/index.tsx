// src/app/designs/[id]/index.tsx
// Detalle del Proyecto de Diseño: Selector de Versiones (v1.0, v2.0),
// resumen de espacios, botón de aprobación contractual y conversión a presupuesto de obra.

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/tokens';
import { useDesignStore, type SpaceType, type DesignSpace } from '@/stores/design-store';
import { safeBack } from '@/lib/navigation';
import { EditDesignProjectModal } from '@/features/designs/components/EditDesignProjectModal';
import { DeleteDesignConfirmModal } from '@/features/designs/components/DeleteDesignConfirmModal';
import { EditSpaceModal } from '@/features/designs/components/EditSpaceModal';
import { DeleteSpaceConfirmModal } from '@/features/designs/components/DeleteSpaceConfirmModal';
import { Toast } from '@/components/ui/Toast';
import { notify } from '@/lib/notify';

export default function DesignProjectDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    getProjectById,
    getActiveVersion,
    switchActiveVersion,
    createNewVersion,
    addSpace,
    updateSpace,
    removeSpace,
    updateProject,
    deleteProject,
    convertDesignToBudget,
  } = useDesignStore();

  const project = getProjectById(id);
  const activeVersion = getActiveVersion(id);

  // Modales de Proyecto
  const [editProjectModalVisible, setEditProjectModalVisible] = useState(false);
  const [deleteProjectModalVisible, setDeleteProjectModalVisible] = useState(false);

  // Modales de Versión y Espacios
  const [newVersionModalVisible, setNewVersionModalVisible] = useState(false);
  const [newSpaceModalVisible, setNewSpaceModalVisible] = useState(false);
  const [editingSpace, setEditingSpace] = useState<DesignSpace | null>(null);
  const [editSpaceModalVisible, setEditSpaceModalVisible] = useState(false);
  const [deletingSpace, setDeletingSpace] = useState<DesignSpace | null>(null);
  const [deleteSpaceModalVisible, setDeleteSpaceModalVisible] = useState(false);

  // Feedback toast (siempre flotante, nunca embebido en el scroll)
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  if (!project || !activeVersion) {
    return (
      <View style={styles.notFoundContainer}>
        <Text style={styles.notFoundText}>Proyecto de diseño no encontrado</Text>
        <TouchableOpacity style={styles.backHomeBtn} onPress={() => safeBack('/designs' as any)}>
          <Text style={styles.backHomeBtnText}>Volver a Diseños</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isApproved = activeVersion.status === 'approved';

  // Manejador para crear nueva versión
  const handleCreateVersion = (notes: string) => {
    const createdVer = createNewVersion(project.id, notes);
    setNewVersionModalVisible(false);
    showToast(`Versión v${createdVer.versionNumber.toFixed(1)} creada exitosamente`);
  };

  // Manejador para agregar espacio
  const handleAddSpace = (data: {
    name: string;
    type: SpaceType;
    widthMm: number;
    heightMm: number;
    depthMm: number;
  }) => {
    addSpace(project.id, {
      name: data.name,
      type: data.type,
      dimensions: {
        widthMm: data.widthMm,
        heightMm: data.heightMm,
        depthMm: data.depthMm,
      },
    });

    setNewSpaceModalVisible(false);
    showToast('Espacio agregado correctamente');
  };

  // Manejadores de Edición y Eliminación de Proyecto
  const handleSaveEditProject = (data: {
    projectName: string;
    clientName: string;
    clientPhone: string;
    clientAddress: string;
  }) => {
    updateProject(project.id, data);
    setEditProjectModalVisible(false);
    showToast('Proyecto actualizado correctamente');
  };

  const handleConfirmDeleteProject = () => {
    deleteProject(project.id);
    setDeleteProjectModalVisible(false);
    showToast('Proyecto eliminado');
    setTimeout(() => {
      safeBack('/designs' as any);
    }, 400);
  };

  // Manejadores de Edición y Eliminación de Espacio
  const handleSaveEditSpace = (data: {
    name: string;
    type: SpaceType;
    widthMm: number;
    heightMm: number;
    depthMm: number;
  }) => {
    if (!editingSpace) return;
    updateSpace(project.id, editingSpace.id, {
      name: data.name,
      type: data.type,
      dimensions: {
        ...editingSpace.dimensions,
        widthMm: data.widthMm,
        heightMm: data.heightMm,
        depthMm: data.depthMm,
      },
    });
    setEditSpaceModalVisible(false);
    setEditingSpace(null);
    showToast('Espacio actualizado correctamente');
  };

  const handleConfirmDeleteSpace = () => {
    if (!deletingSpace) return;
    removeSpace(project.id, deletingSpace.id);
    setDeleteSpaceModalVisible(false);
    setDeletingSpace(null);
    showToast('Espacio eliminado');
  };

  // Manejador para convertir a Presupuesto
  const handleConvertToBudget = () => {
    const budget = convertDesignToBudget(project.id);
    if (!budget) {
      notify('Sin espacios: Agrega al menos un espacio con módulos antes de generar el presupuesto.', 'warning');
      return;
    }
    showToast('Presupuesto actualizado con el diseño');
    setTimeout(() => {
      router.push(`/budgets/${budget.id}` as any);
    }, 450);
  };

  const getSpaceIcon = (type: SpaceType): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case 'kitchen':
        return 'restaurant-outline';
      case 'bathroom':
        return 'water-outline';
      case 'closet':
        return 'shirt-outline';
      case 'social':
        return 'tv-outline';
      case 'office':
        return 'briefcase-outline';
      case 'laundry':
        return 'refresh-outline';
      default:
        return 'cube-outline';
    }
  };

  return (
    <View style={styles.container}>
      {/* Toast Feedback flotante */}
      <Toast
        visible={!!toastMessage}
        message={toastMessage ?? ''}
        onDismiss={() => setToastMessage(null)}
        testID="design-detail-toast"
      />

      {/* Cabecera */}
      <View style={styles.header}>
        <View style={styles.headerNav}>
          <TouchableOpacity
            onPress={() => safeBack('/designs' as any)}
            style={styles.backBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Volver a la lista de diseños"
          >
            <Ionicons name="arrow-back" size={22} color="#0F172A" />
          </TouchableOpacity>

          <View style={styles.headerTitles}>
            <Text style={styles.projectTitle} numberOfLines={1}>
              {project.projectName}
            </Text>
            <Text style={styles.clientSubtitle}>{project.clientName}</Text>
          </View>

          {/* Botones de Edición y Eliminación del Proyecto */}
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => setEditProjectModalVisible(true)}
              style={styles.headerActionBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Editar datos del proyecto"
            >
              <Ionicons name="pencil-outline" size={16} color="#475569" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setDeleteProjectModalVisible(true)}
              style={[styles.headerActionBtn, styles.headerActionDeleteBtn]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Eliminar proyecto de diseño"
            >
              <Ionicons name="trash-outline" size={16} color="#EF4444" />
            </TouchableOpacity>
          </View>

          {/* Estado de Aprobación */}
          <View
            style={[
              styles.statusPill,
              isApproved ? styles.statusApproved : styles.statusDraft,
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                isApproved ? styles.statusApprovedText : styles.statusDraftText,
              ]}
            >
              {isApproved ? 'APROBADO' : 'BORRADOR'}
            </Text>
          </View>
        </View>

        {/* Selector Horizontal de Versiones (v1.0, v2.0...) */}
        <View style={styles.versionRow}>
          <Text style={styles.versionLabel}>Versión activa:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.versionList}>
            {project.versions.map((ver) => {
              const isActive = ver.id === activeVersion.id;
              return (
                <TouchableOpacity
                  key={ver.id}
                  onPress={() => switchActiveVersion(project.id, ver.id)}
                  style={[styles.versionPill, isActive && styles.versionPillActive]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Text style={[styles.versionText, isActive && styles.versionTextActive]}>
                      v{ver.versionNumber.toFixed(1)}
                    </Text>
                    {ver.status === 'approved' && (
                      <Ionicons
                        name="checkmark-circle"
                        size={13}
                        color={isActive ? '#FFFFFF' : '#10B981'}
                      />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              onPress={() => setNewVersionModalVisible(true)}
              style={styles.newVersionBtn}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Ionicons name="add" size={14} color={Colors.primary} />
              <Text style={styles.newVersionBtnText}>Nueva Versión</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>

      {/* Contenido Principal */}
      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.mainContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Barra de Acciones Principales */}
        <View style={styles.actionsBar}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push(`/designs/${project.id}/approval` as any)}
            style={[styles.actionBtn, styles.actionBtnApproval]}
            accessibilityRole="button"
            accessibilityLabel="Revisar y firmar con cliente"
          >
            <Ionicons name="document-text-outline" size={17} color="#047857" />
            <Text style={styles.actionBtnApprovalText}>
              {isApproved ? 'Ver Firma & Dossier' : 'Aprobación / Firma'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleConvertToBudget}
            style={[styles.actionBtn, styles.actionBtnBudget]}
            accessibilityRole="button"
            accessibilityLabel="Convertir a presupuesto de obra"
          >
            <Ionicons name="calculator-outline" size={17} color={Colors.primary} />
            <Text style={styles.actionBtnBudgetText}>Generar Presupuesto</Text>
          </TouchableOpacity>
        </View>

        {/* Registro de Cambios de la Versión */}
        {activeVersion.changeLog && (
          <View style={styles.changelogBox}>
            <Ionicons name="information-circle-outline" size={16} color="#1D4ED8" />
            <Text style={styles.changelogText}>{activeVersion.changeLog}</Text>
          </View>
        )}

        {/* Sección de Espacios / Ambientes */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Espacios del Proyecto</Text>
            <Text style={styles.sectionSubtitle}>
              {activeVersion.spaces.length} {activeVersion.spaces.length === 1 ? 'ambiente configurado' : 'ambientes configurados'}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setNewSpaceModalVisible(true)}
            style={styles.addSpaceBtn}
            accessibilityRole="button"
            accessibilityLabel="Agregar nuevo ambiente"
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.addSpaceBtnText}>Nuevo Espacio</Text>
          </TouchableOpacity>
        </View>

        {/* Lista de Espacios */}
        {activeVersion.spaces.length === 0 ? (
          <View style={styles.emptySpacesCard}>
            <Ionicons name="cube-outline" size={36} color="#94A3B8" />
            <Text style={styles.emptySpacesTitle}>No hay espacios en esta versión</Text>
            <Text style={styles.emptySpacesSubtitle}>
              Comienza agregando un espacio como Cocina, Baño o Closet para registrar sus medidas y módulos.
            </Text>
          </View>
        ) : (
          activeVersion.spaces.map((space) => {
            const dims = space.dimensions;
            const wCm = (dims.widthMm / 10).toFixed(0);
            const hCm = (dims.heightMm / 10).toFixed(0);
            const dCm = dims.depthMm ? (dims.depthMm / 10).toFixed(0) : '60';

            return (
              <View
                key={space.id}
                style={styles.spaceCard}
              >
                <View style={styles.spaceCardTop}>
                  <TouchableOpacity
                    activeOpacity={0.88}
                    onPress={() => router.push(`/designs/${project.id}/space/${space.id}` as any)}
                    style={styles.spaceCardMain}
                    accessibilityRole="button"
                    accessibilityLabel={`Ver espacio ${space.name}`}
                  >
                    <View style={styles.spaceIconBox}>
                      <Ionicons name={getSpaceIcon(space.type)} size={20} color={Colors.primary} />
                    </View>
                    <View style={styles.spaceTexts}>
                      <Text style={styles.spaceName}>{space.name}</Text>
                      <Text style={styles.spaceDimensions}>
                        {wCm} cm largo × {hCm} cm alto × {dCm} cm fondo
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <View style={styles.spaceActionsRow}>
                    <TouchableOpacity
                      onPress={() => {
                        setEditingSpace(space);
                        setEditSpaceModalVisible(true);
                      }}
                      style={styles.spaceActionBtn}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel={`Editar espacio ${space.name}`}
                    >
                      <Ionicons name="pencil-outline" size={15} color="#475569" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => {
                        setDeletingSpace(space);
                        setDeleteSpaceModalVisible(true);
                      }}
                      style={[styles.spaceActionBtn, styles.spaceActionDeleteBtn]}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel={`Eliminar espacio ${space.name}`}
                    >
                      <Ionicons name="trash-outline" size={15} color="#EF4444" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => router.push(`/designs/${project.id}/space/${space.id}` as any)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel="Abrir espacio"
                    >
                      <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Métricas de Módulos y Fotos */}
                <TouchableOpacity
                  activeOpacity={0.88}
                  onPress={() => router.push(`/designs/${project.id}/space/${space.id}` as any)}
                  style={styles.spaceFooter}
                  accessibilityRole="button"
                  accessibilityLabel="Ver detalles del espacio"
                >
                  <View style={styles.spaceStatItem}>
                    <Ionicons name="cube-outline" size={13} color="#64748B" />
                    <Text style={styles.spaceStat}>
                      {space.modules.length} {space.modules.length === 1 ? 'Módulo' : 'Módulos'}
                    </Text>
                  </View>
                  <View style={styles.spaceStatItem}>
                    <Ionicons name="camera-outline" size={13} color="#64748B" />
                    <Text style={styles.spaceStat}>
                      {space.photos.length} {space.photos.length === 1 ? 'Foto / Plano' : 'Fotos / Planos'}
                    </Text>
                  </View>
                  <View style={styles.spaceStatItem}>
                    <Ionicons name="color-palette-outline" size={13} color="#64748B" />
                    <Text style={styles.spaceStat}>
                      {space.materials.length} {space.materials.length === 1 ? 'Acabado' : 'Acabados'}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Modal para Crear Nueva Versión */}
      <NewVersionModal
        visible={newVersionModalVisible}
        onClose={() => setNewVersionModalVisible(false)}
        onConfirm={handleCreateVersion}
      />

      {/* Modal para Agregar Espacio */}
      <NewSpaceModal
        visible={newSpaceModalVisible}
        onClose={() => setNewSpaceModalVisible(false)}
        onSave={handleAddSpace}
      />

      {/* Modal para Editar Proyecto de Diseño */}
      <EditDesignProjectModal
        visible={editProjectModalVisible}
        project={project}
        onClose={() => setEditProjectModalVisible(false)}
        onSave={handleSaveEditProject}
      />

      {/* Modal para Confirmar Eliminación de Proyecto */}
      <DeleteDesignConfirmModal
        visible={deleteProjectModalVisible}
        project={project}
        onClose={() => setDeleteProjectModalVisible(false)}
        onConfirm={handleConfirmDeleteProject}
      />

      {/* Modal para Editar Espacio */}
      <EditSpaceModal
        visible={editSpaceModalVisible}
        space={editingSpace}
        onClose={() => {
          setEditSpaceModalVisible(false);
          setEditingSpace(null);
        }}
        onSave={handleSaveEditSpace}
      />

      {/* Modal para Confirmar Eliminación de Espacio */}
      <DeleteSpaceConfirmModal
        visible={deleteSpaceModalVisible}
        space={deletingSpace}
        onClose={() => {
          setDeleteSpaceModalVisible(false);
          setDeletingSpace(null);
        }}
        onConfirm={handleConfirmDeleteSpace}
      />
    </View>
  );
}

// ==================== SUBCOMPONENTES DE MODAL AISLADOS ====================

interface NewVersionModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (notes: string) => void;
}

function NewVersionModal({ visible, onClose, onConfirm }: NewVersionModalProps) {
  const [changeLog, setChangeLog] = useState('');

  const handleClose = () => {
    setChangeLog('');
    onClose();
  };

  const handleConfirm = () => {
    if (!changeLog.trim()) {
      notify('Nota requerida: Indica brevemente el motivo o cambios de esta nueva versión.', 'warning');
      return;
    }
    onConfirm(changeLog.trim());
    handleClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <View style={styles.modalSheet}>
          <View style={styles.modalHeaderRow}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.modalTitle}>Crear Nueva Versión</Text>
              <Text style={styles.modalSubtitle}>
                Se clonarán todos los espacios, módulos y acabados actuales a una nueva versión editable.
              </Text>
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

          <Text style={styles.inputLabel}>Notas de Cambio / Ajustes acordados:</Text>
          <TextInput
            style={styles.modalTextInput}
            placeholder="Ej: Se cambió el acabado a Roble Dakar y se amplió la isla central."
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={3}
            value={changeLog}
            onChangeText={setChangeLog}
            autoFocus
          />

          <View style={styles.modalButtonsRow}>
            <TouchableOpacity onPress={handleClose} style={styles.modalCancelBtn}>
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleConfirm} style={styles.modalConfirmBtn}>
              <Text style={styles.modalConfirmText}>Crear Versión</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

interface NewSpaceModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (data: {
    name: string;
    type: SpaceType;
    widthMm: number;
    heightMm: number;
    depthMm: number;
  }) => void;
}

function NewSpaceModal({ visible, onClose, onSave }: NewSpaceModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<SpaceType>('kitchen');
  const [width, setWidth] = useState('3000');
  const [height, setHeight] = useState('2400');
  const [depth, setDepth] = useState('600');

  const handleClose = () => {
    setName('');
    setType('kitchen');
    setWidth('3000');
    setHeight('2400');
    setDepth('600');
    onClose();
  };

  const handleSave = () => {
    if (!name.trim()) {
      notify('Nombre requerido: Ingresa el nombre del ambiente (ej. Cocina, Baño Principal).', 'warning');
      return;
    }
    onSave({
      name: name.trim(),
      type,
      widthMm: parseInt(width, 10) || 3000,
      heightMm: parseInt(height, 10) || 2400,
      depthMm: parseInt(depth, 10) || 600,
    });
    handleClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <View style={styles.modalSheet}>
          <View style={styles.modalHeaderRow}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.modalTitle}>Nuevo Espacio / Ambiente</Text>
              <Text style={styles.modalSubtitle}>
                Define el ambiente a intervenir para levantar sus medidas y módulos.
              </Text>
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

          <Text style={styles.inputLabel}>Nombre del Espacio:</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="Ej: Cocina Integral, Baño Suite, Vestier"
            placeholderTextColor="#94A3B8"
            value={name}
            onChangeText={setName}
            autoFocus
          />

          <Text style={styles.inputLabel}>Tipo de Espacio:</Text>
          <View style={styles.typeSelectorRow}>
            {(['kitchen', 'bathroom', 'closet', 'social', 'office'] as SpaceType[]).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setType(t)}
                style={[styles.typeChip, type === t && styles.typeChipActive]}
              >
                <Text style={[styles.typeChipText, type === t && styles.typeChipTextActive]}>
                  {t === 'kitchen'
                    ? 'Cocina'
                    : t === 'bathroom'
                    ? 'Baño'
                    : t === 'closet'
                    ? 'Closet'
                    : t === 'social'
                    ? 'Social / TV'
                    : 'Oficina'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.dimsRow}>
            <View style={styles.dimInputBox}>
              <Text style={styles.dimLabel}>Largo (mm)</Text>
              <TextInput
                style={styles.dimInput}
                keyboardType="numeric"
                value={width}
                onChangeText={setWidth}
              />
            </View>
            <View style={styles.dimInputBox}>
              <Text style={styles.dimLabel}>Alto (mm)</Text>
              <TextInput
                style={styles.dimInput}
                keyboardType="numeric"
                value={height}
                onChangeText={setHeight}
              />
            </View>
            <View style={styles.dimInputBox}>
              <Text style={styles.dimLabel}>Fondo (mm)</Text>
              <TextInput
                style={styles.dimInput}
                keyboardType="numeric"
                value={depth}
                onChangeText={setDepth}
              />
            </View>
          </View>

          <View style={styles.modalButtonsRow}>
            <TouchableOpacity onPress={handleClose} style={styles.modalCancelBtn}>
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSave} style={styles.modalConfirmBtn}>
              <Text style={styles.modalConfirmText}>Guardar Espacio</Text>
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
  backHomeBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  backHomeBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  header: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingTop: Platform.OS === 'ios' ? 54 : 20,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  headerNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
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
    marginRight: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginRight: 8,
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
  projectTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  clientSubtitle: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  statusApproved: {
    backgroundColor: '#ECFDF5',
  },
  statusApprovedText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#047857',
  },
  statusDraft: {
    backgroundColor: '#FEF3C7',
  },
  statusDraftText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  versionLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#64748B',
  },
  versionList: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  versionPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  versionPillActive: {
    backgroundColor: '#EFF6FF',
    borderColor: Colors.primary,
  },
  versionText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#64748B',
  },
  versionTextActive: {
    color: Colors.primary,
  },
  newVersionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  newVersionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  mainScroll: {
    flex: 1,
  },
  mainContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 40,
  },
  actionsBar: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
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
  actionBtnApproval: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  actionBtnApprovalText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#047857',
  },
  actionBtnBudget: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
  },
  actionBtnBudgetText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.primary,
  },
  changelogBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EFF6FF',
    padding: 10,
    borderRadius: 8,
  },
  changelogText: {
    flex: 1,
    fontSize: 12,
    color: '#1D4ED8',
    fontWeight: '500',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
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
  addSpaceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addSpaceBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  emptySpacesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySpacesTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 8,
    marginBottom: 4,
  },
  emptySpacesSubtitle: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  spaceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 10,
    ...Platform.select({
      web: {
        boxShadow: '0 2px 8px -2px rgba(15, 23, 42, 0.05)',
      },
      default: {
        elevation: 2,
      },
    }),
  },
  spaceCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  spaceCardMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  spaceIconBox: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spaceTexts: {
    flex: 1,
  },
  spaceName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  spaceDimensions: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  spaceActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  spaceActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spaceActionDeleteBtn: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FEE2E2',
  },
  spaceFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  spaceStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  spaceStat: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '500',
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
    fontSize: 17,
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
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13,
    color: '#0F172A',
    marginBottom: 12,
  },
  modalTextInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: '#0F172A',
    textAlignVertical: 'top',
    height: 80,
    marginBottom: 16,
  },
  typeSelectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  typeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  typeChipActive: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  typeChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
  },
  typeChipTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  dimsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  dimInputBox: {
    flex: 1,
  },
  dimLabel: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 4,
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
  },
  modalCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  modalConfirmBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  modalConfirmText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
