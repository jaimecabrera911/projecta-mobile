/** Texto de un error para mostrarlo al usuario. */
export const errorMessage = (err: unknown) =>
  err instanceof Error && err.message ? err.message : 'Revisa la conexión e intenta de nuevo.';
