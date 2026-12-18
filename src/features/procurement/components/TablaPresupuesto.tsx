// src/features/procurement/components/TablaPresupuesto.tsx
// Vista del presupuesto activo: selector/creador de presupuesto, líneas agrupadas por partida,
// alertas (vigencia/stock/precio), sugerencias de ahorro y edición/eliminación con confirmación.
import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ResponsiveModalSurface } from '@/components/ui/ResponsiveModalSurface';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SelectChip } from '@/components/ui/SelectChip';
import { evaluarOfertasInsumo } from '../engine';
import type {
  AlertaLineaPresupuesto,
  Insumo,
  OfertaProveedor,
  Presupuesto,
  Proveedor,
} from '../types';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

interface TablaPresupuestoProps {
  visible: boolean;
  onClose: () => void;
  presupuestos: Presupuesto[];
  presupuestoActivo: Presupuesto | null;
  onSelectPresupuesto: (id: string) => void;
  onCrearPresupuesto: (nombre: string, obra: string) => void;
  onDuplicarAprobado: (id: string) => void;
  insumos: Insumo[];
  proveedores: Proveedor[];
  ofertas: OfertaProveedor[];
  alertasPorLinea: Map<string, AlertaLineaPresupuesto[]>;
  onCambiarProveedor: (lineaId: string, nuevaOfertaId: string) => void;
  onEditarCantidad: (lineaId: string, nuevaCantidad: number) => void;
  onEliminarLinea: (lineaId: string) => void;
  hoyIso: string;
}

