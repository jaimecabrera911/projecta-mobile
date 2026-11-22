// src/lib/budget-math.ts
// Cálculos puros de ObraFlow: costo directo, precio de venta, márgenes y motor tributario dual (IVA / AIU).

export interface BudgetLine {
  quantity: number;
  unit_cost_internal: number;
  margin_percentage: number;
}

export interface LineTotals {
  directSubtotal: number;
  unitSalePrice: number;
  saleSubtotal: number;
}

export interface BudgetTotals {
  directCost: number;
  saleTotal: number;
  profit: number;
  marginPercentage: number;
  itemCount: number;
}

export const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function safeNumber(value?: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

export function calcLine(line: BudgetLine): LineTotals {
  const quantity = safeNumber(line.quantity);
  const cost = safeNumber(line.unit_cost_internal);
  const margin = safeNumber(line.margin_percentage);

  const directSubtotal = round2(quantity * cost);
  // Criterio de aceptación ObraFlow: markup sobre el costo
  const unitSalePrice = round2(cost * (1 + margin / 100));
  const saleSubtotal = round2(quantity * unitSalePrice);

  return { directSubtotal, unitSalePrice, saleSubtotal };
}

export function calcTotals(lines: BudgetLine[]): BudgetTotals {
  let directCost = 0;
  let saleTotal = 0;

  for (const line of lines) {
    const totals = calcLine(line);
    directCost += totals.directSubtotal;
    saleTotal += totals.saleSubtotal;
  }

  directCost = round2(directCost);
  saleTotal = round2(saleTotal);
  const profit = round2(saleTotal - directCost);
  const marginPercentage = saleTotal > 0 ? round2((profit / saleTotal) * 100) : 0;

  return { directCost, saleTotal, profit, marginPercentage, itemCount: lines.length };
}

export function formatMoney(amount: number): string {
  const safe = safeNumber(amount);
  const hasCents = Math.abs(safe % 1) > 0.004;
  return `$ ${safe.toLocaleString('es-CO', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export type TaxScheme = 'iva' | 'aiu' | 'exempt';

export interface TaxInput {
  taxScheme: TaxScheme;
  directCost: number;
  saleSubtotal: number;
  adminPercentage: number;
  contingencyPercentage: number;
  utilityPercentage: number;
  vatPercentage: number;
  commissionPercentage?: number;
}

export interface TaxTotals {
  taxScheme: TaxScheme;
  directCost: number;
  adminAmount: number;
  contingencyAmount: number;
  utilityAmount: number;
  subtotal: number;
  taxAmount: number;
  grandTotal: number;
  profit: number;
  marginPercentage: number;
  commissionPercentage: number;
  commissionAmount: number;
  netProfit: number;
  netMarginPercentage: number;
}

export function calcTax(input: TaxInput): TaxTotals {
  const directCost = round2(safeNumber(input.directCost));
  const vatPercentage = safeNumber(input.vatPercentage);
  const commissionPercentage = safeNumber(input.commissionPercentage);

  // Esquema 1: AIU (Administración, Imprevistos, Utilidad con IVA sobre Utilidad)
  if (input.taxScheme === 'aiu') {
    const adminAmount = round2((directCost * safeNumber(input.adminPercentage)) / 100);
    const contingencyAmount = round2((directCost * safeNumber(input.contingencyPercentage)) / 100);
    const utilityAmount = round2((directCost * safeNumber(input.utilityPercentage)) / 100);
    const subtotal = round2(directCost + adminAmount + contingencyAmount + utilityAmount);
    // En AIU el IVA aplica ÚNICAMENTE sobre la utilidad (Art. 462-1 E.T. Colombia)
    const taxAmount = round2((utilityAmount * vatPercentage) / 100);
    const grandTotal = round2(subtotal + taxAmount);
    const profit = round2(subtotal - directCost);
    const marginPercentage = grandTotal > 0 ? round2((profit / grandTotal) * 100) : 0;
    const commissionAmount = round2((subtotal * commissionPercentage) / 100);
    const netProfit = round2(profit - commissionAmount);
    const netMarginPercentage = grandTotal > 0 ? round2((netProfit / grandTotal) * 100) : 0;

    return {
      taxScheme: 'aiu',
      directCost,
      adminAmount,
      contingencyAmount,
      utilityAmount,
      subtotal,
      taxAmount,
      grandTotal,
      profit,
      marginPercentage,
      commissionPercentage,
      commissionAmount,
      netProfit,
      netMarginPercentage,
    };
  }

  // Esquema 2: Sin Impuestos / Exento (0% IVA, No Responsable de IVA, Régimen Simplificado)
  if (input.taxScheme === 'exempt' || vatPercentage === 0) {
    const subtotal = round2(safeNumber(input.saleSubtotal));
    const taxAmount = 0;
    const grandTotal = subtotal;
    const profit = round2(subtotal - directCost);
    const marginPercentage = subtotal > 0 ? round2((profit / subtotal) * 100) : 0;
    const commissionAmount = round2((subtotal * commissionPercentage) / 100);
    const netProfit = round2(profit - commissionAmount);
    const netMarginPercentage = subtotal > 0 ? round2((netProfit / subtotal) * 100) : 0;

    return {
      taxScheme: input.taxScheme === 'exempt' ? 'exempt' : input.taxScheme,
      directCost,
      adminAmount: 0,
      contingencyAmount: 0,
      utilityAmount: profit,
      subtotal,
      taxAmount,
      grandTotal,
      profit,
      marginPercentage,
      commissionPercentage,
      commissionAmount,
      netProfit,
      netMarginPercentage,
    };
  }

  // Esquema 3: Régimen IVA General (Liquidado sobre el Subtotal de Venta)
  const subtotal = round2(safeNumber(input.saleSubtotal));
  const taxAmount = round2((subtotal * vatPercentage) / 100);
  const grandTotal = round2(subtotal + taxAmount);
  const profit = round2(subtotal - directCost);
  const marginPercentage = subtotal > 0 ? round2((profit / subtotal) * 100) : 0;
  const commissionAmount = round2((subtotal * commissionPercentage) / 100);
  const netProfit = round2(profit - commissionAmount);
  const netMarginPercentage = subtotal > 0 ? round2((netProfit / subtotal) * 100) : 0;

  return {
    taxScheme: 'iva',
    directCost,
    adminAmount: 0,
    contingencyAmount: 0,
    utilityAmount: profit,
    subtotal,
    taxAmount,
    grandTotal,
    profit,
    marginPercentage,
    commissionPercentage,
    commissionAmount,
    netProfit,
    netMarginPercentage,
  };
}
