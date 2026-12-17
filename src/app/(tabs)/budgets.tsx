// src/app/(tabs)/budgets.tsx
// Tab 2: Constructor de Presupuestos (IVA/AIU) y Catálogo Maestro de Insumos.
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Platform, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing } from '@/theme/tokens';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Toast } from '@/components/ui/Toast';
import { SelectChip } from '@/components/ui/SelectChip';
import { DataTablePaginationFooter } from '@/components/ui/DataTablePaginationFooter';
import { CatalogItemModal } from '@/features/catalog/components/CatalogItemModal';
import { CatalogDeleteConfirmModal } from '@/features/catalog/components/CatalogDeleteConfirmModal';
import { CreateBudgetModal } from '@/features/budgets/components/CreateBudgetModal';
import { CreateTemplateModal } from '@/features/budgets/components/CreateTemplateModal';
import { BudgetActionMenuModal } from '@/features/budgets/components/BudgetActionMenuModal';
import { BudgetDeleteConfirmModal } from '@/features/budgets/components/BudgetDeleteConfirmModal';
import { BudgetCard } from '@/features/budgets/components/BudgetCard';
import { BudgetsDataTable } from '@/features/budgets/components/BudgetsDataTable';
import { useBudgetsScreen } from '@/features/budgets';
import { budgetsStyles as styles } from '@/features/budgets/components/budgets-styles';
import { formatMoney } from '@/lib/budget-math';

