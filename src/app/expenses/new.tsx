// src/app/expenses/new.tsx
// HU-14 / RF-021: Registro Rápido de Gastos de Obra en 3 Toques con Foto de Recibo Obligatoria.
import { isOfflineError, useExpenseQueue } from '@/features/costing/offline/expense-queue';
import { useExpenseOwner } from '@/features/costing/offline/ExpenseQueueSync';
import { notify } from '@/lib/notify';
import { generateUuidV4 } from '@/lib/uuid';
import { toLocalDate } from '@/lib/date';
import React, { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';
import { Input } from '@/components/ui/Input';
import { ResponsiveModalSurface } from '@/components/ui/ResponsiveModalSurface';
import { Button } from '@/components/ui/Button';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { SelectChip } from '@/components/ui/SelectChip';
import { useBudgetStore } from '@/stores/budget-store';
import { useCostingStore, type ExpenseCategory } from '@/stores/costing-store';
import {
  ExpenseCostFields,
  type ExpenseCostValues,
} from '@/features/costing/components/ExpenseCostFields';
import {
  calcExpenseCostBreakdown,
  parseCurrencyInput,
  parseDecimalInput,
} from '@/features/costing/expense-cost';
import { findBudgetChapterByCostingName } from '@/features/costing/transfer-budget';
import { useProjectStore } from '@/stores/project-store';
import { useAuthStore } from '@/stores/auth-store';
import { useSupplierStore } from '@/stores/supplier-store';
import { SupplierFormModal } from '@/features/suppliers/components/SupplierFormModal';
import { captureOrPickPhoto } from '@/lib/image-utils';
import { safeBack } from '@/lib/navigation';

export default function NewExpenseModal() {
  const { activeProjectId, getActiveProject } = useProjectStore();
  const activeProject = getActiveProject();
  const { chapters, createExpenseRemote, uploadExpenseReceiptRemote } = useCostingStore();
  const { budgets, fetchBudgets } = useBudgetStore();
  const expenseOwner = useExpenseOwner();
  const enqueueExpense = useExpenseQueue((s) => s.enqueue);
  const userName = useAuthStore((s) => s.user?.name) || 'Usuario';
  const canCreateExpense = useAuthStore((s) => s.hasPermission('costing.view'));
  const canViewMargins = useAuthStore((s) => s.hasPermission('budgets.margins.view'));
  const canManageSuppliers = useAuthStore((s) => s.hasPermission('suppliers.manage'));
  const routeParams = useLocalSearchParams<{
    chapterId?: string;
    budgetItemId?: string;
    concept?: string;
    unit?: string;
    quantity?: string;
    unitPrice?: string;
  }>();
  const requestedChapterId =
    typeof routeParams.chapterId === 'string' ? routeParams.chapterId : '';
  const initialBudgetItemId =
    typeof routeParams.budgetItemId === 'string' ? routeParams.budgetItemId : '';
  const initialConcept =
    typeof routeParams.concept === 'string' ? routeParams.concept : '';
  const initialUnit =
    typeof routeParams.unit === 'string' && routeParams.unit ? routeParams.unit : 'un';
  const initialQuantity =
    typeof routeParams.quantity === 'string' && routeParams.quantity
      ? routeParams.quantity
      : '1';
  const initialUnitPrice =
    typeof routeParams.unitPrice === 'string' ? routeParams.unitPrice : '';

  const [category, setCategory] = useState<ExpenseCategory>('material');
  const [chapterOverride, setChapterOverride] = useState<string | null>(null);

  // La sección inicial viene de ?chapterId=... (acción rápida desde Costos).
  // Si el capítulo aún no está cargado o el override ya no existe, se usa el primero.
  const defaultChapterId = chapters.some(
    (chapter) => chapter.chapter_id === requestedChapterId
  )
    ? requestedChapterId
    : chapters[0]?.chapter_id || '';
  const selectedChapterId =
    chapterOverride &&
    chapters.some((chapter) => chapter.chapter_id === chapterOverride)
      ? chapterOverride
      : defaultChapterId;
  const [concept, setConcept] = useState(initialConcept);
  const [selectedBudgetItemId, setSelectedBudgetItemId] = useState(initialBudgetItemId);
  const [unit, setUnit] = useState(initialUnit);
  const [quantity, setQuantity] = useState(initialQuantity);
  const [unitPrice, setUnitPrice] = useState(initialUnitPrice);
  const [taxEnabled, setTaxEnabled] = useState(false);
  const [taxPercentage, setTaxPercentage] = useState('19');
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);
  const [vendor, setVendor] = useState('');
  const [quickSupplierModalOpen, setQuickSupplierModalOpen] = useState(false);
  const [receiptPhoto, setReceiptPhoto] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { suppliers, fetchSuppliers, createSupplier } = useSupplierStore();

  useEffect(() => {
    if (suppliers.length === 0) {
      void fetchSuppliers();
    }
  }, [suppliers.length, fetchSuppliers]);
  useEffect(() => {
    if (budgets.length === 0) {
      void fetchBudgets();
    }
  }, [budgets.length, fetchBudgets]);

  const categoryOptions: { value: ExpenseCategory; label: string }[] = [
    { value: 'material', label: 'Material' },
    { value: 'labor', label: 'Mano de Obra' },
    { value: 'equipment', label: 'Equipo' },
    { value: 'subcontract', label: 'Subcontrato' },
  ];

  const chapterOptions = chapters.map((ch) => ({
    value: ch.chapter_id,
    label: ch.name,
  }));

  const linkedBudget = activeProject?.budget_id
    ? budgets.find((b) => b.id === activeProject.budget_id)
    : undefined;
  const selectedChapter = chapters.find((ch) => ch.chapter_id === selectedChapterId);
  const budgetChapter =
    linkedBudget && selectedChapter
      ? findBudgetChapterByCostingName(linkedBudget.chapters, selectedChapter.name)
      : undefined;
  const budgetItemOptions = [
    { value: '', label: 'Sin partida asignada' },
    ...(budgetChapter?.items ?? []).map((item) => ({
      value: item.id,
      label: item.code ? `${item.code} · ${item.description}` : item.description,
    })),
  ];

  const handleSelectChapter = (nextChapterId: string) => {
    setChapterOverride(nextChapterId);
    const nextChapter = chapters.find((ch) => ch.chapter_id === nextChapterId);
    const nextBudgetChapter =
      linkedBudget && nextChapter
        ? findBudgetChapterByCostingName(linkedBudget.chapters, nextChapter.name)
        : undefined;
    if (!nextBudgetChapter?.items.some((item) => item.id === selectedBudgetItemId)) {
      setSelectedBudgetItemId('');
    }
  };

  const handleSelectBudgetItem = (itemId: string) => {
    setSelectedBudgetItemId(itemId);
    if (!itemId) return;
    const item = budgetChapter?.items.find((candidate) => candidate.id === itemId);
    if (!item) return;
    setConcept(item.description);
    setUnit(item.unit || 'un');
    setQuantity(String(item.quantity || 1));
    setUnitPrice(canViewMargins ? String(Math.round(item.unit_cost_internal ?? 0)) : '');
    if (formError) setFormError(null);
  };

  const handleCostChange = (patch: Partial<ExpenseCostValues>) => {
    if (patch.quantity !== undefined) setQuantity(patch.quantity);
    if (patch.unit !== undefined) setUnit(patch.unit);
    if (patch.unitPrice !== undefined) setUnitPrice(patch.unitPrice);
    if (patch.taxEnabled !== undefined) setTaxEnabled(patch.taxEnabled);
    if (patch.taxPercentage !== undefined) setTaxPercentage(patch.taxPercentage);
    if (formError) setFormError(null);
  };

  const handleCaptureReceipt = async (source: 'camera' | 'library') => {
    setIsCapturing(true);
    const uri = await captureOrPickPhoto({ source, maxDimension: 1200 });
    setIsCapturing(false);

    if (uri) {
      setReceiptPhoto(uri);
    }
  };

  const handleSaveExpense = async () => {
    if (!canCreateExpense) {
      setFormError('No tienes permisos para registrar gastos de obra.');
      return;
    }
    if (!activeProjectId) {
      setFormError('Selecciona o crea una obra antes de registrar un gasto.');
      return;
    }

    // Validación de RN-003: Soporte Fotográfico Obligatorio de Gasto
    if (!receiptPhoto) {
      setFormError(
        'Foto requerida (RN-003): Es obligatorio adjuntar la fotografía del comprobante o factura.'
      );
      return;
    }

    if (!concept.trim()) {
      setFormError('Indica qué insumo o servicio se pagó.');
      return;
    }
    if (!unit.trim()) {
      setFormError('Indica la unidad de medida del gasto.');
      return;
    }
    const breakdown = calcExpenseCostBreakdown({
      quantity: parseDecimalInput(quantity),
      unitPrice: parseCurrencyInput(unitPrice),
      taxEnabled,
      taxPercentage: parseDecimalInput(taxPercentage),
    });
    if (breakdown.quantity <= 0) {
      setFormError('Ingresa una cantidad mayor a cero.');
      return;
    }
    if (breakdown.unitPrice <= 0) {
      setFormError('Ingresa un valor unitario mayor a cero.');
      return;
    }

    setIsSaving(true);
    setFormError(null);
    const expense = {
      ...(selectedChapterId ? { chapterId: selectedChapterId } : {}),
      ...(selectedBudgetItemId ? { budgetItemId: selectedBudgetItemId } : {}),
      concept: concept.trim(),
      category,
      registeredBy: userName,
      amount: breakdown.total,
      quantity: breakdown.quantity,
      unit: unit.trim(),
      unitPrice: breakdown.unitPrice,
      taxPercentage: breakdown.taxPercentage,
      ...(selectedSupplierId ? { supplierId: selectedSupplierId } : {}),
      vendor: vendor.trim() || 'Proveedor Local',
      date: toLocalDate(),
    };
    // La misma llave en el envío directo y en el reintento evita duplicar el gasto.
    const clientRequestId = generateUuidV4();
    try {
      // La foto se comprime en el cliente (RN-006) y se sube como binario protegido.
      // La URI local del dispositivo no sirve como recibo persistente.
      setIsUploadingReceipt(true);
      const uploadedReceipt = await uploadExpenseReceiptRemote(activeProjectId, {
        uri: receiptPhoto,
      });
      setIsUploadingReceipt(false);

      const saved = await createExpenseRemote(activeProjectId, {
        ...expense,
        receiptUrl: uploadedReceipt.url,
        clientRequestId,
      });
      if (saved.approval_status === 'pending') {
        notify('Gasto registrado. Supera el presupuesto y queda por aprobar del dueño.', 'warning');
      }
      safeBack('/(tabs)/costing');
    } catch (err) {
      if (isOfflineError(err) && expenseOwner) {
        try {
          await enqueueExpense(expenseOwner, activeProjectId, receiptPhoto, expense, clientRequestId);
          notify('Sin señal: el gasto quedó guardado y se enviará al recuperar la red.', 'warning');
          safeBack('/(tabs)/costing');
        } catch {
          setFormError('Sin señal y no se pudo guardar el gasto en el equipo. Inténtalo de nuevo.');
        }
        return;
      }
      setFormError(
        err instanceof Error ? err.message : 'No se pudo registrar el gasto en el servidor.'
      );
    } finally {
      setIsUploadingReceipt(false);
      setIsSaving(false);
    }
  };

  return (
    <>
    <ResponsiveModalSurface>
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTextGroup}>
          <Text style={styles.headerTitle}>Registrar Gasto de Obra</Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {activeProject ? activeProject.name : 'Obra Activa'}
          </Text>
        </View>
        <TouchableOpacity onPress={() => safeBack('/(tabs)/costing')} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={Colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Captura de Foto del Comprobante (RN-003) */}
        <View style={styles.receiptContainer}>
          <Text style={styles.receiptLabel}>
            Foto del Recibo / Factura <Text style={{ color: Colors.danger }}>* Obligatorio</Text>
          </Text>

          {receiptPhoto ? (
            <View style={styles.previewBox}>
              <Image source={{ uri: receiptPhoto }} style={styles.previewImage} />
              <TouchableOpacity
                onPress={() => setReceiptPhoto(null)}
                style={styles.retakeBtn}
              >
                <Ionicons name="camera-reverse" size={16} color={Colors.textInverse} />
                <Text style={styles.retakeBtnText}>Tomar Otra</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.photoActionsBox}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleCaptureReceipt('camera')}
                style={styles.cameraBigBtn}
              >
                <Ionicons name="camera" size={32} color={Colors.primary} />
                <Text style={styles.cameraBigBtnText}>Tomar Foto con Cámara</Text>
                <Text style={styles.cameraBigBtnSub}>Compresión automática &lt;800 KB</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleCaptureReceipt('library')}
                style={styles.gallerySmallBtn}
              >
                <Ionicons name="image-outline" size={18} color={Colors.secondary} />
                <Text style={styles.gallerySmallBtnText}>Elegir de Galería</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Concepto / Detalle */}
        <Input
          label="Concepto del Gasto"
          required
          value={concept}
          onChangeText={setConcept}
          placeholder="Ej: Compra 5 bultos de Cemento Gris Argos..."
        />

        {/* Proveedor / Almacén con selector rápido */}
        {suppliers.length > 0 && (
          <SelectChip
            label="Proveedores frecuentes"
            options={suppliers.slice(0, 6).map((s) => ({
              value: s.id,
              label: s.name,
            }))}
            selectedValue={selectedSupplierId || ''}
            onSelect={(supId) => {
              const found = suppliers.find((s) => s.id === supId);
              if (found) {
                setSelectedSupplierId(found.id);
                setVendor(found.name);
              }
            }}
            scrollable
          />
        )}

        <View style={{ gap: 6 }}>
          <Input
            label="Proveedor o Ferretería"
            value={vendor}
            onChangeText={(text) => {
              setVendor(text);
              if (selectedSupplierId) {
                setSelectedSupplierId(null);
              }
            }}
            placeholder="Ej: Homecenter, Ferretería El Punto..."
          />
          {canManageSuppliers && (
            <TouchableOpacity
              onPress={() => setQuickSupplierModalOpen(true)}
              style={{
                minHeight: 40,
                alignSelf: 'flex-start',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 10,
                borderRadius: 8,
                backgroundColor: Colors.primaryLight,
              }}
            >
              <Ionicons name="add-circle-outline" size={16} color={Colors.primary} />
              <Text style={{ ...Typography.caption, fontWeight: '700', color: Colors.primary }}>
                Crear proveedor rápido
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Categoría de Gasto */}
        <SelectChip
          label="Categoría"
          options={categoryOptions}
          selectedValue={category}
          onSelect={(val) => setCategory(val as ExpenseCategory)}
        />

        {/* Sección a la que se imputa el gasto */}
        <SelectChip
          label="Sección de la Obra a Imputar"
          options={chapterOptions}
          selectedValue={selectedChapterId}
          onSelect={handleSelectChapter}
          scrollable
        />

        {budgetItemOptions.length > 1 ? (
          <SearchableSelect
            label="Partida del presupuesto (opcional)"
            options={budgetItemOptions}
            value={selectedBudgetItemId}
            placeholder="Sin partida asignada"
            onChange={handleSelectBudgetItem}
            testID="expense-budget-item-select"
          />
        ) : null}

        <ExpenseCostFields
          values={{ quantity, unit, unitPrice, taxEnabled, taxPercentage }}
          onChange={handleCostChange}
          disabled={isSaving || isUploadingReceipt}
          testIDPrefix="expense-cost"
        />

        {formError && (
          <View style={styles.errorBanner} testID="expense-form-error">
            <Ionicons name="alert-circle" size={16} color={Colors.danger} />
            <Text style={styles.errorBannerText}>{formError}</Text>
          </View>
        )}

        {/* Botón Guardar */}
        <Button
          label={
            isUploadingReceipt
              ? 'Subiendo comprobante...'
              : isSaving
              ? 'Guardando...'
              : 'Imputar Gasto a Obra'
          }
          variant="primary"
          size="lg"
          onPress={handleSaveExpense}
          loading={isCapturing || isUploadingReceipt || isSaving}
          testID="expense-submit-btn"
          style={styles.saveBtn}
        />
      </ScrollView>
    </View>
    </ResponsiveModalSurface>
    <SupplierFormModal
      visible={quickSupplierModalOpen}
      onClose={() => setQuickSupplierModalOpen(false)}
      quickMode
      canManageFinancials={false}
      onSubmit={async (payload) => {
        const created = await createSupplier(payload);
        setSelectedSupplierId(created.id);
        setVendor(created.name);
      }}
    />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTextGroup: {
    flex: 1,
  },
  headerTitle: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  headerSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  closeBtn: {
    padding: 4,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: 40,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.dangerLight,
    padding: Spacing.sm,
    borderRadius: Radii.sm,
    marginTop: Spacing.sm,
  },
  errorBannerText: {
    ...Typography.caption,
    color: Colors.danger,
    flex: 1,
  },
  receiptContainer: {
    marginBottom: Spacing.md,
  },
  receiptLabel: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  photoActionsBox: {
    gap: Spacing.sm,
  },
  cameraBigBtn: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 2,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBigBtnText: {
    ...Typography.bodyBold,
    color: Colors.primaryHover,
    marginTop: Spacing.xs,
  },
  cameraBigBtnSub: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
  },
  gallerySmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.borderMedium,
    gap: Spacing.xs,
  },
  gallerySmallBtnText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.secondary,
  },
  previewBox: {
    position: 'relative',
    height: 180,
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  retakeBtn: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.full,
    gap: 4,
  },
  retakeBtnText: {
    ...Typography.caption,
    color: Colors.textInverse,
    fontWeight: '700',
  },
  amountInput: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.secondary,
  },
  saveBtn: {
    marginTop: Spacing.lg,
  },
});
