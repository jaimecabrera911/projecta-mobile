// src/app/leads/new.tsx
// HU-01: Captura Rápida de Lead en Campo (< 15 Segundos).
import { Button, Input, SearchableSelect, SelectChip, Toast, XStack, YStack } from '@/components/ui';
import { ResponsiveModalSurface } from '@/components/ui/ResponsiveModalSurface';
import { crmApi, type City, type Department } from '@/lib/crm-api';
import { safeBack } from '@/lib/navigation';
import { formatThousands } from '@/lib/format-number';
import { useAuthStore } from '@/stores/auth-store';
import { getCrmErrorMessage, useCrmStore } from '@/stores/crm-store';
import { useLeadStore, type Lead, type LeadOrigin } from '@/stores/lead-store';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import { emptyIdentity, identityError, identityName, identityPayload, type IdentityValue } from '@/features/crm/client-identity';
import { ClientIdentityFields } from '@/features/crm/components/ClientIdentityFields';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export default function NewLeadModal() {
  const { addLead } = useLeadStore();
  const createLead = useCrmStore((s) => s.createLead);
  const branches = useCrmStore((s) => s.branches);
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const canManageClients = hasPermission('crm.clients.manage');
  const canManageDeals = hasPermission('crm.deals.manage');
  const canCreateInCrm = canManageClients && canManageDeals;

  const [identity, setIdentity] = useState<IdentityValue>(emptyIdentity);
  const [nameError, setNameError] = useState('');
  const [phone, setPhone] = useState('+57 ');
  const [phoneError, setPhoneError] = useState('');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
   const [address, setAddress] = useState('');
   const [departmentId, setDepartmentId] = useState('');
   const [cityId, setCityId] = useState('');
   const [departments, setDepartments] = useState<Department[]>([]);
   const [cities, setCities] = useState<City[]>([]);
   const [projectType, setProjectType] = useState<Lead['project_type']>('Remodelación Total');
  const [origin, setOrigin] = useState<LeadOrigin>('manual');
  const [estimatedBudget, setEstimatedBudget] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

   const selectedCity = cities.find((city) => city.id === cityId);

   useEffect(() => {
     void crmApi.listDepartments().then(setDepartments).catch(() => setDepartments([]));
   }, []);

   useEffect(() => {
     if (!departmentId) return;
     void crmApi
       .listCities(departmentId)
       .then(setCities)
       .catch(() => setCities([]));
   }, [departmentId]);

   const projectTypeOptions: { value: Lead['project_type']; label: string }[] = [
    { value: 'Remodelación Total', label: 'Remodelación Total' },
    { value: 'Cocina', label: 'Cocina' },
    { value: 'Baño', label: 'Baño' },
    { value: 'Pintura', label: 'Pintura' },
    { value: 'Comercial', label: 'Comercial' },
    { value: 'Otro', label: 'Otro' },
  ];

  const originOptions: { value: LeadOrigin; label: string }[] = [
    { value: 'manual', label: 'En Campo' },
    { value: 'whatsapp', label: 'WhatsApp' },
    { value: 'referido', label: 'Referido' },
    { value: 'web', label: 'Web / Redes' },
  ];

  const handleSave = async () => {
    let hasError = false;
    const nameProblem = identityError(identity);
    const name = identityName(identity);
    if (nameProblem) {
      setNameError(nameProblem);
      hasError = true;
    } else {
      setNameError('');
    }

    if (!phone.trim() || phone.trim() === '+57') {
      setPhoneError('Ingresa el número de WhatsApp o teléfono del cliente');
      hasError = true;
    } else {
      setPhoneError('');
    }

    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEmailError('Ingresa un correo electrónico válido');
      hasError = true;
    } else {
      setEmailError('');
    }

     if (canCreateInCrm && (!departmentId || !cityId)) {
       setSubmitError('Selecciona departamento y ciudad de la obra.');
       return;
     }
     if (hasError) return;
 
     setLoading(true);
    setSubmitError(null);

    const budgetNum = estimatedBudget.replace(/[^0-9]/g, '');
    const estimatedValue = budgetNum ? parseInt(budgetNum, 10) : undefined;

    // Alta real en el CRM (POST /crm/clients + POST /crm/deals)
    if (canCreateInCrm) {
      try {
        const branchId = branches.find((b) => b.isDefault)?.id ?? branches[0]?.id;
        const { deal } = await createLead({
          ...identityPayload(identity),
          phone: phone.trim(),
          email: cleanEmail || null,
           address: address.trim() || 'Por definir en visita',
           departmentId,
           cityId,
           city: selectedCity?.name,
           projectType,
          origin,
          estimatedBudget: estimatedValue,
          branchId,
          stage: 'prospecting',
        });

        // Metadatos locales del prospecto (tipo de proyecto, canal, fotos de visita)
        addLead({
          id: deal.id,
          name: name.trim(),
          phone: phone.trim(),
          email: cleanEmail || undefined,
          address: address.trim() || 'Por definir en visita',
          project_type: projectType,
          stage: 'new',
          origin,
          estimated_budget: estimatedValue,
          clientId: deal.clientId,
          branchId: deal.branchId,
          branchName: deal.branch?.name,
          dealTitle: deal.title,
          currency: deal.currency,
          notes: `Capturado desde la app móvil (${origin})`,
        });

        safeBack('/(tabs)');
        return;
      } catch (err) {
        setSubmitError(
          getCrmErrorMessage(err, 'No se pudo registrar el prospecto en el CRM.')
        );
        setLoading(false);
        return;
      }
    }

    // Sin permisos de gestión: alta local únicamente
    addLead({
      name: name.trim(),
      phone: phone.trim(),
      email: cleanEmail || undefined,
      address: address.trim() || 'Por definir en visita',
      project_type: projectType,
      stage: 'new',
      origin,
      estimated_budget: estimatedValue,
    });

    setLoading(false);
    safeBack('/(tabs)');
  };

  return (
    <ResponsiveModalSurface>
    <View style={styles.container}>
      {/* Avisos flotantes (superior, centrados) */}
      <Toast
        visible={!!submitError}
        message={submitError ?? ''}
        type="danger"
        duration={4200}
        topOffset={Spacing.sm}
        onDismiss={() => setSubmitError(null)}
        testID="new-lead-toast"
      />

      <XStack style={styles.header}>
        <YStack style={styles.titleGroup}>
          <Text style={styles.title}>Captura Rápida de Lead</Text>
          <Text style={styles.subtitle}>
            Registra un nuevo contacto en obra en menos de 15 segundos
          </Text>
        </YStack>
        <TouchableOpacity
          onPress={() => safeBack('/(tabs)')}
          style={styles.closeBtn}
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          testID="new-lead-close-btn"
        >
          <Ionicons name="close" size={24} color={Colors.text} />
        </TouchableOpacity>
      </XStack>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Campo 1: Tipo de cliente y nombre (persona: nombres y apellidos; empresa: razón social) */}
        <ClientIdentityFields
          testIDPrefix="new-lead"
          autoFocus
          value={identity}
          error={nameError}
          onChange={(next) => {
            setIdentity(next);
            if (nameError) setNameError("");
          }}
        />

        {/* Campo 2: Teléfono / WhatsApp */}
        <Input
          testID="new-lead-phone-input"
          label="Teléfono / WhatsApp"
          required
          keyboardType="phone-pad"
          value={phone}
          error={phoneError}
          onChangeText={(val) => {
            setPhone(val);
            if (phoneError) setPhoneError('');
          }}
          placeholder="+57 300 123 4567"
        />

        {/* Campo 3: Correo Electrónico */}
        <Input
          testID="new-lead-email-input"
          label="Correo Electrónico (Opcional)"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          error={emailError}
          onChangeText={(val) => {
            setEmail(val);
            if (emailError) setEmailError('');
          }}
          placeholder="Ej: cliente@empresa.com"
        />

        {/* Campo 4: Dirección / Zona */}
         <Input
           testID="new-lead-address-input"
           label="Dirección o Sector de la Obra"
           value={address}
           onChangeText={setAddress}
           placeholder="Ej: Calle 116 # 18-20 Apto 401"
         />

         <SearchableSelect
           label="Departamento"
           options={departments.map((item) => ({ value: item.id, label: item.name }))}
           value={departmentId}
           placeholder="Buscar departamento"
           onChange={(value) => {
             setDepartmentId(value);
             setCityId('');
             setCities([]);
           }}
           testID="new-lead-department"
         />

         <SearchableSelect
           label="Ciudad"
           options={cities.map((item) => ({ value: item.id, label: item.name }))}
           value={cityId}
           placeholder={departmentId ? 'Buscar ciudad' : 'Selecciona primero un departamento'}
           onChange={setCityId}
           disabled={!departmentId}
           testID="new-lead-city"
         />
 
         {/* Campo 5: Tipo de Proyecto (Chips rápidos) */}
        <SelectChip
          testID="new-lead-project-type"
          label="Tipo de Proyecto"
          options={projectTypeOptions}
          selectedValue={projectType}
          onSelect={(val) => setProjectType(val as Lead['project_type'])}
          scrollable
        />

        {/* Origen del Prospecto */}
        <SelectChip
          testID="new-lead-origin"
          label="Canal / Origen del Contacto"
          options={originOptions}
          selectedValue={origin}
          onSelect={(val) => setOrigin(val as LeadOrigin)}
          scrollable
        />

        {/* Presupuesto Estimado Opcional */}
        <Input
          testID="new-lead-budget-input"
          label="Presupuesto Estimado del Cliente (Opcional)"
          keyboardType="numeric"
          value={estimatedBudget}
          onChangeText={(v) => setEstimatedBudget(formatThousands(v))}
          placeholder="Ej: 35.000.000"
        />

        {/* Botón de Guardar Inmediato */}
        <Button
          testID="new-lead-save-btn"
          label="Guardar Prospecto"
          variant="primary"
          size="lg"
          loading={loading}
          onPress={handleSave}
          icon={<Ionicons name="flash" size={18} color={Colors.textInverse} />}
          style={styles.saveBtn}
        />
      </ScrollView>
    </View>
    </ResponsiveModalSurface>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  titleGroup: {
    flex: 1,
    marginRight: Spacing.md,
  },
  title: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    minWidth: 48,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: 40,
  },
  saveBtn: {
    marginTop: Spacing.md,
  },
});
