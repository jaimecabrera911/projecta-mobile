// Campo "Banco" para abonos: selector con búsqueda y alta rápida de un banco nuevo.
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import type { Bank } from '../types';

function sortBanks(banks: Bank[]): Bank[] {
  return [...banks].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'es'),
  );
}

interface Props {
  banks: Bank[];
  value: string;
  onChange: (id: string) => void;
  onCreate?: (name: string) => Promise<Bank>;
  testID?: string;
}

export function BankField({ banks, value, onChange, onCreate, testID = 'payment-bank' }: Props) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const options = sortBanks(banks.filter((b) => b.isActive || b.id === value)).map((b) => ({
    value: b.id,
    label: b.name,
  }));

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
      setError('No se pudo crear el banco. Revisa que el nombre no esté repetido.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root} testID={`${testID}-field`}>
      <SearchableSelect
        label="Banco (opcional)"
        placeholder="Selecciona un banco"
        options={options}
        value={value}
        onChange={onChange}
        testID={testID}
      />
      {onCreate && !adding ? (
        <TouchableOpacity
          style={styles.link}
          onPress={() => setAdding(true)}
          accessibilityRole="button"
          testID={`${testID}-add`}
        >
          <Text style={styles.linkText}>Crear un banco nuevo</Text>
        </TouchableOpacity>
      ) : null}
      {onCreate && adding ? (
        <View style={styles.addBox}>
          <Input
            label="Nombre del banco"
            placeholder="Ej. Banco de Bogotá"
            value={name}
            onChangeText={setName}
            error={error ?? undefined}
            testID={`${testID}-new-input`}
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
              testID={`${testID}-new-cancel`}
            />
            <Button
              label={saving ? 'Guardando...' : 'Agregar'}
              onPress={() => void save()}
              disabled={saving}
              style={styles.addBtn}
              testID={`${testID}-new-save`}
            />
          </View>
        </View>
      ) : null}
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
