// src/lib/session-policy.ts
// Política de inactividad de sesión: tiempo máximo sin interacción del usuario antes de cerrar sesión.
export const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000;

// Mínimo intervalo entre escrituras de actividad para no persistir en AsyncStorage en cada toque.
export const SESSION_ACTIVITY_WRITE_THROTTLE_MS = 60 * 1000;

export const SESSION_IDLE_NOTICE =
  'Tu sesión se cerró por inactividad. Ingresa de nuevo para continuar.';

export function isSessionIdle(
  lastActivityAt: number | null,
  nowMs: number = Date.now(),
  timeoutMs: number = SESSION_IDLE_TIMEOUT_MS
): boolean {
  if (lastActivityAt === null) return false;
  return nowMs - lastActivityAt >= timeoutMs;
}
