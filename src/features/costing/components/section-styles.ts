import { StyleSheet } from 'react-native';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

const line = { borderTopWidth: 1, borderTopColor: Colors.border } as const;
const box = { borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.md, backgroundColor: Colors.surface } as const;
const wrapRow = { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm } as const;

export const sectionStyles = StyleSheet.create({
  card: { ...box, borderRadius: Radii.lg, overflow: 'hidden', marginBottom: Spacing.lg },
  head: { ...wrapRow, gap: Spacing.md, padding: Spacing.lg },
  number: { width: 36, height: 36, borderRadius: Radii.md, backgroundColor: Colors.dangerLight, alignItems: 'center', justifyContent: 'center' },
  numberText: { ...Typography.bodyBold, color: Colors.dangerDark },
  name: { ...Typography.headline, color: Colors.text, flexGrow: 1, flexShrink: 1 },
  stats: { ...wrapRow, ...line, gap: Spacing.md, padding: Spacing.lg, backgroundColor: Colors.background },
  stat: { ...box, flexGrow: 1, flexBasis: 160, padding: Spacing.lg, gap: Spacing.xs },
  statLabel: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '700' },
  statValue: { ...Typography.headline, color: Colors.text },
  over: { color: Colors.dangerDark },
  item: { ...wrapRow, ...line, gap: Spacing.md, minHeight: 64, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
  itemOpen: { backgroundColor: Colors.background },
  itemTexts: { flexGrow: 1, flexShrink: 1, flexBasis: 200, gap: 2 },
  itemName: { ...Typography.title, color: Colors.text },
  meta: { ...Typography.caption, color: Colors.textSecondary, fontFamily: 'monospace' },
  figures: { ...wrapRow, gap: Spacing.md },
  real: { ...Typography.bodyBold, color: Colors.text },
  body: { ...line, gap: Spacing.sm, paddingVertical: Spacing.md, paddingRight: Spacing.lg, paddingLeft: Spacing.xxl + Spacing.lg, backgroundColor: Colors.background },
  bodyHead: wrapRow,
  empty: { ...wrapRow, ...box, borderStyle: 'dashed', borderColor: Colors.borderMedium, padding: Spacing.lg },
  flex: { flex: 1, minWidth: 160 },
  note: { ...Typography.caption, color: Colors.textSecondary },
  expense: { ...wrapRow, ...box, padding: Spacing.md },
  expenseMain: { flexGrow: 1, flexShrink: 1, flexBasis: 200, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  expenseIcon: { width: 32, height: 32, borderRadius: Radii.sm, backgroundColor: Colors.surfaceSubtle, alignItems: 'center', justifyContent: 'center' },
  expenseTitle: { ...Typography.bodyBold, color: Colors.text },
  expenseAmount: { ...Typography.title, color: Colors.text },
  iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  form: { ...box, padding: Spacing.lg, gap: Spacing.md },
  formHead: { ...wrapRow, justifyContent: 'space-between' },
  formRow: wrapRow,
  fieldWide: { flexGrow: 2, flexBasis: 220 },
  field: { flexGrow: 1, flexBasis: 160 },
  formActions: { ...wrapRow, justifyContent: 'space-between' },
  save: { minWidth: 140 },
  backdrop: { flex: 1, backgroundColor: Colors.backdrop, justifyContent: 'center', alignItems: 'center', padding: Spacing.md },
  sheet: { ...box, borderRadius: Radii.lg, width: '100%', maxWidth: 520, padding: Spacing.lg, gap: Spacing.md },
  list: { maxHeight: 360 },
  option: { ...wrapRow, ...line, minHeight: 56, paddingVertical: Spacing.sm },
});
