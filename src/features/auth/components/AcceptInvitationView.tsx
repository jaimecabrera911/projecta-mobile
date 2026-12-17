// src/features/auth/components/AcceptInvitationView.tsx
// Vista pública para aceptar invitaciones por token (/invitaciones y /invitaciones/[token]) vía POST /invitations/accept.
import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Toast } from '@/components/ui/Toast';
import {
  UserProfileFields,
  type UserProfileFormValues,
} from '@/components/users/UserProfileFields';
import { useLocationCatalogs } from '@/hooks/use-location-catalogs';
import { ApiError } from '@/lib/api-client';
import { authApi, type AcceptedExistingTenantResponse } from '@/lib/auth-api';
import { useAuthStore } from '@/stores/auth-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

const EMPTY_INVITATION_FORM: UserProfileFormValues = {
  primerNombre: '',
  segundoNombre: '',
  primerApellido: '',
  segundoApellido: '',
  tipoDocumento: 'CC',
  numeroDocumento: '',
  telefono: '',
  razonSocial: '',
  matriculaProfesional: '',
  especialidad: '',
  departamentoId: '',
  ciudadId: '',
  direccion: '',
  firmaUrl: '',
};

export interface AcceptInvitationViewProps {
  initialToken?: string;
  testID?: string;
}

