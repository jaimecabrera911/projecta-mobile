// Hook para revisar y trasladar las secciones del presupuesto firmado a Costos del proyecto.
import { useCallback, useEffect, useState } from 'react';
import type { Budget } from '@/stores/budget-store';
import {
  getCostingChapterNames,
  pendingBudgetChapters,
  transferBudgetChaptersToProject,
  type TransferBudgetResult,
} from '@/features/costing/transfer-budget';

export function useBudgetTransfer(
  budget: Budget | undefined,
  projectId: string | undefined
) {
  const [existingChapterNames, setExistingChapterNames] = useState<string[] | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [transferring, setTransferring] = useState(false);
  const [result, setResult] = useState<TransferBudgetResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!budget || !projectId) return;
    let cancelled = false;
    getCostingChapterNames(projectId)
      .then((names) => {
        if (!cancelled) setExistingChapterNames(names);
      })
      .catch(() => {
        if (!cancelled) setExistingChapterNames([]);
      });
    return () => {
      cancelled = true;
    };
  }, [budget, projectId, reloadKey]);

  const chapters = budget?.chapters ?? [];
  const pending =
    existingChapterNames !== null
      ? pendingBudgetChapters(existingChapterNames, chapters)
      : null;

  const transfer = useCallback(async (): Promise<TransferBudgetResult | null> => {
    if (!budget || !projectId || transferring) return null;
    setTransferring(true);
    setError(null);
    try {
      const transferred = await transferBudgetChaptersToProject(
        projectId,
        budget.chapters
      );
      setResult(transferred);
      setReloadKey((k) => k + 1);
      return transferred;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron trasladar las secciones a Costos.'
      );
      return null;
    } finally {
      setTransferring(false);
    }
  }, [budget, projectId, transferring]);

  return {
    checking: Boolean(budget && projectId && existingChapterNames === null),
    pendingCount: pending?.length ?? null,
    transferred: Boolean(
      budget && chapters.length > 0 && pending !== null && pending.length === 0
    ),
    transferring,
    result,
    error,
    transfer,
  };
}
