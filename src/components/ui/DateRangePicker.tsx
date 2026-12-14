import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { Button } from './Button';

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const WEEK_DAYS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

interface DateRangePickerProps {
  startDate: string;
  endDate: string;
  onChange: (startDate: string, endDate: string) => void;
  testID?: string;
}

function isoDate(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function readableRange(startDate: string, endDate: string) {
  if (!startDate) return 'Selecciona inicio y fin';
  if (!endDate) return 'Selecciona la fecha final';
  return `${startDate.split('-').reverse().join('/')} — ${endDate.split('-').reverse().join('/')}`;
}

export function DateRangePicker({ startDate, endDate, onChange, testID = 'schedule-date-range' }: DateRangePickerProps) {
  const initial = startDate || endDate;
  const initialDate = initial ? new Date(`${initial}T12:00:00`) : new Date();
  const [year, setYear] = useState(initialDate.getFullYear());
  const [month, setMonth] = useState(initialDate.getMonth());
  const [draftStart, setDraftStart] = useState(startDate);
  const [draftEnd, setDraftEnd] = useState(endDate);
  const [isOpen, setIsOpen] = useState(false);
  const { width } = useWindowDimensions();
  const isWide = width >= 640;

  const months = useMemo(() => {
    const first = { year, month };
    const secondDate = new Date(year, month + 1, 1);
    return [first, { year: secondDate.getFullYear(), month: secondDate.getMonth() }];
  }, [month, year]);

  const calendarCells = (targetYear: number, targetMonth: number) => {
    const result: (number | null)[] = [];
    const first = (new Date(targetYear, targetMonth, 1).getDay() + 6) % 7;
    for (let index = 0; index < first; index++) result.push(null);
    const days = new Date(targetYear, targetMonth + 1, 0).getDate();
    for (let day = 1; day <= days; day++) result.push(day);
    return result;
  };

  const selectDay = (targetYear: number, targetMonth: number, day: number) => {
    const selected = isoDate(targetYear, targetMonth, day);
    if (!draftStart || (draftStart && draftEnd)) {
      setDraftStart(selected);
      setDraftEnd('');
      return;
    }
    if (selected < draftStart) {
      setDraftStart(selected);
      return;
    }
    setDraftEnd(selected);
  };

  const shiftMonth = (offset: number) => {
    const next = new Date(year, month + offset, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth());
  };

  return (
    <View style={[styles.container, isOpen && styles.containerOpen]} testID={testID}>
      <Text style={styles.label}>Rango de fechas <Text style={styles.required}>*</Text></Text>
      <TouchableOpacity
        onPress={() => setIsOpen((open) => !open)}
        style={[styles.rangeInput, isOpen && styles.rangeInputOpen]}
        accessibilityRole="button"
        accessibilityLabel="Seleccionar rango de fechas"
        testID={`${testID}-input`}
      >
        <Ionicons name="calendar-outline" size={20} color={Colors.primaryHover} />
        <Text style={[styles.inputValue, (!draftStart || !draftEnd) && styles.inputPlaceholder]}>{readableRange(draftStart, draftEnd)}</Text>
        <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.textMuted} />
      </TouchableOpacity>

      {isOpen ? <View style={[styles.pickerPanel, isWide ? styles.pickerPanelWide : styles.pickerPanelCompact]}>
      <View style={styles.rangeSummary}>
        <Text style={styles.summary}>{draftStart && !draftEnd ? 'Selecciona la fecha final' : 'Elige inicio y fin'}</Text>
        <View style={styles.stepBadge}>
          <Text style={styles.stepText}>{draftStart && !draftEnd ? 'Paso 2 de 2' : 'Paso 1 de 2'}</Text>
        </View>
      </View>

      <View style={styles.calendarNavigation}>
        <TouchableOpacity onPress={() => shiftMonth(-1)} style={styles.monthButton} testID={`${testID}-previous`}><Ionicons name="chevron-back" size={22} color={Colors.secondary} /></TouchableOpacity>
        <TouchableOpacity onPress={() => shiftMonth(1)} style={styles.monthButton} testID={`${testID}-next`}><Ionicons name="chevron-forward" size={22} color={Colors.secondary} /></TouchableOpacity>
      </View>

      <View style={styles.monthsRow}>
        {months.map((calendarMonth, index) => (
          <View key={`${calendarMonth.year}-${calendarMonth.month}`} style={[styles.monthPanel, index === 1 && styles.monthPanelRight]}>
            <Text style={styles.monthTitle}>{MONTHS[calendarMonth.month]} {calendarMonth.year}</Text>
            <View style={styles.weekRow}>{WEEK_DAYS.map((day) => <Text key={day} style={styles.weekDay}>{day}</Text>)}</View>
            <View style={styles.grid}>
              {calendarCells(calendarMonth.year, calendarMonth.month).map((day, index) => {
                if (day === null) return <View key={`blank-${index}`} style={styles.dayCell} />;
                const value = isoDate(calendarMonth.year, calendarMonth.month, day);
                const isStart = value === draftStart;
                const isEnd = value === draftEnd;
                const inRange = Boolean(draftStart && draftEnd && value > draftStart && value < draftEnd);
                return (
                  <TouchableOpacity key={value} onPress={() => selectDay(calendarMonth.year, calendarMonth.month, day)} style={[styles.dayCell, inRange && styles.dayInRange, (isStart || isEnd) && styles.daySelected]} testID={`${testID}-day-${value}`}>
                    <Text style={[styles.dayText, (isStart || isEnd) && styles.dayTextSelected]}>{day}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}
      </View>

      <View style={styles.actions}>
        <Button label="Limpiar" variant="outline" size="sm" onPress={() => { setDraftStart(''); setDraftEnd(''); }} style={styles.clearButton} />
        <Button label="Aplicar rango" variant="primary" size="sm" disabled={!draftStart || !draftEnd} onPress={() => { onChange(draftStart, draftEnd); setIsOpen(false); }} style={styles.applyButton} />
      </View>
      </View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: Spacing.md, position: 'relative', zIndex: 1 },
  containerOpen: { zIndex: 40 },
  label: { ...Typography.bodyBold, color: Colors.text, fontSize: 13, marginBottom: Spacing.xs },
  rangeInput: { alignItems: 'center', backgroundColor: Colors.surface, borderColor: Colors.border, borderRadius: Radii.md, borderWidth: 1.5, flexDirection: 'row', gap: Spacing.sm, minHeight: 48, paddingHorizontal: Spacing.md },
  rangeInputOpen: { borderColor: Colors.primary },
  inputValue: { ...Typography.body, color: Colors.text, flex: 1 },
  inputPlaceholder: { color: Colors.textMuted },
  pickerPanel: { backgroundColor: Colors.surface, borderColor: Colors.border, borderRadius: Radii.lg, borderWidth: 1, padding: Spacing.md, position: 'absolute', top: 74, zIndex: 40, ...Shadows.card },
  pickerPanelWide: { right: 0, width: 540 },
  pickerPanelCompact: { left: 0, right: 0 },
  calendarNavigation: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.xs }, 
  monthsRow: { flexDirection: 'row' },
  monthPanel: { flex: 1, paddingHorizontal: Spacing.xs },
  monthPanelRight: { borderLeftColor: Colors.border, borderLeftWidth: 1 },
  rangeSummary: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.md },
  required: { color: Colors.danger },
  summary: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  stepBadge: { alignItems: 'center', backgroundColor: Colors.primaryLight, borderRadius: Radii.full, flexDirection: 'row', gap: 4, paddingHorizontal: Spacing.sm, paddingVertical: 5 },
  stepText: { ...Typography.caption, color: Colors.primaryHover, fontWeight: '700' },
  monthHeader: { alignItems: 'center', backgroundColor: Colors.surfaceSubtle, borderRadius: Radii.md, flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.sm },
  monthButton: { alignItems: 'center', backgroundColor: Colors.surfaceSubtle, borderColor: Colors.border, borderRadius: Radii.sm, borderWidth: 1, height: 40, justifyContent: 'center', width: 40 },
  monthTitle: { ...Typography.bodyBold, color: Colors.secondary, paddingVertical: Spacing.sm, textAlign: 'center' }, 
  weekRow: { flexDirection: 'row' },
  weekDay: { ...Typography.caption, color: Colors.textMuted, fontWeight: '700', textAlign: 'center', width: '14.2857%' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: Spacing.xs },
  dayCell: { alignItems: 'center', height: 42, justifyContent: 'center', width: '14.2857%' },
  dayInRange: { backgroundColor: Colors.primaryLight },
  daySelected: { backgroundColor: Colors.primary, borderRadius: Radii.full },
  dayText: { ...Typography.caption, color: Colors.text, fontWeight: '600' },
  dayTextSelected: { color: Colors.textInverse, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  clearButton: { flex: 1 },
  applyButton: { flex: 1.3 },
});
