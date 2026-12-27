// src/features/costing/components/CostingModals.tsx
import React from 'react';
import { ActivityIndicator, Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { SelectChip } from '@/components/ui/SelectChip';
import { useClientOptions } from '../hooks/use-client-options';
import {
  findBudgetChapterByCostingName,
  findBudgetItemById,
} from '../transfer-budget';
import {
  ExpenseCostFields,
  type ExpenseCostValues,
} from './ExpenseCostFields';
import { formatMoney } from '@/lib/budget-math';
import { Colors, Spacing } from '@/theme/tokens';
import type { ExpenseCategory } from '../store';
import type { useCostingScreen } from '../hooks/use-costing-screen';
import { costingStyles as styles } from './costing-styles';

const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  material: 'Material',
  labor: 'Mano de Obra',
  equipment: 'Equipo',
  subcontract: 'Subcontrato',
};
const EXPENSE_CATEGORY_OPTIONS = (Object.keys(EXPENSE_CATEGORY_LABELS) as ExpenseCategory[]).map((value) => ({ value, label: EXPENSE_CATEGORY_LABELS[value] }));
const isProtectedReceiptPath = (uri: string) => uri.startsWith('/crm/') || uri.startsWith('/designs/');

export function CostingModals({ costing }: { costing: ReturnType<typeof useCostingScreen> }) {
  const { projects, activeProjectId, setActiveProjectId, fetchProjects, activeProject, projectsLoading, projectsError, budgets, linkedBudget, linkedBudgetIds, canManageCosting, canViewMargins, selectedReceipt, setSelectedReceipt, projectSelectorVisible, projectSearch, setProjectSearch, createProjectVisible, setCreateProjectVisible, createChapterVisible, setCreateChapterVisible, selectedExpense, setSelectedExpense, editingExpense, setEditingExpense, expenseToDelete, setExpenseToDelete, editConcept, setEditConcept, editQuantity, setEditQuantity, editUnit, setEditUnit, editUnitPrice, setEditUnitPrice, editTaxEnabled, setEditTaxEnabled, editTaxPercentage, setEditTaxPercentage, editVendor, setEditVendor, editCategory, setEditCategory, editChapterId, setEditChapterId, editBudgetItemId, setEditBudgetItemId, editNotes, setEditNotes, editReceiptPhoto, isPickingEditReceipt, editExpenseError, deleteExpenseError, isSavingExpense, isDeletingExpense, newProjectName, setNewProjectName, newProjectAddress, setNewProjectAddress, newProjectClient, setNewProjectClient, newProjectBudgetId, setNewProjectBudgetId, newProjectInitialBudget, setNewProjectInitialBudget, createProjectError, isSavingProject, newChapterName, setNewChapterName, newChapterBaseCost, setNewChapterBaseCost, createChapterError, setCreateChapterError, isSavingChapter, openCreateProjectModal, handleCreateProject, handleCreateChapter, chapterNameById, filteredProjects, closeProjectSelector, chapterOptions, openExpenseEdit, handleReplaceEditReceipt, requestDeleteExpense, handleSaveExpenseEdit, handleConfirmDeleteExpense } = costing;
  const clientOptions = useClientOptions(createProjectVisible, newProjectClient);
  const budgetOptions = budgets
    .filter((b) => !linkedBudgetIds.has(b.id) && (b.status === 'approved' || b.status === 'frozen'))
    .map((b) => ({ value: b.id, label: b.client_name ? `${b.title} · ${b.client_name}` : b.title }));

  const editChapterName = editingExpense ? chapterNameById.get(editChapterId) ?? '' : '';
  const editBudgetChapter = linkedBudget
    ? findBudgetChapterByCostingName(linkedBudget.chapters, editChapterName)
    : undefined;
  const editBudgetItemOptions = [
    { value: '', label: 'Sin partida asignada' },
    ...(editBudgetChapter?.items ?? []).map((item) => ({
      value: item.id,
      label: item.code ? `${item.code} · ${item.description}` : item.description,
    })),
  ];
  const selectedExpenseBudgetItem = selectedExpense?.budget_item_id
    ? findBudgetItemById(linkedBudget, selectedExpense.budget_item_id)
    : undefined;

  const handleEditCostChange = (patch: Partial<ExpenseCostValues>) => {
    if (patch.quantity !== undefined) setEditQuantity(patch.quantity);
    if (patch.unit !== undefined) setEditUnit(patch.unit);
    if (patch.unitPrice !== undefined) setEditUnitPrice(patch.unitPrice);
    if (patch.taxEnabled !== undefined) setEditTaxEnabled(patch.taxEnabled);
    if (patch.taxPercentage !== undefined) setEditTaxPercentage(patch.taxPercentage);
  };
  return (
    <>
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
            <AuthenticatedImage
              uri={selectedReceipt}
              requiresAuth={isProtectedReceiptPath(selectedReceipt)}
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
        onRequestClose={closeProjectSelector}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard} testID="costing-project-selector-modal">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seleccionar Obra</Text>
              <TouchableOpacity
                onPress={closeProjectSelector}
                style={styles.modalCloseBtn}
                testID="costing-project-selector-close-btn"
                accessibilityLabel="Cerrar selector de obras"
              >
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {projects.length > 0 && (
              <Input
                placeholder="Buscar por obra, dirección o cliente..."
                value={projectSearch}
                onChangeText={setProjectSearch}
                autoCorrect={false}
                returnKeyType="search"
                testID="costing-project-search-input"
                containerStyle={styles.projectSearchContainer}
                leftAccessory={<Ionicons name="search" size={18} color={Colors.textMuted} />}
                rightAccessory={
                  projectSearch.length > 0 ? (
                    <TouchableOpacity
                      onPress={() => setProjectSearch('')}
                      style={styles.searchClearBtn}
                      testID="costing-project-search-clear-btn"
                      accessibilityLabel="Limpiar búsqueda de obras"
                    >
                      <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                    </TouchableOpacity>
                  ) : undefined
                }
              />
            )}

            <ScrollView
              style={styles.projectListScroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {projects.length === 0 ? (
                <Text style={styles.emptyModalText}>
                  No hay obras registradas aún. Crea una nueva obra para iniciar el control de costos.
                </Text>
              ) : filteredProjects.length === 0 ? (
                <View style={styles.emptySearchBox} testID="costing-project-search-empty">
                  <Ionicons name="search-outline" size={28} color={Colors.textMuted} />
                  <Text style={styles.emptyModalText}>
                    No hay obras que coincidan con &quot;{projectSearch.trim()}&quot;.
                  </Text>
                  <Button
                    label="Limpiar búsqueda"
                    variant="outline"
                    size="sm"
                    onPress={() => setProjectSearch('')}
                    testID="costing-project-search-reset-btn"
                  />
                </View>
              ) : (
                filteredProjects.map((p) => {
                  const isSelected = p.id === activeProjectId;
                  return (
                    <TouchableOpacity
                      key={p.id}
                      onPress={() => {
                        setActiveProjectId(p.id);
                        closeProjectSelector();
                      }}
                      style={[styles.projectOption, isSelected && styles.projectOptionActive]}
                      testID={`costing-project-option-${p.id}`}
                      accessibilityLabel={`Seleccionar obra ${p.name}`}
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

            {canManageCosting && (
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
              {clientOptions.available ? (
                <SearchableSelect
                  label="Cliente"
                  options={clientOptions.options}
                  value={clientOptions.selected}
                  placeholder="Busca y selecciona un cliente"
                  onChange={(id) =>
                    setNewProjectClient(clientOptions.options.find((o) => o.value === id)?.label ?? '')
                  }
                  testID="create-project-client-select"
                />
              ) : (
                <Input
                  label="Cliente"
                  placeholder="Ej. Arq. Mariana Silva"
                  value={newProjectClient}
                  onChangeText={setNewProjectClient}
                  testID="create-project-client-input"
                />
              )}

              {budgetOptions.length > 0 && (
                <SearchableSelect
                  label="Vincular presupuesto (opcional)"
                  options={budgetOptions}
                  value={newProjectBudgetId}
                  placeholder="Sin presupuesto · busca por título o cliente"
                  onChange={(id) => {
                    setNewProjectBudgetId(id);
                    const picked = budgets.find((b) => b.id === id);
                    if (picked && !newProjectClient.trim() && picked.client_name) {
                      setNewProjectClient(picked.client_name);
                    }
                  }}
                  testID="create-project-budget-select"
                />
              )}
              {newProjectBudgetId ? (
                <TouchableOpacity
                  onPress={() => setNewProjectBudgetId('')}
                  style={{ minHeight: 48, justifyContent: 'center' }}
                  accessibilityRole="button"
                  accessibilityLabel="Quitar presupuesto vinculado"
                  testID="create-project-budget-none"
                >
                  <Text style={{ color: Colors.primaryHover, fontWeight: '700' }}>Quitar presupuesto vinculado</Text>
                </TouchableOpacity>
              ) : null}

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

      {/* Modal Detalle de Gasto */}
      <Modal
        visible={Boolean(selectedExpense)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedExpense(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard} testID="costing-expense-detail-modal">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Detalle del Gasto</Text>
              <TouchableOpacity
                onPress={() => setSelectedExpense(null)}
                style={styles.modalCloseBtn}
                testID="expense-detail-close-btn"
              >
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {selectedExpense && (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.expenseDetailScroll}
              >
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setSelectedReceipt(selectedExpense.receipt_url)}
                  style={styles.expenseDetailImageBox}
                  testID="expense-detail-receipt-btn"
                  accessibilityLabel="Ampliar comprobante del gasto"
                >
                  <AuthenticatedImage
                    uri={selectedExpense.receipt_url}
                    requiresAuth={isProtectedReceiptPath(selectedExpense.receipt_url)}
                    style={styles.expenseDetailImage}
                    resizeMode="cover"
                  />
                  <View style={styles.expenseDetailZoom}>
                    <Ionicons name="expand-outline" size={14} color={Colors.textInverse} />
                    <Text style={styles.expenseDetailZoomText}>Ver comprobante</Text>
                  </View>
                </TouchableOpacity>

                <Text style={styles.expenseDetailConcept}>{selectedExpense.concept}</Text>

                <View style={styles.expenseDetailBadgeRow}>
                  <Badge
                    label={EXPENSE_CATEGORY_LABELS[selectedExpense.category]}
                    variant="neutral"
                    size="sm"
                  />
                  <Badge
                    label={chapterNameById.get(selectedExpense.chapter_id) ?? 'Sin sección'}
                    variant="primary"
                    size="sm"
                  />
                </View>

                {selectedExpenseBudgetItem ? (
                  <View
                    style={styles.expenseDetailLinkedItem}
                    testID="expense-detail-budget-item"
                  >
                    <Ionicons name="pricetag-outline" size={14} color={Colors.info} />
                    <Text style={styles.expenseDetailLinkedItemText} numberOfLines={2}>
                      Partida: {selectedExpenseBudgetItem.description}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.expenseDetailGrid}>
                  <View style={styles.expenseDetailCol}>
                    <Text style={styles.expenseDetailLabel}>Monto</Text>
                    <Text style={styles.expenseDetailValue}>
                      {canViewMargins
                        ? formatMoney(selectedExpense.amount)
                        : 'Restringido'}
                    </Text>
                  </View>
                  <View style={styles.expenseDetailCol}>
                    <Text style={styles.expenseDetailLabel}>Fecha</Text>
                    <Text style={styles.expenseDetailValue}>{selectedExpense.date}</Text>
                  </View>
                  <View style={styles.expenseDetailCol}>
                    <Text style={styles.expenseDetailLabel}>Proveedor</Text>
                    <Text style={styles.expenseDetailValue}>{selectedExpense.vendor}</Text>
                  </View>
                  <View style={styles.expenseDetailCol}>
                    <Text style={styles.expenseDetailLabel}>Registrado por</Text>
                    <Text style={styles.expenseDetailValue}>{selectedExpense.registered_by}</Text>
                  </View>
                </View>

                {selectedExpense.notes ? (
                  <View style={styles.expenseDetailNotesBox}>
                    <Text style={styles.expenseDetailLabel}>Notas</Text>
                    <Text style={styles.expenseDetailNotes}>{selectedExpense.notes}</Text>
                  </View>
                ) : null}
              </ScrollView>
            )}

            <View style={styles.modalFooter}>
              <Button
                label="Cerrar"
                variant="outline"
                onPress={() => setSelectedExpense(null)}
                testID="expense-detail-close-footer-btn"
                style={{ flex: 1 }}
              />
              {canManageCosting && selectedExpense && (
                <Button
                  label="Editar"
                  onPress={() => openExpenseEdit(selectedExpense)}
                  testID="expense-detail-edit-btn"
                  icon={<Ionicons name="pencil" size={16} color={Colors.textInverse} />}
                  style={{ flex: 1 }}
                />
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Editar Gasto */}
      <Modal
        visible={Boolean(editingExpense)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingExpense(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard} testID="costing-expense-edit-modal">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Editar Gasto</Text>
              <TouchableOpacity
                onPress={() => setEditingExpense(null)}
                style={styles.modalCloseBtn}
                testID="expense-edit-close-btn"
              >
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {editExpenseError && (
              <View style={styles.errorBanner} testID="expense-edit-error">
                <Ionicons name="alert-circle" size={16} color={Colors.danger} />
                <Text style={styles.errorBannerText}>{editExpenseError}</Text>
              </View>
            )}

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.expenseEditScroll}
            >
              <Text style={styles.expenseEditFieldLabel}>Comprobante / Factura *</Text>
              <View style={styles.editReceiptRow}>
                <View style={styles.editReceiptPreviewBox}>
                  {editReceiptPhoto ? (
                    <AuthenticatedImage
                      uri={editReceiptPhoto}
                      requiresAuth={isProtectedReceiptPath(editReceiptPhoto)}
                      style={styles.editReceiptPreview}
                      testID="expense-edit-receipt-preview"
                    />
                  ) : (
                    <View style={styles.editReceiptEmpty}>
                      <Ionicons name="receipt-outline" size={24} color={Colors.textMuted} />
                    </View>
                  )}
                </View>

                <View style={styles.editReceiptActions}>
                  <TouchableOpacity
                    onPress={() => handleReplaceEditReceipt('camera')}
                    disabled={isPickingEditReceipt || isSavingExpense}
                    style={[
                      styles.editReceiptBtn,
                      (isPickingEditReceipt || isSavingExpense) && styles.editReceiptBtnDisabled,
                    ]}
                    testID="expense-edit-receipt-camera-btn"
                    accessibilityLabel="Tomar nueva foto del comprobante"
                  >
                    <Ionicons name="camera-outline" size={18} color={Colors.primaryHover} />
                    <Text style={styles.editReceiptBtnText}>Tomar foto</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => handleReplaceEditReceipt('library')}
                    disabled={isPickingEditReceipt || isSavingExpense}
                    style={[
                      styles.editReceiptBtn,
                      (isPickingEditReceipt || isSavingExpense) && styles.editReceiptBtnDisabled,
                    ]}
                    testID="expense-edit-receipt-gallery-btn"
                    accessibilityLabel="Elegir nuevo comprobante de la galería"
                  >
                    <Ionicons name="images-outline" size={18} color={Colors.secondary} />
                    <Text style={styles.editReceiptBtnText}>Galería</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={styles.expenseEditReceiptHint}>
                Puedes reemplazar el comprobante. El gasto siempre debe conservar una foto
                (RN-003).
              </Text>

              <Input
                label="Concepto *"
                placeholder="Ej. Compra de cemento"
                value={editConcept}
                onChangeText={setEditConcept}
                testID="expense-edit-concept-input"
              />
              <ExpenseCostFields
                values={{
                  quantity: editQuantity,
                  unit: editUnit,
                  unitPrice: editUnitPrice,
                  taxEnabled: editTaxEnabled,
                  taxPercentage: editTaxPercentage,
                }}
                onChange={handleEditCostChange}
                disabled={isSavingExpense}
                testIDPrefix="expense-edit-cost"
              />
              <Input
                label="Proveedor"
                placeholder="Ej. Ferretería El Tornillo"
                value={editVendor}
                onChangeText={setEditVendor}
                testID="expense-edit-vendor-input"
              />

              <Text style={styles.expenseEditFieldLabel}>Categoría</Text>
              <SelectChip
                options={EXPENSE_CATEGORY_OPTIONS}
                selectedValue={editCategory}
                onSelect={setEditCategory}
                testID="expense-edit-category-chip"
              />

              <Text style={[styles.expenseEditFieldLabel, { marginTop: Spacing.md }]}>
                Sección
              </Text>
              <SelectChip
                options={chapterOptions}
                selectedValue={editChapterId}
                onSelect={(chapterId) => {
                  setEditChapterId(chapterId);
                  const chapterName = chapterNameById.get(chapterId) ?? '';
                  const budgetChapter = linkedBudget
                    ? findBudgetChapterByCostingName(linkedBudget.chapters, chapterName)
                    : undefined;
                  const stillBelongs = budgetChapter?.items.some(
                    (item) => item.id === editBudgetItemId
                  );
                  if (!stillBelongs) setEditBudgetItemId('');
                }}
                scrollable
                testID="expense-edit-chapter-chip"
              />

              {editBudgetItemOptions.length > 1 ? (
                <View style={{ marginTop: Spacing.md }}>
                  <SearchableSelect
                    label="Partida del presupuesto (opcional)"
                    options={editBudgetItemOptions}
                    value={editBudgetItemId}
                    placeholder="Sin partida asignada"
                    onChange={setEditBudgetItemId}
                    testID="expense-edit-budget-item-select"
                  />
                </View>
              ) : null}

              <Input
                label="Notas"
                placeholder="Observaciones del gasto (opcional)"
                value={editNotes}
                onChangeText={setEditNotes}
                multiline
                style={{ minHeight: 80, textAlignVertical: 'top' }}
                testID="expense-edit-notes-input"
              />
            </ScrollView>

            <View style={styles.modalFooter}>
              <Button
                label="Cancelar"
                variant="outline"
                onPress={() => setEditingExpense(null)}
                disabled={isSavingExpense}
                testID="expense-edit-cancel-btn"
                style={{ flex: 1 }}
              />
              <Button
                label={
                  isSavingExpense
                    ? 'Guardando...'
                    : isPickingEditReceipt
                    ? 'Cargando foto...'
                    : 'Guardar'
                }
                onPress={handleSaveExpenseEdit}
                disabled={isSavingExpense || isPickingEditReceipt}
                testID="expense-edit-save-btn"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Confirmar Eliminación de Gasto */}
      <Modal
        visible={Boolean(expenseToDelete)}
        transparent
        animationType="fade"
        onRequestClose={() => setExpenseToDelete(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard} testID="costing-expense-delete-modal">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Eliminar Gasto</Text>
              <TouchableOpacity
                onPress={() => setExpenseToDelete(null)}
                style={styles.modalCloseBtn}
                testID="expense-delete-close-btn"
              >
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {deleteExpenseError && (
              <View style={styles.errorBanner} testID="expense-delete-error">
                <Ionicons name="alert-circle" size={16} color={Colors.danger} />
                <Text style={styles.errorBannerText}>{deleteExpenseError}</Text>
              </View>
            )}

            <View style={styles.deleteExpenseBody}>
              <View style={styles.deleteExpenseIcon}>
                <Ionicons name="trash-outline" size={28} color={Colors.danger} />
              </View>
              <Text style={styles.deleteExpenseText}>
                ¿Eliminar el gasto{' '}
                <Text style={styles.deleteExpenseStrong}>{expenseToDelete?.concept}</Text>?
              </Text>
              {canViewMargins && expenseToDelete && (
                <Text style={styles.deleteExpenseAmount}>
                  {formatMoney(expenseToDelete.amount)}
                </Text>
              )}
              <Text style={styles.deleteExpenseHint}>
                Esta acción no se puede deshacer y ajustará el gasto real de la sección.
              </Text>
            </View>

            <View style={styles.modalFooter}>
              <Button
                label="Cancelar"
                variant="outline"
                onPress={() => setExpenseToDelete(null)}
                disabled={isDeletingExpense}
                testID="expense-delete-cancel-btn"
                style={{ flex: 1 }}
              />
              <Button
                label={isDeletingExpense ? 'Eliminando...' : 'Eliminar'}
                variant="danger"
                onPress={handleConfirmDeleteExpense}
                disabled={isDeletingExpense}
                testID="expense-delete-confirm-btn"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
