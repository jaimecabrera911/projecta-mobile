// src/app/(tabs)/budgets.tsx
// Tab 2: Constructor de Presupuestos (IVA/AIU) y Catálogo Maestro de Insumos.
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Toast } from '@/components/ui/Toast';
import { SelectChip } from '@/components/ui/SelectChip';
import { CatalogItemModal } from '@/components/catalog/CatalogItemModal';
import { CatalogDeleteConfirmModal } from '@/components/catalog/CatalogDeleteConfirmModal';
import { CreateBudgetModal } from '@/components/budgets/CreateBudgetModal';
import { CreateTemplateModal } from '@/components/budgets/CreateTemplateModal';
import { BudgetActionMenuModal } from '@/components/budgets/BudgetActionMenuModal';
import { BudgetDeleteConfirmModal } from '@/components/budgets/BudgetDeleteConfirmModal';
import * as ContextMenu from 'zeego/context-menu';
import { useBudgetStore, type Budget, type BudgetTemplate } from '@/stores/budget-store';
import { useCatalogStore, type CatalogItem } from '@/stores/catalog-store';
import { useRoleStore } from '@/stores/role-store';
import { formatMoney } from '@/lib/budget-math';

export default function BudgetsScreen() {
  const router = useRouter();
  const {
    budgets,
    templates,
    getBudgetTotals,
    getTemplateTotals,
    deleteBudget,
    deleteTemplate,
    createTemplateFromBudget,
  } = useBudgetStore();
  const { items: catalogItems, addItem, updateItem, deleteItem } = useCatalogStore();
  const { roleConfig } = useRoleStore();

  const [mainView, setMainView] = useState<'budgets' | 'templates' | 'catalog'>('budgets');
  const [catalogFilter, setCatalogFilter] = useState<string>('all');
  const [catalogSearch, setCatalogSearch] = useState<string>('');

  // Estados de Creación de Presupuesto y Plantillas
  const [createBudgetModalVisible, setCreateBudgetModalVisible] = useState(false);
  const [prefillTemplateId, setPrefillTemplateId] = useState<string | undefined>(undefined);
  const [createTemplateModalVisible, setCreateTemplateModalVisible] = useState(false);
  const [templateSearch, setTemplateSearch] = useState('');
  const [templateFilter, setTemplateFilter] = useState('all');

  // Estados de Modales y Feedback para Catálogo Maestro
  const [itemModalVisible, setItemModalVisible] = useState(false);
  const [selectedCatalogItem, setSelectedCatalogItem] = useState<CatalogItem | null>(null);
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<CatalogItem | null>(null);

  // Estados para Menú de Acciones y Eliminación de Presupuesto
  const [actionMenuBudget, setActionMenuBudget] = useState<Budget | null>(null);
  const [deleteConfirmBudget, setDeleteConfirmBudget] = useState<Budget | null>(null);

  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'info' | 'warning' | 'danger'>('success');

  const showToast = (message: string, type: 'success' | 'info' | 'warning' | 'danger' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setToastVisible(true);
  };

  const handleOpenNewBudget = (templateId?: string) => {
    setPrefillTemplateId(templateId);
    setCreateBudgetModalVisible(true);
  };

  const handleBudgetCreated = (newBudget: Budget) => {
    setCreateBudgetModalVisible(false);
    setPrefillTemplateId(undefined);
    showToast(`✓ Presupuesto "${newBudget.title}" creado exitosamente`, 'success');
    router.push(`/budgets/${newBudget.id}` as any);
  };

  const handleTemplateCreated = (newTpl: BudgetTemplate) => {
    setCreateTemplateModalVisible(false);
    showToast(`✓ Plantilla "${newTpl.name}" creada`, 'success');
    router.push(`/budgets/${newTpl.id}` as any);
  };

  const handleSaveBudgetAsTemplate = (budget: Budget) => {
    const tpl = createTemplateFromBudget(
      budget.id,
      `Plantilla ${budget.title}`,
      `Generada desde cotización de ${budget.client_name}`
    );
    showToast(`✓ Presupuesto guardado como plantilla "${tpl.name}"`, 'success');
    setMainView('templates');
  };

  const handleConfirmDeleteBudget = () => {
    if (!deleteConfirmBudget) return;
    const title = deleteConfirmBudget.title;
    deleteBudget(deleteConfirmBudget.id);
    setDeleteConfirmBudget(null);
    showToast(`Presupuesto "${title}" eliminado`, 'info');
  };

  const handleDeleteTemplate = (templateId: string, name: string) => {
    deleteTemplate(templateId);
    showToast(`Plantilla "${name}" eliminada`, 'info');
  };

  const handleOpenCreate = () => {
    setSelectedCatalogItem(null);
    setItemModalVisible(true);
  };

  const handleOpenEdit = (item: CatalogItem) => {
    setSelectedCatalogItem(item);
    setItemModalVisible(true);
  };

  const handleOpenDelete = (item: CatalogItem) => {
    setDeleteConfirmItem(item);
  };

  const handleSaveItem = (data: Omit<CatalogItem, 'id' | 'created_at'>) => {
    if (selectedCatalogItem) {
      updateItem(selectedCatalogItem.id, data);
      showToast(`✓ Insumo "${data.name}" actualizado exitosamente`, 'success');
    } else {
      addItem(data);
      showToast(`✓ Insumo "${data.name}" agregado al catálogo`, 'success');
    }
    setItemModalVisible(false);
    setSelectedCatalogItem(null);
  };

  const handleConfirmDelete = () => {
    if (deleteConfirmItem) {
      const name = deleteConfirmItem.name;
      deleteItem(deleteConfirmItem.id);
      showToast(`✓ Insumo "${name}" eliminado del catálogo`, 'info');
      setDeleteConfirmItem(null);
    }
  };

  const catalogCategories = [
    { value: 'all', label: `Todos (${catalogItems.length})` },
    { value: 'material', label: 'Materiales' },
    { value: 'labor', label: 'Mano de Obra' },
    { value: 'equipment', label: 'Equipos' },
    { value: 'subcontract', label: 'Subcontratos' },
  ];

  const templateCategories = [
    { value: 'all', label: `Todas (${templates.length})` },
    { value: 'Baño', label: 'Baños' },
    { value: 'Cocina', label: 'Cocinas' },
    { value: 'Pintura', label: 'Pintura & Drywall' },
    { value: 'Remodelación Total', label: 'Total' },
  ];

  const filteredCatalog = catalogItems.filter((item) => {
    const matchesCat = catalogFilter === 'all' || item.category === catalogFilter;
    const matchesSearch =
      !catalogSearch ||
      item.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      (item.code && item.code.toLowerCase().includes(catalogSearch.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const filteredTemplates = templates.filter((tpl) => {
    const matchesCat = templateFilter === 'all' || tpl.project_type === templateFilter;
    const matchesSearch =
      !templateSearch ||
      tpl.name.toLowerCase().includes(templateSearch.toLowerCase()) ||
      tpl.description.toLowerCase().includes(templateSearch.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <View style={styles.container}>
      {/* Selector Superior: Presupuestos vs Plantillas vs Catálogo */}
      <View style={styles.segmentContainer}>
        <TouchableOpacity
          onPress={() => setMainView('budgets')}
          style={[styles.segmentBtn, mainView === 'budgets' && styles.segmentBtnActive]}
          testID="segment-budgets"
        >
          <Ionicons
            name="calculator"
            size={16}
            color={mainView === 'budgets' ? Colors.primary : Colors.textMuted}
          />
          <Text
            style={[
              styles.segmentBtnText,
              mainView === 'budgets' && styles.segmentBtnTextActive,
            ]}
          >
            Presupuestos ({budgets.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setMainView('templates')}
          style={[styles.segmentBtn, mainView === 'templates' && styles.segmentBtnActive]}
          testID="segment-templates"
        >
          <Ionicons
            name="copy"
            size={16}
            color={mainView === 'templates' ? Colors.primary : Colors.textMuted}
          />
          <Text
            style={[
              styles.segmentBtnText,
              mainView === 'templates' && styles.segmentBtnTextActive,
            ]}
          >
            Plantillas ({templates.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setMainView('catalog')}
          style={[styles.segmentBtn, mainView === 'catalog' && styles.segmentBtnActive]}
          testID="segment-catalog"
        >
          <Ionicons
            name="cube"
            size={16}
            color={mainView === 'catalog' ? Colors.primary : Colors.textMuted}
          />
          <Text
            style={[
              styles.segmentBtnText,
              mainView === 'catalog' && styles.segmentBtnTextActive,
            ]}
          >
            Catálogo ({catalogItems.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {mainView === 'budgets' ? (
          /* ================= VISTA DE PRESUPUESTOS ================= */
          <View>
            {/* Barra de Acciones de Presupuestos */}
            <View style={styles.budgetsActionBar}>
              <View style={styles.budgetsStatsGroup}>
                <Ionicons name="calculator" size={16} color={Colors.primary} />
                <Text style={styles.budgetsStatsText}>
                  {budgets.length} {budgets.length === 1 ? 'presupuesto activo' : 'presupuestos activos'}
                </Text>
              </View>

              {roleConfig.canEditBudgets && (
                <Button
                  label="Nuevo Presupuesto"
                  variant="primary"
                  size="sm"
                  icon={<Ionicons name="add" size={17} color={Colors.textInverse} />}
                  onPress={() => handleOpenNewBudget()}
                  testID="budgets-add-btn"
                />
              )}
            </View>

            {budgets.length === 0 ? (
              <View style={styles.emptyBudgetsBox}>
                <View style={styles.emptyBudgetsIcon}>
                  <Ionicons name="calculator-outline" size={32} color={Colors.primary} />
                </View>
                <Text style={styles.emptyBudgetsTitle}>No hay presupuestos activos</Text>
                <Text style={styles.emptyBudgetsSubtitle}>
                  Crea cotizaciones personalizadas o inicia desde una plantilla base de obra.
                </Text>
                {roleConfig.canEditBudgets && (
                  <Button
                    label="Crear Primer Presupuesto"
                    variant="primary"
                    size="sm"
                    icon={<Ionicons name="add" size={16} color={Colors.textInverse} />}
                    onPress={() => handleOpenNewBudget()}
                    style={{ marginTop: Spacing.sm }}
                    testID="budgets-empty-add-btn"
                  />
                )}
              </View>
            ) : (
              budgets.map((budget) => {
                const totals = getBudgetTotals(budget.id);
                const itemCount = budget.chapters.reduce(
                  (acc, ch) => acc + ch.items.length,
                  0
                );

                return (
                  <ContextMenu.Root key={budget.id}>
                    <ContextMenu.Trigger>
                      <TouchableOpacity
                        activeOpacity={0.88}
                        onPress={() => router.push(`/budgets/${budget.id}` as any)}
                        onLongPress={() => setActionMenuBudget(budget)}
                        delayLongPress={350}
                        style={styles.budgetCard}
                        testID={`budget-card-${budget.id}`}
                        accessibilityLabel={`Presupuesto ${budget.title}. Toca para abrir o mantén presionado para opciones.`}
                      >
                        {/* Cabecera de la Card */}
                        <View style={styles.cardHeader}>
                          <View style={{ flex: 1, marginRight: Spacing.sm }}>
                            <Text style={styles.budgetTitle} numberOfLines={1}>
                              {budget.title}
                            </Text>
                            <View style={styles.clientSubtitleRow}>
                              <Ionicons name="person-outline" size={13} color={Colors.textMuted} />
                              <Text style={styles.clientSubtitle} numberOfLines={1}>
                                {budget.client_name}
                              </Text>
                              <Text style={styles.bulletSeparator}>·</Text>
                              <Text style={styles.versionChipText}>v{budget.version}.0</Text>
                            </View>
                          </View>

                          <View style={styles.badgeRow}>
                            <Badge
                              label={
                                budget.tax_scheme === 'aiu'
                                  ? 'AIU'
                                  : budget.tax_scheme === 'exempt'
                                  ? 'Exento'
                                  : 'IVA'
                              }
                              variant={budget.tax_scheme === 'exempt' ? 'neutral' : 'primary'}
                            />
                            <Badge
                              label={budget.status === 'approved' ? 'Aprobado' : 'Borrador'}
                              variant={budget.status === 'approved' ? 'success' : 'warning'}
                            />
                          </View>
                        </View>

                        {/* Tira Informativa de Alcance */}
                        <View style={styles.scopeStrip}>
                          <Ionicons name="layers-outline" size={13} color={Colors.textMuted} />
                          <Text style={styles.scopeText}>
                            {budget.chapters.length} {budget.chapters.length === 1 ? 'Capítulo' : 'Capítulos'} · {itemCount} {itemCount === 1 ? 'Partida' : 'Partidas'}
                          </Text>
                        </View>

                        {/* Métricas Financieras (Enmascaradas si es Residente según RN-001) */}
                        <View style={styles.financeBox}>
                          {roleConfig.canViewFinancialMargins && totals ? (
                            <View style={styles.financeRow}>
                              <View style={styles.financeCol}>
                                <Text style={styles.financeLabel}>COSTO DIRECTO</Text>
                                <Text style={styles.financeValueMuted}>
                                  {formatMoney(totals.directCost)}
                                </Text>
                              </View>
                              <View style={styles.financeCol}>
                                <Text style={styles.financeLabel}>PRECIO TOTAL</Text>
                                <Text style={styles.financeValueHighlight}>
                                  {formatMoney(totals.grandTotal)}
                                </Text>
                              </View>
                              <View style={styles.financeCol}>
                                <Text style={styles.financeLabel}>MARGEN BRUTO</Text>
                                <View style={styles.profitPill}>
                                  <Ionicons name="trending-up" size={11} color="#047857" />
                                  <Text style={styles.financeProfit}>
                                    {totals.marginPercentage}% ({formatMoney(totals.profit)})
                                  </Text>
                                </View>
                              </View>
                            </View>
                          ) : (
                            <View style={styles.maskedBox}>
                              <Ionicons name="eye-off-outline" size={16} color="#1D4ED8" />
                              <Text style={styles.maskedText}>
                                Valores unitarios y márgenes enmascarados para personal de campo (RN-001)
                              </Text>
                            </View>
                          )}
                        </View>

                        {/* Footer de la Card: Hint de apertura y Botones de SOLO ICONOS */}
                        <View style={styles.cardFooter}>
                          <View style={styles.cardHintGroup}>
                            <Text style={styles.cardHintText}>Toca para abrir</Text>
                            <Ionicons name="chevron-forward" size={12} color={Colors.textMuted} />
                          </View>

                          {/* Botones de Acción (Solo Iconos según requerimiento de diseño) */}
                          <View style={styles.iconButtonsGroup}>
                            {/* 1. Botón Editar Partidas (Icon Only) */}
                            <TouchableOpacity
                              onPress={() => router.push(`/budgets/${budget.id}` as any)}
                              style={styles.iconBtn}
                              testID={`budget-edit-${budget.id}`}
                              accessibilityLabel={`Editar partidas de ${budget.title}`}
                              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            >
                              <Ionicons name="pencil-outline" size={17} color={Colors.secondary} />
                            </TouchableOpacity>

                            {/* 2. Botón Propuesta Comercial y Firma (Icon Only) */}
                            <TouchableOpacity
                              onPress={() => router.push(`/proposals/${budget.id}` as any)}
                              style={[styles.iconBtn, styles.iconBtnProposal]}
                              testID={`budget-proposal-${budget.id}`}
                              accessibilityLabel={`Ver propuesta y firma de ${budget.title}`}
                              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            >
                              <Ionicons name="document-text-outline" size={17} color={Colors.primary} />
                            </TouchableOpacity>

                            {/* 3. Botón Guardar Plantilla (Icon Only) */}
                            {roleConfig.canEditBudgets && (
                              <TouchableOpacity
                                onPress={() => handleSaveBudgetAsTemplate(budget)}
                                style={styles.iconBtn}
                                testID={`budget-save-template-${budget.id}`}
                                accessibilityLabel={`Guardar ${budget.title} como plantilla`}
                                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                              >
                                <Ionicons name="copy-outline" size={17} color={Colors.textSecondary} />
                              </TouchableOpacity>
                            )}

                            {/* 4. Botón Eliminar (Icon Only con Modal Seguro) */}
                            {roleConfig.canEditBudgets && (
                              <TouchableOpacity
                                onPress={() => setDeleteConfirmBudget(budget)}
                                style={[styles.iconBtn, styles.iconBtnDelete]}
                                testID={`budget-delete-${budget.id}`}
                                accessibilityLabel={`Eliminar ${budget.title}`}
                                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                              >
                                <Ionicons name="trash-outline" size={17} color={Colors.danger} />
                              </TouchableOpacity>
                            )}

                            {/* 5. Botón Más Opciones / Menú (Icon Only) */}
                            <TouchableOpacity
                              onPress={() => setActionMenuBudget(budget)}
                              style={styles.iconBtn}
                              testID={`budget-options-${budget.id}`}
                              accessibilityLabel="Más opciones del presupuesto"
                              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            >
                              <Ionicons name="ellipsis-vertical" size={17} color={Colors.textSecondary} />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </TouchableOpacity>
                    </ContextMenu.Trigger>

                    <ContextMenu.Content>
                      <ContextMenu.Item
                        key="edit"
                        onSelect={() => router.push(`/budgets/${budget.id}` as any)}
                      >
                        <ContextMenu.ItemTitle>Editar Partidas</ContextMenu.ItemTitle>
                        <ContextMenu.ItemIcon ios={{ name: 'pencil' }} />
                      </ContextMenu.Item>
                      <ContextMenu.Item
                        key="proposal"
                        onSelect={() => router.push(`/proposals/${budget.id}` as any)}
                      >
                        <ContextMenu.ItemTitle>Propuesta & Firma</ContextMenu.ItemTitle>
                        <ContextMenu.ItemIcon ios={{ name: 'doc.text' }} />
                      </ContextMenu.Item>
                      {roleConfig.canEditBudgets && (
                        <ContextMenu.Item
                          key="template"
                          onSelect={() => handleSaveBudgetAsTemplate(budget)}
                        >
                          <ContextMenu.ItemTitle>Guardar como Plantilla</ContextMenu.ItemTitle>
                          <ContextMenu.ItemIcon ios={{ name: 'doc.on.doc' }} />
                        </ContextMenu.Item>
                      )}
                      {roleConfig.canEditBudgets && (
                        <ContextMenu.Item
                          key="delete"
                          destructive
                          onSelect={() => setDeleteConfirmBudget(budget)}
                        >
                          <ContextMenu.ItemTitle>Eliminar Presupuesto</ContextMenu.ItemTitle>
                          <ContextMenu.ItemIcon ios={{ name: 'trash' }} />
                        </ContextMenu.Item>
                      )}
                    </ContextMenu.Content>
                  </ContextMenu.Root>
                );
              })
            )}
          </View>
        ) : mainView === 'templates' ? (
          /* ================= VISTA DE PLANTILLAS MAESTRAS ================= */
          <View>
            {/* Barra de Acciones de Plantillas */}
            <View style={styles.budgetsActionBar}>
              <View style={styles.budgetsStatsGroup}>
                <Ionicons name="copy" size={16} color={Colors.primary} />
                <Text style={styles.budgetsStatsText}>
                  {filteredTemplates.length} {filteredTemplates.length === 1 ? 'plantilla disponible' : 'plantillas disponibles'}
                </Text>
              </View>

              {roleConfig.canEditBudgets && (
                <Button
                  label="Nueva Plantilla"
                  variant="primary"
                  size="sm"
                  icon={<Ionicons name="add" size={17} color={Colors.textInverse} />}
                  onPress={() => setCreateTemplateModalVisible(true)}
                  testID="template-add-btn"
                />
              )}
            </View>

            {/* Buscador de Plantillas */}
            <View style={styles.searchBar}>
              <Ionicons name="search" size={18} color={Colors.textMuted} />
              <TextInput
                value={templateSearch}
                onChangeText={setTemplateSearch}
                placeholder="Buscar plantilla por nombre o tipo..."
                placeholderTextColor={Colors.textMuted}
                style={styles.searchInput}
              />
              {templateSearch.length > 0 && (
                <TouchableOpacity onPress={() => setTemplateSearch('')}>
                  <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {/* Filtros por Tipo de Proyecto */}
            <SelectChip
              options={templateCategories}
              selectedValue={templateFilter}
              onSelect={setTemplateFilter}
              containerStyle={{ marginBottom: Spacing.md }}
            />

            {/* Listado de Plantillas */}
            {filteredTemplates.length === 0 ? (
              <View style={styles.emptyBudgetsBox}>
                <View style={styles.emptyBudgetsIcon}>
                  <Ionicons name="copy-outline" size={32} color={Colors.primary} />
                </View>
                <Text style={styles.emptyBudgetsTitle}>No se encontraron plantillas</Text>
                <Text style={styles.emptyBudgetsSubtitle}>
                  {templateSearch
                    ? 'No hay plantillas que coincidan con los filtros aplicados.'
                    : 'Crea plantillas maestras para agilizar la presupuestación de tus obras.'}
                </Text>
                {templateSearch ? (
                  <Button
                    label="Limpiar búsqueda"
                    variant="outline"
                    size="sm"
                    onPress={() => setTemplateSearch('')}
                    style={{ marginTop: Spacing.sm }}
                  />
                ) : roleConfig.canEditBudgets ? (
                  <Button
                    label="Crear Primera Plantilla"
                    variant="primary"
                    size="sm"
                    icon={<Ionicons name="add" size={16} color={Colors.textInverse} />}
                    onPress={() => setCreateTemplateModalVisible(true)}
                    style={{ marginTop: Spacing.sm }}
                    testID="templates-empty-add-btn"
                  />
                ) : null}
              </View>
            ) : (
              filteredTemplates.map((tpl) => {
                const totals = getTemplateTotals(tpl.id);
                const itemCount = tpl.chapters.reduce((acc, ch) => acc + ch.items.length, 0);

                return (
                  <Card key={tpl.id} style={styles.templateCard}>
                    <View style={styles.templateHeader}>
                      <View style={{ flex: 1, marginRight: Spacing.sm }}>
                        <Text style={styles.templateName}>{tpl.name}</Text>
                        <Text style={styles.templateDesc}>{tpl.description}</Text>
                      </View>
                      <View style={styles.templateBadgeRow}>
                        <Badge label={tpl.project_type} variant="secondary" />
                        <Badge
                          label={
                            tpl.tax_scheme === 'aiu'
                              ? 'AIU'
                              : tpl.tax_scheme === 'exempt'
                              ? 'Exento'
                              : 'IVA'
                          }
                          variant={tpl.tax_scheme === 'exempt' ? 'neutral' : 'primary'}
                        />
                        <Badge
                          label={tpl.is_custom ? 'Personalizada' : 'Predeterminada'}
                          variant={tpl.is_custom ? 'primary' : 'neutral'}
                        />
                      </View>
                    </View>

                    {/* Resumen de Partidas */}
                    <View style={styles.statsSummary}>
                      <Text style={styles.statsText}>
                        {tpl.chapters.length} Capítulos · {itemCount} Partidas de obra
                      </Text>
                    </View>

                    {/* Métricas Estimadas de la Plantilla */}
                    {roleConfig.canViewFinancialMargins && totals && (
                      <View style={styles.financeBox}>
                        <View style={styles.financeRow}>
                          <View style={styles.financeCol}>
                            <Text style={styles.financeLabel}>COSTO REF.</Text>
                            <Text style={styles.financeValueMuted}>
                              {formatMoney(totals.directCost)}
                            </Text>
                          </View>
                          <View style={styles.financeCol}>
                            <Text style={styles.financeLabel}>VENTA ESTIMADA</Text>
                            <Text style={styles.financeValueHighlight}>
                              {formatMoney(totals.grandTotal)}
                            </Text>
                          </View>
                          <View style={styles.financeCol}>
                            <Text style={styles.financeLabel}>MARGEN PROY.</Text>
                            <Text style={styles.financeProfit}>
                              {totals.marginPercentage}% ({formatMoney(totals.profit)})
                            </Text>
                          </View>
                        </View>
                      </View>
                    )}

                    {/* Acciones de la Plantilla */}
                    <View style={styles.templateActions}>
                      <TouchableOpacity
                        onPress={() => handleOpenNewBudget(tpl.id)}
                        style={styles.templateUseBtn}
                        testID={`template-use-${tpl.id}`}
                      >
                        <Ionicons name="calculator" size={15} color={Colors.textInverse} />
                        <Text style={styles.templateUseText}>Usar Plantilla</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => router.push(`/budgets/${tpl.id}` as any)}
                        style={styles.templateEditBtn}
                        testID={`template-edit-${tpl.id}`}
                      >
                        <Ionicons name="pencil" size={15} color={Colors.secondary} />
                        <Text style={styles.templateEditText}>Editar Partidas</Text>
                      </TouchableOpacity>

                      {tpl.is_custom && roleConfig.canEditBudgets && (
                        <TouchableOpacity
                          onPress={() => handleDeleteTemplate(tpl.id, tpl.name)}
                          style={styles.templateDeleteBtn}
                          testID={`template-delete-${tpl.id}`}
                          accessibilityLabel={`Eliminar plantilla ${tpl.name}`}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <Ionicons name="trash-outline" size={16} color={Colors.danger} />
                        </TouchableOpacity>
                      )}
                    </View>
                  </Card>
                );
              })
            )}
          </View>
        ) : (
          /* ================= VISTA DE CATÁLOGO MAESTRO ================= */
          <View>
            {/* Barra Superior de Acciones del Catálogo */}
            <View style={styles.catalogActionBar}>
              <View style={styles.catalogStatsGroup}>
                <Ionicons name="cube" size={16} color={Colors.primary} />
                <Text style={styles.catalogStatsText}>
                  {filteredCatalog.length} {filteredCatalog.length === 1 ? 'partida' : 'partidas'}
                </Text>
              </View>

              {roleConfig.canEditBudgets && (
                <Button
                  label="Nuevo Insumo"
                  variant="primary"
                  size="sm"
                  icon={<Ionicons name="add" size={17} color={Colors.textInverse} />}
                  onPress={handleOpenCreate}
                  testID="catalog-add-btn"
                />
              )}
            </View>

            {/* Buscador de Insumos */}
            <View style={styles.searchBar}>
              <Ionicons name="search" size={18} color={Colors.textMuted} />
              <TextInput
                value={catalogSearch}
                onChangeText={setCatalogSearch}
                placeholder="Buscar insumo por nombre o código..."
                placeholderTextColor={Colors.textMuted}
                style={styles.searchInput}
              />
              {catalogSearch.length > 0 && (
                <TouchableOpacity onPress={() => setCatalogSearch('')}>
                  <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {/* Filtros por Categoría */}
            <SelectChip
              options={catalogCategories}
              selectedValue={catalogFilter}
              onSelect={setCatalogFilter}
              containerStyle={{ marginBottom: Spacing.md }}
            />

            {/* Listado de Insumos */}
            {filteredCatalog.length === 0 ? (
              <View style={styles.emptyCatalogBox}>
                <View style={styles.emptyCatalogIcon}>
                  <Ionicons name="cube-outline" size={32} color={Colors.primary} />
                </View>
                <Text style={styles.emptyCatalogTitle}>No se encontraron insumos</Text>
                <Text style={styles.emptyCatalogSubtitle}>
                  {catalogSearch
                    ? 'No hay insumos o códigos que coincidan con los filtros aplicados.'
                    : 'Agrega partidas base para construir presupuestos rápidos.'}
                </Text>
                {catalogSearch ? (
                  <Button
                    label="Limpiar búsqueda"
                    variant="outline"
                    size="sm"
                    onPress={() => setCatalogSearch('')}
                    style={{ marginTop: Spacing.sm }}
                  />
                ) : roleConfig.canEditBudgets ? (
                  <Button
                    label="Crear Primer Insumo"
                    variant="primary"
                    size="sm"
                    icon={<Ionicons name="add" size={16} color={Colors.textInverse} />}
                    onPress={handleOpenCreate}
                    style={{ marginTop: Spacing.sm }}
                    testID="catalog-empty-add-btn"
                  />
                ) : null}
              </View>
            ) : (
              filteredCatalog.map((item) => (
                <Card key={item.id} style={styles.catalogCard}>
                  <View style={styles.catalogTop}>
                    <View style={{ flex: 1 }}>
                      <View style={styles.catalogCodeRow}>
                        {item.code && <Badge label={item.code} variant="secondary" />}
                        <Badge
                          label={
                            item.category === 'material'
                              ? 'Material'
                              : item.category === 'labor'
                              ? 'Mano de Obra'
                              : item.category === 'equipment'
                              ? 'Equipo'
                              : 'Subcontrato'
                          }
                          variant={item.category === 'labor' ? 'warning' : 'primary'}
                        />
                      </View>
                      <Text style={styles.catalogName}>{item.name}</Text>
                      {item.suggested_supplier && (
                        <Text style={styles.supplierText}>
                          Proveedor sugerido: {item.suggested_supplier}
                        </Text>
                      )}
                    </View>

                    {roleConfig.canViewFinancialMargins && (
                      <View style={styles.costBox}>
                        <Text style={styles.costAmount}>{formatMoney(item.unit_cost)}</Text>
                        <Text style={styles.costUnit}>/ {item.unit}</Text>
                      </View>
                    )}
                  </View>

                  {item.notes && <Text style={styles.catalogNotes}>{item.notes}</Text>}

                  {/* Acciones de Edición y Eliminación */}
                  {roleConfig.canEditBudgets && (
                    <View style={styles.catalogCardActions}>
                      <TouchableOpacity
                        onPress={() => handleOpenEdit(item)}
                        style={styles.catalogEditBtn}
                        accessibilityRole="button"
                        accessibilityLabel={`Editar ${item.name}`}
                        testID={`catalog-edit-${item.id}`}
                      >
                        <Ionicons name="create-outline" size={15} color={Colors.secondary} />
                        <Text style={styles.catalogEditBtnText}>Editar</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => handleOpenDelete(item)}
                        style={styles.catalogDeleteBtn}
                        accessibilityRole="button"
                        accessibilityLabel={`Eliminar ${item.name}`}
                        testID={`catalog-delete-${item.id}`}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons name="trash-outline" size={15} color={Colors.danger} />
                        <Text style={styles.catalogDeleteBtnText}>Eliminar</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </Card>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Modales de Creación de Presupuesto y Plantilla */}
      <CreateBudgetModal
        visible={createBudgetModalVisible}
        prefillTemplateId={prefillTemplateId}
        onClose={() => {
          setCreateBudgetModalVisible(false);
          setPrefillTemplateId(undefined);
        }}
        onCreated={handleBudgetCreated}
        testID="create-budget-modal"
      />

      <CreateTemplateModal
        visible={createTemplateModalVisible}
        onClose={() => setCreateTemplateModalVisible(false)}
        onCreated={handleTemplateCreated}
        testID="create-template-modal"
      />

      {/* Modales de Gestión de Catálogo */}
      <CatalogItemModal
        visible={itemModalVisible}
        item={selectedCatalogItem}
        onClose={() => {
          setItemModalVisible(false);
          setSelectedCatalogItem(null);
        }}
        onSave={handleSaveItem}
        canEditCost={roleConfig.canViewFinancialMargins}
        testID="catalog-item-modal"
      />

      <CatalogDeleteConfirmModal
        visible={Boolean(deleteConfirmItem)}
        item={deleteConfirmItem}
        onClose={() => setDeleteConfirmItem(null)}
        onConfirm={handleConfirmDelete}
        testID="catalog-delete-modal"
      />

      {/* Modales de Gestión de Presupuestos (Menú Rápido y Eliminación) */}
      <BudgetActionMenuModal
        visible={Boolean(actionMenuBudget)}
        budget={actionMenuBudget}
        onClose={() => setActionMenuBudget(null)}
        onEdit={(b) => router.push(`/budgets/${b.id}` as any)}
        onViewProposal={(b) => router.push(`/proposals/${b.id}` as any)}
        onSaveAsTemplate={handleSaveBudgetAsTemplate}
        onDelete={(b) => setDeleteConfirmBudget(b)}
        testID="budget-action-menu-modal"
      />

      <BudgetDeleteConfirmModal
        visible={Boolean(deleteConfirmBudget)}
        budget={deleteConfirmBudget}
        onClose={() => setDeleteConfirmBudget(null)}
        onConfirm={handleConfirmDeleteBudget}
        testID="budget-delete-confirm-modal"
      />

      {/* Feedback Toast no bloqueante */}
      <Toast
        visible={toastVisible}
        message={toastMessage}
        type={toastType}
        onDismiss={() => setToastVisible(false)}
        testID="catalog-toast"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: Radii.md,
    gap: 6,
  },
  segmentBtnActive: {
    backgroundColor: Colors.primaryLight,
  },
  segmentBtnText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.textMuted,
  },
  segmentBtnTextActive: {
    color: Colors.primaryHover,
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: 40,
  },
  budgetCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.xs,
  },
  budgetTitle: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.text,
  },
  clientSubtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  clientSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontSize: 12,
  },
  bulletSeparator: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  versionChipText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
    fontSize: 11,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'flex-end',
  },
  scopeStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: Spacing.xs + 2,
  },
  scopeText: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
  },
  statsSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  statsText: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  versionText: {
    ...Typography.caption,
    color: Colors.primaryHover,
    fontWeight: '700',
  },
  financeBox: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  financeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  financeCol: {
    flex: 1,
  },
  financeLabel: {
    ...Typography.caption,
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
    marginBottom: 2,
  },
  financeValueMuted: {
    ...Typography.body,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  financeValueHighlight: {
    ...Typography.bodyBold,
    fontSize: 14,
    color: Colors.primaryHover,
  },
  financeProfit: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.successDark,
  },
  profitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.xs + 2,
    marginTop: 2,
  },
  cardHintGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  cardHintText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textMuted,
  },
  iconButtonsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnProposal: {
    backgroundColor: Colors.primaryLight,
    borderColor: '#BFDBFE',
  },
  iconBtnDelete: {
    backgroundColor: Colors.dangerLight,
    borderColor: '#FECACA',
  },
  maskedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: 4,
  },
  maskedText: {
    ...Typography.caption,
    color: Colors.infoHover,
    fontWeight: '600',
    flex: 1,
  },
  cardActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
  },
  outlineActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.borderMedium,
    gap: 6,
  },
  outlineActionText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.secondary,
  },
  primaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    gap: 6,
  },
  primaryActionText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.textInverse,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    minHeight: 48,
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...Typography.body,
    color: Colors.text,
    borderWidth: 0,
    backgroundColor: 'transparent',
    paddingVertical: 0,
    ...(Platform.OS === 'web'
      ? ({ outlineStyle: 'none', outlineWidth: 0, boxShadow: 'none' } as any)
      : {}),
  },
  catalogCard: {
    marginBottom: Spacing.sm,
  },
  catalogTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  catalogCodeRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 4,
  },
  catalogName: {
    ...Typography.bodyBold,
    color: Colors.text,
    fontSize: 14,
  },
  supplierText: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  costBox: {
    alignItems: 'flex-end',
    marginLeft: Spacing.sm,
  },
  costAmount: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  costUnit: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  catalogNotes: {
    ...Typography.caption,
    color: Colors.textSecondary,
    backgroundColor: Colors.surfaceSubtle,
    padding: Spacing.xs + 2,
    borderRadius: Radii.sm,
    marginTop: Spacing.xs,
  },
  catalogActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
    paddingVertical: 2,
  },
  catalogStatsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  catalogStatsText: {
    ...Typography.caption,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.secondary,
  },
  catalogCardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
    marginTop: Spacing.sm,
  },
  catalogEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 38,
  },
  catalogEditBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.secondary,
  },
  catalogDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FECACA',
    minHeight: 38,
  },
  catalogDeleteBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.dangerDark,
  },
  emptyCatalogBox: {
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginVertical: Spacing.md,
    gap: 6,
  },
  emptyCatalogIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  emptyCatalogTitle: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
    fontWeight: '800',
  },
  emptyCatalogSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 17,
  },
  budgetsActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
    paddingVertical: 2,
  },
  budgetsStatsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  budgetsStatsText: {
    ...Typography.caption,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.secondary,
  },
  emptyBudgetsBox: {
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginVertical: Spacing.md,
    gap: 6,
  },
  emptyBudgetsIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  emptyBudgetsTitle: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
    fontWeight: '800',
  },
  emptyBudgetsSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 17,
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.xs + 2,
    marginTop: Spacing.xs + 2,
  },
  templateSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 38,
  },
  templateSaveText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.secondary,
  },
  deleteBudgetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FECACA',
    minHeight: 38,
  },
  deleteBudgetText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.dangerDark,
  },
  templateCard: {
    marginBottom: Spacing.md,
  },
  templateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.xs,
  },
  templateName: {
    ...Typography.title,
    color: Colors.text,
  },
  templateDesc: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  templateBadgeRow: {
    gap: 4,
    alignItems: 'flex-end',
  },
  templateActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
  },
  templateUseBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    gap: 6,
  },
  templateUseText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.textInverse,
  },
  templateEditBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.borderMedium,
    gap: 6,
  },
  templateEditText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.secondary,
  },
  templateDeleteBtn: {
    minHeight: 44,
    width: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
