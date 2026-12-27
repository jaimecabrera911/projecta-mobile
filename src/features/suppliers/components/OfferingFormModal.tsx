// src/features/suppliers/components/OfferingFormModal.tsx
// Permite vincular un Insumo o Acabado existente —o crear uno nuevo al vuelo— a un Proveedor con su propio precio.
import { matchesSearch } from '@/lib/search';
import React, { useEffect, useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ResponsiveModalSurface } from '@/components/ui/ResponsiveModalSurface';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { SelectChip } from '@/components/ui/SelectChip';
import { useCatalogStore, type CatalogCategory as InsumoCategory } from '@/stores/catalog-store';
import {
  CATALOG_CATEGORIES as FINISH_CATEGORIES,
  CATALOG_CATEGORY_LABELS as FINISH_CATEGORY_LABELS,
  useDesignCatalogStore,
  type CatalogCategory as FinishCategory,
} from '@/stores/design-catalog-store';
import { useSupplierStore } from '@/stores/supplier-store';
import { catalogApi } from '@/lib/catalog-api';
import { designCatalogApi } from '@/lib/design-catalog-api';
import { generateUuidV4 } from '@/lib/uuid';
import type { SaveOfferingPayload, SupplierOffering } from '@/lib/supplier-api';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

interface OfferingFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
  /** Si viene fijado, vincula productos a este proveedor */
  fixedSupplierId?: string;
  /** Si viene fijado, vincula proveedores a este insumo */
  fixedCatalogItemId?: string;
  /** Si viene fijado, vincula proveedores a este acabado */
  fixedFinishItemId?: string;
  /** Si viene, edita el precio/condiciones de una oferta existente */
  initialOffering?: SupplierOffering | null;
}

const INSUMO_CATEGORIES: { value: InsumoCategory; label: string }[] = [
  { value: 'material', label: 'Material' },
  { value: 'labor', label: 'Mano de Obra' },
  { value: 'equipment', label: 'Equipo' },
  { value: 'subcontract', label: 'Subcontrato' },
];

const COMMON_UNITS = ['un', 'm²', 'm³', 'ml', 'kg', 'gl', 'dia', 'glb'];

