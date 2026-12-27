// Gastos registrados sin señal: se guardan en el equipo y se envían al recuperar la red.
import { isPdf, uploadAttachments, type Attachment } from '../attachments';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { costingApi } from '@/features/costing/api';
import { ApiError } from '@/services/api-client';
import { errorMessage } from '@/lib/error-message';
import { notify } from '@/lib/notify';
import { generateUuidV4 } from '@/lib/uuid';
import { dropReceipt, keepReceipt } from './keep-receipt';

export type QueuedExpenseInput = Omit<Parameters<typeof costingApi.createExpense>[1], 'receiptUrl' | 'attachmentUrls' | 'clientRequestId'>;

export interface QueuedExpense {
  /** También es la llave de idempotencia: un reintento nunca duplica el gasto. */
  id: string;
  /** Empresa y usuario que lo registraron; solo esa sesión lo envía. */
  owner: string;
  projectId: string;
  receiptUri: string;
  /** Nombre y tipo del comprobante; ausente en gastos encolados antes de admitir PDF. */
  receipt?: Omit<Attachment, 'uri'>;
  extras?: Attachment[];
  input: QueuedExpenseInput;
  /** Motivo del rechazo del servidor: no se reintenta solo. */
  rejected?: string;
}

export const isOfflineError = (err: unknown) => err instanceof ApiError && err.statusCode === 0;

interface QueueState {
  items: QueuedExpense[];
  enqueue: (owner: string, projectId: string, files: Attachment[], input: QueuedExpenseInput, id: string) => Promise<void>;
  /** `includeRejected` reintenta también los que el servidor rechazó (acción del usuario). */
  flush: (owner: string, includeRejected?: boolean) => Promise<number>;
  discard: (id: string) => void;
}

let flushing = false;

export const useExpenseQueue = create<QueueState>()(
  persist(
    (set, get) => ({
      items: [],
      enqueue: async (owner, projectId, files, input, id = generateUuidV4()) => {
        const kept = await Promise.all(
          files.map(async (f, i) => ({ ...f, uri: await keepReceipt(f.uri, `${id}-${i}`, isPdf(f) ? 'pdf' : 'jpg') })),
        );
        const [main, ...extras] = kept;
        const item = { id, owner, projectId, receiptUri: main.uri, receipt: { name: main.name, type: main.type }, extras, input };
        set((s) => ({ items: [...s.items, item] }));
      },
      discard: (id) => {
        const item = get().items.find((i) => i.id === id);
        if (item) [item.receiptUri, ...(item.extras ?? []).map((e) => e.uri)].forEach(dropReceipt);
        set((s) => ({ items: s.items.filter((i) => i.id !== id) }));
      },
      flush: async (owner, includeRejected = false) => {
        if (flushing) return 0;
        flushing = true;
        let sent = 0;
        try {
          for (const item of get().items.filter((i) => i.owner === owner && (includeRejected || !i.rejected))) {
            try {
              const [receiptUrl, ...attachmentUrls] = await uploadAttachments(item.projectId, [
                { uri: item.receiptUri, name: item.receipt?.name ?? 'comprobante.jpg', type: item.receipt?.type ?? 'image/jpeg' },
                ...(item.extras ?? []),
              ]);
              await costingApi.createExpense(item.projectId, {
                ...item.input,
                receiptUrl,
                ...(attachmentUrls.length ? { attachmentUrls } : {}),
                clientRequestId: item.id,
              });
              set((s) => ({ items: s.items.filter((i) => i.id !== item.id) }));
              [item.receiptUri, ...(item.extras ?? []).map((e) => e.uri)].forEach(dropReceipt);
              sent += 1;
            } catch (err) {
              if (isOfflineError(err)) break;
              // Rechazo del servidor: se conserva en el equipo y se informa.
              set((s) => ({ items: s.items.map((i) => (i.id === item.id ? { ...i, rejected: errorMessage(err) } : i)) }));
              notify(`Un gasto pendiente no se pudo enviar. ${errorMessage(err)}`, 'danger');
            }
          }
        } finally {
          flushing = false;
        }
        if (sent > 0) notify(`Se sincronizaron ${sent} gastos pendientes.`, 'success');
        return sent;
      },
    }),
    { name: 'obraflow_expense_queue', storage: createJSONStorage(() => AsyncStorage) }
  )
);
