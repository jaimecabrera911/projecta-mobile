// src/app/procurement/index.tsx
// Página delgada del módulo "Insumos y Acabados" + "Presupuesto Activo" (layout 3 zonas en escritorio / bottom sheet en móvil).
import React, { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useProcurement } from '@/features/procurement/hooks/use-procurement';
import { PresupuestoActivo } from '@/features/procurement/components/PresupuestoActivo';
import { Catalogo } from '@/features/procurement/components/Catalogo';
import { PanelDetalle } from '@/features/procurement/components/PanelDetalle';
import { TablaPresupuesto } from '@/features/procurement/components/TablaPresupuesto';
import { Colors } from '@/theme/tokens';

export default function ProcurementScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 1024;
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);

  const {
    insumos,
    insumosFiltrados,
    proveedores,
    ofertas,
    categorias,
    filtros,
    setFiltros,
    orden,
    setOrden,
    resumenesPorInsumo,
    insumoSeleccionado,
    seleccionarInsumo,
    cantidad,
    setCantidad,
    ofertasEvaluadas,
    ofertaActiva,
    setOfertaSeleccionadaId,
    comparandoOfertaIds,
    toggleCompararOferta,
    notificadosRestock,
    toggleNotificarRestock,
    sustitutosDisponibles,
    divisionSugerida,
    presupuestos,
    setPresupuestoActivoId,
    presupuestoActivo,
    totalPresupuestoActivo,
    alertasPorLinea,
    agregarAlPresupuesto,
    undoState,
    deshacerUltimaAccion,
    limpiarUndo,
    cambiarProveedorLinea,
    editarCantidadLinea,
    eliminarLinea,
    crearPresupuesto,
    duplicarComoNuevaVersion,
    hoyIso,
  } = useProcurement();

  return (
    <View style={styles.screen}>
      <PresupuestoActivo
        busqueda={filtros.busqueda}
        onChangeBusqueda={(busqueda) => setFiltros({ ...filtros, busqueda })}
        presupuestoActivo={presupuestoActivo}
        totalPresupuesto={totalPresupuestoActivo}
        onOpenPresupuesto={() => setBudgetModalOpen(true)}
        undoState={undoState}
        onUndo={deshacerUltimaAccion}
        onDismissUndo={limpiarUndo}
      />

      <View style={styles.workspace}>
        <Catalogo
          insumos={insumosFiltrados}
          categorias={categorias}
          proveedores={proveedores}
          filtros={filtros}
          onChangeFiltros={setFiltros}
          resumenes={resumenesPorInsumo}
          insumoSeleccionadoId={insumoSeleccionado?.id ?? null}
          onSelectInsumo={seleccionarInsumo}
          isWide={isWide}
        />

        <PanelDetalle
          insumo={insumoSeleccionado}
          ofertasEvaluadas={ofertasEvaluadas}
          ofertaActiva={ofertaActiva}
          onSelectOferta={setOfertaSeleccionadaId}
          orden={orden}
          onChangeOrden={setOrden}
          comparandoIds={comparandoOfertaIds}
          onToggleComparar={toggleCompararOferta}
          notificadosRestock={notificadosRestock}
          onToggleNotificar={toggleNotificarRestock}
          cantidad={cantidad}
          onChangeCantidad={setCantidad}
          sustitutos={sustitutosDisponibles}
          onSelectSustituto={seleccionarInsumo}
          divisionSugerida={divisionSugerida}
          presupuestoActivo={presupuestoActivo}
          onAgregar={agregarAlPresupuesto}
          onSolicitarPresupuesto={() => setBudgetModalOpen(true)}
          onDuplicarAprobado={duplicarComoNuevaVersion}
          isWide={isWide}
          onCloseMobile={() => seleccionarInsumo(null)}
        />
      </View>

      <TablaPresupuesto
        visible={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        presupuestos={presupuestos}
        presupuestoActivo={presupuestoActivo}
        onSelectPresupuesto={setPresupuestoActivoId}
        onCrearPresupuesto={crearPresupuesto}
        onDuplicarAprobado={duplicarComoNuevaVersion}
        insumos={insumos}
        proveedores={proveedores}
        ofertas={ofertas}
        alertasPorLinea={alertasPorLinea}
        onCambiarProveedor={cambiarProveedorLinea}
        onEditarCantidad={editarCantidadLinea}
        onEliminarLinea={eliminarLinea}
        hoyIso={hoyIso}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  workspace: {
    flex: 1,
    flexDirection: 'row',
  },
});
