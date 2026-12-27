// src/app/budgets/[id].tsx
// Editor de Presupuestos de ObraFlow: Capítulos, Partidas del Catálogo y Motor IVA / AIU.
// Layout responsive: en pantallas anchas (tablet / web) se divide en dos columnas
// (esquema fiscal + capítulos a la izquierda, resumen financiero a la derecha).
import { AddPartidaModal, type AddPartidaInput } from '@/features/budgets/components/AddPartidaModal';
import { BudgetChaptersAccordion } from '@/features/budgets/components/BudgetChaptersAccordion';
import { BudgetCostDistribution } from '@/features/budgets/components/BudgetCostDistribution';
import { BudgetFinancialSummary } from '@/features/budgets/components/BudgetFinancialSummary';
import { BudgetFiscalSchemeCard } from '@/features/budgets/components/BudgetFiscalSchemeCard';
import { EditPartidaModal } from '@/features/budgets/components/EditPartidaModal';
import { GlobalMarginModal } from '@/features/budgets/components/GlobalMarginModal';
import { PaymentAgreementsCard } from '@/features/budgets/components/PaymentAgreementsCard';
import { PaymentAgreementsModal } from '@/features/budgets/components/PaymentAgreementsModal';
import { resolvePaymentAgreements, getAgreementBaseDate } from '@/lib/payment-agreements';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Toast } from '@/components/ui/Toast';
import {
  calcBudgetSummary,
  pricingConfigFromBudget,
  type TaxScheme,
} from '@/lib/budget-math';
import { downloadProposalPdf } from '@/features/documents/api';
import { usePdfDownload } from '@/features/documents/use-pdf-download';
import { safeBack } from '@/lib/navigation';
import { isBudgetLocked, useBudgetStore, type BudgetItem } from '@/stores/budget-store';
import { useCatalogStore } from '@/stores/catalog-store';
import { useAuthStore } from '@/stores/auth-store';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

const WIDE_BREAKPOINT = 900;

