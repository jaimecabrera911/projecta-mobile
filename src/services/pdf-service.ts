// src/lib/pdf-service.ts
// HU-09 & HU-20: Generación y exportación nativa de PDFs formales con expo-print y expo-sharing.
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { formatMoney, calcTax, calcTotals } from '@/lib/budget-math';
import { resolveCompanyIdentity } from '@/lib/company-config';
import type { Budget } from '@/stores/budget-store';
import type { Project } from '@/stores/project-store';

function companyFooterLine(identity: ReturnType<typeof resolveCompanyIdentity>): string {
  return identity.taxId
    ? `${identity.tagline} · NIT ${identity.taxId}`
    : identity.tagline;
}

export async function exportProposalPdf(
  budget: Budget,
  tenantName?: string | null
): Promise<string | null> {
  const company = resolveCompanyIdentity(tenantName);
  const allItems = budget.chapters.flatMap((c) => c.items);
  const lineTotals = calcTotals(allItems);
  const tax = calcTax({
    taxScheme: budget.tax_scheme,
    directCost: lineTotals.directCost,
    saleSubtotal: lineTotals.saleTotal,
    adminPercentage: budget.admin_percentage,
    contingencyPercentage: budget.contingency_percentage,
    utilityPercentage: budget.utility_percentage,
    vatPercentage: budget.vat_percentage,
  });

  const chaptersHtml = budget.chapters
    .map((chapter) => {
      const itemsHtml = chapter.items
        .map((it) => {
          const unitSale = it.unit_cost_internal * (1 + it.margin_percentage / 100);
          const totalSale = it.quantity * unitSale;
          return `
            <tr>
              <td style="padding: 8px 12px; border-bottom: 1px solid #E2E8F0; font-size: 12px; color: #0F172A;">${it.description}</td>
              <td style="padding: 8px 12px; border-bottom: 1px solid #E2E8F0; font-size: 12px; text-align: center; color: #475569;">${it.quantity} ${it.unit}</td>
              <td style="padding: 8px 12px; border-bottom: 1px solid #E2E8F0; font-size: 12px; text-align: right; color: #0F172A;">${formatMoney(unitSale)}</td>
              <td style="padding: 8px 12px; border-bottom: 1px solid #E2E8F0; font-size: 12px; text-align: right; font-weight: 700; color: #0F172A;">${formatMoney(totalSale)}</td>
            </tr>
          `;
        })
        .join('');

      return `
        <div style="margin-top: 16px;">
          <div style="background-color: #F1F5F9; padding: 8px 12px; font-weight: 700; font-size: 13px; color: #0F172A; border-radius: 6px;">
            ${chapter.name}
          </div>
          <table style="width: 100%; border-collapse: collapse; margin-top: 4px;">
            <thead>
              <tr style="background-color: #F8FAFC;">
                <th style="padding: 6px 12px; text-align: left; font-size: 11px; color: #64748B;">ÍTEM / DESCRIPCIÓN</th>
                <th style="padding: 6px 12px; text-align: center; font-size: 11px; color: #64748B;">CANT.</th>
                <th style="padding: 6px 12px; text-align: right; font-size: 11px; color: #64748B;">P. UNITARIO</th>
                <th style="padding: 6px 12px; text-align: right; font-size: 11px; color: #64748B;">TOTAL</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>
        </div>
      `;
    })
    .join('');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${budget.title}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 30px; color: #0F172A; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #F97316; padding-bottom: 16px; margin-bottom: 20px; }
          .logo-text { font-size: 22px; font-weight: 800; color: #0F172A; }
          .logo-sub { font-size: 11px; color: #64748B; margin-top: 2px; }
          .client-box { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; }
          .totals-table { width: 320px; margin-left: auto; margin-top: 24px; border-collapse: collapse; }
          .totals-table td { padding: 6px 12px; font-size: 13px; }
          .grand-total { font-size: 16px; font-weight: 800; color: #EA580C; border-top: 2px solid #E2E8F0; padding-top: 8px; }
          .seal-box { margin-top: 30px; border: 1px dashed #10B981; background: #ECFDF5; border-radius: 8px; padding: 12px 16px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="logo-text">${company.name}</div>
            <div class="logo-sub">${companyFooterLine(company)}</div>
          </div>
          <div style="text-align: right;">
            <div style="font-weight: 700; font-size: 14px; color: #EA580C;">PROPUESTA COMERCIAL</div>
            <div style="font-size: 11px; color: #64748B;">Fecha: ${new Date().toLocaleDateString('es-CO')}</div>
          </div>
        </div>

        <div class="client-box">
          <div style="font-weight: 700; font-size: 15px; color: #0F172A;">${budget.title}</div>
          <div style="font-size: 12px; color: #475569; margin-top: 4px;">Cliente: <strong>${budget.client_name}</strong></div>
          <div style="font-size: 11px; color: #64748B;">Régimen: ${
            budget.tax_scheme === 'aiu'
              ? 'Esquema AIU (Contratos de Construcción)'
              : budget.tax_scheme === 'exempt'
              ? 'Sin Impuestos / Operación Exenta'
              : 'Régimen IVA General'
          }</div>
        </div>

        <div>
          ${chaptersHtml}
        </div>

        <table class="totals-table">
          <tr>
            <td style="color: #64748B;">Subtotal:</td>
            <td style="text-align: right; font-weight: 600;">${formatMoney(tax.subtotal)}</td>
          </tr>
          ${
            budget.tax_scheme === 'exempt'
              ? `
          <tr>
            <td style="color: #64748B;">Impuestos (IVA):</td>
            <td style="text-align: right; font-weight: 600; color: #10B981;">Exento ($0)</td>
          </tr>
          `
              : `
          <tr>
            <td style="color: #64748B;">${
              budget.tax_scheme === 'aiu'
                ? `IVA s/ Utilidad (${budget.vat_percentage}%):`
                : `IVA General (${budget.vat_percentage}%):`
            }</td>
            <td style="text-align: right; font-weight: 600;">${formatMoney(tax.taxAmount)}</td>
          </tr>
          `
          }
          <tr class="grand-total">
            <td>TOTAL APROBADO:</td>
            <td style="text-align: right;">${formatMoney(tax.grandTotal)}</td>
          </tr>
        </table>

        ${
          budget.signature
            ? `
          <div class="seal-box">
            <div style="font-weight: 700; color: #047857; font-size: 12px; letter-spacing: 0.5px;">FIRMA ELECTRÓNICA REGISTRADA</div>
            <div style="font-size: 11px; color: #065F46; margin-top: 2px;">Firmante: ${budget.signature.signer_name} (${budget.signature.signer_id_number})</div>
            <div style="font-size: 10px; color: #047857; margin-top: 2px;">Fecha y hora de certificación: ${new Date(budget.signature.signed_at).toLocaleString('es-CO')}</div>
          </div>
        `
            : ''
        }

        <div style="margin-top: 40px; font-size: 10px; color: #94A3B8; text-align: center; border-top: 1px solid #E2E8F0; padding-top: 12px;">
          Documento generado automáticamente por ObraFlow Mobile. Protección estricta de costos y márgenes conforme a la especificación HU-09.
        </div>
      </body>
    </html>
  `;

  try {
    const { uri } = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    }
    return uri;
  } catch (error) {
    console.error('Error al generar PDF de propuesta:', error);
    return null;
  }
}

export async function exportAccountStatementPdf(
  project: Project,
  payments: { id: string; date: string; amount: number; method: string }[],
  tenantName?: string | null
): Promise<string | null> {
  const company = resolveCompanyIdentity(tenantName);
  const totalPaid = payments.reduce((acc, p) => acc + p.amount, 0);
  const remaining = project.total_contract_value - totalPaid;

  const paymentsRows = payments
    .map(
      (p) => `
      <tr>
        <td style="padding: 8px 12px; border-bottom: 1px solid #E2E8F0; font-size: 12px;">${p.date}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #E2E8F0; font-size: 12px;">${p.method}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #E2E8F0; font-size: 12px; text-align: right; font-weight: 700; color: #047857;">${formatMoney(p.amount)}</td>
      </tr>
    `
    )
    .join('');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Estado de Cuenta - ${project.name}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 30px; color: #0F172A; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #F97316; padding-bottom: 16px; margin-bottom: 20px; }
          .card { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin-bottom: 20px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div style="font-size: 22px; font-weight: 800; color: #0F172A;">${company.name}</div>
            <div style="font-size: 11px; color: #64748B;">Estado de Cuenta Oficial de Obra</div>
          </div>
          <div style="text-align: right;">
            <div style="font-weight: 700; font-size: 14px; color: #EA580C;">ESTADO DE CUENTA</div>
            <div style="font-size: 11px; color: #64748B;">Fecha: ${new Date().toLocaleDateString('es-CO')}</div>
          </div>
        </div>

        <div class="card">
          <div style="font-size: 16px; font-weight: 800;">${project.name}</div>
          <div style="font-size: 12px; color: #475569; margin-top: 4px;">Cliente: ${project.client_name}</div>
          <div style="font-size: 12px; color: #475569;">Dirección: ${project.address}</div>
        </div>

        <div style="display: flex; gap: 12px; margin-bottom: 24px;">
          <div style="flex: 1; background: #F1F5F9; padding: 12px; border-radius: 6px;">
            <div style="font-size: 10px; color: #64748B; font-weight: 700;">VALOR TOTAL CONTRATADO</div>
            <div style="font-size: 16px; font-weight: 800; color: #0F172A; margin-top: 4px;">${formatMoney(project.total_contract_value)}</div>
          </div>
          <div style="flex: 1; background: #ECFDF5; padding: 12px; border-radius: 6px;">
            <div style="font-size: 10px; color: #047857; font-weight: 700;">TOTAL ABONADO / RECIBIDO</div>
            <div style="font-size: 16px; font-weight: 800; color: #047857; margin-top: 4px;">${formatMoney(totalPaid)}</div>
          </div>
          <div style="flex: 1; background: #FFF7ED; padding: 12px; border-radius: 6px;">
            <div style="font-size: 10px; color: #EA580C; font-weight: 700;">SALDO PENDIENTE</div>
            <div style="font-size: 16px; font-weight: 800; color: #EA580C; margin-top: 4px;">${formatMoney(remaining)}</div>
          </div>
        </div>

        <div style="font-weight: 700; font-size: 14px; margin-bottom: 8px;">Histórico de Pagos y Anticipos Recibidos</div>
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="background-color: #F8FAFC;">
              <th style="padding: 6px 12px; text-align: left; font-size: 11px; color: #64748B;">FECHA</th>
              <th style="padding: 6px 12px; text-align: left; font-size: 11px; color: #64748B;">MÉTODO</th>
              <th style="padding: 6px 12px; text-align: right; font-size: 11px; color: #64748B;">MONTO ABONADO</th>
            </tr>
          </thead>
          <tbody>
            ${paymentsRows}
          </tbody>
        </table>
      </body>
    </html>
  `;

  try {
    const { uri } = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    }
    return uri;
  } catch (error) {
    console.error('Error al generar PDF de estado de cuenta:', error);
    return null;
  }
}
