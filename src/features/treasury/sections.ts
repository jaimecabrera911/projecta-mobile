// Submenús de Tesorería: los usan el menú lateral y la pantalla.
import type { Ionicons } from '@expo/vector-icons';

export const TREASURY_SECTIONS: { id: 'banks' | 'accounts' | 'methods'; label: string; title: string; detail: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'banks', label: 'Bancos', title: 'Bancos', detail: 'Catálogo de bancos de la empresa.', icon: 'business-outline' },
  { id: 'accounts', label: 'Cuentas', title: 'Cuentas de la empresa', detail: 'Ahorros y corriente donde recibes abonos.', icon: 'card-outline' },
  { id: 'methods', label: 'Medios de pago', title: 'Medios de pago', detail: 'Los que aparecen en cobros, gastos y proveedores.', icon: 'wallet-outline' },
];
