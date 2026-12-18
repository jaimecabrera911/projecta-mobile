// Paleta propia de la página de catálogo. El naranja de marca (#F97316) no alcanza contraste AA con
// texto blanco; la acción principal usa arcilla (#C2410C, 5.2:1) para legibilidad a pleno sol.
import { Colors } from '@/theme/tokens';

export const Hub = {
  clay: '#C2410C',
  clayTint: '#FFEDD5',
  clayText: '#9A3412',
  ink: Colors.secondary,
  inkText: '#E2E8F0',
  rowExpanded: '#F8FAFC',
  stockBg: '#DCFCE7',
  stockText: '#166534',
  lowBg: '#FEF3C7',
  lowText: '#92400E',
  outBg: '#FEE2E2',
  outText: '#991B1B',
  insumoBg: '#DBEAFE',
  insumoText: '#1E40AF',
  best: '#15803D',
} as const;

export const WIDE_BREAKPOINT = 1000;
