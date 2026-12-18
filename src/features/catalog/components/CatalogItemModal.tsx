// src/components/catalog/CatalogItemModal.tsx
// Modal de Creación y Edición de Insumos / Partidas en el Catálogo Maestro de ObraFlow.
// Ergonomía de campo móvil (Operate Mode): Áreas táctiles >= 48dp y selector rápido de unidades.

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ProductSuppliersSection } from '@/features/suppliers/components/ProductSuppliersSection';
import type { CatalogCategory, CatalogItem } from '@/stores/catalog-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export interface CatalogItemModalProps {
  visible: boolean;
  item: CatalogItem | null;
  onClose: () => void;
  onSave: (data: Omit<CatalogItem, 'id' | 'created_at'>) => void;
  canEditCost?: boolean;
  testID?: string;
}

const CATEGORY_OPTIONS: { value: CatalogCategory; label: string; icon: keyof typeof Ionicons.glyphMap; color: string }[] = [
  { value: 'material', label: 'Material', icon: 'cube-outline', color: Colors.primary },
  { value: 'labor', label: 'Mano de Obra', icon: 'people-outline', color: Colors.warningDark },
  { value: 'equipment', label: 'Equipo', icon: 'construct-outline', color: Colors.infoHover },
  { value: 'subcontract', label: 'Subcontrato', icon: 'briefcase-outline', color: Colors.accentPurple },
];

const COMMON_UNITS = ['un', 'm²', 'm³', 'ml', 'kg', 'gl', 'dia', 'glb', 'hr'];

interface InnerFormProps {
  item: CatalogItem | null;
  onClose: () => void;
  onSave: (data: Omit<CatalogItem, 'id' | 'created_at'>) => void;
  canEditCost?: boolean;
  testID: string;
}

