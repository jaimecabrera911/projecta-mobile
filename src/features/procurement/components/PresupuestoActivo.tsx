// src/features/procurement/components/PresupuestoActivo.tsx
// Encabezado permanente con buscador y botón fijo "Presupuesto activo (N ítems · $Total)" + barra de Deshacer.
import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Presupuesto } from '../types';
import type { UltimaAccionUndo } from '../hooks/use-procurement';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

interface PresupuestoActivoProps {
  busqueda: string;
  onChangeBusqueda: (text: string) => void;
  presupuestoActivo: Presupuesto | null;
  totalPresupuesto: number;
  onOpenPresupuesto: () => void;
  undoState: UltimaAccionUndo | null;
  onUndo: () => void;
  onDismissUndo: () => void;
}

export function PresupuestoActivo({
  busqueda,
  onChangeBusqueda,
  presupuestoActivo,
  totalPresupuesto,
  onOpenPresupuesto,
  undoState,
  onUndo,
  onDismissUndo,
}: PresupuestoActivoProps) {
  const itemsCount = presupuestoActivo?.lineas.length ?? 0;

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar insumo, acabado o especificación..."
            placeholderTextColor={Colors.textMuted}
            value={busqueda}
            onChangeText={onChangeBusqueda}
            accessibilityLabel="Buscar insumos y acabados"
          />
          {busqueda.length > 0 && (
            <TouchableOpacity onPress={() => onChangeBusqueda('')} accessibilityLabel="Limpiar búsqueda">
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={styles.cartBtn}
          onPress={onOpenPresupuesto}
          accessibilityRole="button"
          accessibilityLabel="Abrir presupuesto activo"
        >
          <Ionicons name="cart" size={20} color="#FFFFFF" />
          <View>
            <Text style={styles.cartTitle} numberOfLines={1}>
              {presupuestoActivo ? presupuestoActivo.nombre : 'Sin presupuesto activo'}
            </Text>
            <Text style={styles.cartMeta}>
              {presupuestoActivo
                ? `${itemsCount} ${itemsCount === 1 ? 'ítem' : 'ítems'} · $${totalPresupuesto.toLocaleString('es-CO')}`
                : 'Toca para elegir o crear'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {undoState && (
        <View style={styles.undoBar}>
          <View style={styles.undoInfo}>
            <Ionicons name="checkmark-circle" size={18} color={Colors.successBright} />
            <Text style={styles.undoText} numberOfLines={1}>
              {undoState.mensaje}
            </Text>
          </View>
          <View style={styles.undoActions}>
            <TouchableOpacity onPress={onUndo} style={styles.undoBtn} accessibilityRole="button">
              <Text style={styles.undoBtnText}>Deshacer</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onDismissUndo} accessibilityLabel="Cerrar aviso">
              <Ionicons name="close" size={18} color="#CBD5E1" />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerRow: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.md,
  },
  searchBox: {
    flex: 1,
    minWidth: 220,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  searchInput: {
    flex: 1,
    ...Typography.body,
    color: Colors.text,
  },
  cartBtn: {
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radii.md,
    backgroundColor: Colors.secondary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  cartTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: '#FFFFFF',
    maxWidth: 210,
  },
  cartMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  undoBar: {
    backgroundColor: Colors.secondaryLight,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  undoInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  undoText: {
    ...Typography.caption,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  undoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  undoBtn: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: Colors.primary,
  },
  undoBtnText: {
    ...Typography.caption,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
