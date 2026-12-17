// Edición de los datos de la empresa (tenant). Solo con permiso tenant.manage; los demás ven los datos.
import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Toast } from '@/components/ui/Toast';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage';
import { safeBack } from '@/lib/navigation';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { COMPANY_LOGO_ENDPOINT } from '../api';
import { useCompanyScreen } from '../hooks/use-company-screen';

const HEX = /^#[0-9a-fA-F]{6}$/;
const WIDE_BREAKPOINT = 640;

/** Celda de la cuadrícula: 2 columnas en pantallas anchas, 1 en móvil; `full` ocupa toda la fila. */
function Cell({ children, full, style }: { children: React.ReactNode; full?: boolean; style?: ViewStyle }) {
  const { width } = useWindowDimensions();
  const twoCols = width >= WIDE_BREAKPOINT && !full;
  return <View style={[twoCols ? styles.cellHalf : styles.cellFull, style]}>{children}</View>;
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {hint ? <Text style={styles.cardHint}>{hint}</Text> : null}
      <View style={styles.fields}>{children}</View>
    </View>
  );
}

export function CompanyProfileScreen() {
  const c = useCompanyScreen();
  const ro = !c.canManage;
  const colorOk = !c.form.brandColor || HEX.test(c.form.brandColor);
  const logoUri = c.tenant?.profile.hasLogo
    ? `${COMPANY_LOGO_ENDPOINT}?v=${encodeURIComponent(c.tenant.profile.logoUpdatedAt ?? '')}`
    : null;

  return (
    <View style={styles.screen} testID="company-screen">
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => safeBack('/(tabs)')}
            style={styles.backBtn}
            accessibilityLabel="Volver"
            testID="company-back-btn"
          >
            <Ionicons name="arrow-back" size={22} color={Colors.text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Datos de la empresa</Text>
            <Text style={styles.subtitle}>Aparecen en propuestas, estados de cuenta y fichas PDF.</Text>
          </View>
        </View>

        {c.loading ? (
          <ActivityIndicator color={Colors.primary} style={{ marginTop: Spacing.xl }} testID="company-loading" />
        ) : (
          <>
            <Section title="Logo y marca" hint="PNG, JPG o WebP. Se reduce automáticamente. Sale en el encabezado de los PDF.">
              <View style={[styles.logoRow, { width: '100%' }]}>
                <View style={styles.logoBox} testID="company-logo-preview">
                  {logoUri ? (
                    <AuthenticatedImage uri={logoUri} style={styles.logoImg} resizeMode="contain" testID="company-logo-img" />
                  ) : (
                    <Ionicons name="business-outline" size={34} color={Colors.textSecondary} />
                  )}
                </View>
                {!ro && (
                  <View style={styles.logoActions}>
                    <Button
                      label={logoUri ? 'Cambiar logo' : 'Subir logo'}
                      variant="outline"
                      loading={c.logoBusy}
                      onPress={c.changeLogo}
                      testID="company-logo-upload-btn"
                    />
                    {logoUri ? (
                      <Button label="Quitar logo" variant="ghost" onPress={c.removeLogo} testID="company-logo-remove-btn" />
                    ) : null}
                  </View>
                )}
              </View>
              <Cell>
              <Input
                label="Color de marca"
                helper="Formato #RRGGBB. Vacío usa el naranja de ObraFlow."
                error={colorOk ? undefined : 'Color no válido'}
                value={c.form.brandColor}
                onChangeText={(v) => c.setField('brandColor', v)}
                editable={!ro}
                autoCapitalize="none"
                placeholder="#EA580C"
                testID="company-brandcolor-input"
                rightAccessory={
                  <View
                    style={[styles.swatch, { backgroundColor: HEX.test(c.form.brandColor) ? c.form.brandColor : '#EA580C' }]}
                  />
                }
              />
              </Cell>
            </Section>

            <Section title="Identidad">
              <Cell><Input label="Nombre comercial" value={c.form.name} onChangeText={(v) => c.setField('name', v)} editable={!ro} testID="company-name-input" /></Cell>
              <Cell><Input label="Razón social" value={c.form.legalName} onChangeText={(v) => c.setField('legalName', v)} editable={!ro} testID="company-legalname-input" /></Cell>
              <Cell><Input label="NIT" value={c.form.taxId} onChangeText={(v) => c.setField('taxId', v)} editable={!ro} placeholder="901.234.567-8" testID="company-taxid-input" /></Cell>
              <Cell full><Input label="Eslogan" value={c.form.tagline} onChangeText={(v) => c.setField('tagline', v)} editable={!ro} testID="company-tagline-input" /></Cell>
            </Section>

            <Section title="Contacto">
              <Cell><Input label="Teléfono" value={c.form.phone} onChangeText={(v) => c.setField('phone', v)} editable={!ro} keyboardType="phone-pad" testID="company-phone-input" /></Cell>
              <Cell><Input label="Correo" value={c.form.email} onChangeText={(v) => c.setField('email', v)} editable={!ro} keyboardType="email-address" autoCapitalize="none" testID="company-email-input" /></Cell>
              <Cell full><Input label="Sitio web" value={c.form.website} onChangeText={(v) => c.setField('website', v)} editable={!ro} autoCapitalize="none" placeholder="www.miempresa.co" testID="company-website-input" /></Cell>
            </Section>

            <Section title="Ubicación">
              <Cell style={{ zIndex: 30 }}>
                <SearchableSelect
                  label="Departamento"
                  options={c.departments}
                  value={c.departmentId}
                  placeholder="Selecciona departamento"
                  onChange={c.selectDepartment}
                  disabled={ro}
                  testID="company-department-select"
                />
              </Cell>
              <Cell style={{ zIndex: 20 }}>
                <SearchableSelect
                  label="Ciudad"
                  options={c.cities}
                  value={c.cityId}
                  disabled={ro || !c.departmentId || c.loadingCities}
                  placeholder={
                    !c.departmentId
                      ? 'Selecciona primero un departamento'
                      : c.loadingCities
                        ? 'Cargando ciudades...'
                        : 'Selecciona ciudad'
                  }
                  onChange={c.selectCity}
                  testID="company-city-select"
                />
              </Cell>
              <Cell full><Input label="Dirección" value={c.form.address} onChangeText={(v) => c.setField('address', v)} editable={!ro} testID="company-address-input" /></Cell>
            </Section>

            <Section title="Documentos" hint="Nota que se imprime al pie de cada PDF (garantías, vigencia de la oferta, etc.).">
              <Cell full>
              <Input
                label="Nota al pie"
                value={c.form.documentFooter}
                onChangeText={(v) => c.setField('documentFooter', v)}
                editable={!ro}
                multiline
                numberOfLines={3}
                testID="company-footer-input"
              />
              </Cell>
            </Section>

            {ro ? (
              <Text style={styles.readOnly} testID="company-readonly-note">
                Solo el administrador de la empresa puede editar estos datos.
              </Text>
            ) : (
              <Button
                label="Guardar cambios"
                loading={c.saving}
                disabled={!colorOk}
                onPress={c.save}
                testID="company-save-btn"
              />
            )}
          </>
        )}
      </ScrollView>
      <Toast visible={c.toast.visible} message={c.toast.message} type={c.toast.type} onDismiss={c.dismissToast} testID="company-toast" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.lg, gap: Spacing.md, width: '100%', maxWidth: 760, alignSelf: 'center', paddingBottom: Spacing.xxl },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  backBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: Radii.md },
  title: { ...Typography.headline, color: Colors.secondary },
  subtitle: { ...Typography.caption, color: Colors.textSecondary },
  card: { backgroundColor: Colors.surface, borderRadius: Radii.lg, padding: Spacing.lg, gap: Spacing.sm, ...Shadows.card },
  cardTitle: { ...Typography.headline, fontSize: 15, color: Colors.secondary },
  cardHint: { ...Typography.caption, color: Colors.textSecondary },
  fields: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.md, rowGap: Spacing.sm },
  cellHalf: { width: '48.5%', flexGrow: 1, flexBasis: '48%' },
  cellFull: { width: '100%' },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, flexWrap: 'wrap' },
  logoBox: {
    width: 120, height: 120, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background, overflow: 'hidden',
  },
  logoImg: { width: 112, height: 112 },
  logoActions: { gap: Spacing.xs, minWidth: 160 },
  swatch: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: Colors.border },
  readOnly: { ...Typography.caption, color: Colors.textSecondary, textAlign: 'center' },
});
