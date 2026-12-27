// HU-02: formulario público de captación; llega al CRM de la sucursal del enlace.
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { SelectChip } from '@/components/ui/SelectChip';
import { useLocationCatalogs } from '@/hooks/use-location-catalogs';
import { errorMessage } from '@/lib/error-message';
import { notify } from '@/lib/notify';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import { publicQuoteApi } from './api';

const PROJECT_TYPES = ['Cocina', 'Baño', 'Remodelación Total', 'Pintura', 'Comercial', 'Otro'].map((value) => ({
  value,
  label: value,
}));

export function PublicQuoteForm({ code }: { code: string }) {
  const [branch, setBranch] = useState<{ companyName: string; branchName: string } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [cityId, setCityId] = useState('');
  const [projectType, setProjectType] = useState('Cocina');
  const [notes, setNotes] = useState('');
  const [website, setWebsite] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const { departments, cities } = useLocationCatalogs({ departamentoId: departmentId });

  useEffect(() => {
    publicQuoteApi
      .getBranch(code)
      .then(setBranch)
      .catch((e) => setLoadError(errorMessage(e)));
  }, [code]);

  const submit = async () => {
    if (!name.trim() || phone.replace(/\D/g, '').length < 7) {
      notify('Escribe tu nombre y un teléfono válido.', 'warning');
      return;
    }
    setSending(true);
    try {
      await publicQuoteApi.send(code, {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        departmentId: departmentId || undefined,
        cityId: cityId || undefined,
        projectType,
        notes: notes.trim() || undefined,
        website,
      });
      setSent(true);
    } catch (e) {
      notify(`No se envió la solicitud. ${errorMessage(e)}`, 'danger');
    } finally {
      setSending(false);
    }
  };

  if (!branch || sent) {
    return (
      <View style={styles.center} testID="quote-state">
        <Text style={styles.title}>{sent ? 'Solicitud enviada' : (loadError ?? 'Cargando...')}</Text>
        {sent && <Text style={styles.subtitle}>Pronto te contactaremos.</Text>}
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{branch.companyName}</Text>
      <Text style={styles.subtitle}>Solicita tu cotización · {branch.branchName}</Text>
      <Input testID="quote-name" label="Nombre completo" required value={name} onChangeText={setName} />
      <Input testID="quote-phone" label="WhatsApp" required keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
      <Input testID="quote-email" label="Correo" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
      <SearchableSelect
        testID="quote-department"
        label="Departamento"
        options={departments}
        value={departmentId}
        placeholder="Buscar departamento"
        onChange={(value) => {
          setDepartmentId(value);
          setCityId('');
        }}
      />
      <SearchableSelect
        testID="quote-city"
        label="Ciudad"
        options={cities}
        value={cityId}
        placeholder={departmentId ? 'Buscar ciudad' : 'Elige primero el departamento'}
        disabled={!departmentId}
        onChange={setCityId}
      />
      <SelectChip testID="quote-type" label="Tipo de proyecto" options={PROJECT_TYPES} selectedValue={projectType} onSelect={setProjectType} scrollable />
      <Input testID="quote-notes" label="¿Qué quieres hacer?" multiline value={notes} onChangeText={setNotes} />
      <View style={styles.trap} aria-hidden>
        <Input testID="quote-website" value={website} onChangeText={setWebsite} tabIndex={-1} autoComplete="off" />
      </View>
      <Button testID="quote-submit" label="Enviar solicitud" size="lg" loading={sending} disabled={sending} onPress={() => void submit()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.lg, gap: Spacing.sm, width: '100%', maxWidth: 560, alignSelf: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, padding: Spacing.lg },
  title: { ...Typography.headline, color: Colors.secondary },
  subtitle: { ...Typography.body, color: Colors.textSecondary },
  trap: { position: 'absolute', left: -10000, width: 1, height: 1, overflow: 'hidden' },
});
