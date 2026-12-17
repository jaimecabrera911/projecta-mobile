import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Input } from '@/components/ui/Input';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { DOCUMENT_TYPES, type ClientType, type DocumentType, type IdentityValue } from '../client-identity';

interface Props {
  value: IdentityValue;
  onChange: (next: IdentityValue) => void;
  /** Mensaje de error ya calculado (se muestra bajo los campos de nombre). */
  error?: string;
  testIDPrefix: string;
}

const TYPES: { value: ClientType; label: string }[] = [
  { value: 'person', label: 'Persona' },
  { value: 'company', label: 'Empresa' },
];

/** Selector persona/empresa y campos de nombre según el tipo: nombres + apellidos, o razón social. */
export function ClientIdentityFields({ value, onChange, error, testIDPrefix }: Props) {
  const set = (patch: Partial<IdentityValue>) => onChange({ ...value, ...patch });
  const nameOk = value.clientType === 'company' ? value.companyName.trim().length >= 2 : Boolean(value.firstName.trim() && value.lastName.trim());
  const pickType = (clientType: ClientType) =>
    set({ clientType, documentType: clientType === 'company' && !value.documentType ? 'NIT' : value.documentType });
  return (
    <View style={styles.root} testID={`${testIDPrefix}-identity`}>
      <Text style={styles.label}>Tipo de cliente</Text>
      <View style={styles.chips}>
        {TYPES.map((t) => {
          const selected = value.clientType === t.value;
          return (
            <TouchableOpacity
              key={t.value}
              testID={`${testIDPrefix}-type-${t.value}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => pickType(t.value)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {value.clientType === 'company' ? (
        <Input
          testID={`${testIDPrefix}-company-input`}
          label="Razón social"
          required
          autoCapitalize="words"
          value={value.companyName}
          error={error}
          onChangeText={(companyName) => set({ companyName })}
          placeholder="Ej: Constructora Andina S.A.S."
        />
      ) : (
        <View style={styles.row}>
          <Input
            testID={`${testIDPrefix}-first-name-input`}
            containerStyle={styles.col}
            label="Nombres"
            required
            autoCapitalize="words"
            value={value.firstName}
            error={error && !value.firstName.trim() ? error : undefined}
            onChangeText={(firstName) => set({ firstName })}
            placeholder="Ej: Juan Andrés"
          />
          <Input
            testID={`${testIDPrefix}-last-name-input`}
            containerStyle={styles.col}
            label="Apellidos"
            required
            autoCapitalize="words"
            value={value.lastName}
            error={error && value.firstName.trim() && !value.lastName.trim() ? error : undefined}
            onChangeText={(lastName) => set({ lastName })}
            placeholder="Ej: Pérez Martínez"
          />
        </View>
      )}

      <View style={styles.row}>
        <View style={styles.col}>
          <SearchableSelect
            testID={`${testIDPrefix}-document-type`}
            label="Tipo de documento *"
            options={DOCUMENT_TYPES.map((d) => ({ value: d.value, label: d.label }))}
            value={value.documentType}
            placeholder="Selecciona el tipo"
            onChange={(v) => set({ documentType: v as DocumentType })}
          />
        </View>
        <Input
          testID={`${testIDPrefix}-document-number-input`}
          containerStyle={styles.col}
          label="Número de documento"
          required
          keyboardType="default"
          autoCapitalize="characters"
          value={value.documentNumber}
          error={error && nameOk ? error : undefined}
          onChangeText={(documentNumber) => set({ documentNumber })}
          placeholder={value.documentType === "NIT" ? "Ej: 900123456-7" : "Ej: 1020304050"}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: Spacing.xs },
  label: { ...Typography.caption, fontWeight: '700', color: Colors.text },
  chips: { flexDirection: 'row', gap: Spacing.xs, marginBottom: Spacing.xs },
  chip: { minHeight: 48, paddingHorizontal: Spacing.md, justifyContent: 'center', borderRadius: Radii.full, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surfaceSubtle },
  chipSelected: { backgroundColor: Colors.secondary, borderColor: Colors.secondary },
  chipText: { ...Typography.bodyBold, color: Colors.textSecondary },
  chipTextSelected: { color: Colors.textInverse },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  col: { flexGrow: 1, flexBasis: 200 },
});
