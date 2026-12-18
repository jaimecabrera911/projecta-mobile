// Alta y edición de un ítem del catálogo unificado (insumo o acabado).
import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ResponsiveModalSurface } from '@/components/ui/ResponsiveModalSurface';
import { SelectChip } from '@/components/ui/SelectChip';
import type { CatalogCategory } from '@/stores/catalog-store';
import type { CatalogEntry, CatalogGroup, CatalogKind, SaveCatalogEntryPayload } from '@/lib/catalog-api';
import { ColorField } from './ColorField';
import { GroupField } from './GroupField';
import { formatThousands } from '@/lib/format-number';
import { Colors, Spacing, Typography } from '@/theme/tokens';

interface Props {
  visible: boolean;
  entry: CatalogEntry | null;
  canEditCost: boolean;
  groups: CatalogGroup[];
  /** Tras crear un grupo desde el selector, para recargar la lista. */
  onGroupCreated: () => void;
  onClose: () => void;
  onSave: (payload: SaveCatalogEntryPayload) => Promise<void>;
}

const UNITS = ['un', 'm\u00b2', 'ml', 'm\u00b3', 'kg', 'l\u00e1mina', 'rollo', 'gl', 'hr', 'dia'];
const CATEGORIES: { value: CatalogCategory; label: string }[] = [
  { value: 'material', label: 'Material' },
  { value: 'equipment', label: 'Equipo' },
  { value: 'labor', label: 'Mano de obra' },
  { value: 'subcontract', label: 'Subcontrato' },
];
const HEX = /^#[0-9a-fA-F]{6}$/;

function Form({ entry, canEditCost, groups, onGroupCreated, onClose, onSave }: Omit<Props, 'visible'>) {
  const [kind, setKind] = useState<CatalogKind>(entry?.kind ?? 'acabado');
  const [name, setName] = useState(entry?.name ?? '');
  const [code, setCode] = useState(entry?.code ?? '');
  const [category, setCategory] = useState<CatalogCategory>(entry?.category ?? 'material');
  const [groupId, setGroupId] = useState<string | null>(entry?.groupId ?? null);
  const [brand, setBrand] = useState(entry?.brand ?? '');
  const [color, setColor] = useState(entry?.color ?? '');
  const [finish, setFinish] = useState(entry?.finish ?? '');
  const [swatchHex, setSwatchHex] = useState(entry?.swatchHex ?? '');
  const [unit, setUnit] = useState(entry?.unit ?? 'un');
  const [unitCost, setUnitCost] = useState(entry?.unitCost ? formatThousands(String(entry.unitCost)) : '');
  const [notes, setNotes] = useState(entry?.notes ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const submit = async () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Escribe un nombre de al menos 2 caracteres.';
    if (!unit.trim()) next.unit = 'Indica la unidad de medida.';
    if (swatchHex.trim() && !HEX.test(swatchHex.trim())) next.swatchHex = 'Usa un color hexadecimal como #A67B5B.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    setSubmitError('');
    try {
      await onSave({
        code, name, kind, category, unit,
        unitCost: Number(unitCost.replace(/\D/g, '')) || 0,
        groupId, brand, color, finish, swatchHex, notes,
      });
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'No se pudo guardar el ítem.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <View style={styles.header}>
        <Text style={styles.title}>{entry ? 'Editar ítem' : 'Nuevo ítem'}</Text>
        <TouchableOpacity onPress={onClose} style={styles.close} accessibilityLabel="Cerrar" testID="catalog-form-close">
          <Ionicons name="close" size={22} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <SelectChip
          label="Tipo"
          options={[{ value: 'acabado', label: 'Acabado' }, { value: 'insumo', label: 'Insumo' }]}
          selectedValue={kind}
          onSelect={setKind}
          testID="catalog-form-kind"
        />
        <Input label="Nombre" required value={name} onChangeText={setName} error={errors.name} placeholder="Ej. Melamina RH 15mm" testID="catalog-form-name" />
        <Input label="Código / SKU" value={code} onChangeText={setCode} placeholder="Ej. ACA-TAB-015" autoCapitalize="characters" testID="catalog-form-code" />
        <GroupField
          groups={groups}
          kind={kind}
          value={groupId}
          canCreate
          onChange={setGroupId}
          onCreated={onGroupCreated}
        />
        <View style={styles.row}>
          <View style={styles.half}><Input label="Marca" value={brand} onChangeText={setBrand} placeholder="Pelícano" testID="catalog-form-brand" /></View>
          <View style={styles.half}><Input label="Color" value={color} onChangeText={setColor} placeholder="Roble Dakar" testID="catalog-form-color" /></View>
        </View>
        <Input label="Acabado o especificación" value={finish} onChangeText={setFinish} placeholder="Sincronizado Poro Mate" testID="catalog-form-finish" />
        <ColorField value={swatchHex} onChange={setSwatchHex} />
        {errors.swatchHex ? <Text style={styles.error}>{errors.swatchHex}</Text> : null}
        <SelectChip label="Naturaleza del costo" options={CATEGORIES} selectedValue={category} onSelect={setCategory} testID="catalog-form-category" />
        <SelectChip label="Unidad" options={UNITS.map((u) => ({ value: u, label: u }))} selectedValue={unit} onSelect={setUnit} testID="catalog-form-unit" />
        {errors.unit ? <Text style={styles.error}>{errors.unit}</Text> : null}
        {canEditCost && (
          <Input
            label="Costo de referencia"
            value={unitCost}
            onChangeText={(v) => setUnitCost(formatThousands(v))}
            keyboardType="numeric"
            placeholder="0"
            helper="Los precios por proveedor se cargan al asociar proveedores."
            testID="catalog-form-cost"
          />
        )}
        <Input label="Descripción" value={notes} onChangeText={setNotes} multiline placeholder="Uso, resistencia, recomendaciones" testID="catalog-form-notes" />
        {submitError ? <Text style={styles.error} testID="catalog-form-error">{submitError}</Text> : null}
      </ScrollView>
      <View style={styles.footer}>
        <Button label="Cancelar" variant="outline" onPress={onClose} testID="catalog-form-cancel" style={{ flex: 1 }} />
        <Button label={entry ? 'Guardar cambios' : 'Crear ítem'} onPress={submit} loading={saving} testID="catalog-form-save" style={{ flex: 1 }} />
      </View>
    </>
  );
}

export function CatalogEntryFormModal({ visible, entry, ...rest }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={rest.onClose}>
      <ResponsiveModalSurface>
        {/* key: reinicia el formulario al cambiar de ítem */}
        {visible && <Form key={entry?.id ?? 'new'} entry={entry} {...rest} />}
      </ResponsiveModalSurface>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  title: { ...Typography.headline, color: Colors.text },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  body: { padding: Spacing.lg, gap: Spacing.md },
  row: { flexDirection: 'row', gap: Spacing.md },
  half: { flex: 1 },
  error: { ...Typography.caption, color: Colors.dangerDark },
  footer: { flexDirection: 'row', gap: Spacing.md, padding: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.border },
});