export function extractInvitationToken(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const marker = '/invitaciones/';
  const idx = trimmed.indexOf(marker);
  if (idx !== -1) {
    const after = trimmed.slice(idx + marker.length);
    return after.split(/[?#]/)[0].replace(/\/+$/, '').trim();
  }
  return trimmed;
}

export function AcceptInvitationView({
  initialToken = '',
  testID = 'accept-invitation-screen',
}: AcceptInvitationViewProps) {
  const { width } = useWindowDimensions();
  const isWide = width >= 720;
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const acceptInvitationSession = useAuthStore((s) => s.acceptInvitationSession);
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const switchTenant = useAuthStore((s) => s.switchTenant);

  const normalizedInitialToken = useMemo(
    () => extractInvitationToken(initialToken),
    [initialToken]
  );

  const [tokenInput, setTokenInput] = useState(normalizedInitialToken);
  const [form, setForm] = useState<UserProfileFormValues>(EMPTY_INVITATION_FORM);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const { documentTypes, departments, cities, loadingCities } = useLocationCatalogs({
    departamentoId: form.departamentoId,
  });

  const [loading, setLoading] = useState(false);
  const [switchingTenant, setSwitchingTenant] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [acceptedTenant, setAcceptedTenant] = useState<AcceptedExistingTenantResponse | null>(null);

  const handleFieldChange = <K extends keyof UserProfileFormValues>(
    field: K,
    value: string
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errorMsg) setErrorMsg(null);
  };

  const effectiveToken = extractInvitationToken(tokenInput);

  const handleSubmit = async () => {
    setErrorMsg(null);

    if (!effectiveToken || effectiveToken.length > 200) {
      setErrorMsg('Ingresa o pega un enlace o código de invitación válido.');
      return;
    }
    if (form.primerNombre.trim().length < 2) {
      setErrorMsg('Ingresa tu primer nombre (mínimo 2 caracteres).');
      return;
    }
    if (form.primerApellido.trim().length < 2) {
      setErrorMsg('Ingresa tu primer apellido (mínimo 2 caracteres).');
      return;
    }
    if (form.numeroDocumento.trim().length < 4) {
      setErrorMsg('Ingresa tu número de documento (mínimo 4 caracteres).');
      return;
    }
    if (password.length < 12 || password.length > 128) {
      setErrorMsg('La contraseña debe tener entre 12 y 128 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    try {
      const result = await authApi.acceptInvitation({
        token: effectiveToken,
        primerNombre: form.primerNombre.trim(),
        segundoNombre: form.segundoNombre.trim() || null,
        primerApellido: form.primerApellido.trim(),
        segundoApellido: form.segundoApellido.trim() || null,
        tipoDocumento: form.tipoDocumento,
        numeroDocumento: form.numeroDocumento.trim(),
        telefono: form.telefono.trim() || null,
        razonSocial: form.razonSocial.trim() || null,
        matriculaProfesional: form.matriculaProfesional.trim() || null,
        especialidad: form.especialidad.trim() || null,
        departamentoId: form.departamentoId || null,
        ciudadId: form.ciudadId || null,
        direccion: form.direccion.trim() || null,
        firmaUrl: form.firmaUrl.trim() || null,
        password,
      });

      if (result.status === 'created') {
        await acceptInvitationSession(result.session);
        router.replace('/(tabs)');
        return;
      }

      if (isAuthenticated) {
        await fetchMe().catch(() => {});
      }
      setAcceptedTenant(result.tenant);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errorCode === 'TOKEN_INVALID') {
          setErrorMsg('El enlace o código de invitación no es válido o ya fue utilizado.');
        } else if (err.errorCode === 'TOKEN_EXPIRED') {
          setErrorMsg('Esta invitación ha caducado. Solicita una nueva al administrador.');
        } else if (err.errorCode === 'TENANT_SUSPENDED') {
          setErrorMsg('La empresa asociada a esta invitación está suspendida.');
        } else if (Array.isArray(err.details) && err.details.length > 0) {
          setErrorMsg(err.details.map((d) => d.message).join('. '));
        } else {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg('No se pudo procesar la invitación. Verifica tu conexión.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchToAcceptedTenant = async () => {
    if (!acceptedTenant) return;
    setSwitchingTenant(true);
    setErrorMsg(null);
    try {
      await switchTenant(acceptedTenant.tenantId);
      router.replace('/(tabs)');
    } catch {
      setErrorMsg('Invitación aceptada, pero no se pudo cambiar automáticamente de empresa.');
    } finally {
      setSwitchingTenant(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeRoot} edges={['top', 'bottom']} testID={testID}>
      <Toast
        visible={!!errorMsg}
        message={errorMsg ?? ''}
        type="danger"
        duration={4200}
        topOffset={Spacing.sm}
        onDismiss={() => setErrorMsg(null)}
        testID={`${testID}-notice`}
      />

      <View style={styles.topBar}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => router.replace(isAuthenticated ? '/(tabs)' : '/login')}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Volver"
          testID={`${testID}-back-btn`}
        >
          <Ionicons name="arrow-back" size={18} color={Colors.textInverse} />
          <Text style={styles.backBtnText}>
            {isAuthenticated ? 'Volver al Tablero' : 'Ir a Iniciar Sesión'}
          </Text>
        </TouchableOpacity>

        <View style={styles.brandChip}>
          <Ionicons name="construct" size={14} color={Colors.primary} />
          <Text style={styles.brandChipText}>ObraFlow</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flexRoot}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.card, isWide && styles.cardWide]}>
            <View style={styles.headerBlock}>
              <View style={styles.iconCircle}>
                <Ionicons name="mail-open-outline" size={24} color={Colors.primary} />
              </View>
              <Text style={styles.title}>Aceptar Invitación</Text>
              <Text style={styles.subtitle}>
                Completa tus datos para unirte a la empresa constructora que te invitó en ObraFlow.
              </Text>
            </View>

            {acceptedTenant ? (
              <View style={styles.successBox} testID={`${testID}-success`}>
                <View style={styles.successHeader}>
                  <Ionicons name="checkmark-circle" size={24} color={Colors.successDark} />
                  <Text style={styles.successTitle}>Invitación Aceptada</Text>
                </View>
                <Text style={styles.successDesc}>
                  Ya eres miembro activo de{' '}
                  <Text style={styles.bold}>{acceptedTenant.tenantName}</Text>.
                  {!isAuthenticated
                    ? ' Inicia sesión con tu correo y contraseña actual para ingresar.'
                    : ''}
                </Text>

                {isAuthenticated ? (
                  <View style={styles.successActions}>
                    <Button
                      label={`Cambiar a ${acceptedTenant.tenantName}`}
                      variant="primary"
                      size="lg"
                      loading={switchingTenant}
                      onPress={handleSwitchToAcceptedTenant}
                      icon={<Ionicons name="swap-horizontal" size={18} color={Colors.textInverse} />}
                      testID={`${testID}-switch-tenant-btn`}
                    />
                    <Button
                      label="Volver al Tablero Actual"
                      variant="outline"
                      size="md"
                      onPress={() => router.replace('/(tabs)')}
                      testID={`${testID}-go-dashboard-btn`}
                    />
                  </View>
                ) : (
                  <Button
                    label="Ir a Iniciar Sesión"
                    variant="primary"
                    size="lg"
                    onPress={() => router.replace('/login')}
                    icon={<Ionicons name="log-in-outline" size={18} color={Colors.textInverse} />}
                    testID={`${testID}-go-login-btn`}
                  />
                )}
              </View>
            ) : (
              <View style={styles.formBody}>
                {normalizedInitialToken ? (
                  <View style={styles.detectedTokenBox} testID={`${testID}-detected-token`}>
                    <Ionicons name="link-outline" size={18} color={Colors.successDark} />
                    <View style={styles.detectedTokenTexts}>
                      <Text style={styles.detectedTokenTitle}>Enlace de invitación verificado</Text>
                      <Text style={styles.detectedTokenCode} numberOfLines={1}>
                        Código: {effectiveToken.slice(0, 12)}...
                      </Text>
                    </View>
                  </View>
                ) : (
                  <Input
                    label="Enlace o código de invitación"
                    required
                    value={tokenInput}
                    onChangeText={(text) => {
                      setTokenInput(text);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Pega aquí el enlace /invitaciones/... o el código"
                    autoCapitalize="none"
                    autoCorrect={false}
                    leftAccessory={<Ionicons name="key-outline" size={18} color={Colors.textMuted} />}
                    testID={`${testID}-token-input`}
                  />
                )}

                <UserProfileFields
                  values={form}
                  onChange={handleFieldChange}
                  documentTypes={documentTypes}
                  departments={departments}
                  cities={cities}
                  loadingCities={loadingCities}
                  isWideOverride={isWide}
                  testIDPrefix={testID}
                />

                <View style={styles.sectionBlock}>
                  <Text style={styles.sectionTitle}>Seguridad</Text>
                  <View style={[styles.gridRow, isWide && styles.gridRowWide]}>
                    <View style={styles.gridCol}>
                      <Input
                        label="Crea tu contraseña"
                        required
                        value={password}
                        onChangeText={(text) => {
                          setPassword(text);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        placeholder="Mínimo 12 caracteres"
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        helper="Entre 12 y 128 caracteres."
                        leftAccessory={
                          <Ionicons name="lock-closed-outline" size={18} color={Colors.textMuted} />
                        }
                        rightAccessory={
                          <TouchableOpacity
                            onPress={() => setShowPassword((prev) => !prev)}
                            style={styles.eyeBtn}
                            accessibilityRole="button"
                            accessibilityLabel={
                              showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                            }
                            testID={`${testID}-toggle-password-btn`}
                          >
                            <Ionicons
                              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                              size={20}
                              color={Colors.textMuted}
                            />
                          </TouchableOpacity>
                        }
                        testID={`${testID}-password-input`}
                      />
                    </View>
                    <View style={styles.gridCol}>
                      <Input
                        label="Confirmar contraseña"
                        required
                        value={confirmPassword}
                        onChangeText={(text) => {
                          setConfirmPassword(text);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        placeholder="Repite la contraseña"
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                      />
                    </View>
                  </View>
                </View>

                <Button
                  label="Crear Cuenta y Unirme"
                  variant="primary"
                  size="lg"
                  loading={loading}
                  onPress={handleSubmit}
                  icon={
                    <Ionicons name="checkmark-circle-outline" size={18} color={Colors.textInverse} />
                  }
                  testID={`${testID}-submit-btn`}
                />
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeRoot: {
    flex: 1,
    backgroundColor: Colors.secondary,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.secondary,
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: 44,
    paddingHorizontal: Spacing.sm,
  },
  backBtnText: {
    ...Typography.bodyBold,
    color: Colors.textInverse,
  },
  brandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.secondaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radii.full,
  },
  brandChipText: {
    ...Typography.caption,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  flexRoot: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    padding: Spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    ...Shadows.card,
  },
  cardWide: {
    maxWidth: 760,
  },
  headerBlock: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
    gap: Spacing.xs,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  title: {
    ...Typography.headline,
    fontSize: 22,
    color: Colors.secondary,
    textAlign: 'center',
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  formBody: {
    gap: Spacing.md,
  },
  detectedTokenBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.successLight,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: Radii.md,
    padding: Spacing.md,
  },
  detectedTokenTexts: {
    flex: 1,
  },
  detectedTokenTitle: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.successDeep,
  },
  detectedTokenCode: {
    ...Typography.mono,
    fontSize: 12,
    color: Colors.successDark,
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
  eyeBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successBox: {
    backgroundColor: Colors.successLight,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  successHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  successTitle: {
    ...Typography.title,
    color: Colors.successDeep,
  },
  successDesc: {
    ...Typography.body,
    color: Colors.successDeep,
    lineHeight: 20,
  },
  bold: {
    fontWeight: '800',
  },
  successActions: {
    gap: Spacing.sm,
  },
});
