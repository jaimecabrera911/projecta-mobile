// src/components/users/UserProfileFields.tsx
// Campos reutilizables de perfil personal, identificación, contacto y ubicación (1-2 columnas responsivas).
import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '@/components/ui/Input';
import {
  SearchableSelect,
  type SearchableSelectOption,
} from '@/components/ui/SearchableSelect';
import { Colors, Spacing, Typography } from '@/theme/tokens';

export interface UserProfileFormValues {
  primerNombre: string;
  segundoNombre: string;
  primerApellido: string;
  segundoApellido: string;
  tipoDocumento: string;
  numeroDocumento: string;
  email?: string;
  telefono: string;
  razonSocial: string;
  matriculaProfesional: string;
  especialidad: string;
  departamentoId: string;
  ciudadId: string;
  direccion: string;
  firmaUrl: string;
}

export interface UserProfileFieldsProps {
  values: UserProfileFormValues;
  onChange: <K extends keyof UserProfileFormValues>(
    field: K,
    value: string
  ) => void;
  documentTypes: SearchableSelectOption[];
  departments: SearchableSelectOption[];
  cities: SearchableSelectOption[];
  loadingCities?: boolean;
  editable?: boolean;
  showEmail?: boolean;
  showSectionHeaders?: boolean;
  requireIdentity?: boolean;
  isWideOverride?: boolean;
  testIDPrefix?: string;
  extraIdentificationSlot?: React.ReactNode;
}

