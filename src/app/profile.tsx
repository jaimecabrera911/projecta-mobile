import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Redirect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { ApiError } from '@/lib/api-client';
import { authApi } from '@/lib/auth-api';
import { safeBack } from '@/lib/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

function getInitials(name?: string | null, fallback = 'OF'): string {
  if (!name) return fallback;
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ProfileScreen() {
  const {
    isHydrated,
    isAuthenticated,
    user,
    activeTenant,
    memberships,
    switchTenant,
    fetchMe,
    logout,
  } = useAuthStore();

  const [switchingTenantId, setSwitchingTenantId] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const [loadingProfile, setLoadingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  const [primerNombre, setPrimerNombre] = useState('');
  const [segundoNombre, setSegundoNombre] = useState('');
  const [primerApellido, setPrimerApellido] = useState('');
  const [segundoApellido, setSegundoApellido] = useState('');
  const [tipoDocumento, setTipoDocumento] = useState('');
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [telefono, setTelefono] = useState('');
  const [razonSocial, setRazonSocial] = useState('');
  const [matriculaProfesional, setMatriculaProfesional] = useState('');
  const [especialidad, setEspecialidad] = useState('');
  const [departamentoId, setDepartamentoId] = useState('');
  const [ciudadId, setCiudadId] = useState('');
  const [direccion, setDireccion] = useState('');
  const [firmaUrl, setFirmaUrl] = useState('');

  const [docTypes, setDocTypes] = useState<Array<{ code: string; name: string }>>([]);
  const [departments, setDepartments] = useState<Array<{ id: string; name: string }>>([]);
  const [cities, setCities] = useState<Array<{ id: string; name: string }>>([]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    setLoadingProfile(true);
    setProfileError(null);

    Promise.all([
      authApi.getExtendedProfile(),
      authApi.listPublicDocumentTypes().catch(() => []),
      authApi.listPublicDepartments().catch(() => []),
    ])
      .then(([profile, docList, deptList]) => {
        if (!active) return;
        setPrimerNombre(profile.primerNombre ?? '');
        setSegundoNombre(profile.segundoNombre ?? '');
        setPrimerApellido(profile.primerApellido ?? '');
        setSegundoApellido(profile.segundoApellido ?? '');
        setTipoDocumento(profile.tipoDocumento ?? '');
        setNumeroDocumento(profile.numeroDocumento ?? '');
        setTelefono(profile.telefono ?? '');
        setRazonSocial(profile.razonSocial ?? '');
        setMatriculaProfesional(profile.matriculaProfesional ?? '');
        setEspecialidad(profile.especialidad ?? '');
        setDepartamentoId(profile.departamentoId ?? '');
        setCiudadId(profile.ciudadId ?? '');
        setDireccion(profile.direccion ?? '');
        setFirmaUrl(profile.firmaUrl ?? '');
        setDocTypes(docList);
        setDepartments(deptList);
      })
      .catch((err) => {
        if (!active) return;
        setProfileError(
          err instanceof ApiError
            ? err.message
            : 'No pudimos cargar los datos de tu perfil.',
        );
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!departamentoId) {
      setCities([]);
      return;
    }
    let active = true;
    authApi
      .listPublicCities(departamentoId)
      .then((list) => {
        if (!active) return;
        setCities(list);
      })
      .catch(() => {
        if (active) setCities([]);
      });
    return () => {
      active = false;
    };
  }, [departamentoId]);

  if (isHydrated && !isAuthenticated) {
    return <Redirect href="/login" />;
  }

  const avatarInitials = getInitials(user?.name, 'OF');

  const handleSwitchTenant = async (tenantId: string) => {
    if (tenantId === activeTenant?.id || switchingTenantId) return;
    setSwitchingTenantId(tenantId);
    try {
      await switchTenant(tenantId);
    } finally {
      setSwitchingTenantId(null);
    }
  };

  const handleSaveProfile = async () => {
    if (savingProfile) return;
    if (!primerNombre.trim() || !primerApellido.trim()) {
      setProfileError('El primer nombre y el primer apellido son obligatorios.');
      return;
    }
    setProfileError(null);
    setProfileSuccess(null);
    setSavingProfile(true);
    try {
      await authApi.updateExtendedProfile({
        primerNombre: primerNombre.trim(),
        segundoNombre: segundoNombre.trim() || null,
        primerApellido: primerApellido.trim(),
        segundoApellido: segundoApellido.trim() || null,
        tipoDocumento: tipoDocumento.trim() || null,
        numeroDocumento: numeroDocumento.trim() || null,
        telefono: telefono.trim() || null,
        razonSocial: razonSocial.trim() || null,
        matriculaProfesional: matriculaProfesional.trim() || null,
        especialidad: especialidad.trim() || null,
        departamentoId: departamentoId.trim() || null,
        ciudadId: ciudadId.trim() || null,
        direccion: direccion.trim() || null,
        firmaUrl: firmaUrl.trim() || null,
      });
      await fetchMe();
      setProfileSuccess('Perfil actualizado correctamente.');
    } catch (err) {
      setProfileError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo actualizar el perfil. Inténtalo de nuevo.',
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      router.replace('/login');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <View style={styles.screen} testID="profile-screen">
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => safeBack()}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Volver"
            testID="profile-back-btn"
          >
            <Ionicons name="arrow-back" size={18} color={Colors.text} />
            <Text style={styles.backBtnText}>Volver</Text>
          </TouchableOpacity>
          <Text style={styles.pageTitle}>Mi Perfil</Text>
        </View>

        {user && (
          <View style={styles.card} testID="profile-summary-card">
            <View style={styles.userRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{avatarInitials}</Text>
              </View>
              <View style={styles.userTexts}>
                <Text style={styles.userName}>{user.name}</Text>
                <Text style={styles.userEmail}>{user.email}</Text>
              </View>
              {user.isPlatformAdmin ? (
                <View style={styles.superAdminBadge}>
                  <Text style={styles.superAdminBadgeText}>SUPER ADMIN</Text>
                </View>
              ) : activeTenant ? (
                <View style={styles.roleBadge}>
                  <Text style={styles.roleBadgeText}>
                    {activeTenant.role.toUpperCase()}
                  </Text>
                </View>
              ) : null}
            </View>

            {activeTenant && (
              <View style={styles.metaRow}>
                <Ionicons name="business-outline" size={16} color={Colors.textSecondary} />
                <Text style={styles.metaLabel}>Empresa activa:</Text>
                <Text style={styles.metaValue}>{activeTenant.name}</Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.card} testID="profile-details-card">
          <Text style={styles.sectionTitle}>Datos personales y profesionales</Text>

          {loadingProfile ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={styles.loadingText}>Cargando perfil...</Text>
            </View>
          ) : (
            <View style={styles.form}>
              <View style={styles.row}>
                <View style={styles.col}>
                  <Input
                    label="Primer nombre"
                    value={primerNombre}
                    onChangeText={setPrimerNombre}
                    placeholder="Ej: Carlos"
                    testID="profile-primer-nombre"
                  />
                </View>
                <View style={styles.col}>
                  <Input
                    label="Segundo nombre"
                    value={segundoNombre}
                    onChangeText={setSegundoNombre}
                    placeholder="Opcional"
                    testID="profile-segundo-nombre"
                  />
                </View>
              </View>

              <View style={styles.row}>
                <View style={styles.col}>
                  <Input
                    label="Primer apellido"
                    value={primerApellido}
                    onChangeText={setPrimerApellido}
                    placeholder="Ej: Mendoza"
                    testID="profile-primer-apellido"
                  />
                </View>
                <View style={styles.col}>
                  <Input
                    label="Segundo apellido"
                    value={segundoApellido}
                    onChangeText={setSegundoApellido}
                    placeholder="Opcional"
                    testID="profile-segundo-apellido"
                  />
                </View>
              </View>

              <SearchableSelect
                label="Tipo de documento"
                options={docTypes.map((d) => ({ value: d.code, label: d.name }))}
                value={tipoDocumento}
                placeholder="Selecciona tipo de documento"
                onChange={setTipoDocumento}
                testID="profile-tipo-documento"
              />

              <View style={styles.row}>
                <View style={styles.col}>
                  <Input
                    label="Número de documento"
                    value={numeroDocumento}
                    onChangeText={setNumeroDocumento}
                    placeholder="Ej: 1020304050"
                    keyboardType="default"
                    testID="profile-numero-documento"
                  />
                </View>
                <View style={styles.col}>
                  <Input
                    label="Teléfono / Celular"
                    value={telefono}
                    onChangeText={setTelefono}
                    placeholder="Ej: 3001234567"
                    keyboardType="phone-pad"
                    testID="profile-telefono"
                  />
                </View>
              </View>

              <Input
                label="Razón social"
                value={razonSocial}
                onChangeText={setRazonSocial}
                placeholder="Opcional"
                testID="profile-razon-social"
              />

              <View style={styles.row}>
                <View style={styles.col}>
                  <Input
                    label="Matrícula profesional"
                    value={matriculaProfesional}
                    onChangeText={setMatriculaProfesional}
                    placeholder="Opcional"
                    testID="profile-matricula"
                  />
                </View>
                <View style={styles.col}>
                  <Input
                    label="Especialidad"
                    value={especialidad}
                    onChangeText={setEspecialidad}
                    placeholder="Ej: Residente de obra"
                    testID="profile-especialidad"
                  />
                </View>
              </View>

              <SearchableSelect
                label="Departamento"
                options={departments.map((d) => ({ value: d.id, label: d.name }))}
                value={departamentoId}
                placeholder="Selecciona departamento"
                onChange={(val) => {
                  setDepartamentoId(val);
                  setCiudadId('');
                }}
                testID="profile-departamento"
              />

              <SearchableSelect
                label="Ciudad"
                options={cities.map((c) => ({ value: c.id, label: c.name }))}
                value={ciudadId}
                placeholder={
                  departamentoId
                    ? 'Selecciona ciudad'
                    : 'Selecciona primero un departamento'
                }
                onChange={setCiudadId}
                disabled={!departamentoId}
                testID="profile-ciudad"
              />

              <Input
                label="Dirección"
                value={direccion}
                onChangeText={setDireccion}
                placeholder="Opcional"
                testID="profile-direccion"
              />

              <Input
                label="URL de firma"
                value={firmaUrl}
                onChangeText={setFirmaUrl}
                placeholder="https://..."
                autoCapitalize="none"
                keyboardType="url"
                testID="profile-firma-url"
              />

              {profileError && (
                <View style={styles.errorBanner} testID="profile-error-banner">
                  <Ionicons name="alert-circle" size={16} color={Colors.dangerDark} />
                  <Text style={styles.errorBannerText}>{profileError}</Text>
                </View>
              )}

              {profileSuccess && (
                <View style={styles.successBanner} testID="profile-success-banner">
                  <Ionicons name="checkmark-circle" size={16} color={Colors.successDark} />
                  <Text style={styles.successBannerText}>{profileSuccess}</Text>
                </View>
              )}

              <Button
                label="Guardar perfil"
                onPress={() => void handleSaveProfile()}
                loading={savingProfile}
                disabled={savingProfile}
                testID="profile-save-btn"
              />
            </View>
          )}
        </View>

        {memberships.length > 1 && (
          <View style={styles.card} testID="profile-tenants-card">
            <Text style={styles.sectionTitle}>Cambiar Empresa (Tenant)</Text>
            <View style={styles.tenantList}>
              {memberships.map((m) => {
                const isCurrent = m.tenantId === activeTenant?.id;
                const isSwitching = switchingTenantId === m.tenantId;
                return (
                  <TouchableOpacity
                    key={`${m.tenantId}-${m.roleName}`}
                    activeOpacity={0.8}
                    onPress={() => void handleSwitchTenant(m.tenantId)}
                    disabled={Boolean(switchingTenantId)}
                    style={[
                      styles.tenantOption,
                      isCurrent && styles.tenantOptionSelected,
                    ]}
                    testID={`profile-switch-tenant-${m.tenantId}`}
                  >
                    <Ionicons
                      name="business"
                      size={18}
                      color={isCurrent ? Colors.primary : Colors.textSecondary}
                    />
                    <View style={styles.tenantTexts}>
                      <Text style={styles.tenantName}>{m.tenantName}</Text>
                      <Text style={styles.tenantRole}>Rol: {m.roleName}</Text>
                    </View>
                    {isSwitching ? (
                      <ActivityIndicator size="small" color={Colors.primary} />
                    ) : isCurrent ? (
                      <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => void handleLogout()}
          disabled={loggingOut}
          style={styles.logoutBtn}
          accessibilityRole="button"
          accessibilityLabel="Cerrar sesión"
          testID="profile-logout-btn"
        >
          {loggingOut ? (
            <ActivityIndicator size="small" color={Colors.dangerDark} />
          ) : (
            <>
              <Ionicons name="log-out-outline" size={18} color={Colors.dangerDark} />
              <Text style={styles.logoutBtnText}>Cerrar Sesión</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    gap: Spacing.md,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    minHeight: 40,
  },
  backBtnText: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.text,
  },
  pageTitle: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...Shadows.card,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: Radii.full,
    backgroundColor: Colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: Colors.textInverse,
    fontSize: 18,
    fontWeight: '800',
  },
  userTexts: {
    flex: 1,
  },
  userName: {
    ...Typography.title,
    color: Colors.text,
  },
  userEmail: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  roleBadge: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primarySubtle,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primaryHover,
  },
  superAdminBadge: {
    backgroundColor: Colors.secondary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  superAdminBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 0.4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  metaLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  metaValue: {
    ...Typography.bodyBold,
    color: Colors.text,
  },
  sectionTitle: {
    ...Typography.bodyBold,
    color: Colors.secondary,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  loadingText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  form: {
    gap: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  col: {
    flex: 1,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: Radii.md,
    padding: Spacing.sm,
  },
  errorBannerText: {
    ...Typography.caption,
    color: Colors.dangerDark,
    flex: 1,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.successLight,
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: Radii.md,
    padding: Spacing.sm,
  },
  successBannerText: {
    ...Typography.caption,
    color: Colors.successDark,
    flex: 1,
  },
  tenantList: {
    gap: Spacing.xs,
  },
  tenantOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  tenantOptionSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  tenantTexts: {
    flex: 1,
  },
  tenantName: {
    ...Typography.bodyBold,
    color: Colors.text,
  },
  tenantRole: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  logoutBtn: {
    minHeight: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  logoutBtnText: {
    ...Typography.bodyBold,
    color: Colors.dangerDark,
  },
});
