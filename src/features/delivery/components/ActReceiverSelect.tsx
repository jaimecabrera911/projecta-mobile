// Quién recibe: una persona de contacto del cliente; se puede agregar sin salir del acta.
import React, { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { AddContactModal } from '@/features/clients/components/AddContactModal';
import { useAuthStore } from '@/stores/auth-store';
import { useCrmStore } from '@/stores/crm-store';
import type { ActClient } from '../api';

interface Props {
  client: ActClient;
  value: string;
  onChange: (receiver: { receiverName: string; receiverRole: string; receiverIdNumber?: string }) => void;
  onContactsChanged: () => Promise<void>;
}

export function ActReceiverSelect({ client, value, onChange, onContactsChanged }: Props) {
  const canAdd = useAuthStore((s) => s.hasPermission('crm.clients.manage'));
  const addContact = useCrmStore((s) => s.addClientContact);
  const [adding, setAdding] = useState(false);

  // Obra sin cliente registrado: no hay contactos que elegir.
  if (!client.id) {
    return <Input testID="act-receiver" label="Recibe por cliente *" value={value} onChangeText={(receiverName) => onChange({ receiverName, receiverRole: '' })} />;
  }

  // Una persona natural puede recibir su propia obra.
  const isPerson = !!client.documentType && client.documentType !== 'NIT';
  const people = [
    ...(isPerson ? [{ name: client.name, jobTitle: 'Propietario' }] : []),
    ...client.contacts.filter((c) => !isPerson || c.name !== client.name),
  ];
  const options = people.map((p) => ({ value: p.name, label: p.name, description: p.jobTitle ?? undefined }));
  if (value && !options.some((o) => o.value === value)) options.push({ value, label: value, description: undefined });

  return (
    <>
      <SearchableSelect
        testID="act-receiver"
        label="Recibe por cliente *"
        placeholder={options.length ? 'Selecciona un contacto' : 'El cliente no tiene contactos'}
        options={options}
        value={value}
        onChange={(name) =>
          onChange({
            receiverName: name,
            receiverRole: people.find((p) => p.name === name)?.jobTitle ?? '',
            receiverIdNumber: isPerson && name === client.name ? (client.documentNumber ?? '') : '',
          })
        }
        actions={canAdd ? [{ key: 'add-contact', icon: 'person-add-outline', label: () => 'Agregar contacto', onPress: () => setAdding(true) }] : undefined}
      />
      <AddContactModal
        visible={adding}
        onClose={() => setAdding(false)}
        onSubmit={async (payload) => {
          await addContact(client.id!, payload);
          await onContactsChanged();
          onChange({ receiverName: payload.name, receiverRole: payload.jobTitle ?? '', receiverIdNumber: '' });
        }}
      />
    </>
  );
}
