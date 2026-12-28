// Ficha del cliente de la obra, de solo lectura.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import type { ActClient } from '../api';

export function ActClientCard({ client }: { client: ActClient }) {
  const data: [string, string | null][] = [
    ['Tipo de documento', client.documentType],
    ['Número de documento', client.documentNumber],
    ['Teléfono', client.phone],
    ['Ciudad', [client.city, client.department].filter(Boolean).join(', ') || null],
    ['Dirección', client.address],
    ['Correo electrónico', client.email],
  ];
  return (
    <View style={styles.card} testID="act-client-card">
      <View style={styles.header}>
        <Ionicons name="business-outline" size={24} color={Colors.textSecondary} />
        <View style={styles.name}>
          <Text style={styles.label}>Cliente / propietario del proyecto</Text>
          <Text style={styles.title}>{client.name}</Text>
        </View>
        {client.linked && <Badge label="Vinculado al proyecto" variant="primary" />}
      </View>
      <View style={styles.grid}>
        {data.map(([label, value]) => (
          <View key={label} style={styles.cell}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.value}>{value || 'Sin registrar'}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.lg, backgroundColor: Colors.surfaceSubtle, padding: Spacing.md, gap: Spacing.sm },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm, paddingBottom: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  name: { flexGrow: 1, flexBasis: 200 },
  title: { ...Typography.title, color: Colors.secondary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.sm, columnGap: Spacing.md },
  cell: { flexGrow: 1, flexBasis: 200 },
  label: { ...Typography.caption, color: Colors.textSecondary },
  value: { ...Typography.body, color: Colors.text },
});
