// src/components/ui/index.ts
// Entry point centralizado para el sistema de diseño UI de ObraFlow Mobile (potenciado por Tamagui).

// Componentes UI de Dominio ObraFlow
export * from './ActionTooltip';
export * from './AuthenticatedImage';
export * from './Badge';
export * from './Button';
export * from './Card';
export * from './DataTablePaginationFooter';
export * from './DatePickerModal';
export * from './DateRangePicker';
export * from './Input';
export * from './MarkdownEditor';
export * from './MarkdownRenderer';
export * from './SelectChip';
export * from './SearchableSelect';
export * from './TableRowActionsMenu';
export * from './TenTapNotesEditor';
export * from './Toast';

// Primitivas de Layout y Tipografía de Tamagui
export {
  YStack,
  XStack,
  ZStack,
  Text,
  Heading,
  Paragraph,
  Separator,
  Spinner,
  ScrollView,
  Sheet,
  Dialog,
  TamaguiProvider,
  styled,
  useTheme,
  createTamagui,
  createTokens,
} from 'tamagui';

export type {
  YStackProps,
  XStackProps,
  ZStackProps,
  TextProps,
  ParagraphProps,
  HeadingProps,
} from 'tamagui';

// Configuración de Tema
export { tamaguiConfig } from '@/theme/tamagui';
