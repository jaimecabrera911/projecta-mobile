// src/app/projects/[id].tsx
// Detalle del Proyecto: datos base, responsable, alcance, espacios iniciales, diseños vinculados y accesos a Costos/Cronograma.
import { PROJECT_STATUS } from '@/features/projects/lifecycle';
import { ProjectStatusCard } from '@/features/projects/components/ProjectStatusCard';
import { ProjectTeamCard } from '@/features/projects/components/ProjectTeamCard';
import { CloseoutCard } from '@/features/flow/CloseoutCard';
import { SharePortalButton } from '@/features/portal/components/SharePortalButton';
import { useAuthStore } from '@/stores/auth-store';
import React from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { CreateDesignProjectModal } from '@/features/designs/components/CreateDesignProjectModal';
import {
  DeleteProjectConfirmModal,
  EditProjectModal,
  useProjectDetail,
} from '@/features/projects';
import { formatMoney } from '@/lib/budget-math';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';


export default function ProjectDetailScreen() {
  const canViewMargins = useAuthStore((s) => s.hasPermission('budgets.margins.view'));
  const {
    router,
    project,
    linkedDesigns,
    assignees,
    assigneeName,
    canManageProjects,
    refreshing,
    loadData,
    createDesignVisible,
    setCreateDesignVisible,
    editVisible,
    setEditVisible,
    deleteVisible,
    setDeleteVisible,
    handleSaveEdit,
    handleConfirmDelete,
    handlePauseInstead,
    handleCreateDesign,
    handleOpenCosting,
    handleOpenSchedule,
  } = useProjectDetail();

  if (!project) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.pageHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            testID="project-detail-back-btn"
          >
            <Ionicons name="arrow-back" size={20} color={Colors.text} />
          </TouchableOpacity>
          <View style={styles.pageHeaderText}>
            <Text style={styles.pageTitle} numberOfLines={1}>Proyecto</Text>
          </View>
        </View>
        <View style={styles.notFoundBox}>
          <Ionicons name="folder-outline" size={40} color={Colors.textMuted} />
          <Text style={styles.notFoundTitle}>Proyecto no encontrado</Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => router.replace('/projects' as any)}
            testID="project-detail-back-list-btn"
          >
            <Text style={styles.primaryBtnText}>Volver a Proyectos</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const locationText = [project.address, project.city, project.department]
    .filter(Boolean)
    .join(', ');
  const endDateText = project.estimated_end_date
    ? project.estimated_end_date.split('T')[0]
    : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.pageHeader}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          testID="project-detail-back-btn"
        >
          <Ionicons name="arrow-back" size={20} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.pageHeaderText}>
          <Text style={styles.pageTitle} numberOfLines={1}>{project.name}</Text>
          <Text style={styles.pageSubtitle} numberOfLines={1}>
            {[project.code, project.client_name || 'Expediente de obra'].filter(Boolean).join(' · ')}
          </Text>
        </View>
        {canManageProjects && (
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerIconBtn}
              onPress={() => setEditVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Editar proyecto"
              testID="project-detail-edit-btn"
            >
              <Ionicons name="create-outline" size={20} color={Colors.text} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.headerIconBtn, styles.headerDeleteBtn]}
              onPress={() => setDeleteVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Eliminar proyecto"
              testID="project-detail-delete-btn"
            >
              <Ionicons name="trash-outline" size={20} color={Colors.danger} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadData(true)}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Resumen y estado */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.badgeGroup}>
              <Badge
                label={PROJECT_STATUS[project.status].label}
                variant={PROJECT_STATUS[project.status].variant}
                size="sm"
              />
              {project.has_contract === false && <Badge label="Sin contrato firmado" variant="warning" size="sm" />}
              {project.project_type ? (
                <Badge label={project.project_type} variant="primary" size="sm" />
              ) : null}
            </View>
            {canViewMargins && (
              <Text style={styles.budgetText}>
                {project.total_contract_value > 0
                  ? formatMoney(project.total_contract_value)
                  : 'Sin monto estimado'}
              </Text>
            )}
          </View>

          {canViewMargins && (
            <SharePortalButton
              target={{ projectId: project.id }}
              label="Compartir portal del cliente"
              testID="project-detail-share-portal-btn"
            />
          )}

          <View style={styles.infoList}>
            {project.client_id ? (
              <TouchableOpacity
                style={styles.infoRow}
                onPress={() => router.push(`/clients/${project.client_id}` as any)}
                accessibilityRole="button"
                accessibilityLabel={`Ver ficha del cliente ${project.client_name}`}
                testID="project-detail-client-link"
              >
                <Ionicons name="person-outline" size={16} color={Colors.primaryHover} />
                <Text style={[styles.infoText, styles.linkText]}>
                  {project.client_name || 'Ver cliente vinculado'}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={Colors.primaryHover} />
              </TouchableOpacity>
            ) : (
              <View style={styles.infoRow}>
                <Ionicons name="person-outline" size={16} color={Colors.textSecondary} />
                <Text style={styles.infoText}>{project.client_name || 'Cliente por confirmar'}</Text>
              </View>
            )}
            {project.client_phone ? (
              <View style={styles.infoRow}>
                <Ionicons name="call-outline" size={16} color={Colors.textSecondary} />
                <Text style={styles.infoText}>{project.client_phone}</Text>
              </View>
            ) : null}
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={16} color={Colors.textSecondary} />
              <Text style={styles.infoText}>{locationText || 'Ubicación por confirmar'}</Text>
            </View>
            {assigneeName ? (
              <View style={styles.infoRow}>
                <Ionicons name="briefcase-outline" size={16} color={Colors.textSecondary} />
                <Text style={styles.infoText}>Responsable: {assigneeName}</Text>
              </View>
            ) : null}
            {endDateText ? (
              <View style={styles.infoRow}>
                <Ionicons name="calendar-outline" size={16} color={Colors.textSecondary} />
                <Text style={styles.infoText}>Fecha estimada: {endDateText}</Text>
              </View>
            ) : null}
          </View>

          {project.notes ? (
            <View style={styles.notesBox}>
              <Text style={styles.notesLabel}>Alcance / notas</Text>
              <Text style={styles.notesText}>{project.notes}</Text>
            </View>
          ) : null}

          {project.initial_spaces && project.initial_spaces.length > 0 ? (
            <View style={styles.spacesWrap}>
              {project.initial_spaces.map((spaceName) => (
                <View key={spaceName} style={styles.spacePill}>
                  <Text style={styles.spacePillText}>{spaceName}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {/* Accesos rápidos a módulos operativos */}
        <View style={styles.quickActionsRow}>
          <TouchableOpacity
            style={styles.quickActionBtn}
            onPress={handleOpenSchedule}
            testID="project-detail-schedule-btn"
          >
            <Ionicons name="calendar-outline" size={20} color={Colors.infoHover} />
            <Text style={styles.quickActionText}>Cronograma</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickActionBtn}
            onPress={handleOpenCosting}
            testID="project-detail-costing-btn"
          >
            <Ionicons name="business-outline" size={20} color={Colors.successDark} />
            <Text style={styles.quickActionText}>Costos</Text>
          </TouchableOpacity>
        </View>

        <ProjectTeamCard projectId={project.id} projectName={project.name} />

        <ProjectStatusCard projectId={project.id} status={project.status} />

        {['active', 'review', 'completed', 'liquidated'].includes(project.status) && <CloseoutCard projectId={project.id} projectName={project.name} status={project.status} />}

        {/* Diseños vinculados */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Diseños vinculados ({linkedDesigns.length})
          </Text>
          <TouchableOpacity
            style={styles.addDesignBtn}
            onPress={() => setCreateDesignVisible(true)}
            testID="project-detail-new-design-btn"
          >
            <Ionicons name="add" size={18} color={Colors.textInverse} />
            <Text style={styles.addDesignBtnText}>Nuevo Diseño</Text>
          </TouchableOpacity>
        </View>

        {linkedDesigns.length === 0 ? (
          <View style={styles.emptyDesignsCard} testID="project-detail-empty-designs">
            <Ionicons name="shapes-outline" size={32} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>Sin diseños todavía</Text>
            <Text style={styles.emptySubtitle}>
              Crea el primer diseño vinculado a este proyecto para cargar medidas, espacios, planos y listas de corte.
            </Text>
          </View>
        ) : (
          <View style={styles.designsStack}>
            {linkedDesigns.map((design) => {
              const activeVer =
                design.versions.find((v) => v.id === design.activeVersionId) ||
                design.versions[0];
              const spacesCount = activeVer?.spaces?.length ?? 0;
              return (
                <TouchableOpacity
                  key={design.id}
                  style={styles.designCard}
                  onPress={() => router.push(`/designs/${design.id}` as any)}
                  testID={`project-design-card-${design.id}`}
                >
                  <View style={styles.designIconBox}>
                    <Ionicons name="shapes-outline" size={20} color={Colors.primaryHover} />
                  </View>
                  <View style={styles.designInfo}>
                    <Text style={styles.designTitle} numberOfLines={1}>
                      {design.projectName}
                    </Text>
                    <Text style={styles.designMeta}>
                      v{activeVer?.versionNumber ?? 1} · {spacesCount}{' '}
                      {spacesCount === 1 ? 'espacio' : 'espacios'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      <CreateDesignProjectModal
        visible={createDesignVisible}
        leads={[]}
        initialLead={{
          id: project.lead_id || '',
          name: project.client_name,
          project_type: (project.project_type || 'Otro') as any,
          phone: project.client_phone || '',
          address: project.address || '',
        }}
        initialSpaces={project.initial_spaces || []}
        onClose={() => setCreateDesignVisible(false)}
        onSave={handleCreateDesign}
      />

      <EditProjectModal
        visible={editVisible}
        project={project}
        assignees={assignees}
        onClose={() => setEditVisible(false)}
        onSave={handleSaveEdit}
      />

      <DeleteProjectConfirmModal
        visible={deleteVisible}
        project={project}
        onClose={() => setDeleteVisible(false)}
        onConfirmDelete={handleConfirmDelete}
        onPauseInstead={handlePauseInstead}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  backBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageHeaderText: {
    flex: 1,
  },
  pageTitle: {
    ...Typography.headline,
    color: Colors.text,
  },
  pageSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  headerIconBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerDeleteBtn: {
    backgroundColor: Colors.dangerLight,
    borderColor: '#FECACA',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.md,
    ...Shadows.card,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  badgeGroup: {
    flexDirection: 'row',
    gap: Spacing.xs,
    flexWrap: 'wrap',
  },
  budgetText: {
    ...Typography.title,
    color: Colors.text,
  },
  infoList: {
    gap: Spacing.xs,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  infoText: {
    ...Typography.body,
    color: Colors.text,
    flex: 1,
  },
  linkText: {
    color: Colors.primaryHover,
    fontWeight: '600',
  },
  notesBox: {
    backgroundColor: Colors.background,
    borderRadius: Radii.md,
    padding: Spacing.sm,
    gap: 4,
  },
  notesLabel: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  notesText: {
    ...Typography.body,
    color: Colors.text,
  },
  spacesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  spacePill: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primarySubtle,
  },
  spacePillText: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.primaryHover,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  quickActionBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    ...Shadows.card,
  },
  quickActionText: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.text,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.title,
    color: Colors.text,
  },
  addDesignBtn: {
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addDesignBtnText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  designsStack: {
    gap: Spacing.sm,
  },
  designCard: {
    minHeight: 64,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    ...Shadows.card,
  },
  designIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  designInfo: {
    flex: 1,
    gap: 2,
  },
  designTitle: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.text,
  },
  designMeta: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  emptyDesignsCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  emptyTitle: {
    ...Typography.title,
    color: Colors.text,
  },
  emptySubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  notFoundBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  notFoundTitle: {
    ...Typography.title,
    color: Colors.text,
  },
  primaryBtn: {
    minHeight: 48,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryBtnText: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.textInverse,
  },
});
