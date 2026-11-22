// src/app/change-orders/new.tsx
// HU-15 / RF-024: Creación de Órdenes de Cambio (Trabajos Adicionales).
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { SelectChip } from '@/components/ui/SelectChip';
import { useCostingStore } from '@/stores/costing-store';
import { useProjectStore } from '@/stores/project-store';
import { useRoleStore } from '@/stores/role-store';
import { safeBack } from '@/lib/navigation';

export default function NewChangeOrderModal() {
  const { activeProjectId, getActiveProject } = useProjectStore();
  const activeProject = getActiveProject();
  const { chapters, addChangeOrder } = useCostingStore();
  const { roleConfig } = useRoleStore();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [chapterId, setChapterId] = useState(chapters[0]?.chapter_id || 'ch_01');
  const [costAmount, setCostAmount] = useState('');
  const [saleAmount, setSaleAmount] = useState('');

  const chapterOptions = chapters.map((ch) => ({
    value: ch.chapter_id,
    label: ch.name,
  }));

  const handleSave = () => {
    if (!title.trim()) {
      Alert.alert('Falta título', 'Describe el trabajo o cambio adicional solicitado.');
      return;
    }
    const cost = parseInt(costAmount.replace(/[^0-9]/g, ''), 10) || 0;
    const sale = parseInt(saleAmount.replace(/[^0-9]/g, ''), 10) || 0;

    if (sale <= 0) {
      Alert.alert('Precio al cliente inválido', 'Ingresa el valor a cobrar al cliente.');
      return;
    }

    addChangeOrder({
      project_id: activeProjectId,
      chapter_id: chapterId,
      title: title.trim(),
      description: description.trim() || 'Modificación o adicional solicitado por el cliente en obra.',
      cost_amount: cost,
      sale_amount: sale,
      requested_by: roleConfig.name,
    });

    Alert.alert(
      'Orden de Cambio Creada',
      'Queda en estado pendiente de firma. Envíala al cliente antes de ejecutar el trabajo para blindar su cobro.'
    );
    safeBack('/(tabs)/costing');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Nueva Orden de Cambio</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {activeProject ? activeProject.name : 'Obra Activa'}
          </Text>
        </View>
        <TouchableOpacity onPress={() => safeBack('/(tabs)/costing')} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={Colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Título de la Orden de Cambio */}
        <Input
          label="Título del Trabajo Adicional"
          required
          autoFocus
          value={title}
          onChangeText={setTitle}
          placeholder="Ej: Reubicación de punto hidráulico y mueble de baño..."
        />

        {/* Justificación / Descripción */}
        <Input
          label="Justificación y Alcance Técnico"
          multiline
          numberOfLines={4}
          value={description}
          onChangeText={setDescription}
          placeholder="Explica qué imprevisto o petición del cliente motivó este cambio..."
          style={styles.multilineInput}
        />

        {/* Capítulo Afectado */}
        <SelectChip
          label="Capítulo del Presupuesto Afectado"
          options={chapterOptions}
          selectedValue={chapterId}
          onSelect={setChapterId}
          scrollable
        />

        {/* Costos y Precios */}
        <View style={styles.row}>
          <View style={{ flex: 1, marginRight: Spacing.sm }}>
            <Input
              label="Costo Interno (Materiales + Mano de Obra)"
              keyboardType="numeric"
              value={costAmount}
              onChangeText={setCostAmount}
              placeholder="$ 350000"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Input
              label="Precio Cobrado al Cliente *"
              required
              keyboardType="numeric"
              value={saleAmount}
              onChangeText={setSaleAmount}
              placeholder="$ 520000"
              style={{ fontWeight: '700', color: Colors.primaryHover }}
            />
          </View>
        </View>

        {/* Aviso de blindaje legal (RN-002) */}
        <View style={styles.legalNoticeBox}>
          <Ionicons name="information-circle" size={18} color="#D97706" />
          <Text style={styles.legalNoticeText}>
            RN-002: Ninguna cuadrilla debe ejecutar adicionales sin previa aprobación o firma digital del cliente para evitar disputas al liquidar.
          </Text>
        </View>

        <Button
          label="Crear Orden de Cambio"
          variant="primary"
          size="lg"
          onPress={handleSave}
          style={{ marginTop: Spacing.md }}
        />
      </ScrollView>
    </View>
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
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  closeBtn: {
    padding: 4,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: 40,
  },
  multilineInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
  },
  legalNoticeBox: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: '#FEF3C7',
    padding: Spacing.md,
    borderRadius: Radii.md,
    marginVertical: Spacing.sm,
  },
  legalNoticeText: {
    ...Typography.caption,
    color: '#B45309',
    flex: 1,
    lineHeight: 16,
  },
});
