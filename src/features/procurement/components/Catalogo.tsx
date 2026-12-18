// src/features/procurement/components/Catalogo.tsx
// Panel de filtros laterales + listado de resultados de Insumos y Acabados.
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SelectChip } from '@/components/ui/SelectChip';
import { Input } from '@/components/ui/Input';
import type {
  EstadoDisponibilidad,
  FiltrosCatalogo,
  Insumo,
  Proveedor,
} from '../types';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

interface CatalogoProps {
  insumos: Insumo[];
  categorias: string[];
  proveedores: Proveedor[];
  filtros: FiltrosCatalogo;
  onChangeFiltros: (next: FiltrosCatalogo) => void;
  resumenes: Map<
    string,
    {
      desdePrecio: number | null;
      totalProveedores: number;
      proveedoresDisponibles: number;
      estadoGlobal: EstadoDisponibilidad;
    }
  >;
  insumoSeleccionadoId: string | null;
  onSelectInsumo: (id: string) => void;
  isWide: boolean;
}

const DISPONIBILIDAD_META: Record<
  EstadoDisponibilidad,
  { label: string; icon: keyof typeof Ionicons.glyphMap; variant: 'success' | 'warning' | 'danger' }
> = {
  available: { label: 'Disponible', icon: 'checkmark-circle', variant: 'success' },
  limited: { label: 'Stock limitado', icon: 'alert-circle', variant: 'warning' },
  out_of_stock: { label: 'Sin stock', icon: 'close-circle', variant: 'danger' },
};

