// src/features/procurement/components/Comparativo.tsx
// Comparativo de proveedores por insumo: precio, disponibilidad (ícono+texto), entrega, vigencia, escalas y comparación lado a lado.
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { SelectChip } from '@/components/ui/SelectChip';
import { formatearFechaCorta } from '../engine';
import type {
  EstadoDisponibilidad,
  OfertaEvaluada,
  OrdenComparativo,
  UnidadMedida,
} from '../types';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

interface ComparativoProps {
  ofertas: OfertaEvaluada[];
  ofertaActivaId: string | null;
  onSelectOferta: (ofertaId: string) => void;
  orden: OrdenComparativo;
  onChangeOrden: (orden: OrdenComparativo) => void;
  comparandoIds: string[];
  onToggleComparar: (ofertaId: string) => void;
  notificadosRestock: Record<string, boolean>;
  onToggleNotificar: (ofertaId: string) => void;
  unidad: UnidadMedida;
}

const DISP_BADGE: Record<
  EstadoDisponibilidad,
  { label: string; icon: keyof typeof Ionicons.glyphMap; variant: 'success' | 'warning' | 'danger' }
> = {
  available: { label: 'Disponible', icon: 'checkmark-circle', variant: 'success' },
  limited: { label: 'Stock limitado', icon: 'alert-circle', variant: 'warning' },
  out_of_stock: { label: 'Sin stock', icon: 'close-circle', variant: 'danger' },
};

