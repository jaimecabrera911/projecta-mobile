// src/app/(tabs)/costing.tsx
// Tab 3: Control Financiero de Obras (Job Costing) y Órdenes de Cambio.
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { formatMoney } from '@/lib/budget-math';
import { useBudgetStore } from '@/stores/budget-store';
import { useCostingStore } from '@/stores/costing-store';
import { useProjectStore } from '@/stores/project-store';
import { useRoleStore } from '@/stores/role-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function CostingScreen() {
  const router = useRouter();
  const {
    projects,
    activeProjectId,
    setActiveProjectId,
    fetchProjects,
    createProjectRemote,
    getActiveProject,
    isLoading: projectsLoading,
    error: projectsError,
  } = useProjectStore();
  const activeProject = getActiveProject();
  const {
    chapters,
    expenses,
    changeOrders,
    getProjectSummary,
    fetchProjectCosting,
    createChapterRemote,
    approveChangeOrderRemote,
    clearCosting,
    isLoading: costingLoading,
    error: costingError,
  } = useCostingStore();
  const { budgets, fetchBudgets } = useBudgetStore();
  const { roleConfig } = useRoleStore();

  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);
  const [projectSelectorVisible, setProjectSelectorVisible] = useState(false);
  const [createProjectVisible, setCreateProjectVisible] = useState(false);
  const [createChapterVisible, setCreateChapterVisible] = useState(false);

  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectAddress, setNewProjectAddress] = useState('');
  const [newProjectClient, setNewProjectClient] = useState('');
  const [newProjectBudgetId, setNewProjectBudgetId] = useState<string>('');
  const [newProjectInitialBudget, setNewProjectInitialBudget] = useState('');
  const [createProjectError, setCreateProjectError] = useState<string | null>(null);
  const [isSavingProject, setIsSavingProject] = useState(false);

  const [newChapterName, setNewChapterName] = useState('');
  const [newChapterBaseCost, setNewChapterBaseCost] = useState('');
  const [createChapterError, setCreateChapterError] = useState<string | null>(null);
  const [isSavingChapter, setIsSavingChapter] = useState(false);

  useEffect(() => {
    void fetchProjects();
    void fetchBudgets();
  }, [fetchProjects, fetchBudgets]);

  useEffect(() => {
    if (activeProjectId) {
      void fetchProjectCosting(activeProjectId);
    } else {
      clearCosting();
    }
  }, [activeProjectId, fetchProjectCosting, clearCosting]);

  const openCreateProjectModal = () => {
    setProjectSelectorVisible(false);
    setNewProjectName('');
    setNewProjectAddress('');
    setNewProjectClient('');
    setNewProjectBudgetId('');
    setNewProjectInitialBudget('');
    setCreateProjectError(null);
    setCreateProjectVisible(true);
  };

  const handleCreateProject = async () => {
    const trimmedName = newProjectName.trim();
    if (trimmedName.length < 2) {
      setCreateProjectError('Ingresa un nombre de obra válido (mínimo 2 caracteres).');
      return;
    }

    const parsedBudget = parseInt(newProjectInitialBudget.replace(/[^0-9]/g, ''), 10);
    setIsSavingProject(true);
    setCreateProjectError(null);
    try {
      await createProjectRemote({
        name: trimmedName,
        address: newProjectAddress.trim() || undefined,
        clientName: newProjectClient.trim() || undefined,
        budgetId: newProjectBudgetId || undefined,
        initialBudget: !newProjectBudgetId && parsedBudget > 0 ? parsedBudget : undefined,
      });
      setCreateProjectVisible(false);
    } catch (err) {
      setCreateProjectError(
        err instanceof Error ? err.message : 'No se pudo crear la obra en el servidor.'
      );
    } finally {
      setIsSavingProject(false);
    }
  };

  const handleCreateChapter = async () => {
    if (!activeProjectId) return;
    const trimmedName = newChapterName.trim();
    if (!trimmedName) {
      setCreateChapterError('Ingresa el nombre de la sección.');
      return;
    }
    const baseCost = parseInt(newChapterBaseCost.replace(/[^0-9]/g, ''), 10) || 0;
    setIsSavingChapter(true);
    setCreateChapterError(null);
    try {
      await createChapterRemote(activeProjectId, {
        name: trimmedName,
        baseCost,
      });
      setCreateChapterVisible(false);
      setNewChapterName('');
      setNewChapterBaseCost('');
    } catch (err) {
      setCreateChapterError(
        err instanceof Error ? err.message : 'No se pudo agregar la sección.'
      );
    } finally {
      setIsSavingChapter(false);
    }
  };

  const summary = getProjectSummary(activeProjectId);

  const getStatusColor = (status: 'normal' | 'warning' | 'danger') => {
    switch (status) {
      case 'danger':
        return Colors.danger;
      case 'warning':
        return Colors.warning;
      case 'normal':
      default:
        return Colors.success;
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Encabezado del Proyecto Activo con Selector y Creación */}
        <View style={styles.projectHeaderBanner}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setProjectSelectorVisible(true)}
            style={styles.projectSelectorBtn}
            testID="costing-project-selector-btn"
            accessibilityLabel="Seleccionar proyecto u obra"
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.projectBannerEyebrow}>OBRA ACTIVA</Text>
              <Text style={styles.projectBannerTitle} numberOfLines={1}>
                {activeProject ? activeProject.name : 'Sin obra seleccionada'}
              </Text>
              <Text style={styles.projectBannerAddress} numberOfLines={1}>
                {activeProject
                  ? `${activeProject.address}${activeProject.client_name ? ` · ${activeProject.client_name}` : ''}`
                  : 'Selecciona o crea una obra para iniciar el control de costos'}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={20} color={Colors.secondary} />
          </TouchableOpacity>

          {roleConfig.canEditBudgets && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={openCreateProjectModal}
              style={styles.addProjectBtn}
              testID="costing-add-project-btn"
              accessibilityLabel="Agregar nueva obra"
            >
              <Ionicons name="add" size={18} color={Colors.textInverse} />
              <Text style={styles.addProjectBtnText}>Obra</Text>
            </TouchableOpacity>
          )}
        </View>

        {(projectsLoading || costingLoading) && (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.loadingText}>Sincronizando costos con el servidor...</Text>
          </View>
        )}

        {(projectsError || costingError) && (
          <View style={styles.errorBanner} testID="costing-error-banner">
            <Ionicons name="alert-circle" size={16} color={Colors.danger} />
            <Text style={styles.errorBannerText}>{projectsError || costingError}</Text>
          </View>
        )}

        {/* ================= RESUMEN DE JOB COSTING ================= */}
        {roleConfig.canViewFinancialMargins ? (
          <Card style={styles.kpiContainer}>
            <View style={styles.kpiRow}>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>PRESUPUESTO META</Text>
                <Text style={styles.kpiValueSecondary}>
                  {formatMoney(summary.totalBudget)}
                </Text>
              </View>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>COSTO REAL EJECUTADO</Text>
                <Text style={styles.kpiValueSpent}>
                  {formatMoney(summary.totalSpent)}
                </Text>
              </View>
            </View>

            <View style={styles.kpiDivider} />

            <View style={styles.kpiRow}>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>SALDO DISPONIBLE</Text>
                <Text
                  style={[
                    styles.kpiValueRemaining,
                    summary.remaining < 0 && styles.kpiValueDanger,
                  ]}
                >
                  {formatMoney(summary.remaining)}
                </Text>
              </View>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>UTILIZACIÓN</Text>
                <Text
                  style={[
                    styles.kpiValuePercentage,
                    {
                      color:
                        summary.utilizationPct >= 100
                          ? Colors.danger
                          : summary.utilizationPct >= 85
                          ? Colors.warning
                          : Colors.success,
                    },
                  ]}
                >
                  {summary.utilizationPct}%
                </Text>
              </View>
            </View>

            {/* Barra de Progreso Presupuestal */}
            <View style={styles.progressBarTrack}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${Math.min(summary.utilizationPct, 100)}%`,
                    backgroundColor:
                      summary.utilizationPct >= 100
                        ? Colors.danger
                        : summary.utilizationPct >= 85
                        ? Colors.warning
                        : Colors.success,
                  },
                ]}
              />
            </View>
          </Card>
        ) : (
          <Card style={styles.kpiContainer}>
            <View style={styles.fieldRestrictedNotice}>
              <Ionicons name="shield-checkmark" size={24} color="#1D4ED8" />
              <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                <Text style={styles.fieldNoticeTitle}>Modo Operativo de Campo</Text>
                <Text style={styles.fieldNoticeDesc}>
                  Como residente o maestro, puedes registrar compras menores con foto de factura y reportar novedades de obra.
                </Text>
              </View>
            </View>
          </Card>
        )}

        {/* Botón Principal de Acción de Campo: Registrar Gasto con Cámara */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push('/expenses/new' as any)}
          style={styles.quickExpenseBtn}
        >
          <View style={styles.expenseBtnIconBox}>
            <Ionicons name="camera" size={20} color={Colors.textInverse} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.expenseBtnTitle}>Registrar Gasto de Obra</Text>
            <Text style={styles.expenseBtnSub}>Captura foto obligatoria del recibo o factura</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.textInverse} />
        </TouchableOpacity>

        {/* ================= CONTROL POR SECCIONES ================= */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderLeft}>
            <Text style={styles.sectionTitle}>Control por Secciones</Text>
            <Text style={styles.sectionCount}>{chapters.length} secciones</Text>
          </View>
          {roleConfig.canEditBudgets && Boolean(activeProjectId) && (
            <TouchableOpacity
              onPress={() => {
                setCreateChapterError(null);
                setCreateChapterVisible(true);
              }}
              style={styles.addCoBtn}
              testID="costing-add-chapter-btn"
              accessibilityLabel="Agregar sección de costos"
            >
              <Ionicons name="add" size={16} color={Colors.primary} />
              <Text style={styles.addCoText}>Sección</Text>
            </TouchableOpacity>
          )}
        </View>

        {chapters.map((ch) => (
          <Card key={ch.chapter_id} style={styles.chapterCard}>
            <View style={styles.chapterTop}>
              <Text style={styles.chapterName} numberOfLines={1}>
                {ch.name}
              </Text>
              <Badge
                label={
                  ch.status === 'danger'
                    ? 'Sobrecosto'
                    : ch.status === 'warning'
                    ? 'Alerta 85%'
                    : 'En Margen'
                }
                variant={ch.status === 'danger' ? 'danger' : ch.status === 'warning' ? 'warning' : 'success'}
              />
            </View>

            {roleConfig.canViewFinancialMargins ? (
              <View style={styles.chapterFinancials}>
                <View style={styles.chFinCol}>
                  <Text style={styles.chFinLabel}>PRESUPUESTO</Text>
                  <Text style={styles.chFinVal}>{formatMoney(ch.current_budget)}</Text>
                </View>
                <View style={styles.chFinCol}>
                  <Text style={styles.chFinLabel}>GASTADO</Text>
                  <Text style={[styles.chFinVal, { color: getStatusColor(ch.status) }]}>
                    {formatMoney(ch.actual_spent)}
                  </Text>
                </View>
                <View style={styles.chFinCol}>
                  <Text style={styles.chFinLabel}>SALDO</Text>
                  <Text style={styles.chFinVal}>{formatMoney(ch.variance)}</Text>
                </View>
              </View>
            ) : (
              <Text style={styles.chFieldOnlyText}>
                {expenses.filter((e) => e.chapter_id === ch.chapter_id).length} gastos imputados a esta sección
              </Text>
            )}

            {/* Barra de progreso por capítulo */}
            <View style={styles.chProgressBarTrack}>
              <View
                style={[
                  styles.chProgressBarFill,
                  {
                    width: `${Math.min(ch.utilization_pct, 100)}%`,
                    backgroundColor: getStatusColor(ch.status),
                  },
                ]}
              />
            </View>
          </Card>
        ))}

        {/* ================= ÓRDENES DE CAMBIO (ADICIONALES) ================= */}
        <View style={[styles.sectionHeader, { marginTop: Spacing.lg }]}>
          <Text style={styles.sectionTitle}>Órdenes de Cambio (Adicionales)</Text>
          <TouchableOpacity
            onPress={() => router.push('/change-orders/new' as any)}
            style={styles.addCoBtn}
          >
            <Ionicons name="add" size={16} color={Colors.primary} />
            <Text style={styles.addCoText}>Adicional</Text>
          </TouchableOpacity>
        </View>

        {changeOrders.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyCardText}>
              No hay órdenes de cambio registradas. Todo trabajo extra debe formalizarse para blindar su cobro.
            </Text>
          </Card>
        ) : (
          changeOrders.map((co) => (
            <Card key={co.id} style={styles.coCard}>
              <View style={styles.coHeader}>
                <Text style={styles.coTitle}>{co.title}</Text>
                <Badge
                  label={co.status === 'approved' ? 'Firmado' : 'Pendiente Firma'}
                  variant={co.status === 'approved' ? 'success' : 'warning'}
                />
              </View>
              <Text style={styles.coDesc}>{co.description}</Text>
              {roleConfig.canViewFinancialMargins && (
                <View style={styles.coPrices}>
                  <Text style={styles.coCost}>Costo: {formatMoney(co.cost_amount)}</Text>
                  <Text style={styles.coSale}>Precio Cliente: {formatMoney(co.sale_amount)}</Text>
                </View>
              )}
              {co.status === 'pending_signature' && roleConfig.canEditBudgets && activeProjectId && (
                <TouchableOpacity
                  onPress={() => void approveChangeOrderRemote(activeProjectId, co.id)}
                  style={styles.approveCoBtn}
                  testID={`costing-approve-co-${co.id}`}
                >
                  <Ionicons name="checkmark-circle-outline" size={16} color={Colors.successDark} />
                  <Text style={styles.approveCoText}>Aprobar / Marcar Firmado</Text>
                </TouchableOpacity>
              )}
            </Card>
          ))
        )}

        {/* ================= GASTOS RECIENTES CON FOTOS ================= */}
        <View style={[styles.sectionHeader, { marginTop: Spacing.lg }]}>
          <Text style={styles.sectionTitle}>Últimos Gastos con Factura</Text>
          <Text style={styles.sectionCount}>{expenses.length} recibos</Text>
        </View>

        {expenses.map((exp) => (
          <Card key={exp.id} style={styles.expenseCard}>
            <View style={styles.expenseRow}>
              {/* Foto de recibo / Factura */}
              <TouchableOpacity
                onPress={() => setSelectedReceipt(exp.receipt_url)}
                style={styles.receiptThumbBox}
              >
                <Image source={{ uri: exp.receipt_url }} style={styles.receiptThumb} />
                <View style={styles.zoomBadge}>
                  <Ionicons name="search" size={10} color={Colors.textInverse} />
                </View>
              </TouchableOpacity>

              <View style={styles.expenseInfo}>
                <Text style={styles.expenseConcept}>{exp.concept}</Text>
                <Text style={styles.expenseVendor}>{exp.vendor} · {exp.date}</Text>
                <Text style={styles.expenseAuthor}>Registrado por {exp.registered_by}</Text>
              </View>

              {roleConfig.canViewFinancialMargins && (
                <Text style={styles.expenseAmount}>{formatMoney(exp.amount)}</Text>
              )}
            </View>
          </Card>
        ))}
      </ScrollView>

      {/* Lightbox Modal de Recibo / Factura */}
      <Modal
        visible={Boolean(selectedReceipt)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedReceipt(null)}
      >
        <View style={styles.lightboxContainer}>
          <TouchableOpacity
            style={styles.lightboxCloseBtn}
            onPress={() => setSelectedReceipt(null)}
            testID="costing-lightbox-close-btn"
          >
            <Ionicons name="close" size={24} color={Colors.textInverse} />
          </TouchableOpacity>
          {selectedReceipt && (
            <Image
              source={{ uri: selectedReceipt }}
              style={styles.lightboxImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>

      {/* Modal Selector de Proyecto / Obra */}
      <Modal
        visible={projectSelectorVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setProjectSelectorVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard} testID="costing-project-selector-modal">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seleccionar Obra</Text>
              <TouchableOpacity
                onPress={() => setProjectSelectorVisible(false)}
                style={styles.modalCloseBtn}
                testID="costing-project-selector-close-btn"
              >
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.projectListScroll}>
              {projects.length === 0 ? (
                <Text style={styles.emptyModalText}>
                  No hay obras registradas aún. Crea una nueva obra para iniciar el control de costos.
                </Text>
              ) : (
                projects.map((p) => {
                  const isSelected = p.id === activeProjectId;
                  return (
                    <TouchableOpacity
                      key={p.id}
                      onPress={() => {
                        setActiveProjectId(p.id);
                        setProjectSelectorVisible(false);
                      }}
                      style={[styles.projectOption, isSelected && styles.projectOptionActive]}
                      testID={`costing-project-option-${p.id}`}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.projectOptionTitle, isSelected && styles.projectOptionTitleActive]}>
                          {p.name}
                        </Text>
                        <Text style={styles.projectOptionSub} numberOfLines={1}>
                          {p.address}
                          {p.client_name ? ` · ${p.client_name}` : ''}
                        </Text>
                      </View>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                      )}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>

            {roleConfig.canEditBudgets && (
              <Button
                label="Crear Nueva Obra"
                onPress={openCreateProjectModal}
                testID="costing-open-create-project-btn"
                style={{ marginTop: Spacing.sm }}
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Modal Crear Nueva Obra */}
      <Modal
        visible={createProjectVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateProjectVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard} testID="costing-create-project-modal">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nueva Obra</Text>
              <TouchableOpacity
                onPress={() => setCreateProjectVisible(false)}
                style={styles.modalCloseBtn}
                testID="create-project-close-btn"
              >
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {createProjectError && (
                <View style={styles.errorBanner} testID="create-project-error">
                  <Ionicons name="alert-circle" size={16} color={Colors.danger} />
                  <Text style={styles.errorBannerText}>{createProjectError}</Text>
                </View>
              )}

              <Input
                label="Nombre de la obra *"
                placeholder="Ej. Remodelación Apto 502 Chicó"
                value={newProjectName}
                onChangeText={setNewProjectName}
                testID="create-project-name-input"
              />
              <Input
                label="Dirección"
                placeholder="Ej. Calle 127 # 15-40"
                value={newProjectAddress}
                onChangeText={setNewProjectAddress}
                testID="create-project-address-input"
              />
              <Input
                label="Cliente"
                placeholder="Ej. Arq. Mariana Silva"
                value={newProjectClient}
                onChangeText={setNewProjectClient}
                testID="create-project-client-input"
              />

              {budgets.length > 0 && (
                <View style={styles.budgetPickerGroup}>
                  <Text style={styles.budgetPickerLabel}>Vincular presupuesto (opcional)</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <TouchableOpacity
                      onPress={() => setNewProjectBudgetId('')}
                      style={[
                        styles.budgetChip,
                        newProjectBudgetId === '' && styles.budgetChipActive,
                      ]}
                      testID="create-project-budget-none"
                    >
                      <Text
                        style={[
                          styles.budgetChipText,
                          newProjectBudgetId === '' && styles.budgetChipTextActive,
                        ]}
                      >
                        Sin presupuesto
                      </Text>
                    </TouchableOpacity>
                    {budgets.map((b) => {
                      const active = newProjectBudgetId === b.id;
                      return (
                        <TouchableOpacity
                          key={b.id}
                          onPress={() => {
                            setNewProjectBudgetId(b.id);
                            if (!newProjectClient.trim() && b.client_name) {
                              setNewProjectClient(b.client_name);
                            }
                          }}
                          style={[styles.budgetChip, active && styles.budgetChipActive]}
                          testID={`create-project-budget-${b.id}`}
                        >
                          <Text
                            style={[styles.budgetChipText, active && styles.budgetChipTextActive]}
                            numberOfLines={1}
                          >
                            {b.title}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {!newProjectBudgetId && (
                <Input
                  label="Presupuesto inicial ($)"
                  placeholder="Ej. 12000000"
                  keyboardType="numeric"
                  value={newProjectInitialBudget}
                  onChangeText={setNewProjectInitialBudget}
                  testID="create-project-initial-budget-input"
                />
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <Button
                label="Cancelar"
                variant="outline"
                onPress={() => setCreateProjectVisible(false)}
                testID="create-project-cancel-btn"
                style={{ flex: 1 }}
              />
              <Button
                label={isSavingProject ? 'Guardando...' : 'Crear Obra'}
                onPress={handleCreateProject}
                disabled={isSavingProject}
                testID="create-project-submit-btn"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Agregar Sección de Costos */}
      <Modal
        visible={createChapterVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateChapterVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard} testID="costing-create-chapter-modal">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nueva Sección de Costos</Text>
              <TouchableOpacity
                onPress={() => setCreateChapterVisible(false)}
                style={styles.modalCloseBtn}
                testID="create-chapter-close-btn"
              >
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {createChapterError && (
              <View style={styles.errorBanner} testID="create-chapter-error">
                <Ionicons name="alert-circle" size={16} color={Colors.danger} />
                <Text style={styles.errorBannerText}>{createChapterError}</Text>
              </View>
            )}

            <Input
              label="Nombre de la sección *"
              placeholder="Ej. 01. Demoliciones"
              value={newChapterName}
              onChangeText={setNewChapterName}
              testID="create-chapter-name-input"
            />
            <Input
              label="Presupuesto base ($)"
              placeholder="Ej. 1500000"
              keyboardType="numeric"
              value={newChapterBaseCost}
              onChangeText={setNewChapterBaseCost}
              testID="create-chapter-cost-input"
            />

            <View style={styles.modalFooter}>
              <Button
                label="Cancelar"
                variant="outline"
                onPress={() => setCreateChapterVisible(false)}
                testID="create-chapter-cancel-btn"
                style={{ flex: 1 }}
              />
              <Button
                label={isSavingChapter ? 'Guardando...' : 'Agregar'}
                onPress={handleCreateChapter}
                disabled={isSavingChapter}
                testID="create-chapter-submit-btn"
                style={{ flex: 1 }}
              />
            </View>
          </View>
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
  projectHeaderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  projectSelectorBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    minHeight: 56,
  },
  projectBannerEyebrow: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
    letterSpacing: 0.4,
  },
  projectBannerTitle: {
    ...Typography.headline,
    fontSize: 16,
    color: Colors.secondary,
  },
  projectBannerAddress: {
    ...Typography.body,
    color: Colors.textMuted,
    fontSize: 12,
  },
  addProjectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    minHeight: 56,
    minWidth: 84,
  },
  addProjectBtnText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.textInverse,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  loadingText: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  approveCoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.sm,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    minHeight: 40,
    borderRadius: Radii.sm,
    backgroundColor: Colors.successLight,
  },
  approveCoText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.successDark,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    maxHeight: '85%',
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    ...Shadows.modal,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  modalTitle: {
    ...Typography.headline,
    fontSize: 17,
    color: Colors.secondary,
  },
  modalCloseBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  projectListScroll: {
    maxHeight: 320,
  },
  emptyModalText: {
    ...Typography.body,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: Spacing.lg,
  },
  projectOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    minHeight: 56,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.xs,
  },
  projectOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceSubtle,
  },
  projectOptionTitle: {
    ...Typography.bodyBold,
    color: Colors.secondary,
  },
  projectOptionTitleActive: {
    color: Colors.primary,
  },
  projectOptionSub: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.dangerLight,
    padding: Spacing.sm,
    borderRadius: Radii.sm,
    marginBottom: Spacing.sm,
  },
  errorBannerText: {
    ...Typography.caption,
    color: Colors.danger,
    flex: 1,
  },
  budgetPickerGroup: {
    marginBottom: Spacing.md,
  },
  budgetPickerLabel: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  budgetChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    marginRight: Spacing.xs,
    maxWidth: 200,
  },
  budgetChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  budgetChipText: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.text,
  },
  budgetChipTextActive: {
    color: Colors.textInverse,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  kpiContainer: {
    marginVertical: Spacing.sm,
    backgroundColor: Colors.surface,
    padding: Spacing.md,
  },
  kpiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  kpiItem: {
    flex: 1,
  },
  kpiLabel: {
    ...Typography.caption,
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
    marginBottom: 2,
    letterSpacing: 0.3,
  },
  kpiValueSecondary: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  kpiValueSpent: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.primaryHover,
  },
  kpiValueRemaining: {
    ...Typography.headline,
    fontSize: 18,
    color: Colors.successDark,
  },
  kpiValueDanger: {
    color: Colors.danger,
  },
  kpiValuePercentage: {
    ...Typography.headline,
    fontSize: 18,
  },
  kpiDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.sm,
  },
  progressBarTrack: {
    height: 6,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    overflow: 'hidden',
    marginTop: Spacing.sm,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  fieldRestrictedNotice: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fieldNoticeTitle: {
    ...Typography.bodyBold,
    color: Colors.infoHover,
  },
  fieldNoticeDesc: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  quickExpenseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    marginVertical: Spacing.sm,
    ...Shadows.fab,
  },
  expenseBtnIconBox: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  expenseBtnTitle: {
    ...Typography.bodyBold,
    fontSize: 15,
    color: Colors.textInverse,
  },
  expenseBtnSub: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.primarySubtle,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  sectionTitle: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  sectionCount: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  addCoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: Colors.primaryLight,
  },
  addCoText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  chapterCard: {
    marginBottom: Spacing.sm,
  },
  chapterTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  chapterName: {
    ...Typography.bodyBold,
    color: Colors.text,
    flex: 1,
    marginRight: Spacing.sm,
  },
  chapterFinancials: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: Spacing.xs,
  },
  chFinCol: {
    flex: 1,
  },
  chFinLabel: {
    ...Typography.caption,
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  chFinVal: {
    ...Typography.body,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  chFieldOnlyText: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginVertical: 4,
  },
  chProgressBarTrack: {
    height: 4,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.full,
    overflow: 'hidden',
    marginTop: 4,
  },
  chProgressBarFill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  emptyCard: {
    padding: Spacing.md,
    alignItems: 'center',
  },
  emptyCardText: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  coCard: {
    marginBottom: Spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  coHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  coTitle: {
    ...Typography.bodyBold,
    color: Colors.text,
    flex: 1,
    marginRight: Spacing.sm,
  },
  coDesc: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  coPrices: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.xs,
  },
  coCost: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  coSale: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  expenseCard: {
    marginBottom: Spacing.sm,
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  receiptThumbBox: {
    position: 'relative',
    width: 48,
    height: 48,
    borderRadius: Radii.sm,
    overflow: 'hidden',
    marginRight: Spacing.sm,
  },
  receiptThumb: {
    width: '100%',
    height: '100%',
  },
  zoomBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: Radii.full,
    padding: 2,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseConcept: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  expenseVendor: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  expenseAuthor: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  expenseAmount: {
    ...Typography.bodyBold,
    color: Colors.secondary,
    marginLeft: Spacing.sm,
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
