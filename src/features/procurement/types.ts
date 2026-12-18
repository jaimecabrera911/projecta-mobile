// src/features/procurement/types.ts
// Tipos e interfaces estrictas para el módulo de Insumos, Acabados, Comparativo de Proveedores y Presupuestos.

export type TipoProducto = 'insumo' | 'acabado';

export type UnidadMedida = 'm²' | 'm' | 'u' | 'kg' | 'gl';

export type EstadoDisponibilidad = 'available' | 'limited' | 'out_of_stock';

export type OrdenComparativo =
  | 'mejor_opcion'
  | 'mas_barato'
  | 'mas_rapido'
  | 'mejor_calificado';

export interface Insumo {
  id: string;
  tipo: TipoProducto;
  nombre: string;
  categoria: string;
  unidad: UnidadMedida;
  fotoUrl?: string;
  colorMuestraHex?: string;
  especificaciones: string;
  sustitutosIds: string[];
}

export interface Proveedor {
  id: string;
  nombre: string;
  calificacion: number; // 0 a 5
  cumplimientoPct: number; // 0 a 100
  formaPago: string;
  telefono: string;
}

export interface EscalaVolumen {
  minCantidad: number;
  precioUnitario: number;
}

export interface OfertaProveedor {
  id: string;
  insumoId: string;
  proveedorId: string;
  precioUnitario: number;
  estadoDisponibilidad: EstadoDisponibilidad;
  stockDisponible: number;
  fechaReposicion?: string; // ISO YYYY-MM-DD
  tiempoEntregaDias: number;
  vigenciaHasta: string; // ISO YYYY-MM-DD
  minimoCompra: number;
  escalasVolumen?: EscalaVolumen[];
  formaPago?: string;
}

export interface OfertaEvaluada {
  oferta: OfertaProveedor;
  proveedor: Proveedor;
  precioEfectivo: number;
  totalCalculado: number;
  precioVencido: boolean;
  esMejorOpcionReal: boolean;
  diferenciaPctVsMejor: number;
  textoComparativo: string;
  disponibleParaCantidad: boolean;
}

export type TipoAlertaLinea =
  | 'precio_vencido'
  | 'stock_insuficiente'
  | 'sin_oferta'
  | 'precio_actualizado'
  | 'ahorro_disponible';

export interface AlertaLineaPresupuesto {
  tipo: TipoAlertaLinea;
  mensaje: string;
  ahorroPotencial?: number;
  proveedorSugeridoId?: string;
  proveedorSugeridoNombre?: string;
}

export interface LineaPresupuesto {
  id: string;
  insumoId: string;
  ofertaId: string;
  proveedorId: string;
  partida: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  estado: 'ok' | 'alerta' | 'por_confirmar';
}

export type EstadoPresupuesto = 'borrador' | 'aprobado';

export interface Presupuesto {
  id: string;
  nombre: string;
  obra: string;
  estado: EstadoPresupuesto;
  partidas: string[];
  lineas: LineaPresupuesto[];
  creadoEn: string;
}

export interface FiltrosCatalogo {
  busqueda: string;
  tipo: 'todos' | TipoProducto;
  categoria: string;
  proveedorId: string;
  disponibilidad: 'todas' | EstadoDisponibilidad;
  precioMin?: number;
  precioMax?: number;
}

export interface DivisionProveedoresSugerida {
  oferta: OfertaEvaluada;
  cantidadAsignada: number;
  subtotal: number;
}