export function UserProfileFields({
  values,
  onChange,
  documentTypes,
  departments,
  cities,
  loadingCities = false,
  editable = true,
  showEmail = false,
  showSectionHeaders = true,
  requireIdentity = true,
  isWideOverride,
  testIDPrefix = 'user-profile',
  extraIdentificationSlot,
}: UserProfileFieldsProps) {
  const { width } = useWindowDimensions();
  const isWide = isWideOverride ?? width >= 720;

  return (
    <View style={styles.sectionsWrap}>
      <View style={styles.sectionBlock}>
        {showSectionHeaders && (
          <Text style={styles.sectionTitle}>Datos personales</Text>
        )}
        <View style={[styles.gridRow, isWide && styles.gridRowWide]}>
          <View style={styles.gridCol}>
            <Input
              label="Primer nombre"
              required={requireIdentity}
              value={values.primerNombre}
              onChangeText={(v) => onChange('primerNombre', v)}
              placeholder="Ej. Carlos"
              autoCapitalize="words"
              editable={editable}
              leftAccessory={
                <Ionicons name="person-outline" size={18} color={Colors.textMuted} />
              }
              testID={`${testIDPrefix}-primer-nombre`}
            />
          </View>
          <View style={styles.gridCol}>
            <Input
              label="Segundo nombre"
              value={values.segundoNombre}
              onChangeText={(v) => onChange('segundoNombre', v)}
              placeholder="Opcional"
              autoCapitalize="words"
              editable={editable}
              testID={`${testIDPrefix}-segundo-nombre`}
            />
          </View>
        </View>

        <View style={[styles.gridRow, isWide && styles.gridRowWide]}>
          <View style={styles.gridCol}>
            <Input
              label="Primer apellido"
              required={requireIdentity}
              value={values.primerApellido}
              onChangeText={(v) => onChange('primerApellido', v)}
              placeholder="Ej. Mendoza"
              autoCapitalize="words"
              editable={editable}
              testID={`${testIDPrefix}-primer-apellido`}
            />
          </View>
          <View style={styles.gridCol}>
            <Input
              label="Segundo apellido"
              value={values.segundoApellido}
              onChangeText={(v) => onChange('segundoApellido', v)}
              placeholder="Opcional"
              autoCapitalize="words"
              editable={editable}
              testID={`${testIDPrefix}-segundo-apellido`}
            />
          </View>
        </View>
      </View>

      <View style={[styles.sectionBlock, { zIndex: 40 }]}>
        {showSectionHeaders && (
          <Text style={styles.sectionTitle}>Identificación y contacto</Text>
        )}
        <View style={[styles.gridRow, isWide && styles.gridRowWide, { zIndex: 40 }]}>
          <View style={[styles.gridCol, { zIndex: 40 }]}>
            <SearchableSelect
              label="Tipo de documento"
              options={documentTypes}
              value={values.tipoDocumento}
              placeholder="Selecciona tipo de documento"
              onChange={(v) => onChange('tipoDocumento', v)}
              disabled={!editable}
              testID={`${testIDPrefix}-tipo-documento`}
            />
          </View>
          <View style={styles.gridCol}>
            <Input
              label="Número de documento"
              required={requireIdentity}
              value={values.numeroDocumento}
              onChangeText={(v) => onChange('numeroDocumento', v)}
              placeholder="10203040"
              editable={editable}
              testID={`${testIDPrefix}-numero-documento`}
            />
          </View>
        </View>

        <View style={[styles.gridRow, isWide && styles.gridRowWide]}>
          <View style={styles.gridCol}>
            <Input
              label="Teléfono / Celular"
              value={values.telefono}
              onChangeText={(v) => onChange('telefono', v)}
              placeholder="3001234567"
              keyboardType="phone-pad"
              editable={editable}
              testID={`${testIDPrefix}-telefono`}
            />
          </View>
          <View style={styles.gridCol}>
            <Input
              label="Razón social"
              value={values.razonSocial}
              onChangeText={(v) => onChange('razonSocial', v)}
              placeholder="Opcional"
              editable={editable}
              testID={`${testIDPrefix}-razon-social`}
            />
          </View>
        </View>

        {showEmail && (
          <Input
            label="Correo electrónico"
            value={values.email ?? ''}
            onChangeText={(v) => onChange('email', v)}
            placeholder="Opcional"
            autoCapitalize="none"
            keyboardType="email-address"
            editable={editable}
            testID={`${testIDPrefix}-email`}
          />
        )}

        {extraIdentificationSlot}
      </View>

      <View style={[styles.sectionBlock, { zIndex: 20 }]}>
        {showSectionHeaders && (
          <Text style={styles.sectionTitle}>Información profesional y ubicación</Text>
        )}
        <View style={[styles.gridRow, isWide && styles.gridRowWide]}>
          <View style={styles.gridCol}>
            <Input
              label="Matrícula profesional"
              value={values.matriculaProfesional}
              onChangeText={(v) => onChange('matriculaProfesional', v)}
              placeholder="Opcional"
              editable={editable}
              testID={`${testIDPrefix}-matricula`}
            />
          </View>
          <View style={styles.gridCol}>
            <Input
              label="Especialidad"
              value={values.especialidad}
              onChangeText={(v) => onChange('especialidad', v)}
              placeholder="Ej. Residente de obra"
              editable={editable}
              testID={`${testIDPrefix}-especialidad`}
            />
          </View>
        </View>

        <View style={[styles.gridRow, isWide && styles.gridRowWide, { zIndex: 20 }]}>
          <View style={[styles.gridCol, { zIndex: 25 }]}>
            <SearchableSelect
              label="Departamento"
              options={departments}
              value={values.departamentoId}
              placeholder="Selecciona departamento"
              onChange={(val) => {
                onChange('departamentoId', val);
                onChange('ciudadId', '');
              }}
              disabled={!editable}
              testID={`${testIDPrefix}-departamento`}
            />
          </View>
          <View style={[styles.gridCol, { zIndex: 20 }]}>
            <SearchableSelect
              label="Ciudad"
              options={cities}
              value={values.ciudadId}
              disabled={!editable || !values.departamentoId || loadingCities}
              placeholder={
                !values.departamentoId
                  ? 'Selecciona primero un departamento'
                  : loadingCities
                    ? 'Cargando ciudades...'
                    : 'Selecciona ciudad'
              }
              onChange={(v) => onChange('ciudadId', v)}
              testID={`${testIDPrefix}-ciudad`}
            />
          </View>
        </View>

        <View style={[styles.gridRow, isWide && styles.gridRowWide]}>
          <View style={styles.gridCol}>
            <Input
              label="Dirección"
              value={values.direccion}
              onChangeText={(v) => onChange('direccion', v)}
              placeholder="Opcional"
              editable={editable}
              testID={`${testIDPrefix}-direccion`}
            />
          </View>
          <View style={styles.gridCol}>
            <Input
              label="URL de firma"
              value={values.firmaUrl}
              onChangeText={(v) => onChange('firmaUrl', v)}
              placeholder="https://..."
              autoCapitalize="none"
              keyboardType="url"
              editable={editable}
              testID={`${testIDPrefix}-firma-url`}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionsWrap: {
    gap: Spacing.lg,
  },
  sectionBlock: {
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  sectionTitle: {
    ...Typography.bodyBold,
    color: Colors.secondary,
    fontSize: 13.5,
  },
  gridRow: {
    flexDirection: 'column',
    gap: Spacing.sm,
  },
  gridRowWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  gridCol: {
    flex: 1,
  },
});
