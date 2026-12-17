/** Deja solo dígitos y los agrupa en miles con punto (es-CO): "15000000" -> "15.000.000". */
export const formatThousands = (raw: string): string =>
  raw.replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