function InnerCatalogForm({ item, onClose, onSave, canEditCost = true, testID }: InnerFormProps) {
  const isEditing = Boolean(item);

  const [name, setName] = useState(item?.name || '');
  const [code, setCode] = useState(item?.code || '');
  const [category, setCategory] = useState<CatalogCategory>(item?.category || 'material');
  const [unit, setUnit] = useState(item?.unit || 'un');
  const [customUnitMode, setCustomUnitMode] = useState(!COMMON_UNITS.includes(item?.unit || 'un'));
  const [unitCost, setUnitCost] = useState(item?.unit_cost ? String(item.unit_cost) : '');
  const [suggestedSupplier, setSuggestedSupplier] = useState(item?.suggested_supplier || '');
  const [notes, setNotes] = useState(item?.notes || '');

  // Errores de validación
  const [nameError, setNameError] = useState('');
  const [unitError, setUnitError] = useState('');
  const [costError, setCostError] = useState('');

  const handleSelectUnit = (selectedUnit: string) => {
    setUnit(selectedUnit);
    setCustomUnitMode(false);
    setUnitError('');
  };

  const handleCustomUnitToggle = () => {
    setCustomUnitMode(true);
    setUnit('');
  };

  const handleSave = () => {
    let isValid = true;

    // Validación Nombre
    if (!name.trim()) {
      setNameError('El nombre del insumo es obligatorio');
      isValid = false;
    } else {
      setNameError('');
    }

    // Validación Unidad
    if (!unit.trim()) {
      setUnitError('Especifica la unidad de medida (ej. m², un, kg)');
      isValid = false;
    } else {
      setUnitError('');
    }

    // Validación Costo Unitario
    const parsedCost = parseFloat(unitCost.replace(/[^0-9.]/g, '')) || 0;
    if (canEditCost && parsedCost <= 0) {
      setCostError('Ingresa un costo unitario válido mayor a cero');
      isValid = false;
    } else {
      setCostError('');
    }

    if (!isValid) return;

    onSave({
      name: name.trim(),
      code: code.trim() || undefined,
      category,
      unit: unit.trim(),
      unit_cost: parsedCost,
      suggested_supplier: suggestedSupplier.trim() || undefined,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <View style={styles.modalCard} testID={`${testID}-card`}>
      {/* Cabecera */}
      <View style={styles.modalHeader}>
        <View style={styles.headerTitleGroup}>
          <View style={styles.iconCircle}>
            <Ionicons
              name={isEditing ? 'pencil' : 'add-circle'}
              size={20}
              color={Colors.primary}
            />
          </View>
          <View>
            <Text style={styles.modalTitle}>
              {isEditing ? 'Editar Insumo Maestro' : 'Nuevo Insumo Maestro'}
            </Text>
            <Text style={styles.modalSubtitle}>
              {isEditing ? `Código: ${item?.code || 'Sin código'}` : 'Ítem para presupuestos y obras'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={onClose}
          style={styles.closeBtn}
          accessibilityLabel="Cerrar modal"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          testID={`${testID}-close-btn`}
        >
          <Ionicons name="close" size={22} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.formScroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* 1. Categoría */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Categoría del Ítem *</Text>
          <View style={styles.categoriesGrid}>
            {CATEGORY_OPTIONS.map((cat) => {
              const isSelected = category === cat.value;
              return (
                <TouchableOpacity
                  key={cat.value}
                  onPress={() => setCategory(cat.value)}
                  style={[styles.categoryCard, isSelected && styles.categoryCardSelected]}
                  testID={`${testID}-cat-${cat.value}`}
                >
                  <Ionicons
                    name={cat.icon}
                    size={16}
                    color={isSelected ? Colors.textInverse : cat.color}
                  />
                  <Text
                    style={[styles.categoryCardText, isSelected && styles.categoryCardTextSelected]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 2. Nombre del Insumo */}
        <Input
          label="Descripción o Nombre del Insumo"
          placeholder="Ej: Cemento Gris Argos 50kg, Oficial Enchapador..."
          value={name}
          onChangeText={(val) => {
            setName(val);
            if (nameError) setNameError('');
          }}
          error={nameError}
          required
          testID={`${testID}-input-name`}
        />

        {/* 3. Fila de Código y Unidad */}
        <View style={styles.fieldRow}>
          <View style={{ flex: 1 }}>
            <Input
              label="Código / Ref."
              placeholder="Ej: M-11"
              value={code}
              onChangeText={setCode}
              helper="Opcional"
              testID={`${testID}-input-code`}
            />
          </View>

          <View style={{ flex: 1.2 }}>
            <Text style={styles.fieldLabel}>Unidad *</Text>
            {customUnitMode ? (
              <View style={styles.customUnitRow}>
                <Input
                  placeholder="ej. mes, paq"
                  value={unit}
                  onChangeText={(val) => {
                    setUnit(val);
                    if (unitError) setUnitError('');
                  }}
                  error={unitError}
                  containerStyle={{ flex: 1 }}
                  testID={`${testID}-input-custom-unit`}
                />
                <TouchableOpacity
                  onPress={() => setCustomUnitMode(false)}
                  style={styles.unitChipListBtn}
                  accessibilityLabel="Volver a unidades estándar"
                >
                  <Ionicons name="list" size={16} color={Colors.primary} />
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                <View style={styles.unitChipsRow}>
                  {COMMON_UNITS.slice(0, 5).map((u) => {
                    const isSelected = unit === u && !customUnitMode;
                    return (
                      <TouchableOpacity
                        key={u}
                        onPress={() => handleSelectUnit(u)}
                        style={[styles.unitChip, isSelected && styles.unitChipSelected]}
                        testID={`${testID}-unit-${u}`}
                      >
                        <Text style={[styles.unitChipText, isSelected && styles.unitChipTextSelected]}>
                          {u}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <View style={[styles.unitChipsRow, { marginTop: 4 }]}>
                  {COMMON_UNITS.slice(5).map((u) => {
                    const isSelected = unit === u && !customUnitMode;
                    return (
                      <TouchableOpacity
                        key={u}
                        onPress={() => handleSelectUnit(u)}
                        style={[styles.unitChip, isSelected && styles.unitChipSelected]}
                        testID={`${testID}-unit-${u}`}
                      >
                        <Text style={[styles.unitChipText, isSelected && styles.unitChipTextSelected]}>
                          {u}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                  <TouchableOpacity
                    onPress={handleCustomUnitToggle}
                    style={styles.unitChipOther}
                    testID={`${testID}-unit-other`}
                  >
                    <Text style={styles.unitChipOtherText}>Otra</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            {unitError ? <Text style={styles.errorInlineText}>{unitError}</Text> : null}
          </View>
        </View>

        {/* 4. Costo Unitario Interno */}
        {canEditCost ? (
          <Input
            label="Costo Unitario Interno (COP)"
            placeholder="Ej: 34500"
            value={unitCost}
            onChangeText={(val) => {
              setUnitCost(val);
              if (costError) setCostError('');
            }}
            keyboardType="numeric"
            error={costError}
            helper="Costo directo base sin IVA ni AIU"
            required
            testID={`${testID}-input-cost`}
          />
        ) : (
          <View style={styles.restrictedCostBox}>
            <Ionicons name="lock-closed" size={16} color={Colors.infoHover} />
            <Text style={styles.restrictedCostText}>
              Costo unitario gestionado exclusivamente por Administración (RN-001)
            </Text>
          </View>
        )}

        {/* 5. Proveedor Sugerido */}
        <Input
          label="Proveedor / Almacén Sugerido"
          placeholder="Ej: Construrama, Corona, Cantera local..."
          value={suggestedSupplier}
          onChangeText={setSuggestedSupplier}
          helper="Opcional: orienta al residente en compras de campo"
          testID={`${testID}-input-supplier`}
        />

        {/* 6. Notas Técnicas */}
        <Input
          label="Notas y Especificaciones Técnicas"
          placeholder="Ej: Rendimiento estimado, dosificación o recomendaciones de instalación..."
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={3}
          style={{ height: 68 }}
          testID={`${testID}-input-notes`}
        />

        {isEditing && item?.id && (
          <ProductSuppliersSection itemType="catalog" itemId={item.id} />
        )}
      </ScrollView>

      {/* Barra de Acciones Inferior */}
      <View style={styles.modalActions}>
        <Button
          label="Cancelar"
          variant="outline"
          size="md"
          onPress={onClose}
          style={styles.cancelBtn}
          testID={`${testID}-cancel-btn`}
        />
        <Button
          label={isEditing ? 'Guardar Cambios' : 'Crear Insumo'}
          variant="primary"
          size="md"
          icon={<Ionicons name="checkmark" size={18} color={Colors.textInverse} />}
          onPress={handleSave}
          style={styles.saveBtn}
          testID={`${testID}-save-btn`}
        />
      </View>
    </View>
  );
}

export function CatalogItemModal({
  visible,
  item,
  onClose,
  onSave,
  canEditCost = true,
  testID = 'catalog-item-modal',
}: CatalogItemModalProps) {
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <InnerCatalogForm
          key={item ? item.id : 'new-item'}
          item={item}
          onClose={onClose}
          onSave={onSave}
          canEditCost={canEditCost}
          testID={testID}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
    ...Shadows.modal,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    ...Typography.title,
    fontSize: 16,
    color: Colors.secondary,
    fontWeight: '800',
  },
  modalSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
  },
  closeBtn: {
    padding: Spacing.xs,
    borderRadius: Radii.sm,
  },
  formScroll: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  fieldGroup: {
    gap: 6,
    marginBottom: 2,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  categoryCard: {
    flex: 1,
    minWidth: '47%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 8,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  categoryCardSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryCardText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  categoryCardTextSelected: {
    color: Colors.textInverse,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'flex-start',
  },
  unitChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  unitChip: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    minWidth: 32,
    alignItems: 'center',
  },
  unitChipSelected: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  unitChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  unitChipTextSelected: {
    color: Colors.textInverse,
  },
  unitChipOther: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: Colors.primaryLight,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.primary,
    alignItems: 'center',
  },
  unitChipOtherText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  customUnitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  unitChipListBtn: {
    padding: 10,
    backgroundColor: Colors.primaryLight,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  errorInlineText: {
    fontSize: 11,
    color: Colors.danger,
    marginTop: 2,
    fontWeight: '600',
  },
  restrictedCostBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.infoLight,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginVertical: 4,
  },
  restrictedCostText: {
    fontSize: 12,
    color: Colors.infoHover,
    flex: 1,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
  },
  saveBtn: {
    flex: 1.5,
    minHeight: 48,
  },
});
