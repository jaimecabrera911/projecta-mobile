// src/app/budgets/[id].tsx
// Editor de Presupuestos de ObraFlow: Capítulos, Partidas del Catálogo y Motor IVA / AIU.
import { AddPartidaModal } from '@/components/budgets/AddPartidaModal';
import { EditPartidaModal } from '@/components/budgets/EditPartidaModal';
import { GlobalMarginModal } from '@/components/budgets/GlobalMarginModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { SelectChip } from '@/components/ui/SelectChip';
import { Toast } from '@/components/ui/Toast';
import { calcTax, calcTotals, formatMoney, type TaxScheme } from '@/lib/budget-math';
import { safeBack } from '@/lib/navigation';
import { useBudgetStore, type BudgetItem } from '@/stores/budget-store';
import { useCatalogStore } from '@/stores/catalog-store';
import { useRoleStore } from '@/stores/role-store';
import { useAuthStore } from '@/stores/auth-store';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function BudgetEditorScreen() {
  const router = useRouter();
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
  const { roleConfig } = useRoleStore();
  const canViewQuotes = useAuthStore((s) => s.hasPermission('crm.quotes.view'));

  const budgetItem = budgets.find((b) => b.id === id);
  const templateItem = templates.find((t) => t.id === id);
  const isTemplate = Boolean(templateItem && !budgetItem);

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

  const budget = budgetItem || (templateItem ? {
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
  } : undefined);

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
  const [editingItemData, setEditingItemData] = useState<{
    item: BudgetItem;
    chapterId: string;
    chapterName: string;
  } | null>(null);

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

  if (!budget) {
    return (
      <View style={styles.notFoundContainer}>
        <Text style={styles.notFoundText}>Presupuesto o Plantilla no encontrado</Text>
        <Button label="Volver" variant="outline" onPress={() => safeBack('/(tabs)/budgets')} />
      </View>
    );
  }

  const allItems = budget.chapters.flatMap((c) => c.items);
  const lineTotals = calcTotals(allItems);
  const taxCalculations = calcTax({
    taxScheme: budget.tax_scheme,
    directCost: lineTotals.directCost,
    saleSubtotal: lineTotals.saleTotal,
    adminPercentage: budget.admin_percentage,
    contingencyPercentage: budget.contingency_percentage,
    utilityPercentage: budget.utility_percentage,
    vatPercentage: budget.vat_percentage,
    commissionPercentage: budget.seller_commission_percentage,
  });

  const targetChapter = budget.chapters.find((c) => c.id === targetChapterId);

  const taxSchemeOptions: { value: TaxScheme; label: string }[] = [
    { value: 'aiu', label: 'Esquema AIU' },
    { value: 'iva', label: 'Régimen IVA General' },
    { value: 'exempt', label: 'Sin Impuestos (0% / Exento)' },
  ];

  const handleAddPartida = (partidaData: {
    code?: string;
    catalog_item_id?: string;
    description: string;
    unit: string;
    quantity: number;
    unit_cost_internal: number;
    margin_percentage: number;
    category: 'material' | 'labor' | 'equipment' | 'subcontract';
  }) => {
    addItemToChapter(budget.id, targetChapterId, partidaData);
    setModalAddItemVisible(false);
    showToast(`Ítem "${partidaData.description}" agregado`, 'success');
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

  return (
    <View style={styles.container}>
      {/* Cabecera */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => safeBack('/(tabs)/budgets')}
          style={styles.backBtn}
          testID="budget-back-btn"
        >
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginRight: Spacing.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {isTemplate && <Badge label="Plantilla Maestra" variant="primary" />}
            <Text style={styles.headerTitle} numberOfLines={1}>
              {budget.title}
            </Text>
          </View>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {isTemplate
              ? `Plantilla Base · ${templateItem?.project_type} · ${budget.tax_scheme.toUpperCase()}`
              : `Cliente: ${budget.client_name} · v${budget.version}.0`}
          </Text>
        </View>

        {!isTemplate && roleConfig.canEditBudgets && (
          <TouchableOpacity
            onPress={handleSaveAsTemplate}
            style={styles.saveTemplateHeaderBtn}
            testID="budget-save-template-header-btn"
            accessibilityLabel="Guardar como plantilla"
          >
            <Ionicons name="copy-outline" size={15} color={Colors.secondary} />
            <Text style={styles.saveTemplateHeaderBtnText}>Plantilla</Text>
          </TouchableOpacity>
        )}

        {!isTemplate ? (
          <TouchableOpacity
            onPress={() => router.push(`/proposals/${budget.id}` as any)}
            style={styles.proposalHeaderBtn}
            testID="budget-proposal-header-btn"
          >
            <Ionicons name="document-text" size={16} color={Colors.primary} />
            <Text style={styles.proposalHeaderBtnText}>Propuesta</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={() => safeBack('/(tabs)/budgets')}
            style={styles.proposalHeaderBtn}
            testID="template-done-header-btn"
          >
            <Ionicons name="checkmark-done" size={16} color={Colors.primary} />
            <Text style={styles.proposalHeaderBtnText}>Guardar</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Selector de Esquema Tributario (HU-07) */}
        <Card style={styles.taxSchemeCard}>
          <View style={styles.taxHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.taxSectionTitle}>Esquema Fiscal e Impuestos (HU-07)</Text>
              <Text style={styles.taxSectionSubtitle}>
                Alterna entre AIU, IVA general o desactiva impuestos según el tipo de cliente.
              </Text>
            </View>

            {roleConfig.canEditBudgets && (
              <TouchableOpacity
                onPress={handleToggleTaxes}
                style={[
                  styles.taxToggleBtn,
                  budget.tax_scheme === 'exempt'
                    ? styles.taxToggleBtnActive
                    : styles.taxToggleBtnDisabled,
                ]}
                testID="btn-toggle-taxes"
                accessibilityLabel="Alternar activación de impuestos"
              >
                <Ionicons
                  name={budget.tax_scheme === 'exempt' ? 'power' : 'checkmark-circle'}
                  size={14}
                  color={budget.tax_scheme === 'exempt' ? Colors.successDark : Colors.textMuted}
                />
                <Text
                  style={[
                    styles.taxToggleBtnText,
                    budget.tax_scheme === 'exempt'
                      ? styles.taxToggleBtnTextActive
                      : styles.taxToggleBtnTextDisabled,
                  ]}
                >
                  {budget.tax_scheme === 'exempt' ? 'Activar Impuestos' : 'Desactivar Impuestos'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <SelectChip
            options={taxSchemeOptions}
            selectedValue={budget.tax_scheme}
            onSelect={(val) => updateBudget(budget.id, { tax_scheme: val as TaxScheme })}
            scrollable={false}
            containerStyle={{ marginVertical: Spacing.xs }}
          />

          {budget.tax_scheme === 'aiu' ? (
            <View>
              <View style={styles.aiuFieldsGrid}>
                <View style={styles.aiuField}>
                  <Text style={styles.aiuLabel}>% Admin</Text>
                  <Text style={styles.aiuVal}>{budget.admin_percentage}%</Text>
                </View>
                <View style={styles.aiuField}>
                  <Text style={styles.aiuLabel}>% Imprevistos</Text>
                  <Text style={styles.aiuVal}>{budget.contingency_percentage}%</Text>
                </View>
                <View style={styles.aiuField}>
                  <Text style={styles.aiuLabel}>% Utilidad</Text>
                  <Text style={styles.aiuVal}>{budget.utility_percentage}%</Text>
                </View>
                <View style={styles.aiuField}>
                  <Text style={styles.aiuLabel}>% IVA (s/ Util.)</Text>
                  <Text style={styles.aiuVal}>{budget.vat_percentage}%</Text>
                </View>
              </View>

              {roleConfig.canEditBudgets && (
                <TouchableOpacity
                  onPress={handleOpenTaxSettings}
                  style={styles.adjustPercentagesBtn}
                  testID="btn-config-aiu-pct"
                >
                  <Ionicons name="pencil" size={13} color={Colors.secondary} />
                  <Text style={styles.adjustPercentagesText}>Configurar Porcentajes AIU / IVA</Text>
                </TouchableOpacity>
              )}

              {/* Caja Didáctica Informativa (HU-07) */}
              <View style={styles.didacticBox}>
                <View style={styles.didacticHeader}>
                  <Ionicons name="information-circle" size={16} color={Colors.primary} />
                  <Text style={styles.didacticTitle}>
                    Base Gravable Especial (Art. 462-1 E.T. Colombia)
                  </Text>
                </View>
                <Text style={styles.didacticBody}>
                  En contratos de construcción civil bajo esquema AIU, el IVA se liquida{' '}
                  <Text style={{ fontWeight: '700' }}>única y exclusivamente sobre la Utilidad</Text>{' '}
                  ({budget.utility_percentage}%), protegiendo al cliente de tributar sobre costo directo o materiales.
                </Text>
                <View style={styles.didacticMathRow}>
                  <Text style={styles.didacticMathItem}>
                    Base Utilidad: <Text style={{ fontWeight: '700' }}>{formatMoney(taxCalculations.utilityAmount)}</Text>
                  </Text>
                  <Text style={styles.didacticMathItem}>
                    IVA {budget.vat_percentage}%: <Text style={{ fontWeight: '700', color: Colors.primaryHover }}>{formatMoney(taxCalculations.taxAmount)}</Text>
                  </Text>
                </View>
              </View>
            </View>
          ) : budget.tax_scheme === 'iva' ? (
            <View>
              <View style={styles.aiuFieldsGrid}>
                <View style={styles.aiuField}>
                  <Text style={styles.aiuLabel}>Régimen Aplicado</Text>
                  <Text style={styles.aiuVal}>IVA General</Text>
                </View>
                <View style={styles.aiuField}>
                  <Text style={styles.aiuLabel}>% Tarifa IVA</Text>
                  <Text style={styles.aiuVal}>{budget.vat_percentage}%</Text>
                </View>
              </View>

              {roleConfig.canEditBudgets && (
                <TouchableOpacity
                  onPress={handleOpenTaxSettings}
                  style={styles.adjustPercentagesBtn}
                  testID="btn-config-iva-pct"
                >
                  <Ionicons name="pencil" size={13} color={Colors.secondary} />
                  <Text style={styles.adjustPercentagesText}>Ajustar % IVA sobre Venta</Text>
                </TouchableOpacity>
              )}

              <View style={styles.didacticBox}>
                <View style={styles.didacticHeader}>
                  <Ionicons name="receipt-outline" size={16} color={Colors.primary} />
                  <Text style={styles.didacticTitle}>Régimen IVA General</Text>
                </View>
                <Text style={styles.didacticBody}>
                  El impuesto del {budget.vat_percentage}% se liquida sobre el 100% del subtotal presupuestado.
                </Text>
              </View>
            </View>
          ) : (
            /* Esquema Exento / Sin Impuestos */
            <View style={styles.exemptBox}>
              <View style={styles.exemptHeader}>
                <Ionicons name="shield-checkmark" size={18} color="#047857" />
                <Text style={styles.exemptTitle}>Régimen Sin Impuestos / Operación Exenta</Text>
              </View>
              <Text style={styles.exemptBody}>
                Los impuestos están desactivados (0% IVA). Diseñado para contratistas en régimen no responsable de IVA (régimen simplificado) o proyectos de vivienda y contratos exentos. El subtotal de obra corresponde al 100% del total contractual.
              </Text>
            </View>
          )}
        </Card>

        {/* Resumen Financiero en Vivo */}
        {roleConfig.canViewFinancialMargins ? (
          <Card style={styles.totalsSummaryCard}>
            <View style={styles.totalsRow}>
              <Text style={styles.totalsLabel}>Costo Directo Acumulado:</Text>
              <Text style={styles.totalsVal}>{formatMoney(taxCalculations.directCost)}</Text>
            </View>

            {budget.tax_scheme === 'aiu' ? (
              <>
                <View style={styles.totalsRow}>
                  <Text style={styles.totalsLabel}>Admin + Imprevistos + Utilidad:</Text>
                  <Text style={styles.totalsVal}>
                    {formatMoney(
                      taxCalculations.adminAmount +
                        taxCalculations.contingencyAmount +
                        taxCalculations.utilityAmount
                    )}
                  </Text>
                </View>
                <View style={styles.totalsRow}>
                  <Text style={styles.totalsLabel}>IVA ({budget.vat_percentage}% s/ Utilidad):</Text>
                  <Text style={styles.totalsVal}>{formatMoney(taxCalculations.taxAmount)}</Text>
                </View>
              </>
            ) : budget.tax_scheme === 'iva' ? (
              <>
                <View style={styles.totalsRow}>
                  <Text style={styles.totalsLabel}>Subtotal de Venta:</Text>
                  <Text style={styles.totalsVal}>{formatMoney(taxCalculations.subtotal)}</Text>
                </View>
                <View style={styles.totalsRow}>
                  <Text style={styles.totalsLabel}>IVA ({budget.vat_percentage}%):</Text>
                  <Text style={styles.totalsVal}>{formatMoney(taxCalculations.taxAmount)}</Text>
                </View>
              </>
            ) : (
              <View style={styles.totalsRow}>
                <Text style={styles.totalsLabel}>Impuestos (IVA):</Text>
                <Text style={[styles.totalsVal, { color: '#34D399', fontWeight: '700' }]}>
                  Desactivados / Exento ($0)
                </Text>
              </View>
            )}

            <View style={[styles.totalsRow, styles.totalsGrandRow]}>
              <Text style={styles.totalsGrandLabel}>TOTAL PRESUPUESTADO:</Text>
              <Text style={styles.totalsGrandVal}>{formatMoney(taxCalculations.grandTotal)}</Text>
            </View>
            <View style={styles.totalsRow}>
              <Text style={styles.profitLabel}>Margen Bruto Proyectado:</Text>
              <Text style={styles.profitVal}>
                {taxCalculations.marginPercentage}% ({formatMoney(taxCalculations.profit)})
              </Text>
            </View>
          </Card>
        ) : (
          <Card style={styles.totalsSummaryCard}>
            <Text style={styles.residentWarningText}>
              Modo Residente: Precios y márgenes enmascarados según RBAC.
            </Text>
          </Card>
        )}

        {/* Secciones e Ítems */}
        <View style={styles.chaptersHeaderRow}>
          <Text style={styles.chaptersSectionTitle}>Secciones e Ítems</Text>
          <View style={{ flexDirection: 'row', gap: Spacing.xs, alignItems: 'center' }}>
            {roleConfig.canViewFinancialMargins && roleConfig.canEditBudgets && (
              <TouchableOpacity
                onPress={() => setGlobalMarginModalVisible(true)}
                style={styles.globalMarginHeaderBtn}
                testID="btn-global-margin"
                accessibilityLabel="Fijar margen de utilidad global a todos los ítems"
              >
                <Ionicons name="trending-up" size={14} color={Colors.primary} />
                <Text style={styles.globalMarginHeaderText}>Margen Global</Text>
              </TouchableOpacity>
            )}

            {roleConfig.canEditBudgets && (
              <TouchableOpacity
                onPress={() => {
                  setEditingChapterId(null);
                  setNewChapterName('');
                  setNewChapterError('');
                  setModalAddChapterVisible(true);
                }}
                style={styles.addChapterHeaderBtn}
                testID="budget-add-chapter-btn"
              >
                <Ionicons name="folder-open-outline" size={15} color={Colors.primary} />
                <Text style={styles.addChapterHeaderText}>Sección</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {budget.chapters.map((chapter, chapterIdx) => (
          <Card key={chapter.id} style={styles.chapterBox}>
            <View style={styles.chapterHeader}>
              <View style={styles.chapterTitleRow}>
                <Text style={styles.chapterName} numberOfLines={2}>
                  {chapter.name}
                </Text>
                {roleConfig.canEditBudgets && (
                  <TouchableOpacity
                    onPress={() => {
                      setEditingChapterId(chapter.id);
                      setNewChapterName(chapter.name);
                      setNewChapterError('');
                      setModalAddChapterVisible(true);
                    }}
                    style={styles.iconCompactBtn}
                    testID={`chapter-rename-${chapter.id}`}
                    accessibilityLabel={`Renombrar sección ${chapter.name}`}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="pencil-outline" size={15} color={Colors.textSecondary} />
                  </TouchableOpacity>
                )}
              </View>

              <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
                {roleConfig.canEditBudgets && budget.chapters.length > 1 && (
                  <View style={styles.reorderGroup}>
                    <TouchableOpacity
                      onPress={() => moveChapter(budget.id, chapter.id, 'up')}
                      disabled={chapterIdx === 0}
                      style={[styles.reorderBtn, chapterIdx === 0 && styles.reorderBtnDisabled]}
                      testID={`chapter-move-up-${chapter.id}`}
                      accessibilityLabel={`Subir sección ${chapter.name}`}
                    >
                      <Ionicons name="chevron-up" size={16} color={Colors.secondary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => moveChapter(budget.id, chapter.id, 'down')}
                      disabled={chapterIdx === budget.chapters.length - 1}
                      style={[
                        styles.reorderBtn,
                        chapterIdx === budget.chapters.length - 1 && styles.reorderBtnDisabled,
                      ]}
                      testID={`chapter-move-down-${chapter.id}`}
                      accessibilityLabel={`Bajar sección ${chapter.name}`}
                    >
                      <Ionicons name="chevron-down" size={16} color={Colors.secondary} />
                    </TouchableOpacity>
                  </View>
                )}

                {roleConfig.canEditBudgets && (
                  <TouchableOpacity
                    onPress={() => {
                      setTargetChapterId(chapter.id);
                      setModalAddItemVisible(true);
                    }}
                    style={styles.addPartidaBtn}
                    testID={`chapter-add-item-${chapter.id}`}
                  >
                    <Ionicons name="add" size={16} color={Colors.primary} />
                    <Text style={styles.addPartidaText}>Ítem</Text>
                  </TouchableOpacity>
                )}
                {roleConfig.canEditBudgets && chapter.items.length === 0 && (
                  <TouchableOpacity
                    onPress={() => handleRemoveChapter(chapter.id, chapter.name)}
                    style={styles.removeChapterBtn}
                    testID={`chapter-delete-${chapter.id}`}
                    accessibilityLabel={`Eliminar sección ${chapter.name}`}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="trash-outline" size={15} color={Colors.danger} />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {chapter.items.length === 0 ? (
              <Text style={styles.noItemsText}>Sección sin ítems registrados.</Text>
            ) : (
              chapter.items.map((item, itemIdx) => (
                <View key={item.id} style={styles.itemRow} testID={`item-row-${item.id}`}>
                  <TouchableOpacity
                    style={styles.itemMainTouch}
                    activeOpacity={roleConfig.canEditBudgets ? 0.7 : 1}
                    onPress={() => {
                      if (roleConfig.canEditBudgets) {
                        setEditingItemData({ item, chapterId: chapter.id, chapterName: chapter.name });
                      }
                    }}
                  >
                    <View style={{ flex: 1, marginRight: Spacing.sm }}>
                      <Text style={styles.itemDesc}>{item.description}</Text>
                      <Text style={styles.itemQty}>
                        {item.code ? `${item.code} · ` : ''}
                        {item.quantity} {item.unit}
                      </Text>
                    </View>

                    {roleConfig.canViewFinancialMargins && (
                      <View style={styles.itemPricing}>
                        <Text style={styles.itemPriceText}>
                          {formatMoney(item.quantity * item.unit_cost_internal * (1 + item.margin_percentage / 100))}
                        </Text>
                        <View style={styles.marginPillBadge}>
                          <Ionicons name="trending-up" size={10} color="#047857" />
                          <Text style={styles.itemMarginText}>Margen: {item.margin_percentage}%</Text>
                        </View>
                      </View>
                    )}
                  </TouchableOpacity>

                  {roleConfig.canEditBudgets && (
                    <View style={styles.itemActionsRow}>
                      {chapter.items.length > 1 && (
                        <View style={styles.reorderGroup}>
                          <TouchableOpacity
                            onPress={() => moveItem(budget.id, chapter.id, item.id, 'up')}
                            disabled={itemIdx === 0}
                            style={[styles.reorderBtn, itemIdx === 0 && styles.reorderBtnDisabled]}
                            testID={`item-move-up-${item.id}`}
                            accessibilityLabel={`Subir ítem ${item.description}`}
                          >
                            <Ionicons name="chevron-up" size={15} color={Colors.secondary} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => moveItem(budget.id, chapter.id, item.id, 'down')}
                            disabled={itemIdx === chapter.items.length - 1}
                            style={[
                              styles.reorderBtn,
                              itemIdx === chapter.items.length - 1 && styles.reorderBtnDisabled,
                            ]}
                            testID={`item-move-down-${item.id}`}
                            accessibilityLabel={`Bajar ítem ${item.description}`}
                          >
                            <Ionicons name="chevron-down" size={15} color={Colors.secondary} />
                          </TouchableOpacity>
                        </View>
                      )}

                      <TouchableOpacity
                        onPress={() =>
                          setEditingItemData({ item, chapterId: chapter.id, chapterName: chapter.name })
                        }
                        style={styles.editItemBtn}
                        testID={`edit-item-${item.id}`}
                        accessibilityLabel={`Editar ítem ${item.description}`}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons name="pencil-outline" size={16} color={Colors.secondary} />
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => removeItem(budget.id, chapter.id, item.id)}
                        style={styles.deleteItemBtn}
                        testID={`item-delete-${item.id}`}
                        accessibilityLabel={`Eliminar ${item.description}`}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons name="trash-outline" size={16} color={Colors.danger} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))
            )}
          </Card>
        ))}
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
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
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

            <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md }}>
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
        onClose={() => setModalAddItemVisible(false)}
        onAddPartida={handleAddPartida}
        testID="add-partida-modal"
      />

      {/* Modal para Fijar Margen Global de Utilidad a Todos los Ítems */}
      <GlobalMarginModal
        visible={globalMarginModalVisible}
        chapters={budget.chapters}
        onClose={() => setGlobalMarginModalVisible(false)}
        onApplyMargin={handleApplyGlobalMargin}
        testID="budget-global-margin-modal"
      />

      {/* Modal para Editar Ítem Específico y su Margen de Utilidad */}
      <EditPartidaModal
        visible={Boolean(editingItemData)}
        item={editingItemData?.item || null}
        chapterName={editingItemData?.chapterName || 'Sección'}
        onClose={() => setEditingItemData(null)}
        onSave={handleSaveEditedPartida}
        canEditCost={roleConfig.canViewFinancialMargins}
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
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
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

                <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
                  <View style={{ flex: 1 }}>
                    <Input
                      label="% Administración"
                      keyboardType="numeric"
                      value={inputAdminPct}
                      onChangeText={setInputAdminPct}
                      placeholder="10"
                      testID="input-admin-pct"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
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

                <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
                  <View style={{ flex: 1 }}>
                    <Input
                      label="% Utilidad"
                      keyboardType="numeric"
                      value={inputUtilityPct}
                      onChangeText={setInputUtilityPct}
                      placeholder="5"
                      testID="input-utility-pct"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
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

                <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md }}>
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

                <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md }}>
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
  },
  headerTitle: {
    ...Typography.title,
    color: Colors.secondary,
  },
  headerSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  proposalHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    gap: 4,
  },
  proposalHeaderBtnText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: 40,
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
  taxSchemeCard: {
    marginBottom: Spacing.md,
  },
  taxSectionTitle: {
    ...Typography.bodyBold,
    color: Colors.secondary,
    marginBottom: Spacing.xs,
  },
  aiuFieldsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    padding: Spacing.sm,
    borderRadius: Radii.sm,
    marginTop: Spacing.xs,
  },
  aiuField: {
    alignItems: 'center',
  },
  aiuLabel: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.textMuted,
  },
  aiuVal: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.secondary,
  },
  totalsSummaryCard: {
    marginBottom: Spacing.md,
    backgroundColor: Colors.secondary,
  },
  totalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 2,
  },
  totalsLabel: {
    ...Typography.caption,
    color: '#94A3B8',
  },
  totalsVal: {
    ...Typography.body,
    color: Colors.textInverse,
    fontSize: 13,
  },
  totalsGrandRow: {
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingTop: Spacing.xs,
    marginTop: Spacing.xs,
  },
  totalsGrandLabel: {
    ...Typography.bodyBold,
    color: Colors.textInverse,
  },
  totalsGrandVal: {
    ...Typography.headline,
    fontSize: 18,
    color: Colors.primary,
  },
  profitLabel: {
    ...Typography.caption,
    color: '#34D399',
  },
  profitVal: {
    ...Typography.caption,
    fontWeight: '700',
    color: '#34D399',
  },
  residentWarningText: {
    ...Typography.caption,
    color: Colors.textInverse,
    textAlign: 'center',
  },
  chaptersHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  chaptersSectionTitle: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  chapterBox: {
    marginBottom: Spacing.sm,
  },
  chapterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: Spacing.xs,
    gap: Spacing.xs,
  },
  chapterTitleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginRight: Spacing.xs,
  },
  chapterName: {
    ...Typography.bodyBold,
    color: Colors.text,
    flexShrink: 1,
  },
  iconCompactBtn: {
    padding: 4,
    borderRadius: Radii.sm,
    minWidth: 28,
    minHeight: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reorderGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.sm,
    padding: 2,
  },
  reorderBtn: {
    width: 26,
    height: 26,
    borderRadius: Radii.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reorderBtnDisabled: {
    opacity: 0.3,
  },
  addPartidaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radii.sm,
  },
  addPartidaText: {
    ...Typography.caption,
    color: Colors.primaryHover,
    fontWeight: '700',
  },
  noItemsText: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontStyle: 'italic',
    paddingVertical: 4,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceSubtle,
  },
  itemMainTouch: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemDesc: {
    ...Typography.body,
    fontSize: 13,
    color: Colors.text,
  },
  itemQty: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  itemPricing: {
    alignItems: 'flex-end',
    marginRight: Spacing.sm,
  },
  itemPriceText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.secondary,
  },
  itemMarginText: {
    ...Typography.caption,
    fontSize: 10,
    color: '#047857',
  },
  deleteItemBtn: {
    padding: Spacing.xs,
  },
  taxHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.xs,
  },
  taxSectionSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  taxToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    borderWidth: 1,
    minHeight: 34,
  },
  taxToggleBtnActive: {
    backgroundColor: Colors.successLight,
    borderColor: '#A7F3D0',
  },
  taxToggleBtnDisabled: {
    backgroundColor: Colors.surfaceSubtle,
    borderColor: Colors.border,
  },
  taxToggleBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  taxToggleBtnTextActive: {
    color: Colors.successDark,
  },
  taxToggleBtnTextDisabled: {
    color: Colors.textSecondary,
  },
  adjustPercentagesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
    paddingVertical: 8,
    marginTop: Spacing.xs,
    minHeight: 38,
  },
  adjustPercentagesText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.secondary,
  },
  didacticBox: {
    backgroundColor: '#EFF6FF',
    borderLeftWidth: 3.5,
    borderLeftColor: Colors.primary,
    borderRadius: Radii.sm,
    padding: Spacing.sm,
    marginTop: Spacing.sm,
  },
  didacticHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  didacticTitle: {
    ...Typography.caption,
    fontWeight: '800',
    color: Colors.secondary,
    fontSize: 12,
  },
  didacticBody: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontSize: 11,
    lineHeight: 16,
  },
  didacticMathRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.xs,
    marginTop: 6,
  },
  didacticMathItem: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  exemptBox: {
    backgroundColor: '#F0FDF4',
    borderLeftWidth: 3.5,
    borderLeftColor: '#10B981',
    borderRadius: Radii.sm,
    padding: Spacing.sm,
    marginTop: Spacing.xs,
  },
  exemptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  exemptTitle: {
    ...Typography.caption,
    fontWeight: '800',
    color: '#065F46',
    fontSize: 12,
  },
  exemptBody: {
    ...Typography.caption,
    color: '#047857',
    fontSize: 11,
    lineHeight: 16,
  },
  taxModalHint: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginBottom: Spacing.md,
    lineHeight: 16,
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
  addChapterHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radii.sm,
  },
  addChapterHeaderText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  removeChapterBtn: {
    padding: 4,
    borderRadius: Radii.xs,
    backgroundColor: Colors.dangerLight,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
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
  modalTitle: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  globalMarginHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radii.sm,
  },
  globalMarginHeaderText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primary,
  },
  itemActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: Spacing.xs,
  },
  editItemBtn: {
    padding: Spacing.xs,
    minHeight: 36,
    minWidth: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marginPillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.full,
    marginTop: 2,
  },
});
