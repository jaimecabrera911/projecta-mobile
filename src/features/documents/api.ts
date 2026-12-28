// PDFs generados en el backend con plantillas EJS (ver obraflow-back-nest/src/documents).
import { apiRequestBlob } from '@/lib/api-client';
import { deliverBlob } from '@/lib/deliver-file';

async function download(endpoint: string, fileName: string, body?: unknown): Promise<void> {
  const blob = await apiRequestBlob(endpoint, { method: body === undefined ? 'GET' : 'POST', body });
  await deliverBlob(blob, `${fileName}.pdf`, 'application/pdf');
}

export function downloadProposalPdf(budgetId: string, title: string) {
  return download(`/documents/budgets/${encodeURIComponent(budgetId)}/proposal.pdf`, `Propuesta-${title}`);
}

export interface StatementPdfInput {
  projectName: string;
  projectCode: string;
  address: string;
  clientName: string;
  contractValue: number;
  payments: { date: string; method: string; amount: number }[];
}

export function downloadAccountStatementPdf(input: StatementPdfInput) {
  return download('/documents/account-statement.pdf', `Estado-de-cuenta-${input.projectName}`, input);
}

export function downloadSpaceSheetPdf(designId: string, spaceId: string, spaceName: string) {
  return download(
    `/documents/designs/${encodeURIComponent(designId)}/spaces/${encodeURIComponent(spaceId)}/sheet.pdf`,
    `Ficha-${spaceName}`,
  );
}

export function downloadCloseoutPdf(projectId: string, projectName: string) {
  return download(`/documents/projects/${encodeURIComponent(projectId)}/closeout.pdf`, `Acta-de-entrega-${projectName}`);
}