export function Catalogo({
  insumos,
  categorias,
  proveedores,
  filtros,
  onChangeFiltros,
  resumenes,
  insumoSeleccionadoId,
  onSelectInsumo,
  isWide,
}: CatalogoProps) {
  const filtersPanel = (
    <View style={isWide ? styles.filtersSidebar : styles.filtersCompact}>
      <Text style={styles.filterHeading}>Filtros</Text>

      <SelectChip
        label="Tipo"
        options={[
          { value: 'todos', label: 'Todos' },
          { value: 'insumo', label: 'Insumos' },
          { value: 'acabado', label: 'Acabados' },
        ]}
        selectedValue={filtros.tipo}
        onSelect={(val) => onChangeFiltros({ ...filtros, tipo: val })}
        scrollable={!isWide}
      />

      <SelectChip
        label="Categoría"
        options={categorias.map((c) => ({
          value: c,
          label: c === 'todas' ? 'Todas' : c,
        }))}
        selectedValue={filtros.categoria}
        onSelect={(val) => onChangeFiltros({ ...filtros, categoria: val })}
        scrollable
      />

      <SelectChip
        label="Disponibilidad"
        options={[
          { value: 'todas', label: 'Todas' },
          { value: 'available', label: 'Disponible' },
          { value: 'limited', label: 'Limitado' },
          { value: 'out_of_stock', label: 'Sin stock' },
        ]}
        selectedValue={filtros.disponibilidad}
        onSelect={(val) => onChangeFiltros({ ...filtros, disponibilidad: val })}
        scrollable
      />

      <SelectChip
        label="Proveedor"
        options={[
          { value: 'todos', label: 'Todos' },
          ...proveedores.map((p) => ({ value: p.id, label: p.nombre })),
        ]}
        selectedValue={filtros.proveedorId}
        onSelect={(val) => onChangeFiltros({ ...filtros, proveedorId: val })}
        scrollable
      />

      <View style={styles.priceRow}>
        <View style={{ flex: 1 }}>
          <Input
            label="Precio mín."
            placeholder="$0"
            keyboardType="numeric"
            value={filtros.precioMin !== undefined ? String(filtros.precioMin) : ''}
            onChangeText={(txt) => {
              const num = Number(txt.replace(/[^\d]/g, ''));
              onChangeFiltros({
                ...filtros,
                precioMin: txt.trim() ? num : undefined,
              });
            }}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Input
            label="Precio máx."
            placeholder="Sin límite"
            keyboardType="numeric"
            value={filtros.precioMax !== undefined ? String(filtros.precioMax) : ''}
            onChangeText={(txt) => {
              const num = Number(txt.replace(/[^\d]/g, ''));
              onChangeFiltros({
                ...filtros,
                precioMax: txt.trim() ? num : undefined,
              });
            }}
          />
        </View>
      </View>
    </View>
  );

  const resultsList = (
    <ScrollView
      style={styles.resultsScroll}
      contentContainerStyle={styles.resultsContent}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.resultsCount}>
        {insumos.length} {insumos.length === 1 ? 'producto encontrado' : 'productos encontrados'}
      </Text>

      {insumos.length === 0 ? (
        <Card>
          <View style={styles.emptyBox}>
            <Ionicons name="search-outline" size={32} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>Sin resultados para estos filtros</Text>
            <Text style={styles.emptySub}>
              Ajusta el rango de precio, proveedor o disponibilidad para ver más opciones.
            </Text>
          </View>
        </Card>
      ) : (
        insumos.map((item) => {
          const resumen = resumenes.get(item.id);
          const selected = insumoSeleccionadoId === item.id;
          const disp = DISPONIBILIDAD_META[resumen?.estadoGlobal || 'out_of_stock'];

          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => onSelectInsumo(item.id)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[styles.itemCard, selected && styles.itemCardSelected]}
            >
              <View style={styles.itemRow}>
                <View
                  style={[
                    styles.swatchBox,
                    { backgroundColor: item.colorMuestraHex || Colors.surfaceSubtle },
                  ]}
                >
                  <Ionicons
                    name={item.tipo === 'acabado' ? 'color-palette-outline' : 'cube-outline'}
                    size={22}
                    color={Colors.secondary}
                  />
                </View>

                <View style={styles.itemInfo}>
                  <View style={styles.itemTopLine}>
                    <Badge
                      label={item.tipo === 'acabado' ? 'Acabado' : 'Insumo'}
                      variant={item.tipo === 'acabado' ? 'primary' : 'neutral'}
                      size="sm"
                    />
                    <Text style={styles.unitTag}>Unidad: {item.unidad}</Text>
                  </View>

                  <Text style={styles.itemName} numberOfLines={2}>
                    {item.nombre}
                  </Text>

                  <View style={styles.itemBottomLine}>
                    <Text style={styles.fromPrice}>
                      {resumen?.desdePrecio !== null && resumen?.desdePrecio !== undefined
                        ? `Desde $${resumen.desdePrecio.toLocaleString('es-CO')}`
                        : 'Sin precio'}{' '}
                      · {resumen?.totalProveedores || 0}{' '}
                      {resumen?.totalProveedores === 1 ? 'proveedor' : 'proveedores'}
                    </Text>

                    <Badge
                      label={disp.label}
                      variant={disp.variant}
                      size="sm"
                      icon={<Ionicons name={disp.icon} size={13} color={Colors.secondary} />}
                    />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );

  if (isWide) {
    return (
      <View style={styles.wideContainer}>
        <ScrollView style={styles.filtersCol} showsVerticalScrollIndicator={false}>
          {filtersPanel}
        </ScrollView>
        <View style={styles.resultsCol}>{resultsList}</View>
      </View>
    );
  }

  return (
    <View style={styles.mobileContainer}>
      {filtersPanel}
      {resultsList}
    </View>
  );
}

const styles = StyleSheet.create({
  wideContainer: {
    flex: 1,
    flexDirection: 'row',
    gap: Spacing.md,
  },
  mobileContainer: {
    flex: 1,
    gap: Spacing.sm,
  },
  filtersCol: {
    width: 240,
    maxWidth: 240,
    backgroundColor: Colors.surface,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  filtersSidebar: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  filtersCompact: {
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.xs,
  },
  filterHeading: {
    ...Typography.title,
    color: Colors.secondary,
  },
  priceRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  resultsCol: {
    flex: 1,
  },
  resultsScroll: {
    flex: 1,
  },
  resultsContent: {
    padding: Spacing.md,
    gap: Spacing.sm,
    paddingBottom: 90,
  },
  resultsCount: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.xs,
  },
  emptyTitle: {
    ...Typography.title,
    color: Colors.text,
  },
  emptySub: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  itemCard: {
    minHeight: 84,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  itemCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  itemRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'center',
  },
  swatchBox: {
    width: 52,
    height: 52,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: {
    flex: 1,
    gap: 4,
  },
  itemTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unitTag: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  itemName: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.secondary,
  },
  itemBottomLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.xs,
    marginTop: 2,
  },
  fromPrice: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text,
  },
});
