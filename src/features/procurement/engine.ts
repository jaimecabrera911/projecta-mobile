// src/features/procurement/engine.ts
// Lógica pura de evaluación de ofertas, "mejor opción real", escalas por volumen,
// división por stock, alertas de presupuesto y sugerencias de ahorro.
import { toLocalDate } from '../../lib/date';
import type {
  AlertaLineaPresupuesto,
  DivisionProveedoresSugerida,
  EstadoDisponibilidad,
  FiltrosCatalogo,
  Insumo,
  LineaPresupuesto,
  OfertaEvaluada,
  OfertaProveedor,
  OrdenComparativo,
  Proveedor,
} from './types';

export function obtenerHoyIso(): string {
  return toLocalDate();
}

export function formatearFechaCorta(isoDate?: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function calcularPrecioEfectivo(
  oferta: OfertaProveedor,
  cantidad: number
): number {
  const safeQty = Math.max(1, cantidad);
  if (!oferta.escalasVolumen || oferta.escalasVolumen.length === 0) {
    return oferta.precioUnitario;
  }
  const ordenadas = [...oferta.escalasVolumen].sort(
    (a, b) => b.minCantidad - a.minCantidad
  );
  const escala = ordenadas.find((e) => safeQty >= e.minCantidad);
  return escala ? escala.precioUnitario : oferta.precioUnitario;
}

export function estaPrecioVencido(
  oferta: OfertaProveedor,
  hoyIso: string = obtenerHoyIso()
): boolean {
  return Boolean(oferta.vigenciaHasta && oferta.vigenciaHasta < hoyIso);
}

export function evaluarOfertasInsumo(
  insumoId: string,
  cantidad: number,
  ofertas: OfertaProveedor[],
  proveedores: Proveedor[],
  orden: OrdenComparativo = 'mejor_opcion',
  hoyIso: string = obtenerHoyIso()
): OfertaEvaluada[] {
  const safeQty = Math.max(1, cantidad);
  const proveedorMap = new Map<string, Proveedor>(
    proveedores.map((p) => [p.id, p])
  );

  const delInsumo = ofertas.filter((o) => o.insumoId === insumoId);

  const preliminares = delInsumo
    .map((oferta) => {
      const proveedor = proveedorMap.get(oferta.proveedorId);
      if (!proveedor) return null;
      const precioEfectivo = calcularPrecioEfectivo(oferta, safeQty);
      const totalCalculado = precioEfectivo * safeQty;
      const precioVencido = estaPrecioVencido(oferta, hoyIso);
      const disponibleParaCantidad =
        oferta.estadoDisponibilidad !== 'out_of_stock' &&
        oferta.stockDisponible >= safeQty;
      return {
        oferta,
        proveedor,
        precioEfectivo,
        totalCalculado,
        precioVencido,
        disponibleParaCantidad,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  // Determinar la "mejor opción real":
  // 1) Proveedores con stock suficiente para la cantidad, ordenados por menor precio -> menor entrega -> mayor cumplimiento.
  // 2) Si ninguno cubre toda la cantidad, proveedores con algún stock (not out_of_stock).
  const conStock = preliminares.filter(
    (p) => p.oferta.estadoDisponibilidad !== 'out_of_stock'
  );
  const cubrenCantidad = conStock.filter((p) => p.disponibleParaCantidad);
  const candidatosMejor = cubrenCantidad.length > 0 ? cubrenCantidad : conStock;

  const ordenadosMejor = [...candidatosMejor].sort((a, b) => {
    if (a.precioEfectivo !== b.precioEfectivo) {
      return a.precioEfectivo - b.precioEfectivo;
    }
    if (a.oferta.tiempoEntregaDias !== b.oferta.tiempoEntregaDias) {
      return a.oferta.tiempoEntregaDias - b.oferta.tiempoEntregaDias;
    }
    return b.proveedor.cumplimientoPct - a.proveedor.cumplimientoPct;
  });

  const mejor = ordenadosMejor[0] ?? null;

  const evaluadas: OfertaEvaluada[] = preliminares.map((item) => {
    const esMejorOpcionReal = mejor !== null && item.oferta.id === mejor.oferta.id;
    const diferenciaPctVsMejor =
      mejor && mejor.precioEfectivo > 0
        ? Math.round(
            ((item.precioEfectivo - mejor.precioEfectivo) / mejor.precioEfectivo) * 100
          )
        : 0;

    let textoComparativo = '';
    if (item.oferta.estadoDisponibilidad === 'out_of_stock') {
      textoComparativo = item.oferta.fechaReposicion
        ? `Sin stock · disponible desde ${formatearFechaCorta(item.oferta.fechaReposicion)}`
        : 'Sin stock por el momento';
    } else if (esMejorOpcionReal) {
      textoComparativo = 'Mejor opción real';
    } else if (mejor) {
      const difTexto =
        diferenciaPctVsMejor > 0
          ? `${diferenciaPctVsMejor} % más caro`
          : diferenciaPctVsMejor < 0
            ? `${Math.abs(diferenciaPctVsMejor)} % más barato`
            : 'Mismo precio';
      const entregaTexto =
        item.oferta.tiempoEntregaDias < mejor.oferta.tiempoEntregaDias
          ? `pero entrega en ${item.oferta.tiempoEntregaDias} ${
              item.oferta.tiempoEntregaDias === 1 ? 'día' : 'días'
            }`
          : `entrega en ${item.oferta.tiempoEntregaDias} ${
              item.oferta.tiempoEntregaDias === 1 ? 'día' : 'días'
            }`;
      textoComparativo = `${difTexto} · ${entregaTexto}`;
    }

    return {
      ...item,
      esMejorOpcionReal,
      diferenciaPctVsMejor,
      textoComparativo,
    };
  });

  return evaluadas.sort((a, b) => {
    const aOut = a.oferta.estadoDisponibilidad === 'out_of_stock';
    const bOut = b.oferta.estadoDisponibilidad === 'out_of_stock';

    if (orden === 'mejor_opcion') {
      if (aOut !== bOut) return aOut ? 1 : -1;
      if (a.precioEfectivo !== b.precioEfectivo) {
        return a.precioEfectivo - b.precioEfectivo;
      }
      return a.oferta.tiempoEntregaDias - b.oferta.tiempoEntregaDias;
    }

    if (orden === 'mas_barato') {
      if (a.precioEfectivo !== b.precioEfectivo) {
        return a.precioEfectivo - b.precioEfectivo;
      }
      return aOut === bOut ? 0 : aOut ? 1 : -1;
    }

    if (orden === 'mas_rapido') {
      if (aOut !== bOut) return aOut ? 1 : -1;
      if (a.oferta.tiempoEntregaDias !== b.oferta.tiempoEntregaDias) {
        return a.oferta.tiempoEntregaDias - b.oferta.tiempoEntregaDias;
      }
      return a.precioEfectivo - b.precioEfectivo;
    }

    // mejor_calificado
    if (aOut !== bOut) return aOut ? 1 : -1;
    if (b.proveedor.calificacion !== a.proveedor.calificacion) {
      return b.proveedor.calificacion - a.proveedor.calificacion;
    }
    return b.proveedor.cumplimientoPct - a.proveedor.cumplimientoPct;
  });
}

export function sugerirDivisionStock(
  insumoId: string,
  cantidadSolicitada: number,
  ofertas: OfertaProveedor[],
  proveedores: Proveedor[],
  hoyIso: string = obtenerHoyIso()
): DivisionProveedoresSugerida[] {
  if (cantidadSolicitada <= 0) return [];
  const evaluadas = evaluarOfertasInsumo(
    insumoId,
    cantidadSolicitada,
    ofertas,
    proveedores,
    'mejor_opcion',
    hoyIso
  ).filter(
    (e) =>
      e.oferta.estadoDisponibilidad !== 'out_of_stock' &&
      e.oferta.stockDisponible > 0
  );

  let restante = cantidadSolicitada;
  const resultado: DivisionProveedoresSugerida[] = [];

  for (const ev of evaluadas) {
    if (restante <= 0) break;
    const asignar = Math.min(restante, ev.oferta.stockDisponible);
    const precio = calcularPrecioEfectivo(ev.oferta, asignar);
    resultado.push({
      oferta: ev,
      cantidadAsignada: asignar,
      subtotal: precio * asignar,
    });
    restante -= asignar;
  }

  return resultado;
}

export function obtenerAlertasLinea(
  linea: LineaPresupuesto,
  ofertas: OfertaProveedor[],
  proveedores: Proveedor[],
  hoyIso: string = obtenerHoyIso()
): AlertaLineaPresupuesto[] {
  const alertas: AlertaLineaPresupuesto[] = [];
  const ofertaActual = ofertas.find((o) => o.id === linea.ofertaId);

  if (!ofertaActual) {
    alertas.push({
      tipo: 'sin_oferta',
      mensaje: 'El proveedor ya no tiene oferta activa para este insumo.',
    });
    return alertas;
  }

  if (estaPrecioVencido(ofertaActual, hoyIso)) {
    alertas.push({
      tipo: 'precio_vencido',
      mensaje: `Precio vencido desde ${formatearFechaCorta(ofertaActual.vigenciaHasta)} (Por confirmar).`,
    });
  }

  if (
    ofertaActual.estadoDisponibilidad === 'out_of_stock' ||
    linea.cantidad > ofertaActual.stockDisponible
  ) {
    alertas.push({
      tipo: 'stock_insuficiente',
      mensaje:
        ofertaActual.estadoDisponibilidad === 'out_of_stock'
          ? 'Proveedor sin stock actualmente.'
          : `Stock insuficiente (${ofertaActual.stockDisponible} disp. vs ${linea.cantidad} req.).`,
    });
  }

  const precioVigente = calcularPrecioEfectivo(ofertaActual, linea.cantidad);
  if (precioVigente !== linea.precioUnitario) {
    alertas.push({
      tipo: 'precio_actualizado',
      mensaje: `El precio vigente del proveedor cambió a $${precioVigente.toLocaleString('es-CO')}.`,
    });
  }

  // Buscar sugerencia de ahorro frente a otros proveedores con stock suficiente
  const evaluadas = evaluarOfertasInsumo(
    linea.insumoId,
    linea.cantidad,
    ofertas,
    proveedores,
    'mejor_opcion',
    hoyIso
  );
  const mejorAlternativa = evaluadas.find(
    (e) =>
      e.oferta.id !== linea.ofertaId &&
      e.disponibleParaCantidad &&
      !e.precioVencido &&
      e.totalCalculado < linea.subtotal
  );

  if (mejorAlternativa) {
    const ahorro = linea.subtotal - mejorAlternativa.totalCalculado;
    if (ahorro > 0) {
      alertas.push({
        tipo: 'ahorro_disponible',
        mensaje: `Cambiando a ${mejorAlternativa.proveedor.nombre} ahorras $${ahorro.toLocaleString('es-CO')}`,
        ahorroPotencial: ahorro,
        proveedorSugeridoId: mejorAlternativa.proveedor.id,
        proveedorSugeridoNombre: mejorAlternativa.proveedor.nombre,
      });
    }
  }

  return alertas;
}

export function resumirCatalogoInsumo(
  insumoId: string,
  ofertas: OfertaProveedor[],
  hoyIso: string = obtenerHoyIso()
): {
  desdePrecio: number | null;
  totalProveedores: number;
  proveedoresDisponibles: number;
  estadoGlobal: EstadoDisponibilidad;
} {
  const delInsumo = ofertas.filter((o) => o.insumoId === insumoId);
  const disponibles = delInsumo.filter(
    (o) => o.estadoDisponibilidad !== 'out_of_stock'
  );
  const preciosFuente = disponibles.length > 0 ? disponibles : delInsumo;
  const desdePrecio =
    preciosFuente.length > 0
      ? Math.min(...preciosFuente.map((o) => o.precioUnitario))
      : null;

  let estadoGlobal: EstadoDisponibilidad = 'out_of_stock';
  if (disponibles.some((o) => o.estadoDisponibilidad === 'available' && !estaPrecioVencido(o, hoyIso))) {
    estadoGlobal = 'available';
  } else if (disponibles.length > 0) {
    estadoGlobal = 'limited';
  }

  return {
    desdePrecio,
    totalProveedores: delInsumo.length,
    proveedoresDisponibles: disponibles.length,
    estadoGlobal,
  };
}

export function filtrarInsumos(
  insumos: Insumo[],
  ofertas: OfertaProveedor[],
  filtros: FiltrosCatalogo,
  hoyIso: string = obtenerHoyIso()
): Insumo[] {
  const q = filtros.busqueda.trim().toLowerCase();

  return insumos.filter((insumo) => {
    if (filtros.tipo !== 'todos' && insumo.tipo !== filtros.tipo) {
      return false;
    }
    if (filtros.categoria !== 'todas' && insumo.categoria !== filtros.categoria) {
      return false;
    }
    if (
      q &&
      !insumo.nombre.toLowerCase().includes(q) &&
      !insumo.categoria.toLowerCase().includes(q) &&
      !insumo.especificaciones.toLowerCase().includes(q)
    ) {
      return false;
    }

    const delInsumo = ofertas.filter((o) => o.insumoId === insumo.id);
    if (filtros.proveedorId !== 'todos') {
      if (!delInsumo.some((o) => o.proveedorId === filtros.proveedorId)) {
        return false;
      }
    }

    const resumen = resumirCatalogoInsumo(insumo.id, ofertas, hoyIso);
    if (
      filtros.disponibilidad !== 'todas' &&
      resumen.estadoGlobal !== filtros.disponibilidad
    ) {
      return false;
    }

    if (filtros.precioMin !== undefined && (resumen.desdePrecio === null || resumen.desdePrecio < filtros.precioMin)) {
      return false;
    }
    if (filtros.precioMax !== undefined && (resumen.desdePrecio === null || resumen.desdePrecio > filtros.precioMax)) {
      return false;
    }

    return true;
  });
}
