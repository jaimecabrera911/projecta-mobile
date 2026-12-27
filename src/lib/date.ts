/** Fecha `YYYY-MM-DD` en la zona horaria del dispositivo (toISOString usa UTC y adelanta el día). */
export function toLocalDate(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
