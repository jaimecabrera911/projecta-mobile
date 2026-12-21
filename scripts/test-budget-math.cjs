const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const { buildSync } = require('esbuild');

const root = process.cwd();

function loadModule(relativePath) {
  const bundled = buildSync({
    entryPoints: [path.join(root, relativePath)],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    logLevel: 'silent',
    tsconfig: path.join(root, 'tsconfig.json'),
  });
  const module = { exports: {} };
  vm.runInNewContext(bundled.outputFiles[0].text, { module, exports: module.exports, require });
  return module.exports;
}

const {
  calcLine,
  calcSchemeLine,
  calcSchemeTotals,
  calcBudgetSummary,
  pricingConfigFromBudget,
  effectiveMarkupPercentage,
  aiuMarkupPercentage,
} = loadModule('src/lib/budget-math.ts');

// HU-06: 50 m² x $12.500 con margen 25% => precio unitario $15.625 y subtotal $781.250.
const hu06Line = calcLine({
  quantity: 50,
  unit_cost_internal: 12500,
  margin_percentage: 25,
});
assert.equal(hu06Line.unitSalePrice, 15625);
assert.equal(hu06Line.saleSubtotal, 781250);
assert.equal(hu06Line.directSubtotal, 625000);

// Regla por esquema: IVA/Exento usan margen por ítem; AIU usa A + I + U global.
const ivaConfig = pricingConfigFromBudget({
  tax_scheme: 'iva',
  admin_percentage: 0,
  contingency_percentage: 0,
  utility_percentage: 0,
  vat_percentage: 19,
  seller_commission_percentage: 0,
});
const aiuConfig = pricingConfigFromBudget({
  tax_scheme: 'aiu',
  admin_percentage: 10,
  contingency_percentage: 5,
  utility_percentage: 5,
  vat_percentage: 19,
  seller_commission_percentage: 3,
});
const exemptConfig = pricingConfigFromBudget({
  tax_scheme: 'exempt',
  admin_percentage: 0,
  contingency_percentage: 0,
  utility_percentage: 0,
  vat_percentage: 0,
  seller_commission_percentage: 0,
});

assert.equal(effectiveMarkupPercentage(ivaConfig, 25), 25);
assert.equal(effectiveMarkupPercentage(exemptConfig, 25), 25);
assert.equal(effectiveMarkupPercentage(aiuConfig, 45), 20, 'AIU ignora el margen por ítem');
assert.equal(aiuMarkupPercentage(aiuConfig), 20);

// HU-07: costo directo $10.000.000, AIU 10/5/5 e IVA 19% sobre utilidad => $12.095.000.
const aiuSingle = calcBudgetSummary(
  [{ quantity: 1, unit_cost_internal: 10000000, margin_percentage: 45 }],
  aiuConfig
);
assert.equal(aiuSingle.lineTotals.directCost, 10000000);
assert.equal(aiuSingle.lineTotals.saleTotal, 12000000);
assert.equal(calcSchemeLine({ quantity: 1, unit_cost_internal: 10000000, margin_percentage: 45 }, aiuConfig).unitSalePrice, 12000000);
assert.equal(aiuSingle.taxTotals.adminAmount, 1000000);
assert.equal(aiuSingle.taxTotals.contingencyAmount, 500000);
assert.equal(aiuSingle.taxTotals.utilityAmount, 500000);
assert.equal(aiuSingle.taxTotals.taxAmount, 95000);
assert.equal(aiuSingle.taxTotals.subtotal, 12000000);
assert.equal(aiuSingle.taxTotals.grandTotal, 12095000);

// Muestra tipo plantilla de baño: la suma de secciones debe igualar el subtotal fiscal.
const sampleLines = [
  { quantity: 2, unit_cost_internal: 45000, margin_percentage: 25 },
  { quantity: 22, unit_cost_internal: 18000, margin_percentage: 25 },
  { quantity: 3, unit_cost_internal: 95000, margin_percentage: 25 },
  { quantity: 8, unit_cost_internal: 38000, margin_percentage: 30 },
  { quantity: 18, unit_cost_internal: 32000, margin_percentage: 25 },
  { quantity: 5, unit_cost_internal: 48000, margin_percentage: 25 },
  { quantity: 1, unit_cost_internal: 65000, margin_percentage: 20 },
  { quantity: 1, unit_cost_internal: 420000, margin_percentage: 25 },
];
const sectionTotalsFor = (config) =>
  sampleLines.reduce((acc, line) => acc + calcSchemeLine(line, config).saleSubtotal, 0);

const ivaSample = calcBudgetSummary(sampleLines, ivaConfig);
assert.equal(ivaSample.lineTotals.directCost, 2376000);
assert.equal(ivaSample.lineTotals.saleTotal, 2981950);
assert.equal(sectionTotalsFor(ivaConfig), ivaSample.taxTotals.subtotal);
assert.equal(ivaSample.taxTotals.taxAmount, 566570.5);
assert.equal(ivaSample.taxTotals.grandTotal, 3548520.5);

const exemptSample = calcBudgetSummary(sampleLines, exemptConfig);
assert.equal(exemptSample.taxTotals.subtotal, 2981950);
assert.equal(exemptSample.taxTotals.taxAmount, 0);
assert.equal(exemptSample.taxTotals.grandTotal, 2981950);
assert.equal(sectionTotalsFor(exemptConfig), exemptSample.taxTotals.subtotal);

const aiuSample = calcBudgetSummary(sampleLines, aiuConfig);
assert.equal(aiuSample.lineTotals.directCost, 2376000);
assert.equal(aiuSample.lineTotals.saleTotal, 2851200);
assert.equal(sectionTotalsFor(aiuConfig), 2851200);
assert.equal(aiuSample.taxTotals.subtotal, 2851200);
assert.equal(aiuSample.taxTotals.taxAmount, 22572);
assert.equal(aiuSample.taxTotals.grandTotal, 2873772);

// Equivalencia: calcSchemeTotals == lineTotals de calcBudgetSummary.
assert.deepEqual(calcSchemeTotals(sampleLines, aiuConfig), aiuSample.lineTotals);

console.log('Budget math checks OK');
