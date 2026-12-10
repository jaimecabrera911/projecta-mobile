import { descriptionCss, descriptionScript } from './description-bundle';

export const DESCRIPTION_MESSAGE_SOURCE = 'obraflow-description';

export type DescriptionEvent = { type: 'ready' } | { type: 'change'; html: string };

// HTML de la descripción: sin recursos remotos (CSP estricta, igual que el Kanban).
export function buildDescriptionHtml(initialHtml: string, readOnly: boolean): string {
  const initial = JSON.stringify(initialHtml).replace(/</g, '\\u003c');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'"><style>${descriptionCss} html,body{margin:0;background:#FFFFFF}</style></head><body><div id="description-toolbar"></div><div id="description-editor"></div><script>window.initialDescription=${initial};window.initialDescriptionReadonly=${readOnly ? 'true' : 'false'};</script><script>${descriptionScript.replace(/<\/script/gi, '<\\/script')}</script></body></html>`;
}

// Acepta el JSON del WebView o el objeto del iframe ya serializado; descarta cualquier otro mensaje.
export function parseDescriptionMessage(raw: string): DescriptionEvent | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;
  const message = data as { source?: unknown; type?: unknown; html?: unknown };
  if (message.source !== DESCRIPTION_MESSAGE_SOURCE) return null;
  if (message.type === 'ready') return { type: 'ready' };
  if (message.type === 'change' && typeof message.html === 'string') return { type: 'change', html: message.html };
  return null;
}
