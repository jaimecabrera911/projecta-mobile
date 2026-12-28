// Persona de contacto de un cliente o proveedor.
export interface ContactDraft {
  /** Ausente mientras no se ha guardado. */
  id?: string;
  name: string;
  jobTitle: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  isPrimary: boolean;
}

export const MAX_CONTACTS = 20;

/** Solo los campos que acepta el servidor. */
export const toContactPayload = (c: Partial<ContactDraft> & { name: string }): ContactDraft => ({
  ...(c.id ? { id: c.id } : {}),
  name: c.name,
  jobTitle: c.jobTitle ?? null,
  phone: c.phone ?? null,
  email: c.email ?? null,
  address: c.address ?? null,
  isPrimary: !!c.isPrimary,
});
