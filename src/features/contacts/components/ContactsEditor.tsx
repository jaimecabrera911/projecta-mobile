// Lista editable de personas de contacto; los cambios se guardan junto con el formulario que la contiene.
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { MAX_CONTACTS, type ContactDraft } from '../types';

interface Props {
  contacts: ContactDraft[];
  onChange: (contacts: ContactDraft[]) => void;
  testID: string;
}

const EMPTY = { name: '', jobTitle: '', phone: '', email: '', address: '', isPrimary: false };
type FormState = typeof EMPTY;

const FIELDS: { key: Exclude<keyof FormState, 'isPrimary'>; label: string; max: number; keyboard?: 'phone-pad' | 'email-address' }[] = [
  { key: 'name', label: 'Nombre completo *', max: 120 },
  { key: 'jobTitle', label: 'Cargo', max: 120 },
  { key: 'phone', label: 'Teléfono', max: 30, keyboard: 'phone-pad' },
  { key: 'email', label: 'Correo electrónico', max: 160, keyboard: 'email-address' },
  { key: 'address', label: 'Dirección', max: 250 },
];

/** Texto de resumen de un contacto, sin los datos vacíos. */
export const contactSummary = (c: { jobTitle?: string | null; phone?: string | null; email?: string | null; address?: string | null }) =>
  [c.jobTitle, c.phone, c.email, c.address].filter(Boolean).join(' · ');

export function ContactsEditor({ contacts, onChange, testID }: Props) {
  // Posición en edición; igual a la longitud cuando es un contacto nuevo.
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const emailInvalid = !!form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim());
  const valid = form.name.trim().length >= 2 && !emailInvalid;

  const open = (index: number) => {
    const c = contacts[index];
    setForm(
      c
        ? { name: c.name, jobTitle: c.jobTitle ?? '', phone: c.phone ?? '', email: c.email ?? '', address: c.address ?? '', isPrimary: c.isPrimary }
        : { ...EMPTY, isPrimary: contacts.length === 0 }
    );
    setEditing(index);
  };

  const save = () => {
    const clean = (text: string) => text.trim() || null;
    const contact: ContactDraft = {
      ...(contacts[editing!]?.id ? { id: contacts[editing!].id } : {}),
      name: form.name.trim(),
      jobTitle: clean(form.jobTitle),
      phone: clean(form.phone),
      email: clean(form.email),
      address: clean(form.address),
      isPrimary: form.isPrimary,
    };
    const next = [...contacts];
    next[editing!] = contact;
    // Solo puede haber un principal.
    onChange(contact.isPrimary ? next.map((c, i) => (i === editing ? c : { ...c, isPrimary: false })) : next);
    setEditing(null);
  };

  return (
    <View style={styles.wrap} testID={testID}>
      <Text style={styles.heading}>Personas de contacto ({contacts.length})</Text>
      {contacts.map((c, index) =>
        editing === index ? null : (
          <View key={c.id ?? `new-${index}`} style={styles.card} testID={`${testID}-item-${index}`}>
            <View style={styles.info}>
              <View style={styles.nameRow}>
                <Text style={styles.name}>{c.name}</Text>
                {c.isPrimary && <Badge label="Principal" variant="primary" />}
              </View>
              {contactSummary(c) ? <Text style={styles.meta}>{contactSummary(c)}</Text> : null}
            </View>
            <TouchableOpacity style={styles.icon} onPress={() => open(index)} accessibilityLabel={`Editar ${c.name}`} testID={`${testID}-edit-${index}`}>
              <Ionicons name="pencil-outline" size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.icon}
              onPress={() => {
                onChange(contacts.filter((_, i) => i !== index));
                setEditing(null);
              }}
              accessibilityLabel={`Quitar ${c.name}`}
              testID={`${testID}-remove-${index}`}
            >
              <Ionicons name="trash-outline" size={18} color={Colors.danger} />
            </TouchableOpacity>
          </View>
        )
      )}

      {editing === null ? (
        contacts.length < MAX_CONTACTS && (
          <Button
            testID={`${testID}-add`}
            label="Agregar contacto"
            variant="outline"
            icon={<Ionicons name="person-add-outline" size={18} color={Colors.secondary} />}
            onPress={() => open(contacts.length)}
          />
        )
      ) : (
        <View style={styles.form} testID={`${testID}-form`}>
          <View style={styles.grid}>
            {FIELDS.map((f) => (
              <Input
                key={f.key}
                containerStyle={styles.field}
                testID={`${testID}-${f.key}`}
                label={f.label}
                maxLength={f.max}
                keyboardType={f.keyboard ?? 'default'}
                autoCapitalize={f.key === 'email' ? 'none' : undefined}
                value={form[f.key]}
                error={f.key === 'email' && emailInvalid ? 'Correo no válido' : undefined}
                onChangeText={(text) => setForm((s) => ({ ...s, [f.key]: text }))}
              />
            ))}
          </View>
          <TouchableOpacity
            style={styles.primary}
            onPress={() => setForm((s) => ({ ...s, isPrimary: !s.isPrimary }))}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: form.isPrimary }}
            testID={`${testID}-primary`}
          >
            <Ionicons name={form.isPrimary ? 'checkbox' : 'square-outline'} size={22} color={Colors.primary} />
            <Text style={styles.name}>Contacto principal</Text>
          </TouchableOpacity>
          <View style={styles.actions}>
            <Button testID={`${testID}-cancel`} label="Descartar" variant="outline" onPress={() => setEditing(null)} />
            <Button testID={`${testID}-save`} label="Listo" disabled={!valid} onPress={save} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.sm },
  heading: { ...Typography.bodyBold, color: Colors.text },
  card: { flexDirection: 'row', alignItems: 'center', paddingLeft: Spacing.sm, borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.lg },
  info: { flex: 1, paddingVertical: Spacing.sm },
  nameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.xs },
  name: { ...Typography.bodyBold, color: Colors.text },
  meta: { ...Typography.caption, color: Colors.textSecondary },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  form: { gap: Spacing.sm, padding: Spacing.sm, borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.lg, backgroundColor: Colors.surfaceSubtle },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  field: { flexGrow: 1, flexBasis: 220 },
  primary: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.sm },
});
