// Identidad del cliente: persona (nombres y apellidos) o empresa (razón social), más su documento.
export type ClientType = 'person' | 'company';
export type DocumentType = 'CC' | 'CE' | 'NIT' | 'PA' | 'OTRO';

export const DOCUMENT_TYPES: { value: DocumentType; label: string }[] = [
  { value: 'CC', label: 'Cédula de ciudadanía' },
  { value: 'CE', label: 'Cédula de extranjería' },
  { value: 'NIT', label: 'NIT' },
  { value: 'PA', label: 'Pasaporte' },
  { value: 'OTRO', label: 'Otro' },
];

/** Empresa: solo NIT. Persona: cédulas, pasaporte u otro. */
export const documentTypesFor = (clientType: ClientType) =>
  DOCUMENT_TYPES.filter((d) => (clientType === 'company' ? d.value === 'NIT' : d.value !== 'NIT'));

export interface IdentityValue {
  clientType: ClientType;
  firstName: string;
  lastName: string;
  companyName: string;
  documentType: DocumentType | '';
  documentNumber: string;
}

export const emptyIdentity: IdentityValue = {
  clientType: 'person',
  firstName: '',
  lastName: '',
  companyName: '',
  documentType: '',
  documentNumber: '',
};

interface IdentitySource {
  name: string;
  clientType?: ClientType;
  firstName?: string | null;
  lastName?: string | null;
  documentType?: string | null;
  taxId?: string | null;
}

/** Clientes previos no tienen nombres separados: se propone una división que la persona puede corregir. */
function splitLegacyName(name: string): { firstName: string; lastName: string } {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return { firstName: words[0] ?? '', lastName: '' };
  const lastCount = words.length > 3 ? 2 : 1;
  return { firstName: words.slice(0, -lastCount).join(' '), lastName: words.slice(-lastCount).join(' ') };
}

export function identityFrom(src: IdentitySource): IdentityValue {
  const doc = {
    documentType: (documentTypesFor(src.clientType ?? 'person').some((d) => d.value === src.documentType) ? src.documentType : src.clientType === 'company' ? 'NIT' : '') as DocumentType | '',
    documentNumber: src.taxId ?? '',
  };
  if (src.clientType === 'company') return { ...emptyIdentity, ...doc, clientType: 'company', companyName: src.name };
  const split = src.firstName || src.lastName ? { firstName: src.firstName ?? '', lastName: src.lastName ?? '' } : splitLegacyName(src.name);
  return { ...emptyIdentity, ...doc, ...split };
}

export const identityName = (v: IdentityValue) =>
  v.clientType === 'company' ? v.companyName.trim() : `${v.firstName.trim()} ${v.lastName.trim()}`.trim();

/** Mensaje de error o cadena vacía si es válido. */
export function identityError(v: IdentityValue): string {
  if (v.clientType === 'company') {
    if (v.companyName.trim().length < 2) return 'Ingresa la razón social de la empresa';
  } else {
    if (!v.firstName.trim()) return 'Ingresa los nombres del cliente';
    if (!v.lastName.trim()) return 'Ingresa los apellidos del cliente';
  }
  if (!v.documentType) return 'Selecciona el tipo de documento';
  if (!v.documentNumber.trim()) return 'Ingresa el número de documento';
  return '';
}

/** Campos para el API (el servidor vuelve a derivar `name`). El número de documento viaja como `taxId`. */
export const identityPayload = (v: IdentityValue) => ({
  clientType: v.clientType,
  name: identityName(v),
  firstName: v.clientType === 'person' ? v.firstName.trim() : null,
  lastName: v.clientType === 'person' ? v.lastName.trim() : null,
  documentType: v.documentType || null,
  taxId: v.documentNumber.trim() || null,
});
