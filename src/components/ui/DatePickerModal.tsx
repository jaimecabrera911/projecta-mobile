// src/components/ui/DatePickerModal.tsx
// Modal de selección de calendario mensual para ObraFlow con Ergonomía de Campo (Operate Mode >= 48dp).
// Multiplataforma nativa (iOS, Android y Web), sin dependencias nativas externas, con atajos de obra y alto contraste.

import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Button } from './Button';

export interface DatePickerModalProps {
  visible: boolean;
  value: string; // Formato YYYY-MM-DD
  onChange: (date: string) => void;
  onClose: () => void;
  title?: string;
  testID?: string;
}

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const WEEK_DAYS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

/**
 * Formatea una fecha YYYY-MM-DD a formato amigable en español (ej. "Mié, 25 Nov 2026")
 */
export function formatReadableDate(dateString: string): string {
  if (!dateString || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return dateString;
  const [y, m, d] = dateString.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  return `${days[dateObj.getDay()]}, ${d} ${months[m - 1]} ${y}`;
}

interface CalendarDialogContentProps {
  value: string;
  onChange: (date: string) => void;
  onClose: () => void;
  title: string;
  testID: string;
}

function CalendarDialogContent({
  value,
  onChange,
  onClose,
  title,
  testID,
}: CalendarDialogContentProps) {
  // Parsing inicial seguro sin desfase horario
  const initialParts = useMemo(() => {
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m, d] = value.split('-').map(Number);
      return { year: y, month: m - 1, day: d };
    }
    const today = new Date();
    return { year: today.getFullYear(), month: today.getMonth(), day: today.getDate() };
  }, [value]);

  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);
  const [selectedDate, setSelectedDate] = useState(value);

  const todayStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  // Navegación de mes
  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Cálculo de los días del mes
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayIndex = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7; // Lunes = 0 ... Domingo = 6

  // Celdas del calendario (vacías antes del día 1)
  const calendarCells: (number | null)[] = [];
  for (let i = 0; i < firstDayIndex; i++) {
    calendarCells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    calendarCells.push(d);
  }

  const handleSelectDay = (day: number) => {
    const formatted = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setSelectedDate(formatted);
  };

  // Atajos rápidos
  const handleQuickPreset = (daysOffset: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    const formatted = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDate(formatted);
  };

  const handleConfirm = () => {
    onChange(selectedDate);
    onClose();
  };

  return (
    <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
      {/* Cabecera del Modal */}
          <View style={styles.modalHeader}>
            <View style={styles.headerTitleWrap}>
              <View style={styles.iconCircle}>
                <Ionicons name="calendar" size={18} color={Colors.primary} />
              </View>
              <View>
                <Text style={styles.modalTitle}>{title}</Text>
                <Text style={styles.selectedDateBadge}>
                  {formatReadableDate(selectedDate)}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeIconButton}
              accessibilityLabel="Cerrar calendario"
              testID="close-date-picker"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Atajos Rápidos de Obra */}
          <View style={styles.presetsRow}>
            <TouchableOpacity
              onPress={() => handleQuickPreset(0)}
              style={[
                styles.presetChip,
                selectedDate === todayStr && styles.presetChipActive,
              ]}
              testID="preset-today"
            >
              <Text style={[styles.presetChipText, selectedDate === todayStr && styles.presetChipTextActive]}>
                Hoy
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleQuickPreset(1)}
              style={styles.presetChip}
              testID="preset-tomorrow"
            >
              <Text style={styles.presetChipText}>Mañana</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleQuickPreset(3)}
              style={styles.presetChip}
              testID="preset-3days"
            >
              <Text style={styles.presetChipText}>En 3 días</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleQuickPreset(7)}
              style={styles.presetChip}
              testID="preset-week"
            >
              <Text style={styles.presetChipText}>+1 Semana</Text>
            </TouchableOpacity>
          </View>

          {/* Navegador de Mes y Año (Operate Mode >= 48dp) */}
          <View style={styles.monthNavigator}>
            <TouchableOpacity
              onPress={handlePrevMonth}
              style={styles.navMonthBtn}
              accessibilityLabel="Mes anterior"
              testID="prev-month-btn"
            >
              <Ionicons name="chevron-back" size={20} color={Colors.secondary} />
            </TouchableOpacity>

            <Text style={styles.monthTitle}>
              {MONTH_NAMES[viewMonth]} {viewYear}
            </Text>

            <TouchableOpacity
              onPress={handleNextMonth}
              style={styles.navMonthBtn}
              accessibilityLabel="Mes siguiente"
              testID="next-month-btn"
            >
              <Ionicons name="chevron-forward" size={20} color={Colors.secondary} />
            </TouchableOpacity>
          </View>

          {/* Cabecera de Días de la Semana */}
          <View style={styles.weekDaysRow}>
            {WEEK_DAYS.map((wd) => (
              <Text key={wd} style={styles.weekDayText}>
                {wd}
              </Text>
            ))}
          </View>

          {/* Cuadrícula de Días */}
          <View style={styles.daysGrid}>
            {calendarCells.map((day, idx) => {
              if (day === null) {
                return <View key={`empty-${idx}`} style={styles.dayCellEmpty} />;
              }

              const cellDateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const isSelected = cellDateStr === selectedDate;
              const isToday = cellDateStr === todayStr;

              return (
                <TouchableOpacity
                  key={`day-${day}`}
                  onPress={() => handleSelectDay(day)}
                  style={[
                    styles.dayCell,
                    isSelected && styles.dayCellSelected,
                    isToday && !isSelected && styles.dayCellToday,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Día ${day} de ${MONTH_NAMES[viewMonth]}`}
                  testID={`calendar-day-${day}`}
                >
                  <Text
                    style={[
                      styles.dayCellText,
                      isSelected && styles.dayCellTextSelected,
                      isToday && !isSelected && styles.dayCellTextToday,
                    ]}
                  >
                    {day}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Botones de Acción Inferiores */}
          <View style={styles.actionButtonsRow}>
            <Button
              label="Cancelar"
              variant="outline"
              size="md"
              onPress={onClose}
              style={styles.cancelBtn}
              testID="cancel-date-btn"
            />
            <Button
              label="Confirmar Fecha"
              variant="primary"
              size="md"
              icon={<Ionicons name="checkmark" size={18} color={Colors.textInverse} />}
              onPress={handleConfirm}
              style={styles.confirmBtn}
              testID="confirm-date-btn"
            />
          </View>
        </Pressable>
  );
}

export function DatePickerModal({
  visible,
  value,
  onChange,
  onClose,
  title = 'Programar Fecha de Visita',
  testID = 'date-picker-modal',
}: DatePickerModalProps) {
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      testID={testID}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <CalendarDialogContent
          value={value}
          onChange={onChange}
          onClose={onClose}
          title={title}
          testID={testID}
        />
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    width: '100%',
    maxWidth: 380,
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.modal,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    ...Typography.title,
    fontSize: 15,
    fontWeight: '800',
    color: Colors.secondary,
  },
  selectedDateBadge: {
    ...Typography.caption,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryHover,
    marginTop: 1,
  },
  closeIconButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radii.sm,
  },
  presetsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginVertical: 4,
  },
  presetChip: {
    flex: 1,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 7,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 34,
  },
  presetChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  presetChipTextActive: {
    color: Colors.primaryHover,
  },
  monthNavigator: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 6,
    marginTop: 2,
  },
  navMonthBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radii.sm,
  },
  monthTitle: {
    ...Typography.bodyBold,
    fontSize: 14,
    color: Colors.secondary,
    fontWeight: '800',
  },
  weekDaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginTop: 4,
  },
  weekDayText: {
    width: 40,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    rowGap: 6,
    marginTop: 2,
  },
  dayCell: {
    width: 40,
    height: 40,
    borderRadius: Radii.sm,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  dayCellEmpty: {
    width: 40,
    height: 40,
  },
  dayCellSelected: {
    backgroundColor: Colors.primary,
  },
  dayCellToday: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  dayCellText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  dayCellTextSelected: {
    color: Colors.textInverse,
    fontWeight: '800',
  },
  dayCellTextToday: {
    color: Colors.primaryHover,
    fontWeight: '800',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  cancelBtn: {
    flex: 1,
  },
  confirmBtn: {
    flex: 1.4,
  },
});
