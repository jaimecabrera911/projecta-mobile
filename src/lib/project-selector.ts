export interface SelectableProject {
  id: string;
  name: string;
  created_at?: string;
}

export interface ProjectSelectorResult<T extends SelectableProject> {
  sorted: T[];
  matches: T[];
  dropdown: T[];
}

export function buildProjectSelector<T extends SelectableProject>(
  projects: T[],
  query: string,
  limit = 5
): ProjectSelectorResult<T> {
  const sorted = [...projects].sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
  const normalized = query.trim().toLowerCase();
  const matches = normalized ? sorted.filter((project) => project.name.toLowerCase().includes(normalized)) : sorted;
  return { sorted, matches, dropdown: matches.slice(0, limit) };
}