export default function BudgetEditorScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    budgets,
    templates,
    fetchBudgets,
    updateBudget,
    addItemToChapter,
    removeItem,
    addChapterToBudget,
    renameChapter,
    moveChapter,
    removeChapterFromBudget,
    moveItem,
    createTemplateFromBudget,
    updateItem,
    setGlobalMargin,
  } = useBudgetStore();
  const fetchCatalog = useCatalogStore((s) => s.fetchCatalog);
  const catalogItems = useCatalogStore((s) => s.items);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canViewQuotes = hasPermission('budgets.view');
  const canManageBudgets = hasPermission('budgets.manage');
  const canViewMargins = hasPermission('budgets.margins.view');
  const activeTenantName = useAuthStore((s) => s.activeTenant?.name);

  const budgetItem = budgets.find((b) => b.id === id);
  const templateItem = templates.find((t) => t.id === id);
  const isTemplate = Boolean(templateItem && !budgetItem);
  // RN-004: aprobado y firmado = solo lectura (cambios por orden de cambio).
  const isLocked = isBudgetLocked(budgetItem);
  const canEditContent = canManageBudgets && !isLocked;

  useFocusEffect(
    useCallback(() => {
      if (canViewQuotes) {
        if (!budgetItem && !templateItem) {
          void fetchBudgets();
        }
        void fetchCatalog();
      }
    }, [budgetItem, templateItem, canViewQuotes, fetchBudgets, fetchCatalog])
  );

  const budget = useMemo(() => {
    if (budgetItem) return budgetItem;
    if (!templateItem) return undefined;
    return {
      id: templateItem.id,
      lead_id: undefined,
      client_name: `Plantilla Base (${templateItem.project_type})`,
      title: templateItem.name,
      version: 1,
      status: 'draft' as const,
      tax_scheme: templateItem.tax_scheme,
      admin_percentage: templateItem.admin_percentage,
      contingency_percentage: templateItem.contingency_percentage,
      utility_percentage: templateItem.utility_percentage,
      vat_percentage: templateItem.vat_percentage,
      seller_commission_percentage: templateItem.seller_commission_percentage,
      chapters: templateItem.chapters,
      created_at: templateItem.created_at,
    };
  }, [budgetItem, templateItem]);

  const paymentAgreements = useMemo(
    () => resolvePaymentAgreements(budgetItem?.payment_agreements),
    [budgetItem?.payment_agreements]
  );

  const agreementBaseDate = useMemo(
    () => getAgreementBaseDate(budgetItem?.signature?.signed_at),
    [budgetItem?.signature?.signed_at]
  );

  const isBudgetSigned = Boolean(budgetItem?.signature);

  // Estados de Partidas
  const [modalAddItemVisible, setModalAddItemVisible] = useState(false);
  const [targetChapterId, setTargetChapterId] = useState(budget?.chapters[0]?.id || 'ch_01');

  // Modal para crear / renombrar sección
  const [modalAddChapterVisible, setModalAddChapterVisible] = useState(false);
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [newChapterName, setNewChapterName] = useState('');
  const [newChapterError, setNewChapterError] = useState('');

  // Modal para configuración de porcentajes tributarios (HU-07)
  const [modalTaxSettingsVisible, setModalTaxSettingsVisible] = useState(false);
  const [inputAdminPct, setInputAdminPct] = useState('10');
  const [inputContingencyPct, setInputContingencyPct] = useState('5');
  const [inputUtilityPct, setInputUtilityPct] = useState('5');
  const [inputVatPct, setInputVatPct] = useState('19');

  // Estados para Margen Global y Edición de Partida
  const [globalMarginModalVisible, setGlobalMarginModalVisible] = useState(false);
  const [paymentAgreementsModalVisible, setPaymentAgreementsModalVisible] = useState(false);
  const [editingItemData, setEditingItemData] = useState<{
    item: BudgetItem;
    chapterId: string;
    chapterName: string;
  } | null>(null);

  // Capítulos desplegados (acordeón). `null` = todavía sin interacción, en cuyo caso
  // se muestra desplegada la primera sección una vez que el presupuesto carga.
  const [expandedChapterIds, setExpandedChapterIds] = useState<string[] | null>(null);

  const pdf = usePdfDownload();

  // Toast feedback
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'info' | 'warning' | 'danger'>('success');

  const showToast = (message: string, type: 'success' | 'info' | 'warning' | 'danger' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setToastVisible(true);
  };

  const handleApplyGlobalMargin = (newMargin: number) => {
    if (!budget) return;
    setGlobalMargin(budget.id, newMargin);
    setGlobalMarginModalVisible(false);
    showToast(`Margen del ${newMargin}% aplicado a todos los ítems`, 'success');
  };

  const handleSaveEditedPartida = (updates: Partial<BudgetItem>) => {
    if (!budget || !editingItemData) return;
    updateItem(budget.id, editingItemData.chapterId, editingItemData.item.id, updates);
    setEditingItemData(null);
    showToast('Ítem actualizado correctamente', 'success');
  };

  const allItems = useMemo(
    () => (budget ? budget.chapters.flatMap((c) => c.items) : []),
    [budget]
  );
  const pricingConfig = useMemo(
    () =>
      budget
        ? pricingConfigFromBudget(budget)
        : {
            taxScheme: 'aiu' as TaxScheme,
            adminPercentage: 0,
            contingencyPercentage: 0,
            utilityPercentage: 0,
            vatPercentage: 0,
            commissionPercentage: 0,
          },
    [budget]
  );
  const { lineTotals, taxTotals: taxCalculations } = useMemo(
    () => calcBudgetSummary(allItems, pricingConfig),
    [allItems, pricingConfig]
  );

  const toggleChapter = (chapterId: string) => {
    setExpandedChapterIds((prev) => {
      const current = prev ?? (budget?.chapters[0] ? [budget.chapters[0].id] : []);
      return current.includes(chapterId)
        ? current.filter((c) => c !== chapterId)
        : [...current, chapterId];
    });
  };

  if (!budget) {
    return (
      <View style={styles.notFoundContainer}>
        <Text style={styles.notFoundText}>Presupuesto o Plantilla no encontrado</Text>
        <Button label="Volver" variant="outline" onPress={() => safeBack('/(tabs)/budgets')} />
      </View>
    );
  }

  const targetChapter = budget.chapters.find((c) => c.id === targetChapterId);

  const handleAddPartida = (partidaData: AddPartidaInput) => {
    addItemToChapter(budget.id, targetChapterId, partidaData);
    setModalAddItemVisible(false);
    showToast(`Ítem "${partidaData.description}" agregado`, 'success');
  };

  const handleDuplicateItem = (item: BudgetItem, chapterId: string) => {
    addItemToChapter(budget.id, chapterId, {
      ...(item.code ? { code: item.code } : {}),
      ...(item.catalog_item_id ? { catalog_item_id: item.catalog_item_id } : {}),
      description: item.description,
      unit: item.unit,
      quantity: item.quantity,
      unit_cost_internal: item.unit_cost_internal,
      margin_percentage: item.margin_percentage,
      category: item.category,
      ...(item.kind ? { kind: item.kind } : {}),
      ...(item.suppliers?.length ? { suppliers: item.suppliers } : {}),
    });
    showToast(`Ítem "${item.description}" duplicado`, 'success');
  };

  const handleSaveChapterModal = () => {
    const clean = newChapterName.trim();
    if (!clean) {
      setNewChapterError('Ingresa el nombre de la sección');
      return;
    }
    if (editingChapterId) {
      renameChapter(budget.id, editingChapterId, clean);
      showToast(`Sección renombrada a "${clean}"`, 'success');
    } else {
      addChapterToBudget(budget.id, clean);
      showToast(`Sección "${clean}" agregada`, 'success');
    }
    setModalAddChapterVisible(false);
    setEditingChapterId(null);
    setNewChapterName('');
    setNewChapterError('');
  };

  const handleRemoveChapter = (chapterId: string, chapterName: string) => {
    removeChapterFromBudget(budget.id, chapterId);
    setExpandedChapterIds((prev) =>
      (prev ?? []).filter((c) => c !== chapterId)
    );
    showToast(`Sección "${chapterName}" eliminada`, 'info');
  };

  const handleSaveAsTemplate = () => {
    if (budgetItem) {
      const tpl = createTemplateFromBudget(budgetItem.id, `Plantilla ${budgetItem.title}`);
      showToast(`Presupuesto guardado como plantilla "${tpl.name}"`, 'success');
    }
  };

  const handleToggleTaxes = () => {
    if (budget.tax_scheme === 'exempt') {
      updateBudget(budget.id, { tax_scheme: 'aiu' });
      showToast('Impuestos activados (Esquema AIU)', 'info');
    } else {
      updateBudget(budget.id, { tax_scheme: 'exempt' });
      showToast('Impuestos desactivados (0% IVA / Exento)', 'warning');
    }
  };

  const handleOpenTaxSettings = () => {
    setInputAdminPct(String(budget.admin_percentage));
    setInputContingencyPct(String(budget.contingency_percentage));
    setInputUtilityPct(String(budget.utility_percentage));
    setInputVatPct(String(budget.vat_percentage));
    setModalTaxSettingsVisible(true);
  };

  const handleSaveTaxSettings = () => {
    const admin = parseFloat(inputAdminPct) || 0;
    const contingency = parseFloat(inputContingencyPct) || 0;
    const utility = parseFloat(inputUtilityPct) || 0;
    const vat = parseFloat(inputVatPct) || 0;

    updateBudget(budget.id, {
      admin_percentage: admin,
      contingency_percentage: contingency,
      utility_percentage: utility,
      vat_percentage: vat,
    });

    setModalTaxSettingsVisible(false);
    showToast('Parámetros tributarios actualizados', 'success');
  };

  const openRenameChapterModal = (chapterId: string) => {
    const chapter = budget.chapters.find((c) => c.id === chapterId);
    setEditingChapterId(chapterId);
    setNewChapterName(chapter?.name ?? '');
    setNewChapterError('');
    setModalAddChapterVisible(true);
  };

  const openAddChapterModal = () => {
    setEditingChapterId(null);
    setNewChapterName('');
    setNewChapterError('');
    setModalAddChapterVisible(true);
  };

  const openAddItemModal = (chapterId: string) => {
    setTargetChapterId(chapterId);
    setModalAddItemVisible(true);
  };

  const schemeLabel =
    budget.tax_scheme === 'aiu'
      ? 'Esquema AIU'
      : budget.tax_scheme === 'iva'
        ? 'Régimen IVA'
        : 'Exento';

  const fiscalSchemeCard = canViewMargins && (
    <BudgetFiscalSchemeCard
      budget={budget}
      taxCalculations={taxCalculations}
      canEdit={canEditContent}
      isWide={isWide}
      onSelectScheme={(scheme: TaxScheme) => {
        updateBudget(budget.id, { tax_scheme: scheme });
        if (scheme === 'aiu') setGlobalMarginModalVisible(false);
      }}
      onToggleTaxes={handleToggleTaxes}
      onOpenTaxSettings={handleOpenTaxSettings}
    />
  );

  const chaptersSection = (
    <View style={styles.chaptersBlock}>
      <View style={styles.chaptersHeaderRow}>
        <View style={styles.chaptersHeaderTitles}>
          <Text style={styles.chaptersSectionTitle}>Capítulos y partidas</Text>
          <Text style={styles.chaptersSectionSubtitle}>
            {budget.chapters.length} secciones · {allItems.length} ítems
            {isLocked ? ' · Aprobado y firmado: solo lectura' : ''}
          </Text>
        </View>
        <View style={styles.chaptersHeaderActions}>
          {canViewMargins && canEditContent && budget.tax_scheme !== 'aiu' && (
            <TouchableOpacity
              onPress={() => setGlobalMarginModalVisible(true)}
              style={styles.globalMarginHeaderBtn}
              testID="btn-global-margin"
              accessibilityLabel="Fijar margen de utilidad global a todos los ítems"
            >
              <Ionicons name="trending-up" size={14} color={Colors.primary} />
              <Text style={styles.globalMarginHeaderText}>Margen global</Text>
            </TouchableOpacity>
          )}

          {canEditContent && (
            <TouchableOpacity
              onPress={openAddChapterModal}
              style={styles.addChapterHeaderBtn}
              testID="budget-add-chapter-btn"
              accessibilityLabel="Agregar sección"
            >
              <Ionicons name="folder-open-outline" size={15} color={Colors.primary} />
              <Text style={styles.addChapterHeaderText}>Sección</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <BudgetChaptersAccordion
        budget={budget}
        expandedChapterIds={expandedChapterIds ?? (budget.chapters[0] ? [budget.chapters[0].id] : [])}
        canEdit={canEditContent}
        canViewFinancials={canViewMargins}
        pricing={pricingConfig}
        catalogItems={catalogItems}
        onToggleChapter={toggleChapter}
        onRenameChapter={openRenameChapterModal}
        onAddItem={openAddItemModal}
        onDeleteChapter={handleRemoveChapter}
        onMoveChapter={(chapterId, direction) => moveChapter(budget.id, chapterId, direction)}
        onEditItem={(item, chapterId, chapterName) =>
          setEditingItemData({ item, chapterId, chapterName })
        }
        onDuplicateItem={handleDuplicateItem}
        onDeleteItem={(chapterId, itemId) => removeItem(budget.id, chapterId, itemId)}
        onMoveItem={(chapterId, itemId, direction) =>
          moveItem(budget.id, chapterId, itemId, direction)
        }
      />
    </View>
  );

  const leftColumn = (
    <View style={styles.columnLeft}>
      {fiscalSchemeCard}
      {chaptersSection}
    </View>
  );

  const rightColumn = (
    <View style={[styles.columnRight, !isWide && styles.columnRightNarrow]}>
      <BudgetFinancialSummary
        taxCalculations={taxCalculations}
        taxScheme={budget.tax_scheme}
        vatPercentage={budget.vat_percentage}
        itemCount={allItems.length}
        chapterCount={budget.chapters.length}
        canViewFinancials={canViewMargins}
      />

      {!isTemplate && canViewMargins && (
        <View style={{ marginBottom: Spacing.md }}>
          <PaymentAgreementsCard
            agreements={paymentAgreements}
            grandTotal={taxCalculations.grandTotal}
            baseDate={agreementBaseDate}
            canEdit={canEditContent}
            onEdit={() => setPaymentAgreementsModalVisible(true)}
          />
        </View>
      )}

      {!isTemplate && budgetItem && (
        <TouchableOpacity
          onPress={() => pdf.run(() => downloadProposalPdf(budgetItem.id, budgetItem.title))}
          disabled={pdf.busy}
          style={styles.exportPdfBtn}
          testID="budget-export-pdf-btn"
          accessibilityLabel="Exportar presupuesto en PDF"
        >
          <Ionicons name="download-outline" size={16} color={Colors.textInverse} />
          <Text style={styles.exportPdfText}>{pdf.busy ? 'Generando PDF...' : 'Exportar PDF'}</Text>
        </TouchableOpacity>
      )}

      <BudgetCostDistribution
        chapters={budget.chapters}
        totalDirectCost={lineTotals.directCost}
        canViewFinancials={canViewMargins}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Cabecera */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => safeBack('/(tabs)/budgets')}
          style={styles.backBtn}
          testID="budget-back-btn"
          accessibilityLabel="Volver a presupuestos"
        >
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>

        <View style={styles.headerTextWrap}>
          <View style={styles.headerTitleRow}>
            {isTemplate && <Badge label="Plantilla Maestra" variant="primary" size="sm" />}
            <Text style={styles.headerTitle} numberOfLines={1}>
              {budget.title}
            </Text>
          </View>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {isTemplate
              ? `Plantilla Base · ${templateItem?.project_type}`
              : [budget.code, budget.proposal_code, budget.client_name, `v${budget.version}.0`]
                  .filter(Boolean)
                  .join(' · ')}
          </Text>
        </View>

        <View style={styles.headerBadges}>
          <Badge label={schemeLabel} variant="secondary" size="sm" />
          {canManageBudgets && !isTemplate && (
            <TouchableOpacity
              onPress={handleSaveAsTemplate}
              style={styles.saveTemplateHeaderBtn}
              testID="budget-save-template-header-btn"
              accessibilityLabel="Guardar como plantilla"
            >
              <Ionicons name="copy-outline" size={15} color={Colors.secondary} />
              {isWide && <Text style={styles.saveTemplateHeaderBtnText}>Plantilla</Text>}
            </TouchableOpacity>
          )}
        </View>

        {!isTemplate ? (
          <TouchableOpacity
            onPress={() => router.push(`/proposals/${budget.id}` as any)}
            style={styles.proposalHeaderBtn}
            testID="budget-proposal-header-btn"
            accessibilityLabel="Ver propuesta comercial"
          >
            <Ionicons name="document-text" size={16} color={Colors.primary} />
            {isWide && <Text style={styles.proposalHeaderBtnText}>Propuesta</Text>}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={() => safeBack('/(tabs)/budgets')}
            style={styles.proposalHeaderBtn}
            testID="template-done-header-btn"
          >
            <Ionicons name="checkmark-done" size={16} color={Colors.primary} />
            {isWide && <Text style={styles.proposalHeaderBtnText}>Guardar</Text>}
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        testID="budget-editor-scroll"
      >
        {isWide ? (
          <View style={styles.layoutWide}>
            {leftColumn}
            {rightColumn}
          </View>
        ) : (
          <View style={styles.layoutNarrow}>
            {fiscalSchemeCard}
            {rightColumn}
            {chaptersSection}
          </View>
        )}
      </ScrollView>

      {/* Modal Crear / Renombrar Sección */}
      <Modal
        visible={modalAddChapterVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setModalAddChapterVisible(false);
          setEditingChapterId(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.chapterModalCard} testID="add-chapter-modal">
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Ionicons name="folder-open" size={20} color={Colors.primary} />
                <Text style={styles.modalTitle}>
                  {editingChapterId ? 'Editar Nombre de Sección' : 'Nueva Sección de Obra'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setModalAddChapterVisible(false);
                  setEditingChapterId(null);
                }}
                testID="close-add-chapter-btn"
              >
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <Input
              label="Nombre de la Sección"
              value={newChapterName}
              onChangeText={(text) => {
                setNewChapterName(text);
                if (newChapterError) setNewChapterError('');
              }}
              placeholder="Ej: 04. Mampostería y Muros o Acabados"
              error={newChapterError}
              autoFocus
            />

            <View style={styles.modalActionsRow}>
              <Button
                label="Cancelar"
                variant="outline"
                size="md"
                onPress={() => {
                  setModalAddChapterVisible(false);
                  setEditingChapterId(null);
                }}
                style={{ flex: 1 }}
              />
              <Button
                label={editingChapterId ? 'Guardar Nombre' : 'Crear Sección'}
                variant="primary"
                size="md"
                onPress={handleSaveChapterModal}
                style={{ flex: 1.5 }}
                testID="confirm-add-chapter-btn"
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Avanzado para Agregar Ítems (Catálogo o Personalizado) */}
      <AddPartidaModal
        visible={modalAddItemVisible}
        chapterName={targetChapter?.name || 'Sección'}
        pricing={pricingConfig}
        onClose={() => setModalAddItemVisible(false)}
        onAddPartida={handleAddPartida}
        testID="add-partida-modal"
      />

      {/* Modal para Fijar Margen Global de Utilidad a Todos los Ítems */}
      <GlobalMarginModal
        visible={globalMarginModalVisible}
        chapters={budget.chapters}
        pricing={pricingConfig}
        onClose={() => setGlobalMarginModalVisible(false)}
        onApplyMargin={handleApplyGlobalMargin}
        testID="budget-global-margin-modal"
      />

      {/* Modal para Editar Acuerdos de Pago del Presupuesto */}
      {!isTemplate && (
        <PaymentAgreementsModal
          visible={paymentAgreementsModalVisible}
          agreements={paymentAgreements}
          grandTotal={taxCalculations.grandTotal}
          baseDate={agreementBaseDate}
          isSigned={isBudgetSigned}
          onClose={() => setPaymentAgreementsModalVisible(false)}
          onSave={(agreements) => {
            updateBudget(budget.id, { payment_agreements: agreements });
            setPaymentAgreementsModalVisible(false);
            showToast('Acuerdos de pago actualizados', 'success');
          }}
          testID="budget-payment-agreements-modal"
        />
      )}

      {/* Modal para Editar Ítem Específico y su Margen de Utilidad */}
      <EditPartidaModal
        visible={Boolean(editingItemData)}
        item={editingItemData?.item || null}
        chapterName={editingItemData?.chapterName || 'Sección'}
        pricing={pricingConfig}
        onClose={() => setEditingItemData(null)}
        onSave={handleSaveEditedPartida}
        canEditCost={canViewMargins}
        testID="budget-edit-partida-modal"
      />

      {/* Modal para Configurar Porcentajes Tributarios (HU-07) */}
      <Modal
        visible={modalTaxSettingsVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalTaxSettingsVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.chapterModalCard} testID="tax-settings-modal">
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Ionicons name="calculator" size={20} color={Colors.primary} />
                <Text style={styles.modalTitle}>
                  {budget.tax_scheme === 'aiu'
                    ? 'Parámetros Esquema AIU'
                    : 'Parámetros Régimen IVA'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setModalTaxSettingsVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {budget.tax_scheme === 'aiu' ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={styles.taxModalHint}>
                  Ajusta los porcentajes aplicables sobre el Costo Directo y el IVA liquidado sobre la Utilidad.
                </Text>

                <View style={styles.modalFieldRow}>
                  <View style={styles.modalFieldCell}>
                    <Input
                      label="% Administración"
                      keyboardType="numeric"
                      value={inputAdminPct}
                      onChangeText={setInputAdminPct}
                      placeholder="10"
                      testID="input-admin-pct"
                    />
                  </View>
                  <View style={styles.modalFieldCell}>
                    <Input
                      label="% Imprevistos"
                      keyboardType="numeric"
                      value={inputContingencyPct}
                      onChangeText={setInputContingencyPct}
                      placeholder="5"
                      testID="input-contingency-pct"
                    />
                  </View>
                </View>

                <View style={styles.modalFieldRow}>
                  <View style={styles.modalFieldCell}>
                    <Input
                      label="% Utilidad"
                      keyboardType="numeric"
                      value={inputUtilityPct}
                      onChangeText={setInputUtilityPct}
                      placeholder="5"
                      testID="input-utility-pct"
                    />
                  </View>
                  <View style={styles.modalFieldCell}>
                    <Input
                      label="% IVA (s/ Utilidad)"
                      keyboardType="numeric"
                      value={inputVatPct}
                      onChangeText={setInputVatPct}
                      placeholder="19"
                      testID="input-vat-pct"
                    />
                  </View>
                </View>

                <View style={styles.modalActionsRow}>
                  <Button
                    label="Cancelar"
                    variant="outline"
                    size="md"
                    onPress={() => setModalTaxSettingsVisible(false)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    label="Guardar Parámetros"
                    variant="primary"
                    size="md"
                    onPress={handleSaveTaxSettings}
                    style={{ flex: 1.5 }}
                    testID="save-tax-settings-modal-btn"
                  />
                </View>
              </ScrollView>
            ) : (
              <View>
                <Text style={styles.taxModalHint}>
                  Ajusta la tarifa general de IVA aplicable sobre el 100% de la venta.
                </Text>
                <Input
                  label="% Tarifa IVA General"
                  keyboardType="numeric"
                  value={inputVatPct}
                  onChangeText={setInputVatPct}
                  placeholder="19"
                  testID="input-general-vat-pct"
                />

                <View style={styles.modalActionsRow}>
                  <Button
                    label="Cancelar"
                    variant="outline"
                    size="md"
                    onPress={() => setModalTaxSettingsVisible(false)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    label="Guardar Tarifa"
                    variant="primary"
                    size="md"
                    onPress={handleSaveTaxSettings}
                    style={{ flex: 1.5 }}
                    testID="save-tax-settings-modal-btn"
                  />
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Toast Feedback */}
      <Toast
        visible={toastVisible}
        message={toastMessage}
        type={toastType}
        onDismiss={() => setToastVisible(false)}
        testID="budget-editor-toast"
      />
      <Toast
        visible={pdf.toast.visible}
        message={pdf.toast.message}
        type={pdf.toast.type}
        onDismiss={pdf.dismiss}
        testID="budget-pdf-toast"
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
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.sm,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  backBtn: {
    padding: Spacing.xs,
    minWidth: 40,
    minHeight: 40,
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    ...Typography.title,
    color: Colors.secondary,
    flexShrink: 1,
  },
  headerSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  headerBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  proposalHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    gap: 4,
    minHeight: 34,
  },
  proposalHeaderBtnText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  saveTemplateHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    gap: 4,
    minHeight: 34,
  },
  saveTemplateHeaderBtnText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.secondary,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: 48,
  },
  layoutWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  layoutNarrow: {
    gap: Spacing.md,
  },
  columnLeft: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.md,
  },
  columnRight: {
    width: 340,
    gap: Spacing.md,
  },
  columnRightNarrow: {
    width: '100%',
  },
  chaptersBlock: {
    gap: Spacing.sm,
  },
  chaptersHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chaptersHeaderTitles: {
    flexShrink: 1,
  },
  chaptersSectionTitle: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  chaptersSectionSubtitle: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textMuted,
  },
  chaptersHeaderActions: {
    flexDirection: 'row',
    gap: Spacing.xs,
    alignItems: 'center',
  },
  globalMarginHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.infoLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    minHeight: 34,
  },
  globalMarginHeaderText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.info,
  },
  addChapterHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    minHeight: 34,
  },
  addChapterHeaderText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  exportPdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.secondary,
    borderRadius: Radii.md,
    paddingVertical: Spacing.md,
    minHeight: 48,
  },
  exportPdfText: {
    ...Typography.bodyBold,
    color: Colors.textInverse,
  },
  notFoundContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notFoundText: {
    ...Typography.title,
    color: Colors.textMuted,
    marginBottom: Spacing.md,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  chapterModalCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: Spacing.sm,
  },
  modalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    flexShrink: 1,
  },
  modalTitle: {
    ...Typography.headline,
    fontSize: 18,
    color: Colors.secondary,
    flexShrink: 1,
  },
  modalActionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  modalFieldRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  modalFieldCell: {
    flex: 1,
  },
  taxModalHint: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginBottom: Spacing.md,
    lineHeight: 16,
  },
});
