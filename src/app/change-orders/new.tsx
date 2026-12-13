// src/app/change-orders/new.tsx
// HU-15 / RF-024: Creación de Órdenes de Cambio (Trabajos Adicionales).
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';
import { Input } from '@/components/ui/Input';
import { ResponsiveModalSurface } from '@/components/ui/ResponsiveModalSurface';
import { Button } from '@/components/ui/Button';
import { SelectChip } from '@/components/ui/SelectChip';
import { useCostingStore } from '@/stores/costing-store';
import { useProjectStore } from '@/stores/project-store';
import { useAuthStore } from '@/stores/auth-store';
import { safeBack } from '@/lib/navigation';

export default function NewChangeOrderModal() {
  const { activeProjectId, getActiveProject } = useProjectStore();
  const activeProject = getActiveProject();
  const { chapters, createChangeOrderRemote } = useCostingStore();
  const userName = useAuthStore((s) => s.user?.name) || 'Usuario';
  const canManageCosting = useAuthStore((s) => s.hasPermission('costing.manage'));

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [chapterId, setChapterId] = useState(chapters[0]?.chapter_id || '');
  const [costAmount, setCostAmount] = useState('');
  const [saleAmount, setSaleAmount] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const chapterOptions = chapters.map((ch) => ({
    value: ch.chapter_id,
    label: ch.name,
  }));

  const handleSave = async () => {
    if (!canManageCosting) {
      setFormError('No tienes permisos para crear órdenes de cambio.');
      return;
    }
    if (!activeProjectId) {
      setFormError('Selecciona o crea una obra antes de crear una orden de cambio.');
      return;
    }
    if (!title.trim()) {
      setFormError('Describe el trabajo o cambio adicional solicitado.');
      return;
    }
    const cost = parseInt(costAmount.replace(/[^0-9]/g, ''), 10) || 0;
    const sale = parseInt(saleAmount.replace(/[^0-9]/g, ''), 10) || 0;

    if (sale <= 0) {
      setFormError('Ingresa el valor a cobrar al cliente (mayor a cero).');
      return;
    }

    setIsSaving(true);
    setFormError(null);
    try {
      await createChangeOrderRemote(activeProjectId, {
        ...(chapterId ? { chapterId } : {}),
        title: title.trim(),
        description: description.trim() || 'Modificación o adicional solicitado por el cliente en obra.',
        costAmount: cost,
        saleAmount: sale,
        requestedBy: userName,
      });
      safeBack('/(tabs)/costing');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No se pudo crear la orden de cambio.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ResponsiveModalSurface>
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

        {/* Sección Afectada */}
        <SelectChip
          label="Sección del Presupuesto Afectada"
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

        {formError && (
          <View style={styles.errorBanner} testID="change-order-form-error">
            <Ionicons name="alert-circle" size={16} color={Colors.danger} />
            <Text style={styles.errorBannerText}>{formError}</Text>
          </View>
        )}

        <Button
          label={isSaving ? 'Guardando...' : 'Crear Orden de Cambio'}
          variant="primary"
          size="lg"
          onPress={handleSave}
          loading={isSaving}
          testID="change-order-submit-btn"
          style={{ marginTop: Spacing.md }}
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
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.dangerLight,
    padding: Spacing.sm,
    borderRadius: Radii.sm,
    marginTop: Spacing.sm,
  },
  errorBannerText: {
    ...Typography.caption,
    color: Colors.danger,
    flex: 1,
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