export function Comparativo({
  ofertas,
  ofertaActivaId,
  onSelectOferta,
  orden,
  onChangeOrden,
  comparandoIds,
  onToggleComparar,
  notificadosRestock,
  onToggleNotificar,
  unidad,
}: ComparativoProps) {
  const ofertasComparadas = ofertas.filter((o) =>
    comparandoIds.includes(o.oferta.id)
  );

  return (
    <View style={styles.container}>
      <SelectChip
        label="Ordenar proveedores"
        options={[
          { value: 'mejor_opcion', label: 'Mejor opción' },
          { value: 'mas_barato', label: 'Más barato' },
          { value: 'mas_rapido', label: 'Más rápido' },
          { value: 'mejor_calificado', label: 'Mejor calificado' },
        ]}
        selectedValue={orden}
        onSelect={(v) => onChangeOrden(v)}
        scrollable
      />

      {ofertas.length === 1 && (
        <View style={styles.infoBanner}>
          <Ionicons name="information-circle-outline" size={18} color={Colors.info} />
          <Text style={styles.infoBannerText}>
            Solo hay un proveedor registrado para este producto (sin alternativas para comparar).
          </Text>
        </View>
      )}

      <View style={styles.list}>
        {ofertas.map((ev) => {
          const isOut = ev.oferta.estadoDisponibilidad === 'out_of_stock';
          const isSelected = ofertaActivaId === ev.oferta.id;
          const isCompared = comparandoIds.includes(ev.oferta.id);
          const notified = Boolean(notificadosRestock[ev.oferta.id]);
          const disp = DISP_BADGE[ev.oferta.estadoDisponibilidad];

          return (
            <View
              key={ev.oferta.id}
              style={[
                styles.rowCard,
                isSelected && styles.rowSelected,
                isOut && styles.rowDimmed,
              ]}
            >
              <TouchableOpacity
                onPress={() => onSelectOferta(ev.oferta.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                style={{ gap: Spacing.xs }}
              >
              <View style={styles.rowHeader}>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={styles.nameLine}>
                    <Text style={styles.supName}>{ev.proveedor.nombre}</Text>
                    {ev.esMejorOpcionReal && (
                      <Badge label="Mejor opción real" variant="success" size="sm" />
                    )}
                  </View>
                  <Text style={styles.ratingText}>
                    ★ {ev.proveedor.calificacion.toFixed(1)} · {ev.proveedor.cumplimientoPct}% cumplimiento · {ev.oferta.formaPago || ev.proveedor.formaPago}
                  </Text>
                </View>

                <View style={styles.priceBox}>
                  <Text style={styles.unitPrice}>
                    ${ev.precioEfectivo.toLocaleString('es-CO')} / {unidad}
                  </Text>
                  <Text style={styles.totalPrice}>
                    Total: ${ev.totalCalculado.toLocaleString('es-CO')}
                  </Text>
                </View>
              </View>

              <View style={styles.badgesLine}>
                <Badge
                  label={
                    isOut
                      ? disp.label
                      : `${disp.label} (${ev.oferta.stockDisponible} ${unidad})`
                  }
                  variant={disp.variant}
                  size="sm"
                  icon={<Ionicons name={disp.icon} size={13} color={Colors.secondary} />}
                />
                {ev.precioVencido && (
                  <Badge
                    label="Precio por confirmar"
                    variant="warning"
                    size="sm"
                    icon={<Ionicons name="time-outline" size={13} color={Colors.secondary} />}
                  />
                )}
              </View>

              <Text style={[styles.compText, isOut && styles.compTextOut]}>
                {ev.textoComparativo} · Mín. {ev.oferta.minimoCompra} {unidad} · Vigencia{' '}
                {formatearFechaCorta(ev.oferta.vigenciaHasta)}
              </Text>

              {ev.oferta.escalasVolumen && ev.oferta.escalasVolumen.length > 0 && (
                <View style={styles.tiersBox}>
                  <Text style={styles.tiersTitle}>Precios por volumen:</Text>
                  <View style={styles.tiersRow}>
                    {ev.oferta.escalasVolumen.map((t) => (
                      <Text key={t.minCantidad} style={styles.tierChip}>
                        {t.minCantidad}+ {unidad}: ${t.precioUnitario.toLocaleString('es-CO')}
                      </Text>
                    ))}
                  </View>
                </View>
              )}
              </TouchableOpacity>

              <View style={styles.rowActions}>
                <TouchableOpacity
                  onPress={(e) => {
                    e.stopPropagation();
                    onToggleComparar(ev.oferta.id);
                  }}
                  style={styles.secondaryAction}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isCompared }}
                >
                  <Ionicons
                    name={isCompared ? 'checkbox' : 'square-outline'}
                    size={16}
                    color={isCompared ? Colors.primary : Colors.textSecondary}
                  />
                  <Text style={styles.secondaryActionText}>
                    {isCompared ? 'Comparando' : 'Comparar'}
                  </Text>
                </TouchableOpacity>

                {isOut && (
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation();
                      onToggleNotificar(ev.oferta.id);
                    }}
                    style={[styles.notifyBtn, notified && styles.notifyBtnActive]}
                    accessibilityRole="button"
                  >
                    <Ionicons
                      name={notified ? 'notifications' : 'notifications-outline'}
                      size={15}
                      color={notified ? Colors.primary : Colors.secondary}
                    />
                    <Text style={styles.notifyBtnText}>
                      {notified ? 'Aviso activado' : 'Notificarme'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
      </View>

      {ofertasComparadas.length >= 2 && (
        <View style={styles.sideBySideBox}>
          <Text style={styles.sideBySideTitle}>
            Comparación lado a lado ({ofertasComparadas.length}/3)
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.sideBySideRow}>
              {ofertasComparadas.map((c) => (
                <View key={c.oferta.id} style={styles.compareCol}>
                  <Text style={styles.compareName} numberOfLines={1}>
                    {c.proveedor.nombre}
                  </Text>
                  <Text style={styles.compareMetric}>
                    Precio: ${c.precioEfectivo.toLocaleString('es-CO')}
                  </Text>
                  <Text style={styles.compareMetric}>
                    Total: ${c.totalCalculado.toLocaleString('es-CO')}
                  </Text>
                  <Text style={styles.compareMetric}>
                    Entrega: {c.oferta.tiempoEntregaDias} d
                  </Text>
                  <Text style={styles.compareMetric}>
                    Stock: {c.oferta.stockDisponible} {unidad}
                  </Text>
                  <Text style={styles.compareMetric}>
                    Cumpl.: {c.proveedor.cumplimientoPct}%
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    backgroundColor: Colors.infoLight,
  },
  infoBannerText: {
    ...Typography.caption,
    color: Colors.secondary,
    flex: 1,
  },
  list: {
    gap: Spacing.sm,
  },
  rowCard: {
    padding: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    gap: Spacing.xs,
  },
  rowSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  rowDimmed: {
    opacity: 0.72,
    backgroundColor: Colors.surfaceSubtle,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  nameLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  supName: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.secondary,
  },
  ratingText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  priceBox: {
    alignItems: 'flex-end',
  },
  unitPrice: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.secondary,
  },
  totalPrice: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primary,
  },
  badgesLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  compText: {
    ...Typography.caption,
    color: Colors.text,
  },
  compTextOut: {
    color: Colors.dangerDark,
    fontWeight: '600',
  },
  tiersBox: {
    padding: Spacing.xs,
    borderRadius: Radii.sm,
    backgroundColor: Colors.background,
    gap: 4,
  },
  tiersTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  tiersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tierChip: {
    fontSize: 11,
    color: Colors.secondary,
    backgroundColor: Colors.surface,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  secondaryAction: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  secondaryActionText: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  notifyBtn: {
    minHeight: 36,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  notifyBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  notifyBtnText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.secondary,
  },
  sideBySideBox: {
    marginTop: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    gap: Spacing.xs,
  },
  sideBySideTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.secondary,
  },
  sideBySideRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  compareCol: {
    width: 150,
    padding: Spacing.sm,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 2,
  },
  compareName: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.secondary,
    marginBottom: 2,
  },
  compareMetric: {
    fontSize: 12,
    color: Colors.text,
  },
});
