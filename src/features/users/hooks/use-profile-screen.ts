// src/features/users/hooks/use-profile-screen.ts
// Hook que encapsula carga, estado y guardado de Mi Perfil.
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { useLocationCatalogs } from '@/hooks/use-location-catalogs';
import { ApiError } from '@/lib/api-client';
import { authApi } from '@/lib/auth-api';
import { useAuthStore } from '@/stores/auth-store';
import type { UserProfileFormValues } from '../components/UserProfileFields';

const EMPTY_PROFILE_FORM: UserProfileFormValues = {
  primerNombre: '',
  segundoNombre: '',
  primerApellido: '',
  segundoApellido: '',
  tipoDocumento: '',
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

export function useProfileScreen() {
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
  const [form, setForm] = useState<UserProfileFormValues>(EMPTY_PROFILE_FORM);

  const { documentTypes, departments, cities, loadingCities } = useLocationCatalogs({
    departamentoId: form.departamentoId,
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reinicia/carga estado al cambiar la entrada del efecto
    setLoadingProfile(true);
    setProfileError(null);

    authApi
      .getExtendedProfile()
      .then((profile) => {
        if (!active) return;
        setForm({
          primerNombre: profile.primerNombre ?? '',
          segundoNombre: profile.segundoNombre ?? '',
          primerApellido: profile.primerApellido ?? '',
          segundoApellido: profile.segundoApellido ?? '',
          tipoDocumento: profile.tipoDocumento ?? '',
          numeroDocumento: profile.numeroDocumento ?? '',
          telefono: profile.telefono ?? '',
          razonSocial: profile.razonSocial ?? '',
          matriculaProfesional: profile.matriculaProfesional ?? '',
          especialidad: profile.especialidad ?? '',
          departamentoId: profile.departamentoId ?? '',
          ciudadId: profile.ciudadId ?? '',
          direccion: profile.direccion ?? '',
          firmaUrl: profile.firmaUrl ?? '',
        });
      })
      .catch((err) => {
        if (!active) return;
        setProfileError(
          err instanceof ApiError
            ? err.message
            : 'No pudimos cargar los datos de tu perfil.'
        );
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleFieldChange = <K extends keyof UserProfileFormValues>(
    field: K,
    value: string
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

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
    if (!form.primerNombre.trim() || !form.primerApellido.trim()) {
      setProfileError('El primer nombre y el primer apellido son obligatorios.');
      return;
    }
    setProfileError(null);
    setProfileSuccess(null);
    setSavingProfile(true);
    try {
      await authApi.updateExtendedProfile({
        primerNombre: form.primerNombre.trim(),
        segundoNombre: form.segundoNombre.trim() || null,
        primerApellido: form.primerApellido.trim(),
        segundoApellido: form.segundoApellido.trim() || null,
        tipoDocumento: form.tipoDocumento.trim() || null,
        numeroDocumento: form.numeroDocumento.trim() || null,
        telefono: form.telefono.trim() || null,
        razonSocial: form.razonSocial.trim() || null,
        matriculaProfesional: form.matriculaProfesional.trim() || null,
        especialidad: form.especialidad.trim() || null,
        departamentoId: form.departamentoId.trim() || null,
        ciudadId: form.ciudadId.trim() || null,
        direccion: form.direccion.trim() || null,
        firmaUrl: form.firmaUrl.trim() || null,
      });
      await fetchMe();
      setProfileSuccess('Perfil actualizado correctamente.');
    } catch (err) {
      setProfileError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo actualizar el perfil. Inténtalo de nuevo.'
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

  return {
    isHydrated,
    isAuthenticated,
    user,
    activeTenant,
    memberships,
    switchingTenantId,
    loggingOut,
    loadingProfile,
    savingProfile,
    profileError,
    profileSuccess,
    form,
    documentTypes,
    departments,
    cities,
    loadingCities,
    handleFieldChange,
    handleSwitchTenant,
    handleSaveProfile,
    handleLogout,
  };
}
