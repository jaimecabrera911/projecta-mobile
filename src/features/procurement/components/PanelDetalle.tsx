// src/features/procurement/components/PanelDetalle.tsx
// Panel lateral en escritorio / Bottom Sheet en móvil con comparativo de proveedores,
// selección de cantidad, partida del presupuesto y manejo de todos los casos límite.
import React, { useEffect, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SelectChip } from '@/components/ui/SelectChip';
import { Comparativo } from './Comparativo';
import type {
  DivisionProveedoresSugerida,
  Insumo,
  OfertaEvaluada,
  OrdenComparativo,
  Presupuesto,
} from '../types';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

interface PanelDetalleProps {
  insumo: Insumo | null;
  ofertasEvaluadas: OfertaEvaluada[];
  ofertaActiva: OfertaEvaluada | null;
  onSelectOferta: (ofertaId: string) => void;
  orden: OrdenComparativo;
  onChangeOrden: (orden: OrdenComparativo) => void;
  comparandoIds: string[];
  onToggleComparar: (ofertaId: string) => void;
  notificadosRestock: Record<string, boolean>;
  onToggleNotificar: (ofertaId: string) => void;
  cantidad: number;
  onChangeCantidad: (qty: number) => void;
  sustitutos: Insumo[];
  onSelectSustituto: (insumoId: string) => void;
  divisionSugerida: DivisionProveedoresSugerida[];
  presupuestoActivo: Presupuesto | null;
  onAgregar: (params: {
    partida: string;
    modoDuplicado?: 'sumar' | 'nueva_linea';
    usarDivision?: boolean;
  }) => { ok: boolean; reason?: 'no_budget' | 'approved' | 'duplicate' | 'no_offer' };
  onSolicitarPresupuesto: () => void;
  onDuplicarAprobado: (presupuestoId: string) => void;
  isWide: boolean;
  onCloseMobile: () => void;
}

