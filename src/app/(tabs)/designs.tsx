// src/app/(tabs)/designs.tsx
// Pestaña del Dock / Tab Bar: Módulo de Diseño y Especificaciones Técnicas (HU-Design).
// Permite gestionar proyectos de diseño, levantamiento de medidas, planos, distribución de módulos,
// acabados y aprobación contractual con firma digital.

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
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/tokens';
import { useDesignStore, type DesignProject } from '@/stores/design-store';
import { useLeadStore } from '@/stores/lead-store';
import { EditDesignProjectModal } from '@/components/designs/EditDesignProjectModal';
import { DeleteDesignConfirmModal } from '@/components/designs/DeleteDesignConfirmModal';
import { Toast } from '@/components/ui/Toast';

export default function TabDesignsScreen() {
  const router = useRouter();
  const { projects, createProject, updateProject, deleteProject } = useDesignStore();
  const { leads } = useLeadStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'approved' | 'in_review' | 'draft'>('all');

  // Modal para nuevo proyecto de diseño
  const [createModalVisible, setCreateModalVisible] = useState(false);

  // Modales de Edición y Eliminación
  const [editingProject, setEditingProject] = useState<DesignProject | null>(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [deletingProject, setDeletingProject] = useState<DesignProject | null>(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  // Toast feedback (siempre flotante, nunca embebido en el scroll)
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  const filteredProjects = projects.filter((proj) => {
    const activeVer = proj.versions.find((v) => v.id === proj.activeVersionId) || proj.versions[0];
    const matchesFilter =
      selectedFilter === 'all' || (activeVer && activeVer.status === selectedFilter);
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      proj.projectName.toLowerCase().includes(q) ||
      proj.clientName.toLowerCase().includes(q) ||
      proj.clientAddress.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const handleCreateProject = (data: {
    leadId?: string;
    projectName: string;
    clientName: string;
    clientPhone: string;
    clientAddress: string;
  }) => {
    const created = createProject({
      leadId: data.leadId || `lead_gen_${Date.now()}`,
      projectName: data.projectName,
      clientName: data.clientName,
      clientPhone: data.clientPhone || '+57 300 000 0000',
      clientAddress: data.clientAddress || 'Dirección de obra en Bogotá',
    });

    setCreateModalVisible(false);
    showToast('Proyecto de diseño creado exitosamente');
    setTimeout(() => {
      router.push(`/designs/${created.id}` as any);
    }, 400);
  };

  const handleOpenEdit = (proj: DesignProject) => {
    setEditingProject(proj);
    setEditModalVisible(true);
  };

  const handleSaveEdit = (data: {
    projectName: string;
    clientName: string;
    clientPhone: string;
    clientAddress: string;
  }) => {
    if (!editingProject) return;
    updateProject(editingProject.id, data);
    setEditModalVisible(false);
    setEditingProject(null);
    showToast('Diseño actualizado correctamente');
  };

  const handleOpenDelete = (proj: DesignProject) => {
    setDeletingProject(proj);
    setDeleteModalVisible(true);
  };

  const handleConfirmDelete = () => {
    if (!deletingProject) return;
    deleteProject(deletingProject.id);
    setDeleteModalVisible(false);
    setDeletingProject(null);
    showToast('Proyecto de diseño eliminado');
  };

  return (
    <View style={styles.container}>
      {/* Toast Feedback flotante */}
      <Toast
        visible={!!toastMessage}
        message={toastMessage ?? ''}
        onDismiss={() => setToastMessage(null)}
        testID="designs-tab-toast"
      />

      {/* Barra de Filtros y Herramientas */}
      <View style={styles.toolsBar}>
        <View style={styles.titleRow}>
          <View>
            <Text style={styles.headerTitle}>Módulo de Diseño</Text>
            <Text style={styles.headerSubtitle}>
              {projects.length} {projects.length === 1 ? 'proyecto registrado' : 'proyectos registrados'}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push('/designs/catalog' as any)}
            style={styles.catalogBtn}
            accessibilityRole="button"
            accessibilityLabel="Ver catálogo de acabados"
          >
            <Ionicons name="color-palette-outline" size={18} color={Colors.primary} />
            <Text style={styles.catalogBtnText}>Catálogo</Text>
          </TouchableOpacity>
        </View>

        {/* Buscador */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar por proyecto, cliente o dirección..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Filtros de Estado */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersScroll}
        >
          <TouchableOpacity
            onPress={() => setSelectedFilter('all')}
            style={[styles.filterChip, selectedFilter === 'all' && styles.filterChipActive]}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedFilter === 'all' && styles.filterChipTextActive,
              ]}
            >
              Todos ({projects.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSelectedFilter('approved')}
            style={[styles.filterChip, selectedFilter === 'approved' && styles.filterChipActive]}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedFilter === 'approved' && styles.filterChipTextActive,
              ]}
            >
              Aprobados
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSelectedFilter('draft')}
            style={[styles.filterChip, selectedFilter === 'draft' && styles.filterChipActive]}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedFilter === 'draft' && styles.filterChipTextActive,
              ]}
            >
              En Desarrollo
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Lista de Proyectos */}
      <ScrollView
        style={styles.listScroll}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredProjects.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBox}>
              <Ionicons name="shapes-outline" size={38} color="#94A3B8" />
            </View>
            <Text style={styles.emptyTitle}>No hay proyectos de diseño</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery
                ? 'Ningún proyecto coincide con la búsqueda.'
                : 'Pulsa el botón flotante (+) para crear el primer levantamiento técnico y diseño.'}
            </Text>
          </View>
        ) : (
          filteredProjects.map((project) => {
            const activeVer =
              project.versions.find((v) => v.id === project.activeVersionId) ||
              project.versions[0];
            const spacesCount = activeVer ? activeVer.spaces.length : 0;
            const totalModules = activeVer
              ? activeVer.spaces.reduce((acc, sp) => acc + sp.modules.length, 0)
              : 0;
            const isApproved = activeVer?.status === 'approved';

            return (
              <View
                key={project.id}
                style={styles.cardContainer}
              >
                {/* Cuerpo clickeable de la tarjeta */}
                <TouchableOpacity
                  activeOpacity={0.88}
                  onPress={() => router.push(`/designs/${project.id}` as any)}
                  style={styles.cardClickableArea}
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir diseño ${project.projectName}`}
                >
                  {/* Cabecera de la tarjeta */}
                  <View style={styles.cardHeader}>
                    <View style={styles.cardHeaderLeft}>
                      <Text style={styles.projectTitle} numberOfLines={2}>
                        {project.projectName}
                      </Text>
                      <View style={styles.clientRow}>
                        <Ionicons name="person-outline" size={13} color="#64748B" />
                        <Text style={styles.clientName}>{project.clientName}</Text>
                        <Text style={styles.bulletSeparator}>·</Text>
                        <View style={styles.versionBadge}>
                          <Text style={styles.versionBadgeText}>
                            v{activeVer?.versionNumber.toFixed(1) || '1.0'}
                          </Text>
                        </View>
                      </View>
                    </View>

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
                        {isApproved ? 'APROBADO' : 'EN CURSO'}
                      </Text>
                    </View>
                  </View>

                  {/* Dirección */}
                  <View style={styles.addressRow}>
                    <Ionicons name="location-outline" size={13} color="#94A3B8" />
                    <Text style={styles.addressText} numberOfLines={1}>
                      {project.clientAddress}
                    </Text>
                  </View>

                  {/* Métricas */}
                  <View style={styles.metricsBox}>
                    <View style={styles.metricItem}>
                      <Ionicons name="cube-outline" size={15} color={Colors.primary} />
                      <Text style={styles.metricValue}>
                        {spacesCount} {spacesCount === 1 ? 'Espacio' : 'Espacios'}
                      </Text>
                    </View>
                    <View style={styles.metricSeparator} />
                    <View style={styles.metricItem}>
                      <Ionicons name="grid-outline" size={15} color="#047857" />
                      <Text style={styles.metricValue}>
                        {totalModules} {totalModules === 1 ? 'Módulo' : 'Módulos'}
                      </Text>
                    </View>
                    <View style={styles.metricSeparator} />
                    <View style={styles.metricItem}>
                      <Ionicons name="document-text-outline" size={15} color="#1D4ED8" />
                      <Text style={styles.metricValue}>
                        v{activeVer?.versionNumber.toFixed(1) || '1.0'}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>

                {/* Footer con Acciones (Operate Mode: botones táctiles >= 48dp) */}
                <View style={styles.cardFooter}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => router.push(`/designs/${project.id}` as any)}
                    style={styles.cardFooterLeft}
                    accessibilityRole="button"
                    accessibilityLabel="Toca para abrir diseño"
                  >
                    <Text style={styles.touchHint}>Toca para abrir diseño</Text>
                    <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
                  </TouchableOpacity>

                  <View style={styles.cardActionsRow}>
                    <TouchableOpacity
                      onPress={() => handleOpenEdit(project)}
                      style={styles.cardActionIconBtn}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel={`Editar proyecto ${project.projectName}`}
                    >
                      <Ionicons name="pencil-outline" size={16} color="#475569" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleOpenDelete(project)}
                      style={[styles.cardActionIconBtn, styles.cardActionDeleteBtn]}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel={`Eliminar proyecto ${project.projectName}`}
                    >
                      <Ionicons name="trash-outline" size={16} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* FAB: Botón Flotante para Crear Proyecto de Diseño (Operate Mode >= 48dp) */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setCreateModalVisible(true)}
        style={styles.fab}
        accessibilityRole="button"
        accessibilityLabel="Crear nuevo proyecto de diseño"
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Modal para Crear Proyecto de Diseño */}
      <CreateDesignProjectModal
        visible={createModalVisible}
        leads={leads}
        onClose={() => setCreateModalVisible(false)}
        onSave={handleCreateProject}
      />

      {/* Modal para Editar Proyecto de Diseño */}
      <EditDesignProjectModal
        visible={editModalVisible}
        project={editingProject}
        onClose={() => {
          setEditModalVisible(false);
          setEditingProject(null);
        }}
        onSave={handleSaveEdit}
      />

      {/* Modal de Confirmación para Eliminar Proyecto */}
      <DeleteDesignConfirmModal
        visible={deleteModalVisible}
        project={deletingProject}
        onClose={() => {
          setDeleteModalVisible(false);
          setDeletingProject(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </View>
  );
}

// ==================== SUBCOMPONENTE MODAL AISLADO ====================

interface CreateDesignProjectModalProps {
  visible: boolean;
  leads: { id: string; name: string; project_type: string; phone: string; address: string }[];
  onClose: () => void;
  onSave: (data: {
    leadId?: string;
    projectName: string;
    clientName: string;
    clientPhone: string;
    clientAddress: string;
  }) => void;
}

function CreateDesignProjectModal({ visible, leads, onClose, onSave }: CreateDesignProjectModalProps) {
  const [projectName, setProjectName] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState<string>('');

  const handleClose = () => {
    setProjectName('');
    setClientName('');
    setClientPhone('');
    setClientAddress('');
    setSelectedLeadId('');
    onClose();
  };

  const handleSelectLeadPreset = (leadId: string) => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) return;
    setSelectedLeadId(lead.id);
    setProjectName(`Diseño ${lead.project_type} - ${lead.name}`);
    setClientName(lead.name);
    setClientPhone(lead.phone);
    setClientAddress(lead.address);
  };

  const handleSave = () => {
    if (!projectName.trim() || !clientName.trim()) {
      Alert.alert('Datos requeridos', 'Por favor ingresa al menos el nombre del proyecto y del cliente.');
      return;
    }
    onSave({
      leadId: selectedLeadId || undefined,
      projectName: projectName.trim(),
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      clientAddress: clientAddress.trim(),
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
              <Text style={styles.modalTitle}>Nuevo Proyecto de Diseño</Text>
              <Text style={styles.modalSubtitle}>
                Inicia el levantamiento de medidas, planos y distribución modular.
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

          {/* Selector rápido desde Prospectos del CRM */}
          {leads.length > 0 && (
            <View style={styles.presetSection}>
              <Text style={styles.inputLabel}>O vincular a un Prospecto existente:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.leadsPresetScroll}>
                {leads.map((l) => (
                  <TouchableOpacity
                    key={l.id}
                    onPress={() => handleSelectLeadPreset(l.id)}
                    style={[
                      styles.leadPresetChip,
                      selectedLeadId === l.id && styles.leadPresetChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.leadPresetChipText,
                        selectedLeadId === l.id && styles.leadPresetChipTextActive,
                      ]}
                    >
                      {l.name} ({l.project_type})
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          <Text style={styles.inputLabel}>Nombre del Proyecto:</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="Ej: Remodelación Cocina y Baños Apto 502"
            placeholderTextColor="#94A3B8"
            value={projectName}
            onChangeText={setProjectName}
            autoFocus
          />

          <Text style={styles.inputLabel}>Nombre del Cliente:</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="Ej: Arq. Mariana Silva"
            placeholderTextColor="#94A3B8"
            value={clientName}
            onChangeText={setClientName}
          />

          <View style={styles.dimsRow}>
            <View style={styles.dimInputBox}>
              <Text style={styles.dimLabel}>Teléfono / WhatsApp</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="+57 310 000 0000"
                placeholderTextColor="#94A3B8"
                value={clientPhone}
                onChangeText={setClientPhone}
              />
            </View>
            <View style={styles.dimInputBox}>
              <Text style={styles.dimLabel}>Dirección de Obra</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Calle 127 # 15-40"
                placeholderTextColor="#94A3B8"
                value={clientAddress}
                onChangeText={setClientAddress}
              />
            </View>
          </View>

          <View style={styles.modalButtonsRow}>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.modalCancelBtn}
            >
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSave} style={styles.modalConfirmBtn}>
              <Text style={styles.modalConfirmText}>Crear Diseño</Text>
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
  toolsBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  catalogBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  catalogBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 8,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    height: '100%',
  },
  filtersScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  filterChipActive: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
  },
  filterChipTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  listScroll: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 90,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyIconBox: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    ...Platform.select({
      web: {
        boxShadow: '0 2px 8px -2px rgba(15, 23, 42, 0.05)',
      },
      default: {
        elevation: 2,
      },
    }),
  },
  cardClickableArea: {
    width: '100%',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  cardHeaderLeft: {
    flex: 1,
  },
  projectTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 3,
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  clientName: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  bulletSeparator: {
    fontSize: 12,
    color: '#94A3B8',
  },
  versionBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  versionBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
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
    color: '#047857',
  },
  statusDraft: {
    backgroundColor: '#FEF3C7',
  },
  statusDraftText: {
    color: '#B45309',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 10,
  },
  addressText: {
    fontSize: 11.5,
    color: '#64748B',
  },
  metricsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: 10,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricValue: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
  },
  metricSeparator: {
    width: 1,
    height: 12,
    backgroundColor: '#E2E8F0',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cardFooterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardActionIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardActionDeleteBtn: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FEE2E2',
  },
  touchHint: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
    zIndex: 999,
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
    marginBottom: 12,
  },
  presetSection: {
    marginBottom: 10,
  },
  leadsPresetScroll: {
    flexDirection: 'row',
    marginTop: 4,
    marginBottom: 6,
  },
  leadPresetChip: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    marginRight: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  leadPresetChipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  leadPresetChipText: {
    fontSize: 11,
    color: '#334155',
    fontWeight: '600',
  },
  leadPresetChipTextActive: {
    color: '#1D4ED8',
    fontWeight: '700',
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
    marginBottom: 10,
  },
  dimsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dimInputBox: {
    flex: 1,
  },
  dimLabel: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 2,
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
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  modalConfirmText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