export function TablaPresupuesto({
  visible,
  onClose,
  presupuestos,
  presupuestoActivo,
  onSelectPresupuesto,
  onCrearPresupuesto,
  onDuplicarAprobado,
  insumos,
  proveedores,
  ofertas,
  alertasPorLinea,
  onCambiarProveedor,
  onEditarCantidad,
  onEliminarLinea,
  hoyIso,
}: TablaPresupuestoProps) {
  const [creating, setCreating] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevaObra, setNuevaObra] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [changingSupplierLineaId, setChangingSupplierLineaId] = useState<string | null>(
    null
  );

  const esAprobado = presupuestoActivo?.estado === 'aprobado';
  const totalGeneral =
    presupuestoActivo?.lineas.reduce((acc, l) => acc + l.subtotal, 0) ?? 0;

  const handleCrear = () => {
    if (nuevoNombre.trim().length < 2) return;
    onCrearPresupuesto(nuevoNombre.trim(), nuevaObra.trim());
    setNuevoNombre('');
    setNuevaObra('');
    setCreating(false);
  };

  const partidasConLineas = (presupuestoActivo?.partidas || []).map((partida) => {
    const lineas = (presupuestoActivo?.lineas || []).filter(
      (l) => l.partida === partida
    );
    const totalPartida = lineas.reduce((acc, l) => acc + l.subtotal, 0);
    return { partida, lineas, totalPartida };
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <ResponsiveModalSurface>
        <View style={styles.modalCard}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Presupuesto Activo</Text>
              <Text style={styles.subtitle}>
                {presupuestoActivo
                  ? `${presupuestoActivo.obra} · Estado: ${
                      esAprobado ? 'Aprobado (solo lectura)' : 'Borrador'
                    }`
                  : 'Selecciona o crea un presupuesto para agregar productos'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Selector de presupuesto o creación */}
          <View style={styles.selectorRow}>
            <View style={{ flex: 1 }}>
              <SelectChip
                options={presupuestos.map((p) => ({
                  value: p.id,
                  label: `${p.nombre}${p.estado === 'aprobado' ? ' (Aprobado)' : ''}`,
                }))}
                selectedValue={presupuestoActivo?.id || ''}
                onSelect={onSelectPresupuesto}
                scrollable
              />
            </View>
            <Button
              label={creating ? 'Cancelar' : '+ Nuevo'}
              variant="outline"
              size="sm"
              onPress={() => setCreating((v) => !v)}
            />
          </View>

          {creating && (
            <View style={styles.createBox}>
              <Input
                label="Nombre del presupuesto *"
                placeholder="Ej. Remodelación Sala y Cocina"
                value={nuevoNombre}
                onChangeText={setNuevoNombre}
              />
              <Input
                label="Obra / Proyecto"
                placeholder="Ej. Apto 301 Torre B"
                value={nuevaObra}
                onChangeText={setNuevaObra}
              />
              <Button label="Crear y activar presupuesto" onPress={handleCrear} />
            </View>
          )}

          {esAprobado && presupuestoActivo && (
            <View style={styles.approvedBanner}>
              <Text style={styles.approvedText}>
                Presupuesto aprobado: no se puede editar directamente.
              </Text>
              <Button
                label="Duplicar como nueva versión"
                variant="outline"
                size="sm"
                onPress={() => onDuplicarAprobado(presupuestoActivo.id)}
              />
            </View>
          )}

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            {!presupuestoActivo || presupuestoActivo.lineas.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="receipt-outline" size={36} color={Colors.textMuted} />
                <Text style={styles.emptyTitle}>Sin ítems en este presupuesto</Text>
                <Text style={styles.emptySub}>
                  Selecciona un insumo del catálogo y agrégalo desde el panel de detalle.
                </Text>
              </View>
            ) : (
              partidasConLineas.map(({ partida, lineas, totalPartida }) => {
                if (lineas.length === 0) return null;
                return (
                  <View key={partida} style={styles.partidaBlock}>
                    <View style={styles.partidaHeader}>
                      <Text style={styles.partidaTitle}>{partida}</Text>
                      <Text style={styles.partidaTotal}>
                        ${totalPartida.toLocaleString('es-CO')}
                      </Text>
                    </View>

                    {lineas.map((linea) => {
                      const insumo = insumos.find((i) => i.id === linea.insumoId);
                      const proveedor = proveedores.find((p) => p.id === linea.proveedorId);
                      const alertas = alertasPorLinea.get(linea.id) || [];
                      const alternativas =
                        changingSupplierLineaId === linea.id
                          ? evaluarOfertasInsumo(
                              linea.insumoId,
                              linea.cantidad,
                              ofertas,
                              proveedores,
                              'mejor_opcion',
                              hoyIso
                            )
                          : [];

                      return (
                        <View key={linea.id} style={styles.lineCard}>
                          <View style={styles.lineTop}>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.lineName}>
                                {insumo?.nombre || 'Insumo'}
                              </Text>
                              <Text style={styles.lineSup}>
                                Proveedor: {proveedor?.nombre || 'Desconocido'} · $
                                {linea.precioUnitario.toLocaleString('es-CO')} /{' '}
                                {insumo?.unidad || 'u'}
                              </Text>
                            </View>
                            <Text style={styles.lineSubtotal}>
                              ${linea.subtotal.toLocaleString('es-CO')}
                            </Text>
                          </View>

                          {/* Alertas y sugerencia de ahorro */}
                          {alertas.map((al, idx) => (
                            <View
                              key={idx}
                              style={[
                                styles.alertPill,
                                al.tipo === 'ahorro_disponible'
                                  ? styles.savingPill
                                  : styles.warnPill,
                              ]}
                            >
                              <Ionicons
                                name={
                                  al.tipo === 'ahorro_disponible'
                                    ? 'trending-down'
                                    : 'alert-circle'
                                }
                                size={15}
                                color={
                                  al.tipo === 'ahorro_disponible'
                                    ? Colors.successDark
                                    : Colors.warningDark
                                }
                              />
                              <Text style={styles.alertMsg}>{al.mensaje}</Text>
                              {al.tipo === 'ahorro_disponible' &&
                                al.proveedorSugeridoId &&
                                !esAprobado && (
                                  <TouchableOpacity
                                    style={styles.applySavingBtn}
                                    onPress={() => {
                                      const mejorOf = ofertas.find(
                                        (o) =>
                                          o.insumoId === linea.insumoId &&
                                          o.proveedorId === al.proveedorSugeridoId
                                      );
                                      if (mejorOf) {
                                        onCambiarProveedor(linea.id, mejorOf.id);
                                      }
                                    }}
                                  >
                                    <Text style={styles.applySavingText}>Aplicar</Text>
                                  </TouchableOpacity>
                                )}
                            </View>
                          ))}

                          {/* Acciones por fila */}
                          {!esAprobado && (
                            <View style={styles.lineActions}>
                              <View style={styles.qtyControl}>
                                <TouchableOpacity
                                  style={styles.miniBtn}
                                  onPress={() =>
                                    onEditarCantidad(linea.id, Math.max(1, linea.cantidad - 1))
                                  }
                                >
                                  <Ionicons name="remove" size={16} color={Colors.secondary} />
                                </TouchableOpacity>
                                <Text style={styles.qtyText}>
                                  {linea.cantidad} {insumo?.unidad || 'u'}
                                </Text>
                                <TouchableOpacity
                                  style={styles.miniBtn}
                                  onPress={() => onEditarCantidad(linea.id, linea.cantidad + 1)}
                                >
                                  <Ionicons name="add" size={16} color={Colors.secondary} />
                                </TouchableOpacity>
                              </View>

                              <View style={styles.rightActions}>
                                <TouchableOpacity
                                  style={styles.changeSupBtn}
                                  onPress={() =>
                                    setChangingSupplierLineaId((cur) =>
                                      cur === linea.id ? null : linea.id
                                    )
                                  }
                                >
                                  <Text style={styles.changeSupText}>Cambiar proveedor</Text>
                                </TouchableOpacity>

                                {confirmDeleteId === linea.id ? (
                                  <TouchableOpacity
                                    style={styles.confirmDelBtn}
                                    onPress={() => {
                                      onEliminarLinea(linea.id);
                                      setConfirmDeleteId(null);
                                    }}
                                  >
                                    <Text style={styles.confirmDelText}>Confirmar</Text>
                                  </TouchableOpacity>
                                ) : (
                                  <TouchableOpacity
                                    style={styles.delBtn}
                                    onPress={() => setConfirmDeleteId(linea.id)}
                                    accessibilityLabel="Eliminar línea"
                                  >
                                    <Ionicons
                                      name="trash-outline"
                                      size={18}
                                      color={Colors.danger}
                                    />
                                  </TouchableOpacity>
                                )}
                              </View>
                            </View>
                          )}

                          {changingSupplierLineaId === linea.id && (
                            <View style={styles.altList}>
                              {alternativas.map((alt) => (
                                <TouchableOpacity
                                  key={alt.oferta.id}
                                  style={styles.altRow}
                                  onPress={() => {
                                    onCambiarProveedor(linea.id, alt.oferta.id);
                                    setChangingSupplierLineaId(null);
                                  }}
                                >
                                  <Text style={styles.altName}>{alt.proveedor.nombre}</Text>
                                  <Badge
                                    label={`$${alt.precioEfectivo.toLocaleString('es-CO')}`}
                                    variant={
                                      alt.oferta.estadoDisponibilidad === 'out_of_stock'
                                        ? 'danger'
                                        : 'success'
                                    }
                                    size="sm"
                                  />
                                </TouchableOpacity>
                              ))}
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                );
              })
            )}
          </ScrollView>

          {/* Footer fijo con total general */}
          <View style={styles.footer}>
            <Text style={styles.footerLabel}>Total General del Presupuesto</Text>
            <Text style={styles.footerTotal}>
              ${totalGeneral.toLocaleString('es-CO')}
            </Text>
          </View>
        </View>
      </ResponsiveModalSurface>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    maxHeight: '92%',
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  title: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  closeBtn: {
    padding: 4,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  createBox: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    gap: Spacing.sm,
  },
  approvedBanner: {
    padding: Spacing.sm,
    borderRadius: Radii.md,
    backgroundColor: Colors.warningLight,
    gap: Spacing.xs,
  },
  approvedText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.warningDark,
  },
  scroll: {
    maxHeight: 420,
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
  partidaBlock: {
    marginBottom: Spacing.md,
    gap: Spacing.xs,
  },
  partidaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderMedium,
  },
  partidaTitle: {
    ...Typography.title,
    color: Colors.secondary,
  },
  partidaTotal: {
    ...Typography.title,
    color: Colors.primary,
  },
  lineCard: {
    padding: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    gap: Spacing.xs,
  },
  lineTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  lineName: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.secondary,
  },
  lineSup: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  lineSubtotal: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.secondary,
  },
  alertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 6,
    borderRadius: Radii.sm,
  },
  warnPill: {
    backgroundColor: Colors.warningLight,
  },
  savingPill: {
    backgroundColor: Colors.successLight,
  },
  alertMsg: {
    ...Typography.caption,
    color: Colors.secondary,
    flex: 1,
  },
  applySavingBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.xs,
    backgroundColor: Colors.success,
  },
  applySavingText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  lineActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniBtn: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  changeSupBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: Colors.primaryLight,
  },
  changeSupText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primary,
  },
  delBtn: {
    padding: 4,
  },
  confirmDelBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: Colors.danger,
  },
  confirmDelText: {
    ...Typography.caption,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  altList: {
    gap: 4,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  altRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 6,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surface,
  },
  altName: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.text,
  },
  footer: {
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderMedium,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerLabel: {
    ...Typography.title,
    color: Colors.secondary,
  },
  footerTotal: {
    ...Typography.headline,
    color: Colors.primary,
  },
});
