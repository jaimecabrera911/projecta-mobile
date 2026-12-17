import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocationCatalogs } from '@/hooks/use-location-catalogs';
import { companyApi, type CompanyProfileInput, type CompanyTenant } from '../api';
import { pickLogo } from '../pick-logo';
import { useAuthStore } from '@/stores/auth-store';

export interface CompanyFormValues {
  name: string;
  legalName: string;
  taxId: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  tagline: string;
  brandColor: string;
  documentFooter: string;
}

const EMPTY: CompanyFormValues = {
  name: '', legalName: '', taxId: '', phone: '', email: '', website: '', address: '',
  tagline: '', brandColor: '', documentFooter: '',
};

function toForm(t: CompanyTenant): CompanyFormValues {
  const p = t.profile;
  return {
    name: t.name,
    legalName: p.legalName ?? '',
    taxId: p.taxId ?? '',
    phone: p.phone ?? '',
    email: p.email ?? '',
    website: p.website ?? '',
    address: p.address ?? '',
    tagline: p.tagline ?? '',
    brandColor: p.brandColor ?? '',
    documentFooter: p.documentFooter ?? '',
  };
}

const errMsg = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

export function useCompanyScreen() {
  const canManage = useAuthStore((s) => s.hasPermission('tenant.manage'));
  const [tenant, setTenant] = useState<CompanyTenant | null>(null);
  const [form, setForm] = useState<CompanyFormValues>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  // null = el usuario no ha elegido: se deduce del nombre guardado en el perfil.
  const [pickedDeptId, setPickedDeptId] = useState<string | null>(null);
  const [pickedCityId, setPickedCityId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ visible: boolean; message: string; type: 'success' | 'danger' }>({
    visible: false, message: '', type: 'success',
  });

  const notify = useCallback((message: string, type: 'success' | 'danger' = 'success') => {
    setToast({ visible: true, message, type });
  }, []);

  const apply = useCallback((t: CompanyTenant) => {
    setTenant(t);
    setForm(toForm(t));
    setPickedDeptId(null);
    setPickedCityId(null);
  }, []);

  const savedDept = tenant?.profile.department ?? '';
  const savedCity = tenant?.profile.city ?? '';
  const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

  // Primera llamada: solo departamentos (sin id no pide ciudades). Segunda: ciudades del departamento efectivo.
  const { departments } = useLocationCatalogs({ departamentoId: '' });
  const matchedDeptId = useMemo(
    () => (savedDept ? departments.find((d) => sameName(d.label, savedDept))?.value ?? '' : ''),
    [departments, savedDept],
  );
  const departmentId = pickedDeptId ?? matchedDeptId;
  const catalogs = useLocationCatalogs({ departamentoId: departmentId });
  const cityOptions = catalogs.cities;
  const matchedCityId = useMemo(
    () => (savedCity ? cityOptions.find((c) => sameName(c.label, savedCity))?.value ?? '' : ''),
    [cityOptions, savedCity],
  );
  const cityId = pickedCityId ?? matchedCityId;

  const selectDepartment = useCallback((id: string) => {
    setPickedDeptId(id);
    setPickedCityId('');
  }, []);
  const selectCity = useCallback((id: string) => setPickedCityId(id), []);

  useEffect(() => {
    let alive = true;
    companyApi
      .get()
      .then((t) => alive && apply(t))
      .catch((e) => alive && notify(errMsg(e, 'No se pudo cargar la empresa'), 'danger'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [apply, notify]);

  const setField = useCallback(<K extends keyof CompanyFormValues>(key: K, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
  }, []);

  const save = useCallback(async () => {
    if (!tenant || saving) return;
    setSaving(true);
    try {
      let current = tenant;
      if (form.name.trim() && form.name.trim() !== tenant.name) {
        current = await companyApi.rename(form.name.trim());
      }
      const { name: _name, ...rest } = form;
      void _name;
      // "" borra el valor en el backend; el color vacío vuelve al de ObraFlow.
      const body: CompanyProfileInput = {
        ...rest,
        department: departments.find((d) => d.value === departmentId)?.label ?? '',
        city: cityOptions.find((c) => c.value === cityId)?.label ?? '',
      };
      current = await companyApi.updateProfile(body);
      apply(current);
      // Refresca el nombre mostrado en la sesión (encabezado, PDF).
      void useAuthStore.getState().fetchMe().catch(() => undefined);
      notify('Datos de la empresa guardados');
    } catch (e) {
      notify(errMsg(e, 'No se pudieron guardar los cambios'), 'danger');
    } finally {
      setSaving(false);
    }
  }, [apply, cityId, cityOptions, departmentId, departments, form, notify, saving, tenant]);

  const changeLogo = useCallback(async () => {
    if (logoBusy) return;
    try {
      const picked = await pickLogo();
      if (!picked) return;
      setLogoBusy(true);
      const t = await companyApi.uploadLogo(picked.contentType, picked.dataBase64);
      setTenant(t);
      notify('Logo actualizado');
    } catch (e) {
      notify(errMsg(e, 'No se pudo subir el logo'), 'danger');
    } finally {
      setLogoBusy(false);
    }
  }, [logoBusy, notify]);

  const removeLogo = useCallback(async () => {
    if (logoBusy) return;
    setLogoBusy(true);
    try {
      setTenant(await companyApi.deleteLogo());
      notify('Logo eliminado');
    } catch (e) {
      notify(errMsg(e, 'No se pudo eliminar el logo'), 'danger');
    } finally {
      setLogoBusy(false);
    }
  }, [logoBusy, notify]);

  const dismissToast = useCallback(() => setToast((t) => ({ ...t, visible: false })), []);

  return { canManage, tenant, form, departments, cities: cityOptions, loadingCities: catalogs.loadingCities, departmentId, cityId, selectDepartment, selectCity, loading, saving, logoBusy, toast, setField, save, changeLogo, removeLogo, dismissToast };
}