export default function BudgetsScreen() {
  const { router, budgets, templates, getTemplateTotals, catalogItems, seedCatalogDefaults, canViewQuotes, canManageQuotes, canViewMargins, canEditBudgets, canManageCatalog, mainView, setMainView, budgetSearch, setBudgetSearch, budgetViewMode, setBudgetViewMode, budgetPage, setBudgetPage, budgetLimit, setBudgetLimit, catalogFilter, setCatalogFilter, catalogSearch, setCatalogSearch, catalogLimit, setCatalogLimit, totalCatalogPages, safeCatalogPage, setCatalogPage, pagedCatalog, createBudgetModalVisible, setCreateBudgetModalVisible, prefillTemplateId, setPrefillTemplateId, createTemplateModalVisible, setCreateTemplateModalVisible, templateSearch, setTemplateSearch, templateFilter, setTemplateFilter, itemModalVisible, setItemModalVisible, selectedCatalogItem, setSelectedCatalogItem, deleteConfirmItem, setDeleteConfirmItem, detailCatalogItem, setDetailCatalogItem, actionMenuBudget, setActionMenuBudget, deleteConfirmBudget, setDeleteConfirmBudget, toastVisible, setToastVisible, toastMessage, toastType, showToast, handleOpenNewBudget, handleBudgetCreated, handleTemplateCreated, handleSaveBudgetAsTemplate, handleConfirmDeleteBudget, handleDeleteTemplate, handleOpenCreate, handleOpenEdit, handleOpenDelete, handleSaveItem, handleConfirmDelete, catalogCategories, templateCategories, filteredCatalog, filteredBudgets, totalBudgetPages, safeBudgetPage, pagedBudgets, filteredTemplates } = useBudgetsScreen();
  return (
    <View style={styles.container}>
       {/* Selector Superior: Presupuestos vs Plantillas */}
       {mainView !== 'catalog' ? <View style={styles.segmentContainer}>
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

       </View> : null}
 
       <ScrollView contentContainerStyle={[styles.scrollContent, mainView === 'catalog' && styles.catalogScrollContent]} showsVerticalScrollIndicator={false}>
        {mainView === 'budgets' ? (
          /* ================= VISTA DE PRESUPUESTOS ================= */
          <View>
            {/* Barra de Acciones de Presupuestos */}
            <View style={styles.budgetsActionBar}>
              <View style={styles.budgetsStatsGroup}>
                <Ionicons name="calculator" size={16} color={Colors.primary} />
                <Text style={styles.budgetsStatsText}>
                  {filteredBudgets.length}{' '}
                  {filteredBudgets.length === 1 ? 'presupuesto' : 'presupuestos'}
                </Text>
              </View>

              <View style={styles.budgetsActionRight}>
                <View style={styles.viewToggleGroup}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setBudgetViewMode('cards')}
                    style={[
                      styles.viewToggleBtn,
                      budgetViewMode === 'cards' && styles.viewToggleBtnActive,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Ver presupuestos en tarjetas"
                    testID="budgets-view-cards"
                  >
                    <Ionicons
                      name="grid-outline"
                      size={14}
                      color={budgetViewMode === 'cards' ? Colors.textInverse : Colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.viewToggleText,
                        budgetViewMode === 'cards' && styles.viewToggleTextActive,
                      ]}
                    >
                      Tarjetas
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setBudgetViewMode('list')}
                    style={[
                      styles.viewToggleBtn,
                      budgetViewMode === 'list' && styles.viewToggleBtnActive,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Ver presupuestos en tabla"
                    testID="budgets-view-list"
                  >
                    <Ionicons
                      name="list-outline"
                      size={14}
                      color={budgetViewMode === 'list' ? Colors.textInverse : Colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.viewToggleText,
                        budgetViewMode === 'list' && styles.viewToggleTextActive,
                      ]}
                    >
                      Lista
                    </Text>
                  </TouchableOpacity>
                </View>

                {canEditBudgets && (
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
            </View>

            {/* Buscador de Presupuestos */}
            <View style={styles.searchBar}>
              <Ionicons name="search" size={18} color={Colors.textMuted} />
              <TextInput
                value={budgetSearch}
                onChangeText={(text) => {
                  setBudgetSearch(text);
                  setBudgetPage(1);
                }}
                placeholder="Buscar por título, cliente, esquema o estado..."
                placeholderTextColor={Colors.textMuted}
                style={styles.searchInput}
                testID="budgets-search-input"
              />
              {budgetSearch.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setBudgetSearch('');
                    setBudgetPage(1);
                  }}
                  accessibilityLabel="Limpiar búsqueda de presupuestos"
                >
                  <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {filteredBudgets.length === 0 ? (
              <View style={styles.emptyBudgetsBox}>
                <View style={styles.emptyBudgetsIcon}>
                  <Ionicons
                    name={budgetSearch.trim() ? 'search-outline' : 'calculator-outline'}
                    size={32}
                    color={Colors.primary}
                  />
                </View>
                <Text style={styles.emptyBudgetsTitle}>
                  {budgetSearch.trim()
                    ? 'No se encontraron presupuestos'
                    : 'No hay presupuestos activos'}
                </Text>
                <Text style={styles.emptyBudgetsSubtitle}>
                  {budgetSearch.trim()
                    ? `No hay presupuestos que coincidan con "${budgetSearch.trim()}".`
                    : 'Crea cotizaciones personalizadas o inicia desde una plantilla base de obra.'}
                </Text>
                {budgetSearch.trim() ? (
                  <Button
                    label="Limpiar búsqueda"
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      setBudgetSearch('');
                      setBudgetPage(1);
                    }}
                    style={{ marginTop: Spacing.sm }}
                  />
                ) : (
                  canEditBudgets && (
                    <Button
                      label="Crear Primer Presupuesto"
                      variant="primary"
                      size="sm"
                      icon={<Ionicons name="add" size={16} color={Colors.textInverse} />}
                      onPress={() => handleOpenNewBudget()}
                      style={{ marginTop: Spacing.sm }}
                      testID="budgets-empty-add-btn"
                    />
                  )
                )}
              </View>
            ) : budgetViewMode === 'list' ? (
              <BudgetsDataTable
                budgets={pagedBudgets}
                page={safeBudgetPage}
                limit={budgetLimit}
                total={filteredBudgets.length}
                totalPages={totalBudgetPages}
                canEdit={canEditBudgets}
                onPress={(b) => router.push(`/budgets/${b.id}` as any)}
                onEdit={(b) => router.push(`/budgets/${b.id}` as any)}
                onViewProposal={(b) => router.push(`/proposals/${b.id}` as any)}
                onSaveAsTemplate={handleSaveBudgetAsTemplate}
                onDelete={(b) => setDeleteConfirmBudget(b)}
                onOpenMenu={(b) => setActionMenuBudget(b)}
                onPageChange={(nextPage) => setBudgetPage(nextPage)}
                onLimitChange={(nextLimit) => {
                  setBudgetLimit(nextLimit);
                  setBudgetPage(1);
                }}
              />
            ) : (
              filteredBudgets.map((budget) => (
                <BudgetCard
                  key={budget.id}
                  budget={budget}
                  onPress={(b) => router.push(`/budgets/${b.id}` as any)}
                  onLongPress={(b) => setActionMenuBudget(b)}
                  onEdit={(b) => router.push(`/budgets/${b.id}` as any)}
                  onViewProposal={(b) => router.push(`/proposals/${b.id}` as any)}
                  onSaveAsTemplate={handleSaveBudgetAsTemplate}
                  onDelete={(b) => setDeleteConfirmBudget(b)}
                  onOpenMenu={(b) => setActionMenuBudget(b)}
                />
              ))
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

              {canEditBudgets && (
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
                ) : canEditBudgets ? (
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

                    {/* Resumen de Ítems */}
                    <View style={styles.statsSummary}>
                      <Text style={styles.statsText}>
                        {tpl.chapters.length} Secciones · {itemCount} Ítems de obra
                      </Text>
                    </View>

                    {/* Métricas Estimadas de la Plantilla */}
                    {canViewMargins && totals && (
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
                        <Text style={styles.templateEditText}>Editar Ítems</Text>
                      </TouchableOpacity>

                      {tpl.is_custom && canEditBudgets && (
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
           <View style={styles.catalogView}>
             {/* Barra Superior de Acciones del Catálogo */}
            <View style={styles.catalogActionBar}>
              <View style={styles.catalogStatsGroup}>
                <Ionicons name="cube" size={16} color={Colors.primary} />
                <Text style={styles.catalogStatsText}>
                  {filteredCatalog.length} {filteredCatalog.length === 1 ? 'ítem' : 'ítems'}
                </Text>
              </View>

              {canManageCatalog && (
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
                    : 'Agrega ítems base para construir presupuestos rápidos.'}
                </Text>
                {catalogSearch ? (
                  <Button
                    label="Limpiar búsqueda"
                    variant="outline"
                    size="sm"
                    onPress={() => setCatalogSearch('')}
                    style={{ marginTop: Spacing.sm }}
                  />
                ) : canEditBudgets ? (
                  <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm, flexWrap: 'wrap', justifyContent: 'center' }}>
                    {canManageCatalog && <Button
                      label="Crear Primer Insumo"
                      variant="primary"
                      size="sm"
                      icon={<Ionicons name="add" size={16} color={Colors.textInverse} />}
                      onPress={handleOpenCreate}
                      testID="catalog-empty-add-btn"
                    />}
                    <Button
                      label="Cargar Catálogo Base"
                      variant="outline"
                      size="sm"
                      icon={<Ionicons name="download-outline" size={16} color={Colors.primary} />}
                      onPress={() => {
                        void seedCatalogDefaults().then(() => {
                          showToast('Catálogo base cargado en el servidor', 'success');
                        });
                      }}
                      testID="catalog-seed-defaults-btn"
                    />
                  </View>
                ) : null}
              </View>
             ) : (
               <View style={styles.catalogTableWrap} testID="catalog-items-datatable">
                 <ScrollView
                   horizontal
                   showsHorizontalScrollIndicator={false}
                   style={{ width: '100%' }}
                   contentContainerStyle={{ minWidth: '100%' }}
                 >
                   <View style={styles.catalogTable}>
                     <View style={[styles.catalogTableRow, styles.catalogTableHeader]}>
                       <Text style={[styles.catalogTableHeaderText, styles.catalogCodeColumn]}>Código</Text>
                       <Text style={[styles.catalogTableHeaderText, styles.catalogNameColumn]}>Insumo</Text>
                       <Text style={[styles.catalogTableHeaderText, styles.catalogCategoryColumn]}>Categoría</Text>
                       <Text style={[styles.catalogTableHeaderText, styles.catalogSupplierColumn]}>Proveedor</Text>
                       <Text style={[styles.catalogTableHeaderText, styles.catalogUnitColumn]}>Unidad</Text>
                       {canViewMargins ? (
                         <Text style={[styles.catalogTableHeaderText, styles.catalogCostColumn]}>Costo</Text>
                       ) : null}
                       {canEditBudgets ? (
                         <Text style={[styles.catalogTableHeaderText, styles.catalogActionsColumn]}>Acciones</Text>
                       ) : null}
                     </View>
                     {pagedCatalog.map((item, index) => (
                       <TouchableOpacity
                         key={item.id}
                         activeOpacity={0.8}
                         onPress={() => setDetailCatalogItem(item)}
                         style={[styles.catalogTableRow, index % 2 === 1 && styles.catalogTableRowAlt]}
                         testID={`catalog-row-${item.id}`}
                       >
                         <Text style={[styles.catalogTableText, styles.catalogCodeColumn]}>{item.code || '—'}</Text>
                         <View style={styles.catalogNameColumn}>
                           <Text numberOfLines={1} style={styles.catalogTableName}>{item.name}</Text>
                           {item.notes ? <Text numberOfLines={1} style={styles.catalogTableNote}>{item.notes}</Text> : null}
                         </View>
                         <Text style={[styles.catalogTableText, styles.catalogCategoryColumn]}>
                           {item.category === 'material' ? 'Material' : item.category === 'labor' ? 'Mano de obra' : item.category === 'equipment' ? 'Equipo' : 'Subcontrato'}
                         </Text>
                         <Text numberOfLines={1} style={[styles.catalogTableText, styles.catalogSupplierColumn]}>{item.suggested_supplier || '—'}</Text>
                         <Text style={[styles.catalogTableText, styles.catalogUnitColumn]}>{item.unit}</Text>
                         {canViewMargins ? (
                           <Text style={[styles.catalogTableText, styles.catalogCostColumn]}>{formatMoney(item.unit_cost)}</Text>
                         ) : null}
                         {canManageCatalog ? (
                           <View style={[styles.catalogActionsColumn, styles.catalogTableActions]}>
                             <TouchableOpacity onPress={(event) => { event.stopPropagation(); handleOpenEdit(item); }} style={styles.catalogTableAction} testID={`catalog-edit-${item.id}`}>
                               <Ionicons name="create-outline" size={18} color={Colors.secondary} />
                             </TouchableOpacity>
                             <TouchableOpacity onPress={(event) => { event.stopPropagation(); handleOpenDelete(item); }} style={styles.catalogTableAction} testID={`catalog-delete-${item.id}`}>
                               <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                             </TouchableOpacity>
                           </View>
                         ) : null}
                       </TouchableOpacity>
                     ))}
                   </View>
                 </ScrollView>
                 <DataTablePaginationFooter
                   page={safeCatalogPage}
                   limit={catalogLimit}
                   total={filteredCatalog.length}
                   totalPages={totalCatalogPages}
                   itemLabelSingular="insumo"
                   itemLabelPlural="insumos"
                   testIDPrefix="catalog"
                   onPageChange={setCatalogPage}
                   onLimitChange={setCatalogLimit}
                 />
               </View>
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

       <Modal
         visible={!!detailCatalogItem}
         transparent
         animationType="fade"
         onRequestClose={() => setDetailCatalogItem(null)}
       >
         <View style={styles.catalogDetailOverlay}>
           <View style={styles.catalogDetailModal} testID="catalog-item-detail-modal">
             <View style={styles.catalogDetailHeader}>
               <Text style={styles.catalogDetailTitle}>Detalle del insumo</Text>
               <TouchableOpacity onPress={() => setDetailCatalogItem(null)} style={styles.catalogDetailClose}>
                 <Ionicons name="close" size={22} color={Colors.textSecondary} />
               </TouchableOpacity>
             </View>
             {detailCatalogItem ? (
               <ScrollView contentContainerStyle={styles.catalogDetailContent}>
                 <Text style={styles.catalogDetailName}>{detailCatalogItem.name}</Text>
                 <Text style={styles.catalogDetailCategory}>{detailCatalogItem.category === 'material' ? 'Material' : detailCatalogItem.category === 'labor' ? 'Mano de obra' : detailCatalogItem.category === 'equipment' ? 'Equipo' : 'Subcontrato'}</Text>
                 <Text style={styles.catalogDetailLabel}>Código</Text>
                 <Text style={styles.catalogDetailValue}>{detailCatalogItem.code || 'Sin código'}</Text>
                 <Text style={styles.catalogDetailLabel}>Proveedor sugerido</Text>
                 <Text style={styles.catalogDetailValue}>{detailCatalogItem.suggested_supplier || 'Sin proveedor sugerido'}</Text>
                 <Text style={styles.catalogDetailLabel}>Unidad</Text>
                 <Text style={styles.catalogDetailValue}>{detailCatalogItem.unit}</Text>
                 {canViewMargins ? <><Text style={styles.catalogDetailLabel}>Costo unitario</Text><Text style={styles.catalogDetailCost}>{formatMoney(detailCatalogItem.unit_cost)}</Text></> : null}
                 {detailCatalogItem.notes ? <><Text style={styles.catalogDetailLabel}>Notas</Text><Text style={styles.catalogDetailValue}>{detailCatalogItem.notes}</Text></> : null}
               </ScrollView>
             ) : null}
           </View>
         </View>
       </Modal>

       {/* Modales de Gestión de Catálogo */}
       <CatalogItemModal
        visible={itemModalVisible}
        item={selectedCatalogItem}
        onClose={() => {
          setItemModalVisible(false);
          setSelectedCatalogItem(null);
        }}
        onSave={handleSaveItem}
        canEditCost={canViewMargins}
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