export function PanelDetalle({
  insumo,
  ofertasEvaluadas,
  ofertaActiva,
  onSelectOferta,
  orden,
  onChangeOrden,
  comparandoIds,
  onToggleComparar,
  notificadosRestock,
  onToggleNotificar,
  cantidad,
  onChangeCantidad,
  sustitutos,
  onSelectSustituto,
  divisionSugerida,
  presupuestoActivo,
  onAgregar,
  onSolicitarPresupuesto,
  onDuplicarAprobado,
  isWide,
  onCloseMobile,
}: PanelDetalleProps) {
  const [partida, setPartida] = useState<string>(
    presupuestoActivo?.partidas[0] || 'Obra Negra'
  );
  const [duplicatePromptOpen, setDuplicatePromptOpen] = useState(false);

  useEffect(() => {
    if (presupuestoActivo && presupuestoActivo.partidas.length > 0) {
      if (!presupuestoActivo.partidas.includes(partida)) {
        setPartida(presupuestoActivo.partidas[0]);
      }
    }
  }, [presupuestoActivo, partida]);

  useEffect(() => {
    setDuplicatePromptOpen(false);
  }, [insumo?.id]);

  if (!insumo) {
    if (!isWide) return null;
    return (
      <View style={styles.emptyPanel}>
        <Ionicons name="hand-left-outline" size={32} color={Colors.textMuted} />
        <Text style={styles.emptyTitle}>Selecciona un insumo o acabado</Text>
        <Text style={styles.emptySub}>
          Aquí podrás comparar proveedores, disponibilidad y agregarlo al presupuesto activo.
        </Text>
      </View>
    );
  }

  const ningunoConStock = ofertasEvaluadas.every(
    (o) => o.oferta.estadoDisponibilidad === 'out_of_stock'
  );
  const excedeStock =
    ofertaActiva !== null &&
    ofertaActiva.oferta.estadoDisponibilidad !== 'out_of_stock' &&
    cantidad > ofertaActiva.oferta.stockDisponible;
  const esAprobado = presupuestoActivo?.estado === 'aprobado';
  const subtotalVivo = ofertaActiva ? ofertaActiva.precioEfectivo * cantidad : 0;

  const handleAgregarClick = () => {
    const res = onAgregar({ partida });
    if (!res.ok) {
      if (res.reason === 'no_budget') {
        onSolicitarPresupuesto();
      } else if (res.reason === 'duplicate') {
        setDuplicatePromptOpen(true);
      }
    }
  };

  const innerContent = (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.categoryLabel}>
            {insumo.categoria} · Unidad: {insumo.unidad}
          </Text>
          <Text style={styles.title}>{insumo.nombre}</Text>
          <Text style={styles.specs}>{insumo.especificaciones}</Text>
        </View>
        {!isWide && (
          <TouchableOpacity
            onPress={onCloseMobile}
            style={styles.closeBtn}
            accessibilityLabel="Cerrar detalle"
          >
            <Ionicons name="close" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Alerta: ningún proveedor con stock + sustitutos */}
      {ningunoConStock && (
        <View style={styles.dangerBox}>
          <View style={styles.alertHeader}>
            <Ionicons name="alert-circle" size={18} color={Colors.danger} />
            <Text style={styles.dangerTitle}>
              Ningún proveedor tiene stock en este momento
            </Text>
          </View>
          {sustitutos.length > 0 ? (
            <View style={styles.substitutesWrap}>
              <Text style={styles.substitutesLabel}>Sustitutos equivalentes disponibles:</Text>
              <View style={styles.substitutesRow}>
                {sustitutos.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    style={styles.substituteChip}
                    onPress={() => onSelectSustituto(s.id)}
                  >
                    <Ionicons name="swap-horizontal" size={14} color={Colors.primary} />
                    <Text style={styles.substituteText}>{s.nombre}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : (
            <Text style={styles.dangerSub}>
              Activa &quot;Notificarme&quot; en un proveedor para recibir aviso al reponer inventario.
            </Text>
          )}
        </View>
      )}

      {/* Cantidad y Partida */}
      <View style={styles.controlsBox}>
        <View style={styles.qtyRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.controlLabel}>Cantidad ({insumo.unidad})</Text>
            <View style={styles.stepper}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => onChangeCantidad(Math.max(1, cantidad - 1))}
                accessibilityLabel="Disminuir cantidad"
              >
                <Ionicons name="remove" size={20} color={Colors.secondary} />
              </TouchableOpacity>
              <Input
                value={String(cantidad)}
                keyboardType="numeric"
                onChangeText={(t) => {
                  const n = Number(t.replace(/[^\d]/g, ''));
                  onChangeCantidad(Math.max(1, n || 1));
                }}
                containerStyle={styles.qtyInputWrap}
              />
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => onChangeCantidad(cantidad + 1)}
                accessibilityLabel="Aumentar cantidad"
              >
                <Ionicons name="add" size={20} color={Colors.secondary} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.subtotalBox}>
            <Text style={styles.controlLabel}>Subtotal estimado</Text>
            <Text style={styles.subtotalValue}>
              ${subtotalVivo.toLocaleString('es-CO')}
            </Text>
          </View>
        </View>

        {presupuestoActivo && (
          <SelectChip
            label="Partida del presupuesto"
            options={presupuestoActivo.partidas.map((p) => ({ value: p, label: p }))}
            selectedValue={partida}
            onSelect={setPartida}
            scrollable
          />
        )}
      </View>

      {/* Caso límite: cantidad mayor al stock -> división entre proveedores */}
      {excedeStock && ofertaActiva && (
        <View style={styles.warningBox}>
          <View style={styles.alertHeader}>
            <Ionicons name="warning" size={18} color={Colors.warningDark} />
            <Text style={styles.warningTitle}>
              La cantidad ({cantidad} {insumo.unidad}) supera el stock de{' '}
              {ofertaActiva.proveedor.nombre} ({ofertaActiva.oferta.stockDisponible}{' '}
              {insumo.unidad}).
            </Text>
          </View>
          {divisionSugerida.length > 1 && (
            <View style={styles.splitBox}>
              <Text style={styles.splitLabel}>
                Opción: dividir entre {divisionSugerida.length} proveedores:
              </Text>
              {divisionSugerida.map((d) => (
                <Text key={d.oferta.oferta.id} style={styles.splitItem}>
                  • {d.oferta.proveedor.nombre}: {d.cantidadAsignada} {insumo.unidad} ($
                  {d.subtotal.toLocaleString('es-CO')})
                </Text>
              ))}
              {!esAprobado && presupuestoActivo && (
                <Button
                  label="Agregar dividido entre proveedores"
                  variant="outline"
                  size="sm"
                  onPress={() => {
                    onAgregar({ partida, usarDivision: true });
                  }}
                />
              )}
            </View>
          )}
        </View>
      )}

      {/* Caso límite: duplicado en presupuesto */}
      {duplicatePromptOpen && (
        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>
            Este insumo ya está en la partida &quot;{partida}&quot;. ¿Qué deseas hacer?
          </Text>
          <View style={styles.dupActions}>
            <Button
              label="Sumar cantidad"
              size="sm"
              onPress={() => {
                onAgregar({ partida, modoDuplicado: 'sumar' });
                setDuplicatePromptOpen(false);
              }}
              style={{ flex: 1 }}
            />
            <Button
              label="Agregar otra línea"
              variant="outline"
              size="sm"
              onPress={() => {
                onAgregar({ partida, modoDuplicado: 'nueva_linea' });
                setDuplicatePromptOpen(false);
              }}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      )}

      {/* Caso límite: presupuesto aprobado -> solo lectura */}
      {esAprobado && presupuestoActivo ? (
        <View style={styles.warningBox}>
          <Text style={styles.warningTitle}>
            El presupuesto &quot;{presupuestoActivo.nombre}&quot; está aprobado (solo lectura).
          </Text>
          <Button
            label="Duplicar como nueva versión"
            variant="outline"
            onPress={() => onDuplicarAprobado(presupuestoActivo.id)}
          />
        </View>
      ) : (
        <Button
          label={
            presupuestoActivo
              ? `Agregar a ${presupuestoActivo.nombre}`
              : 'Elegir o crear presupuesto para agregar'
          }
          onPress={handleAgregarClick}
          disabled={!ofertaActiva}
          icon={<Ionicons name="cart-outline" size={18} color="#FFFFFF" />}
        />
      )}

      {/* Comparativo completo de proveedores */}
      <View style={styles.compSection}>
        <Text style={styles.compSectionTitle}>
          Comparativo de proveedores ({ofertasEvaluadas.length})
        </Text>
        <Comparativo
          ofertas={ofertasEvaluadas}
          ofertaActivaId={ofertaActiva?.oferta.id ?? null}
          onSelectOferta={onSelectOferta}
          orden={orden}
          onChangeOrden={onChangeOrden}
          comparandoIds={comparandoIds}
          onToggleComparar={onToggleComparar}
          notificadosRestock={notificadosRestock}
          onToggleNotificar={onToggleNotificar}
          unidad={insumo.unidad}
        />
      </View>
    </ScrollView>
  );

  if (isWide) {
    return <View style={styles.sidePanel}>{innerContent}</View>;
  }

  return (
    <Modal visible={!!insumo} transparent animationType="slide" onRequestClose={onCloseMobile}>
      <View style={styles.sheetBackdrop}>
        <View style={styles.bottomSheet}>{innerContent}</View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sidePanel: {
    width: 430,
    maxWidth: 450,
    backgroundColor: Colors.surface,
    borderLeftWidth: 1,
    borderLeftColor: Colors.border,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xxl,
    borderTopRightRadius: Radii.xxl,
    maxHeight: '88%',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    gap: Spacing.md,
    paddingBottom: 60,
  },
  emptyPanel: {
    width: 380,
    backgroundColor: Colors.surface,
    borderLeftWidth: 1,
    borderLeftColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyTitle: {
    ...Typography.title,
    color: Colors.secondary,
    textAlign: 'center',
  },
  emptySub: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  categoryLabel: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primary,
  },
  title: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  specs: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsBox: {
    padding: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    gap: Spacing.md,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  controlLabel: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyInputWrap: {
    width: 72,
    marginBottom: 0,
  },
  subtotalBox: {
    alignItems: 'flex-end',
  },
  subtotalValue: {
    ...Typography.headline,
    color: Colors.primary,
  },
  dangerBox: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.dangerLight,
    gap: Spacing.xs,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  dangerTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.dangerDark,
    flex: 1,
  },
  dangerSub: {
    ...Typography.caption,
    color: Colors.text,
  },
  substitutesWrap: {
    gap: 6,
    marginTop: 4,
  },
  substitutesLabel: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.secondary,
  },
  substitutesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  substituteChip: {
    minHeight: 36,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  substituteText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.secondary,
  },
  warningBox: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.warningLight,
    gap: Spacing.xs,
  },
  warningTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.warningDark,
    flex: 1,
  },
  splitBox: {
    gap: 4,
    marginTop: 4,
  },
  splitLabel: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.secondary,
  },
  splitItem: {
    ...Typography.caption,
    color: Colors.text,
  },
  infoBox: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.infoLight,
    gap: Spacing.sm,
  },
  infoTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.secondary,
  },
  dupActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  compSection: {
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  compSectionTitle: {
    ...Typography.title,
    color: Colors.secondary,
  },
});
