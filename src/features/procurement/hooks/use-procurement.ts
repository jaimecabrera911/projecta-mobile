// src/features/procurement/hooks/use-procurement.ts
// Hook orquestador del módulo Insumos y Acabados + Presupuestos.
import { useCallback, useMemo, useState } from 'react';
import {
  calcularPrecioEfectivo,
  estaPrecioVencido,
  evaluarOfertasInsumo,
  filtrarInsumos,
  obtenerAlertasLinea,
  obtenerHoyIso,
  resumirCatalogoInsumo,
  sugerirDivisionStock,
} from '../engine';
import {
  MOCK_INSUMOS,
  MOCK_OFERTAS,
  MOCK_PRESUPUESTOS,
  MOCK_PROVEEDORES,
} from '../mocks';
import type {
  AlertaLineaPresupuesto,
  FiltrosCatalogo,
  Insumo,
  LineaPresupuesto,
  OfertaEvaluada,
  OrdenComparativo,
  Presupuesto,
} from '../types';

export interface UltimaAccionUndo {
  mensaje: string;
  presupuestoId: string;
  lineasPrevias: LineaPresupuesto[];
}

export function useProcurement() {
  const hoyIso = useMemo(() => obtenerHoyIso(), []);
  const [insumos] = useState<Insumo[]>(MOCK_INSUMOS);
  const [proveedores] = useState(MOCK_PROVEEDORES);
  const [ofertas] = useState(MOCK_OFERTAS);

  const [filtros, setFiltros] = useState<FiltrosCatalogo>({
    busqueda: '',
    tipo: 'todos',
    categoria: 'todas',
    proveedorId: 'todos',
    disponibilidad: 'todas',
  });

  const [orden, setOrden] = useState<OrdenComparativo>('mejor_opcion');
  const [insumoSeleccionadoId, setInsumoSeleccionadoId] = useState<string | null>(
    MOCK_INSUMOS[0]?.id ?? null
  );
  const [cantidad, setCantidad] = useState<number>(5);
  const [ofertaSeleccionadaId, setOfertaSeleccionadaId] = useState<string | null>(null);
  const [comparandoOfertaIds, setComparandoOfertaIds] = useState<string[]>([]);
  const [notificadosRestock, setNotificadosRestock] = useState<Record<string, boolean>>({});

  const [presupuestos, setPresupuestos] = useState<Presupuesto[]>(MOCK_PRESUPUESTOS);
  const [presupuestoActivoId, setPresupuestoActivoId] = useState<string | null>(
    MOCK_PRESUPUESTOS[0]?.id ?? null
  );
  const [undoState, setUndoState] = useState<UltimaAccionUndo | null>(null);

  const categorias = useMemo(() => {
    const set = new Set<string>(insumos.map((i) => i.categoria));
    return ['todas', ...Array.from(set)];
  }, [insumos]);

  const insumosFiltrados = useMemo(
    () => filtrarInsumos(insumos, ofertas, filtros, hoyIso),
    [insumos, ofertas, filtros, hoyIso]
  );

  const resumenesPorInsumo = useMemo(() => {
    const map = new Map<string, ReturnType<typeof resumirCatalogoInsumo>>();
    for (const ins of insumos) {
      map.set(ins.id, resumirCatalogoInsumo(ins.id, ofertas, hoyIso));
    }
    return map;
  }, [insumos, ofertas, hoyIso]);

  const insumoSeleccionado = useMemo(
    () => insumos.find((i) => i.id === insumoSeleccionadoId) ?? null,
    [insumos, insumoSeleccionadoId]
  );

  const ofertasEvaluadas = useMemo<OfertaEvaluada[]>(() => {
    if (!insumoSeleccionado) return [];
    return evaluarOfertasInsumo(
      insumoSeleccionado.id,
      cantidad,
      ofertas,
      proveedores,
      orden,
      hoyIso
    );
  }, [insumoSeleccionado, cantidad, ofertas, proveedores, orden, hoyIso]);

  // Preseleccionar automáticamente la mejor opción real si no hay selección manual válida
  const ofertaActiva = useMemo<OfertaEvaluada | null>(() => {
    if (ofertasEvaluadas.length === 0) return null;
    if (ofertaSeleccionadaId) {
      const manual = ofertasEvaluadas.find((o) => o.oferta.id === ofertaSeleccionadaId);
      if (manual) return manual;
    }
    return (
      ofertasEvaluadas.find((o) => o.esMejorOpcionReal) ?? ofertasEvaluadas[0]
    );
  }, [ofertasEvaluadas, ofertaSeleccionadaId]);

  const sustitutosDisponibles = useMemo(() => {
    if (!insumoSeleccionado) return [];
    return insumoSeleccionado.sustitutosIds
      .map((id) => insumos.find((i) => i.id === id))
      .filter((i): i is Insumo => Boolean(i))
      .filter((i) => {
        const res = resumenesPorInsumo.get(i.id);
        return res && res.proveedoresDisponibles > 0;
      });
  }, [insumoSeleccionado, insumos, resumenesPorInsumo]);

  const divisionSugerida = useMemo(() => {
    if (!insumoSeleccionado || !ofertaActiva) return [];
    if (
      ofertaActiva.oferta.estadoDisponibilidad === 'out_of_stock' ||
      cantidad <= ofertaActiva.oferta.stockDisponible
    ) {
      return [];
    }
    return sugerirDivisionStock(
      insumoSeleccionado.id,
      cantidad,
      ofertas,
      proveedores,
      hoyIso
    );
  }, [insumoSeleccionado, ofertaActiva, cantidad, ofertas, proveedores, hoyIso]);

  const presupuestoActivo = useMemo(
    () => presupuestos.find((p) => p.id === presupuestoActivoId) ?? null,
    [presupuestos, presupuestoActivoId]
  );

  const totalPresupuestoActivo = useMemo(() => {
    if (!presupuestoActivo) return 0;
    return presupuestoActivo.lineas.reduce((acc, l) => acc + l.subtotal, 0);
  }, [presupuestoActivo]);

  const alertasPorLinea = useMemo(() => {
    const map = new Map<string, AlertaLineaPresupuesto[]>();
    if (!presupuestoActivo) return map;
    for (const linea of presupuestoActivo.lineas) {
      map.set(linea.id, obtenerAlertasLinea(linea, ofertas, proveedores, hoyIso));
    }
    return map;
  }, [presupuestoActivo, ofertas, proveedores, hoyIso]);

  const seleccionarInsumo = useCallback((id: string | null) => {
    setInsumoSeleccionadoId(id);
    setOfertaSeleccionadaId(null);
    setComparandoOfertaIds([]);
    setCantidad(5);
  }, []);

  const toggleCompararOferta = useCallback((ofertaId: string) => {
    setComparandoOfertaIds((prev) => {
      if (prev.includes(ofertaId)) return prev.filter((id) => id !== ofertaId);
      if (prev.length >= 3) return [...prev.slice(1), ofertaId];
      return [...prev, ofertaId];
    });
  }, []);

  const toggleNotificarRestock = useCallback((ofertaId: string) => {
    setNotificadosRestock((prev) => ({
      ...prev,
      [ofertaId]: !prev[ofertaId],
    }));
  }, []);

  const buscarLineaDuplicada = useCallback(
    (insumoId: string, partida: string) => {
      if (!presupuestoActivo) return null;
      return (
        presupuestoActivo.lineas.find(
          (l) => l.insumoId === insumoId && l.partida === partida
        ) ?? null
      );
    },
    [presupuestoActivo]
  );

  const agregarAlPresupuesto = useCallback(
    (params: {
      partida: string;
      modoDuplicado?: 'sumar' | 'nueva_linea';
      usarDivision?: boolean;
    }): { ok: boolean; reason?: 'no_budget' | 'approved' | 'duplicate' | 'no_offer' } => {
      if (!presupuestoActivo) return { ok: false, reason: 'no_budget' };
      if (presupuestoActivo.estado === 'aprobado') return { ok: false, reason: 'approved' };
      if (!insumoSeleccionado || !ofertaActiva) return { ok: false, reason: 'no_offer' };

      const prevLineas = presupuestoActivo.lineas;

      if (params.usarDivision && divisionSugerida.length > 0) {
        const nuevas: LineaPresupuesto[] = divisionSugerida.map((d, idx) => {
          const precio = calcularPrecioEfectivo(d.oferta.oferta, d.cantidadAsignada);
          return {
            id: `lin_${Date.now()}_${idx}`,
            insumoId: insumoSeleccionado.id,
            ofertaId: d.oferta.oferta.id,
            proveedorId: d.oferta.proveedor.id,
            partida: params.partida,
            cantidad: d.cantidadAsignada,
            precioUnitario: precio,
            subtotal: precio * d.cantidadAsignada,
            estado: d.oferta.precioVencido ? 'por_confirmar' : 'ok',
          };
        });

        setPresupuestos((prev) =>
          prev.map((p) =>
            p.id === presupuestoActivo.id
              ? { ...p, lineas: [...p.lineas, ...nuevas] }
              : p
          )
        );
        setUndoState({
          mensaje: `Agregado (${nuevas.length} proveedores) a ${presupuestoActivo.nombre}`,
          presupuestoId: presupuestoActivo.id,
          lineasPrevias: prevLineas,
        });
        return { ok: true };
      }

      const existente = buscarLineaDuplicada(insumoSeleccionado.id, params.partida);
      if (existente && !params.modoDuplicado) {
        return { ok: false, reason: 'duplicate' };
      }

      let nextLineas: LineaPresupuesto[];
      if (existente && params.modoDuplicado === 'sumar') {
        const nuevaQty = existente.cantidad + cantidad;
        const nuevoPrecio = calcularPrecioEfectivo(ofertaActiva.oferta, nuevaQty);
        nextLineas = prevLineas.map((l) =>
          l.id === existente.id
            ? {
                ...l,
                ofertaId: ofertaActiva.oferta.id,
                proveedorId: ofertaActiva.proveedor.id,
                cantidad: nuevaQty,
                precioUnitario: nuevoPrecio,
                subtotal: nuevoPrecio * nuevaQty,
                estado: ofertaActiva.precioVencido
                  ? 'por_confirmar'
                  : nuevaQty > ofertaActiva.oferta.stockDisponible
                    ? 'alerta'
                    : 'ok',
              }
            : l
        );
      } else {
        const precio = ofertaActiva.precioEfectivo;
        const nuevaLinea: LineaPresupuesto = {
          id: `lin_${Date.now()}`,
          insumoId: insumoSeleccionado.id,
          ofertaId: ofertaActiva.oferta.id,
          proveedorId: ofertaActiva.proveedor.id,
          partida: params.partida,
          cantidad,
          precioUnitario: precio,
          subtotal: precio * cantidad,
          estado: ofertaActiva.precioVencido
            ? 'por_confirmar'
            : cantidad > ofertaActiva.oferta.stockDisponible
              ? 'alerta'
              : 'ok',
        };
        nextLineas = [...prevLineas, nuevaLinea];
      }

      setPresupuestos((prev) =>
        prev.map((p) =>
          p.id === presupuestoActivo.id ? { ...p, lineas: nextLineas } : p
        )
      );
      setUndoState({
        mensaje: `Agregado a ${presupuestoActivo.nombre}`,
        presupuestoId: presupuestoActivo.id,
        lineasPrevias: prevLineas,
      });
      return { ok: true };
    },
    [
      presupuestoActivo,
      insumoSeleccionado,
      ofertaActiva,
      divisionSugerida,
      buscarLineaDuplicada,
      cantidad,
    ]
  );

  const deshacerUltimaAccion = useCallback(() => {
    if (!undoState) return;
    setPresupuestos((prev) =>
      prev.map((p) =>
        p.id === undoState.presupuestoId
          ? { ...p, lineas: undoState.lineasPrevias }
          : p
      )
    );
    setUndoState(null);
  }, [undoState]);

  const limpiarUndo = useCallback(() => setUndoState(null), []);

  const cambiarProveedorLinea = useCallback(
    (lineaId: string, nuevaOfertaId: string) => {
      if (!presupuestoActivo || presupuestoActivo.estado === 'aprobado') return;
      const oferta = ofertas.find((o) => o.id === nuevaOfertaId);
      if (!oferta) return;
      setPresupuestos((prev) =>
        prev.map((p) =>
          p.id !== presupuestoActivo.id
            ? p
            : {
                ...p,
                lineas: p.lineas.map((l) => {
                  if (l.id !== lineaId) return l;
                  const precio = calcularPrecioEfectivo(oferta, l.cantidad);
                  return {
                    ...l,
                    ofertaId: oferta.id,
                    proveedorId: oferta.proveedorId,
                    precioUnitario: precio,
                    subtotal: precio * l.cantidad,
                    estado: estaPrecioVencido(oferta, hoyIso)
                      ? 'por_confirmar'
                      : l.cantidad > oferta.stockDisponible
                        ? 'alerta'
                        : 'ok',
                  };
                }),
              }
        )
      );
    },
    [presupuestoActivo, ofertas, hoyIso]
  );

  const editarCantidadLinea = useCallback(
    (lineaId: string, nuevaCantidad: number) => {
      if (!presupuestoActivo || presupuestoActivo.estado === 'aprobado') return;
      const safeQty = Math.max(1, nuevaCantidad);
      setPresupuestos((prev) =>
        prev.map((p) =>
          p.id !== presupuestoActivo.id
            ? p
            : {
                ...p,
                lineas: p.lineas.map((l) => {
                  if (l.id !== lineaId) return l;
                  const oferta = ofertas.find((o) => o.id === l.ofertaId);
                  const precio = oferta
                    ? calcularPrecioEfectivo(oferta, safeQty)
                    : l.precioUnitario;
                  return {
                    ...l,
                    cantidad: safeQty,
                    precioUnitario: precio,
                    subtotal: precio * safeQty,
                    estado:
                      oferta && safeQty > oferta.stockDisponible ? 'alerta' : l.estado,
                  };
                }),
              }
        )
      );
    },
    [presupuestoActivo, ofertas]
  );

  const eliminarLinea = useCallback(
    (lineaId: string) => {
      if (!presupuestoActivo || presupuestoActivo.estado === 'aprobado') return;
      setPresupuestos((prev) =>
        prev.map((p) =>
          p.id !== presupuestoActivo.id
            ? p
            : { ...p, lineas: p.lineas.filter((l) => l.id !== lineaId) }
        )
      );
    },
    [presupuestoActivo]
  );

  const crearPresupuesto = useCallback((nombre: string, obra: string) => {
    const nuevo: Presupuesto = {
      id: `pres_${Date.now()}`,
      nombre: nombre.trim(),
      obra: obra.trim() || 'Obra sin especificar',
      estado: 'borrador',
      partidas: ['Obra Negra', 'Pisos y Enchapes', 'Carpintería', 'Pintura e Instalaciones'],
      lineas: [],
      creadoEn: new Date().toISOString(),
    };
    setPresupuestos((prev) => [nuevo, ...prev]);
    setPresupuestoActivoId(nuevo.id);
    return nuevo;
  }, []);

  const duplicarComoNuevaVersion = useCallback((presupuestoId: string) => {
    const origen = presupuestos.find((p) => p.id === presupuestoId);
    if (!origen) return null;
    const copia: Presupuesto = {
      ...origen,
      id: `pres_${Date.now()}`,
      nombre: `${origen.nombre} (Nueva versión)`,
      estado: 'borrador',
      creadoEn: new Date().toISOString(),
      lineas: origen.lineas.map((l, i) => ({ ...l, id: `lin_dup_${Date.now()}_${i}` })),
    };
    setPresupuestos((prev) => [copia, ...prev]);
    setPresupuestoActivoId(copia.id);
    return copia;
  }, [presupuestos]);

  return {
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
    presupuestoActivoId,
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
  };
}