export function OfferingFormModal({
  visible,
  onClose,
  onSaved,
  fixedSupplierId,
  fixedCatalogItemId,
  fixedFinishItemId,
  initialOffering,
}: OfferingFormModalProps) {
  const { items: catalogItems, fetchCatalog } = useCatalogStore();
  const { presets: finishItems, fetchPresets } = useDesignCatalogStore();
  const { suppliers, fetchSuppliers, upsertOffering } = useSupplierStore();

  const [itemType, setItemType] = useState<'catalog' | 'finish'>('catalog');
  const [productMode, setProductMode] = useState<'existing' | 'new'>('existing');
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(fixedSupplierId || '');
  const [selectedItemId, setSelectedItemId] = useState<string>(
    fixedCatalogItemId || fixedFinishItemId || ''
  );
  const [search, setSearch] = useState('');

  // Campos para crear Insumo o Acabado nuevo al vuelo
  const [newName, setNewName] = useState('');
  const [newInsumoCategory, setNewInsumoCategory] = useState<InsumoCategory>('material');
  const [newInsumoUnit, setNewInsumoUnit] = useState('un');
  const [newInsumoCode, setNewInsumoCode] = useState('');
  const [newFinishCategory, setNewFinishCategory] = useState<FinishCategory>('board');
  const [newFinishBrand, setNewFinishBrand] = useState('');
  const [newFinishRef, setNewFinishRef] = useState('');
  const [newFinishColor, setNewFinishColor] = useState('');

  // Campos propios de la oferta de este proveedor
  const [unitPrice, setUnitPrice] = useState('');
  const [supplierSku, setSupplierSku] = useState('');
  const [leadTimeDays, setLeadTimeDays] = useState('');
  const [isPreferred, setIsPreferred] = useState(false);
  const [minOrderQty, setMinOrderQty] = useState('');
  const [availability, setAvailability] = useState<'in_stock' | 'on_request' | 'out_of_stock'>('on_request');
  const [stockQuantity, setStockQuantity] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Carga los catálogos que falten al abrir.
  const missingCatalog = catalogItems.length === 0;
  const missingFinishes = finishItems.length === 0;
  const missingSuppliers = suppliers.length === 0;
  useEffect(() => {
    if (!visible) return;
    if (missingCatalog) void fetchCatalog();
    if (missingFinishes) void fetchPresets();
    if (missingSuppliers) void fetchSuppliers();
  }, [visible, missingCatalog, missingFinishes, missingSuppliers, fetchCatalog, fetchPresets, fetchSuppliers]);

  // El formulario se recarga al abrirse o al cambiar de registro (durante el render, sin efecto).
  const formSource = visible ? JSON.stringify([initialOffering, fixedSupplierId, fixedCatalogItemId, fixedFinishItemId, suppliers.length]) : null;
  const [loadedSource, setLoadedSource] = useState<string | null>(null);
  if (formSource !== loadedSource) {
    setLoadedSource(formSource);
    if (formSource !== null) {
      setError(null);
      setSearch('');
      setProductMode('existing');
      setNewName('');
      setNewInsumoCategory('material');
      setNewInsumoUnit('un');
      setNewInsumoCode('');
      setNewFinishCategory('board');
      setNewFinishBrand('');
      setNewFinishRef('');
      setNewFinishColor('');

      if (initialOffering) {
        setSelectedSupplierId(initialOffering.supplierId);
        setItemType(initialOffering.itemType);
        setSelectedItemId(
          initialOffering.catalogItemId || initialOffering.designCatalogItemId || ''
        );
        setUnitPrice(
          initialOffering.unitPrice !== undefined ? String(initialOffering.unitPrice) : ''
        );
        setSupplierSku(initialOffering.supplierSku || '');
        setLeadTimeDays(
          initialOffering.leadTimeDays !== undefined ? String(initialOffering.leadTimeDays) : ''
        );
        setIsPreferred(initialOffering.isPreferred);
        setMinOrderQty(initialOffering.minOrderQty !== undefined ? String(initialOffering.minOrderQty) : '');
        setAvailability(initialOffering.availability ?? 'on_request');
        setStockQuantity(initialOffering.stockQuantity !== undefined ? String(initialOffering.stockQuantity) : '');
        setNotes(initialOffering.notes || '');
      } else {
        setUnitPrice('');
        setSupplierSku('');
        setLeadTimeDays('');
        setIsPreferred(false);
        setNotes('');
        setSelectedSupplierId(fixedSupplierId || suppliers[0]?.id || '');

        if (fixedCatalogItemId) {
          setItemType('catalog');
          setSelectedItemId(fixedCatalogItemId);
        } else if (fixedFinishItemId) {
          setItemType('finish');
          setSelectedItemId(fixedFinishItemId);
        } else {
          setItemType('catalog');
          setSelectedItemId('');
        }
      }
    }
  }

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || fixedSupplierId) return suppliers.slice(0, 12);
    return suppliers.filter((s) => matchesSearch(q, s.name, s.tradeName, s.taxId)).slice(0, 12);
  }, [suppliers, search, fixedSupplierId]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (itemType === 'catalog') {
      const list = q
        ? catalogItems.filter(
            (c) =>
              c.name.toLowerCase().includes(q) ||
              (c.code || '').toLowerCase().includes(q)
          )
        : catalogItems;
      return list.slice(0, 12).map((c) => ({
        id: c.id,
        title: c.name,
        subtitle: `${c.unit} · Ref $${c.unit_cost.toLocaleString('es-CO')}`,
      }));
    }
    const list = q
      ? finishItems.filter(
          (f) =>
            f.name.toLowerCase().includes(q) ||
            f.brand.toLowerCase().includes(q) ||
            f.reference.toLowerCase().includes(q)
        )
      : finishItems;
    return list.slice(0, 12).map((f) => ({
      id: f.id,
      title: f.name,
      subtitle: `${f.brand} · ${f.reference}`,
    }));
  }, [itemType, catalogItems, finishItems, search]);

  const handleSave = async () => {
    const supId = fixedSupplierId || selectedSupplierId;
    if (!supId) {
      setError('Selecciona un proveedor.');
      return;
    }

    const numericPrice = Math.max(
      0,
      Math.round(Number(unitPrice.replace(/[^\d]/g, '')) || 0)
    );
    const numericLead = leadTimeDays.trim() ? Number(leadTimeDays.trim()) : undefined;
    if (numericLead !== undefined && (Number.isNaN(numericLead) || numericLead < 0)) {
      setError('El tiempo de entrega debe ser un número válido.');
      return;
    }

    let targetId = fixedCatalogItemId || fixedFinishItemId || selectedItemId;

    setSaving(true);
    setError(null);

    try {
      if (!initialOffering && productMode === 'new') {
        const trimmedName = newName.trim();
        if (trimmedName.length < 2) {
          setError('Ingresa el nombre del producto (mínimo 2 caracteres).');
          setSaving(false);
          return;
        }
        if (itemType === 'catalog') {
          const created = await catalogApi.createCatalogItem({
            id: generateUuidV4(),
            code: newInsumoCode.trim() || undefined,
            name: trimmedName,
            category: newInsumoCategory,
            unit: newInsumoUnit,
            unit_cost: numericPrice,
            created_at: new Date().toISOString(),
          });
          targetId = created.id;
          void fetchCatalog();
        } else {
          const created = await designCatalogApi.createFinish({
            id: generateUuidV4(),
            category: newFinishCategory,
            categoryLabel: FINISH_CATEGORY_LABELS[newFinishCategory],
            name: trimmedName,
            brand: newFinishBrand.trim(),
            reference: newFinishRef.trim(),
            colorFinish: newFinishColor.trim(),
            estimatedPrice: numericPrice,
            description: '',
          });
          targetId = created.id;
          void fetchPresets();
        }
      } else if (!targetId) {
        setError('Selecciona un insumo o acabado.');
        setSaving(false);
        return;
      }

      const payload: SaveOfferingPayload = {
        ...(fixedCatalogItemId || (itemType === 'catalog' && !fixedFinishItemId)
          ? { catalogItemId: targetId }
          : { designCatalogItemId: targetId }),
        unitPrice: numericPrice,
        supplierSku: supplierSku.trim() || undefined,
        leadTimeDays: numericLead,
        isPreferred,
        minOrderQty: minOrderQty.trim() ? Number(minOrderQty.trim()) : undefined,
        availability,
        stockQuantity:
          availability === 'in_stock' && stockQuantity.trim() ? Number(stockQuantity.trim()) : undefined,
        notes: notes.trim() || undefined,
      };

      const saved = await upsertOffering(supId, payload);
      if (!saved) {
        setError('No se pudo guardar la oferta. Verifica la conexión.');
        setSaving(false);
        return;
      }
      setSaving(false);
      onSaved();
      onClose();
    } catch {
      setError('No se pudo crear o vincular el producto. Intenta nuevamente.');
      setSaving(false);
    }
  };

  const selectingProduct = !initialOffering && !fixedCatalogItemId && !fixedFinishItemId;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <ResponsiveModalSurface>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>
                {initialOffering
                  ? `Editar precio · ${initialOffering.itemName}`
                  : 'Asociar o Crear Producto'}
              </Text>
              <Text style={styles.modalSubtitle}>
                Cada proveedor mantiene su propio precio y condiciones para el mismo producto.
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {selectingProduct && (
              <>
                <SelectChip
                  label="Tipo de producto"
                  options={[
                    { value: 'catalog', label: 'Insumo' },
                    { value: 'finish', label: 'Acabado' },
                  ]}
                  selectedValue={itemType}
                  onSelect={(val) => {
                    setItemType(val);
                    setSelectedItemId('');
                  }}
                />

                <SelectChip
                  label="¿Cómo deseas agregarlo?"
                  options={[
                    { value: 'existing', label: 'Asociar existente' },
                    { value: 'new', label: '+ Crear nuevo' },
                  ]}
                  selectedValue={productMode}
                  onSelect={(val) => setProductMode(val)}
                />

                {productMode === 'existing' ? (
                  <>
                    <Input
                      label={itemType === 'catalog' ? 'Buscar insumo' : 'Buscar acabado'}
                      placeholder="Escribe nombre, código o marca..."
                      value={search}
                      onChangeText={setSearch}
                    />

                    <View style={styles.listBox}>
                      {filteredProducts.map((p) => {
                        const selected = selectedItemId === p.id;
                        return (
                          <TouchableOpacity
                            key={p.id}
                            onPress={() => setSelectedItemId(p.id)}
                            style={[styles.pickRow, selected && styles.pickRowSelected]}
                          >
                            <View style={styles.pickInfo}>
                              <Text style={styles.pickTitle} numberOfLines={1}>
                                {p.title}
                              </Text>
                              <Text style={styles.pickSub} numberOfLines={1}>
                                {p.subtitle}
                              </Text>
                            </View>
                            <Ionicons
                              name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                              size={22}
                              color={selected ? Colors.primary : Colors.textMuted}
                            />
                          </TouchableOpacity>
                        );
                      })}
                      {filteredProducts.length === 0 && (
                        <Text style={styles.emptyHint}>
                          No hay coincidencias. Puedes cambiar a &quot;+ Crear nuevo&quot;.
                        </Text>
                      )}
                    </View>
                  </>
                ) : itemType === 'catalog' ? (
                  <View style={styles.newProductBox}>
                    <Input
                      label="Nombre del nuevo insumo *"
                      placeholder="Ej. Cemento Gris Argos 50kg"
                      value={newName}
                      onChangeText={setNewName}
                    />
                    <SelectChip
                      label="Categoría del insumo"
                      options={INSUMO_CATEGORIES}
                      selectedValue={newInsumoCategory}
                      onSelect={(v) => setNewInsumoCategory(v)}
                      scrollable
                    />
                    <SelectChip
                      label="Unidad"
                      options={COMMON_UNITS.map((u) => ({ value: u, label: u }))}
                      selectedValue={newInsumoUnit}
                      onSelect={(v) => setNewInsumoUnit(v)}
                      scrollable
                    />
                    <Input
                      label="Código (opcional)"
                      placeholder="Ej. M-15"
                      value={newInsumoCode}
                      onChangeText={setNewInsumoCode}
                    />
                  </View>
                ) : (
                  <View style={styles.newProductBox}>
                    <Input
                      label="Nombre del nuevo acabado *"
                      placeholder="Ej. Melamina RH 15mm"
                      value={newName}
                      onChangeText={setNewName}
                    />
                    <SelectChip
                      label="Categoría del acabado"
                      options={FINISH_CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
                      selectedValue={newFinishCategory}
                      onSelect={(v) => setNewFinishCategory(v)}
                      scrollable
                    />
                    <View style={styles.rowInputs}>
                      <View style={styles.halfInput}>
                        <Input
                          label="Marca"
                          placeholder="Ej. Pelíkano"
                          value={newFinishBrand}
                          onChangeText={setNewFinishBrand}
                        />
                      </View>
                      <View style={styles.halfInput}>
                        <Input
                          label="Referencia"
                          placeholder="Ej. Roble Dakar"
                          value={newFinishRef}
                          onChangeText={setNewFinishRef}
                        />
                      </View>
                    </View>
                    <Input
                      label="Color / Textura"
                      placeholder="Ej. Poro Mate"
                      value={newFinishColor}
                      onChangeText={setNewFinishColor}
                    />
                  </View>
                )}
              </>
            )}

            {!fixedSupplierId && !initialOffering && (
              <>
                <Input
                  label="Buscar proveedor"
                  placeholder="Nombre del proveedor..."
                  value={search}
                  onChangeText={setSearch}
                />
                <View style={styles.listBox}>
                  {filteredSuppliers.map((sup) => {
                    const selected = selectedSupplierId === sup.id;
                    return (
                      <TouchableOpacity
                        key={sup.id}
                        onPress={() => setSelectedSupplierId(sup.id)}
                        style={[styles.pickRow, selected && styles.pickRowSelected]}
                      >
                        <View style={styles.pickInfo}>
                          <Text style={styles.pickTitle}>{sup.name}</Text>
                          {sup.phone && <Text style={styles.pickSub}>{sup.phone}</Text>}
                        </View>
                        <Ionicons
                          name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                          size={22}
                          color={selected ? Colors.primary : Colors.textMuted}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            <Input
              label="Precio de este proveedor (COP)"
              placeholder="Ej. 32000"
              keyboardType="numeric"
              value={unitPrice}
              onChangeText={setUnitPrice}
            />

            <View style={styles.rowInputs}>
              <View style={styles.halfInput}>
                <Input
                  label="SKU / Ref. proveedor"
                  placeholder="Opcional"
                  value={supplierSku}
                  onChangeText={setSupplierSku}
                />
              </View>
              <View style={styles.halfInput}>
                <Input
                  label="Entrega (días)"
                  placeholder="Ej. 2"
                  keyboardType="numeric"
                  value={leadTimeDays}
                  onChangeText={setLeadTimeDays}
                />
              </View>
            </View>

            <View style={styles.rowInputs}>
              <View style={styles.halfInput}>
                <Input
                  label="Pedido mínimo"
                  placeholder="Ej. 2"
                  keyboardType="numeric"
                  value={minOrderQty}
                  onChangeText={setMinOrderQty}
                  testID="offering-min-order-input"
                />
              </View>
              {availability === 'in_stock' && (
                <View style={styles.halfInput}>
                  <Input
                    label="Unidades en stock"
                    placeholder="Opcional"
                    keyboardType="numeric"
                    value={stockQuantity}
                    onChangeText={setStockQuantity}
                    testID="offering-stock-input"
                  />
                </View>
              )}
            </View>
            <SelectChip
              label="Disponibilidad"
              options={[
                { value: 'in_stock', label: 'En stock' },
                { value: 'on_request', label: 'Bajo pedido' },
                { value: 'out_of_stock', label: 'Agotado' },
              ]}
              selectedValue={availability}
              onSelect={setAvailability}
              testID="offering-availability-chips"
            />

            <TouchableOpacity
              style={styles.preferredToggle}
              onPress={() => setIsPreferred((v) => !v)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isPreferred }}
            >
              <Ionicons
                name={isPreferred ? 'star' : 'star-outline'}
                size={22}
                color={isPreferred ? Colors.primary : Colors.textSecondary}
              />
              <Text style={styles.preferredText}>
                Marcar como proveedor preferido para este ítem
              </Text>
            </TouchableOpacity>

            <Input
              label="Notas de la oferta"
              placeholder="Ej. Precio por compra mínima de 10 unidades"
              value={notes}
              onChangeText={setNotes}
            />

            {error && <Text style={styles.errorText}>{error}</Text>}

            <View style={styles.actions}>
              <Button
                label="Cancelar"
                variant="outline"
                onPress={onClose}
                style={styles.actionBtn}
              />
              <Button
                label={saving ? 'Guardando...' : 'Guardar Oferta'}
                onPress={() => void handleSave()}
                disabled={saving}
                style={styles.actionBtn}
              />
            </View>
          </ScrollView>
        </View>
      </ResponsiveModalSurface>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  modalTitle: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  modalSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    gap: Spacing.md,
    paddingBottom: Spacing.md,
  },
  newProductBox: {
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  listBox: {
    maxHeight: 220,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  pickRow: {
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  pickRowSelected: {
    backgroundColor: Colors.primaryLight,
  },
  pickInfo: {
    flex: 1,
    paddingRight: Spacing.sm,
  },
  pickTitle: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.text,
  },
  pickSub: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  emptyHint: {
    ...Typography.caption,
    color: Colors.textMuted,
    padding: Spacing.md,
    textAlign: 'center',
  },
  rowInputs: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  halfInput: {
    flex: 1,
  },
  preferredToggle: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radii.md,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  preferredText: {
    ...Typography.body,
    color: Colors.text,
    flex: 1,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.danger,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  actionBtn: {
    flex: 1,
    minHeight: 48,
  },
});
