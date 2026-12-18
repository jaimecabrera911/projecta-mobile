// Campo "Categoría" del proveedor: lista seleccionable con búsqueda y alta rápida de una categoría nueva.
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import type { SupplierCategoryEntry } from '@/lib/supplier-api';
import { Colors, Spacing, Typography } from '@/theme/tokens';

interface Props {
  categories: SupplierCategoryEntry[];
  value: string;
  onChange: (id: string) => void;
  /** Crea la categoría y devuelve la entrada creada; lanza si falla. */
  onCreate?: (name: string) => Promise<SupplierCategoryEntry>;
}

export function SupplierCategoryField({ categories, value, onChange, onCreate }: Props) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const options = categories
    .filter((c) => c.isActive || c.id === value)
    .map((c) => ({ value: c.id, label: c.name }));

  const save = async () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Escribe al menos 2 caracteres.');
      return;
    }
    if (!onCreate) return;
    setSaving(true);
    setError(null);
    try {
      const created = await onCreate(trimmed);
      onChange(created.id);
      setName('');
      setAdding(false);
    } catch {
      setError('No se pudo crear la categoría. Revisa que el nombre no esté repetido.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root} testID="supplier-category-field">
      <SearchableSelect
        label="Categoría"
        placeholder="Selecciona una categoría"
        options={options}
        value={value}
        onChange={onChange}
        testID="supplier-category"
      />
      {onCreate && !adding && (
        <TouchableOpacity
          style={styles.link}
          onPress={() => setAdding(true)}
          accessibilityRole="button"
          testID="supplier-category-add"
        >
          <Text style={styles.linkText}>Crear una categoría nueva</Text>
        </TouchableOpacity>
      )}
      {onCreate && adding && (
        <View style={styles.addBox}>
          <Input
            label="Nombre de la categoría"
            placeholder="Ej. Vidrios y aluminio"
            value={name}
            onChangeText={setName}
            error={error ?? undefined}
            testID="supplier-category-new-input"
          />
          <View style={styles.addActions}>
            <Button
              label="Cancelar"
              variant="outline"
              onPress={() => {
                setAdding(false);
                setName('');
                setError(null);
              }}
              style={styles.addBtn}
              testID="supplier-category-new-cancel"
            />
            <Button
              label={saving ? 'Guardando...' : 'Agregar'}
              onPress={() => void save()}
              disabled={saving}
              style={styles.addBtn}
              testID="supplier-category-new-save"
            />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: Spacing.xs },
  link: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { ...Typography.bodyBold, color: Colors.primary },
  addBox: { gap: Spacing.sm },
  addActions: { flexDirection: 'row', gap: Spacing.sm },
  addBtn: { flex: 1 },
});
