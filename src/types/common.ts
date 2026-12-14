// src/types/common.ts
// Tipos compartidos transversales entre features.
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}
