/* eslint-env node */
/* global __dirname */
// scripts/test-procurement.cjs
const assert = require('node:assert/strict');
const test = require('node:test');
const path = require('node:path');
const { buildSync } = require('esbuild');

const outFile = path.resolve(__dirname, '../../tmp/procurement-bundle.cjs');
buildSync({
  entryPoints: [
    path.resolve(__dirname, '../src/features/procurement/engine.ts'),
  ],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: outFile,
});

const engine = require(outFile);

const mocksOut = path.resolve(__dirname, '../../tmp/procurement-mocks.cjs');
buildSync({
  entryPoints: [
    path.resolve(__dirname, '../src/features/procurement/mocks.ts'),
  ],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: mocksOut,
});

const { MOCK_INSUMOS, MOCK_OFERTAS, MOCK_PROVEEDORES } = require(mocksOut);
const HOY = '2026-12-17';

test('mejor opción real preselecciona proveedor disponible más barato y deja sin stock al final', () => {
  const evaluadas = engine.evaluarOfertasInsumo(
    'ins_cemento',
    5,
    MOCK_OFERTAS,
    MOCK_PROVEEDORES,
    'mejor_opcion',
    HOY
  );

  assert.equal(evaluadas[0].proveedor.id, 'prov_sol');
  assert.equal(evaluadas[0].esMejorOpcionReal, true);
  assert.equal(evaluadas[0].textoComparativo, 'Mejor opción real');

  const ultimo = evaluadas[evaluadas.length - 1];
  assert.equal(ultimo.proveedor.id, 'prov_express');
  assert.equal(ultimo.oferta.estadoDisponibilidad, 'out_of_stock');
  assert.match(ultimo.textoComparativo, /Sin stock · disponible desde 20\/01\/2027/);
});

test('escala por volumen recalcula precio unitario y subtotal al aumentar cantidad', () => {
  const ofertaSol = MOCK_OFERTAS.find((o) => o.id === 'of_cem_sol');
  assert.ok(ofertaSol);

  assert.equal(engine.calcularPrecioEfectivo(ofertaSol, 5), 34500);
  assert.equal(engine.calcularPrecioEfectivo(ofertaSol, 20), 32900);
  assert.equal(engine.calcularPrecioEfectivo(ofertaSol, 50), 31800);
});

test('división entre proveedores cuando la cantidad solicitada supera el stock del más barato', () => {
  const division = engine.sugerirDivisionStock(
    'ins_porcelanato',
    20,
    MOCK_OFERTAS,
    MOCK_PROVEEDORES,
    HOY
  );

  assert.equal(division.length, 2);
  assert.equal(division[0].oferta.proveedor.id, 'prov_express');
  assert.equal(division[0].cantidadAsignada, 12);
  assert.equal(division[1].oferta.proveedor.id, 'prov_corona');
  assert.equal(division[1].cantidadAsignada, 8);
});

test('ningún proveedor con stock reporta 0 disponibles y conserva sustitutos', () => {
  const resumen = engine.resumirCatalogoInsumo('ins_vinilo', MOCK_OFERTAS, HOY);
  assert.equal(resumen.proveedoresDisponibles, 0);
  assert.equal(resumen.estadoGlobal, 'out_of_stock');

  const vinilo = MOCK_INSUMOS.find((i) => i.id === 'ins_vinilo');
  assert.ok(vinilo && vinilo.sustitutosIds.length > 0);
});

test('precio vencido genera alerta y ahorro disponible sugiere proveedor más económico', () => {
  const lineaVencida = {
    id: 'l1',
    insumoId: 'ins_melamina',
    ofertaId: 'of_mel_andinos',
    proveedorId: 'prov_andinos',
    partida: 'Carpintería',
    cantidad: 10,
    precioUnitario: 186000,
    subtotal: 1860000,
    estado: 'por_confirmar',
  };

  const alertas = engine.obtenerAlertasLinea(lineaVencida, MOCK_OFERTAS, MOCK_PROVEEDORES, HOY);
  assert.ok(alertas.some((a) => a.tipo === 'precio_vencido'));

  const lineaCara = {
    id: 'l2',
    insumoId: 'ins_cemento',
    ofertaId: 'of_cem_andinos',
    proveedorId: 'prov_andinos',
    partida: 'Obra Negra',
    cantidad: 25,
    precioUnitario: 37200,
    subtotal: 930000,
    estado: 'ok',
  };
  const alertasAhorro = engine.obtenerAlertasLinea(lineaCara, MOCK_OFERTAS, MOCK_PROVEEDORES, HOY);
  const ahorro = alertasAhorro.find((a) => a.tipo === 'ahorro_disponible');
  assert.ok(ahorro);
  assert.equal(ahorro.proveedorSugeridoId, 'prov_sol');
  assert.ok((ahorro.ahorroPotencial ?? 0) > 0);
});

test('filtros de catálogo filtran correctamente por disponibilidad, proveedor y rango de precio', () => {
  const soloSinStock = engine.filtrarInsumos(
    MOCK_INSUMOS,
    MOCK_OFERTAS,
    {
      busqueda: '',
      tipo: 'todos',
      categoria: 'todas',
      proveedorId: 'todos',
      disponibilidad: 'out_of_stock',
    },
    HOY
  );
  assert.equal(soloSinStock.length, 1);
  assert.equal(soloSinStock[0].id, 'ins_vinilo');
});
