// Traslado de secciones e ítems de un presupuesto firmado a las secciones de Costos del proyecto.
import { costingApi } from '@/features/costing/api';
import { calcLine, round2 } from '@/lib/budget-math';
import type { Budget, BudgetChapter, BudgetItem } from '@/stores/budget-store';

export interface TransferBudgetResult {
  total: number;
  created: number;
  skipped: number;
}

export function normalizeChapterName(name: string): string {
  return (name || '')
    .trim()
    .toLocaleLowerCase('es-CO')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function chapterDirectCost(chapter: BudgetChapter): number {
  return round2(
    chapter.items.reduce((acc, item) => acc + calcLine(item).directSubtotal, 0)
  );
}

/** Capítulos aún no presentes en Costos (comparando por nombre normalizado). */
export function pendingBudgetChapters(
  existingChapterNames: string[],
  chapters: BudgetChapter[]
): BudgetChapter[] {
  const seen = new Set(existingChapterNames.map(normalizeChapterName));
  const pending: BudgetChapter[] = [];
  for (const chapter of chapters) {
    const key = normalizeChapterName(chapter.name);
    if (seen.has(key)) continue;
    seen.add(key);
    pending.push(chapter);
  }
  return pending;
}

export function findBudgetChapterByCostingName(
  chapters: BudgetChapter[],
  costingChapterName: string
): BudgetChapter | undefined {
  const target = normalizeChapterName(costingChapterName);
  return chapters.find((chapter) => normalizeChapterName(chapter.name) === target);
}

export function findBudgetItemById(
  budget: Budget | undefined,
  itemId: string | undefined
): BudgetItem | undefined {
  if (!budget || !itemId) return undefined;
  for (const chapter of budget.chapters) {
    const item = chapter.items.find((candidate) => candidate.id === itemId);
    if (item) return item;
  }
  return undefined;
}

export async function getCostingChapterNames(projectId: string): Promise<string[]> {
  const data = await costingApi.getProjectCosting(projectId);
  return data.chapters.map((chapter) => chapter.name);
}

export async function transferBudgetChaptersToProject(
  projectId: string,
  chapters: BudgetChapter[]
): Promise<TransferBudgetResult> {
  const existing = await costingApi.getProjectCosting(projectId);
  const pending = pendingBudgetChapters(
    existing.chapters.map((chapter) => chapter.name),
    chapters
  );
  let created = 0;
  for (const chapter of pending) {
    await costingApi.createChapter(projectId, {
      name: chapter.name,
      baseCost: chapterDirectCost(chapter),
    });
    created += 1;
  }
  return {
    total: chapters.length,
    created,
    skipped: chapters.length - created,
  };
}
