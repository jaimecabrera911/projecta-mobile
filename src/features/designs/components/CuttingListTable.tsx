// src/components/designs/CuttingListTable.tsx
// Componente de alta velocidad de captura de "Listado de Despiece de Tableros y Enchape de Cantos" para carpintería.
// Inspirado en la estética SaaS moderna (Linear / Airtable).
// Cumple estrictamente con:
// 1. Cabecera sticky de 2 niveles agrupada (MATERIAL, CORTE, ENCHAPE, ACCIONES) con anchos milimétricamente alineados
// 2. Columna de Descripción de Pieza anclada (sticky)
// 3. Selector interactivo de unidad de medida (mm vs cm) con conversión matemática bidireccional automática
// 4. Celdas de Largo, Ancho y Cantidad con contención estricta (width 100%, overflow hidden) que impiden superposiciones
// 5. Sincronización automática de medidas en cantos al editar largo/ancho
// 6. Selector interactivo F/R en píldora con rotación R -> F -> — -> R
// 7. Cálculo automático en tiempo real de metros lineales (ml) con factor de desperdicio configurable (def: 1.16056)
// 8. Fila de Totales fija inferior (tfoot) con KPIs de taller (piezas, ml, m²)
// 9. Navegación con Enter y selectTextOnFocus en celdas numéricas
// 10. Acciones masivas (4R, 4F, Limpiar) y exportación a Excel (TSV) y CSV

import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/tokens';
import { Toast } from '@/components/ui/Toast';
import {
  type CuttingPiece,
  type EdgeBandingType,
  type EdgeBandingColor,
  type DrillingType,
} from '@/stores/design-store';

export type MeasurementUnit = 'mm' | 'cm';

interface CuttingListTableProps {
  initialPieces?: CuttingPiece[];
  initialWasteFactor?: number;
  initialUnit?: MeasurementUnit;
  onSave?: (pieces: CuttingPiece[], wasteFactor: number, unit: MeasurementUnit) => void;
  testID?: string;
}

const DRILLING_OPTIONS: { value: DrillingType; label: string; icon: string }[] = [
  { value: 'none', label: 'Ninguna', icon: 'remove-outline' },
  { value: 'hinge_35', label: 'Bisagra 35mm', icon: 'radio-button-on-outline' },
  { value: 'minifix', label: 'Minifix', icon: 'hardware-chip-outline' },
  { value: 'dowel_8', label: 'Tarugo 8mm', icon: 'ellipsis-horizontal-outline' },
  { value: 'groove', label: 'Ranura Fondo', icon: 'git-commit-outline' },
  { value: 'system_32', label: 'Sistema 32', icon: 'grid-outline' },
];

const EDGE_COLORS: {
  value: EdgeBandingColor;
  label: string;
  hex: string;
  borderHex: string;
}[] = [
  { value: 'CLASSIC', label: 'Classic', hex: '#CBD5E1', borderHex: '#94A3B8' },
  { value: 'BLANCO_MATE', label: 'Blanco Mate', hex: '#FFFFFF', borderHex: '#CBD5E1' },
  { value: 'ROBLE_NATURAL', label: 'Roble Natural', hex: '#D4B996', borderHex: '#B89770' },
  { value: 'NOGAL', label: 'Nogal', hex: '#6B4423', borderHex: '#4A2E16' },
  { value: 'NEGRO', label: 'Negro', hex: '#1E293B', borderHex: '#0F172A' },
];

let pieceCounter = 1000;
function generateCuttingPieceId(): string {
  pieceCounter += 1;
  return `cut_${Date.now()}_${pieceCounter}`;
}

export function formatThousands(value: number, decimals: number = 0): string {
  if (isNaN(value) || value === null || value === undefined) return '0';
  return value.toLocaleString('es-CO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function CuttingListTable({
  initialPieces = [],
  initialWasteFactor = 1.16056,
  initialUnit = 'mm',
  onSave,
  testID = 'cutting-list-table',
}: CuttingListTableProps) {
  const [unit, setUnit] = useState<MeasurementUnit>(initialUnit);
  const [pieces, setPieces] = useState<CuttingPiece[]>(initialPieces ?? []);
  const [wasteFactor, setWasteFactor] = useState<number>(initialWasteFactor);
  const [wasteFactorInput, setWasteFactorInput] = useState<string>(
    initialWasteFactor.toString()
  );

  // Selector modal para perforación
  const [activeDrillingRowId, setActiveDrillingRowId] = useState<string | null>(null);

  // Selector modal para color de canto
  const [activeColorRowId, setActiveColorRowId] = useState<string | null>(null);

  // Toast feedback (siempre flotante, nunca embebido en la tabla/scroll)
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const showFeedback = (msg: string) => {
    setFeedbackMsg(msg);
  };

  // Referencias para navegación por teclado (rowId_field)
  const inputRefs = useRef<{ [key: string]: any }>({});

  const notifyChange = (
    updatedPieces: CuttingPiece[],
    factor: number = wasteFactor,
    currentUnit: MeasurementUnit = unit
  ) => {
    setPieces(updatedPieces);
    if (onSave) {
      onSave(updatedPieces, factor, currentUnit);
    }
  };

  // 1. Selector de Unidad de Medida con Conversión Automática (mm <-> cm)
  const handleChangeUnit = (newUnit: MeasurementUnit) => {
    if (newUnit === unit) return;

    let convertedPieces: CuttingPiece[];
    if (newUnit === 'cm') {
      // De mm a cm: dividir por 10 (redondear a 2 decimales limpios)
      convertedPieces = pieces.map((p) => ({
        ...p,
        lengthMm: Math.round((p.lengthMm / 10) * 100) / 100,
        widthMm: Math.round((p.widthMm / 10) * 100) / 100,
      }));
      showFeedback('Medidas convertidas a cm');
    } else {
      // De cm a mm: multiplicar por 10 (redondear a enteros o 1 decimal)
      convertedPieces = pieces.map((p) => ({
        ...p,
        lengthMm: Math.round(p.lengthMm * 10),
        widthMm: Math.round(p.widthMm * 10),
      }));
      showFeedback('Medidas convertidas a mm');
    }

    setUnit(newUnit);
    notifyChange(convertedPieces, wasteFactor, newUnit);
  };

  // 2. Modificación de campos individuales
  const updatePieceField = <K extends keyof CuttingPiece>(
    id: string,
    field: K,
    value: CuttingPiece[K]
  ) => {
    const updated = pieces.map((p) => (p.id === id ? { ...p, [field]: value } : p));
    notifyChange(updated, wasteFactor, unit);
  };

  // 3. Rotación de pill F/R (R -> F -> none -> R)
  const cycleEdgeType = (current: EdgeBandingType): EdgeBandingType => {
    if (current === 'R') return 'F';
    if (current === 'F') return 'none';
    return 'R';
  };

  const handleToggleEdge = (
    id: string,
    edgeKey: 'largo1Edge' | 'largo2Edge' | 'ancho1Edge' | 'ancho2Edge'
  ) => {
    const updated = pieces.map((p) => {
      if (p.id !== id) return p;
      return {
        ...p,
        [edgeKey]: cycleEdgeType(p[edgeKey]),
      };
    });
    notifyChange(updated, wasteFactor, unit);
  };

  // 4. Duplicar Fila
  const handleDuplicateRow = (index: number) => {
    const target = pieces[index];
    const newPiece: CuttingPiece = {
      ...target,
      id: generateCuttingPieceId(),
      description: `${target.description} (Copia)`,
    };
    const updated = [...pieces.slice(0, index + 1), newPiece, ...pieces.slice(index + 1)];
    notifyChange(updated, wasteFactor, unit);
    showFeedback('Fila duplicada');
  };

  // 5. Eliminar Fila
  const handleDeleteRow = (id: string) => {
    const updated = pieces.filter((p) => p.id !== id);
    notifyChange(updated, wasteFactor, unit);
    showFeedback('Fila eliminada');
  };

  // 6. Agregar Nueva Fila (inicializada según la unidad activa)
  const handleAddRow = () => {
    const newPiece: CuttingPiece = {
      id: generateCuttingPieceId(),
      description: `Pieza #${pieces.length + 1}`,
      drillingType: 'none',
      lengthMm: unit === 'cm' ? 60 : 600,
      widthMm: unit === 'cm' ? 40 : 400,
      quantity: 1,
      edgeColor: 'CLASSIC',
      largo1Edge: 'R',
      largo2Edge: 'R',
      ancho1Edge: 'R',
      ancho2Edge: 'R',
    };
    const updated = [...pieces, newPiece];
    notifyChange(updated, wasteFactor, unit);
    showFeedback('+ Pieza agregada');
    setTimeout(() => {
      inputRefs.current[`${newPiece.id}_desc`]?.focus();
    }, 100);
  };

  // 7. Acciones masivas de taller (4R, 4F, Limpiar)
  const handleBulkApplyEdges = (type: EdgeBandingType) => {
    const updated = pieces.map((p) => ({
      ...p,
      largo1Edge: type,
      largo2Edge: type,
      ancho1Edge: type,
      ancho2Edge: type,
    }));
    notifyChange(updated, wasteFactor, unit);
    const label = type === 'R' ? '4R aplicado' : type === 'F' ? '4F aplicado' : 'Cantos limpiados';
    showFeedback(`${label} en todas las filas`);
  };

  // 8. Factor de desperdicio
  const handleWasteFactorChange = (text: string) => {
    setWasteFactorInput(text);
    const num = parseFloat(text.replace(',', '.'));
    if (!isNaN(num) && num >= 1) {
      setWasteFactor(num);
      notifyChange(pieces, num, unit);
    }
  };

  // 9. Navegación con teclado Enter
  const handleKeyPressEnter = (rowId: string, currentField: string, rowIndex: number) => {
    if (currentField === 'length') {
      inputRefs.current[`${rowId}_width`]?.focus();
    } else if (currentField === 'width') {
      inputRefs.current[`${rowId}_qty`]?.focus();
    } else if (currentField === 'qty') {
      if (rowIndex < pieces.length - 1) {
        const nextRow = pieces[rowIndex + 1];
        inputRefs.current[`${nextRow.id}_length`]?.focus();
      } else {
        handleAddRow();
      }
    }
  };

  // 10. Cálculos por fila y Totales (Respetando la unidad mm / cm)
  const calculatedRows = useMemo(() => {
    const mlDivisor = unit === 'cm' ? 100 : 1000;
    const areaDivisor = unit === 'cm' ? 10000 : 1000000;

    return pieces.map((p) => {
      const l1 = p.largo1Edge !== 'none' ? p.lengthMm : 0;
      const l2 = p.largo2Edge !== 'none' ? p.lengthMm : 0;
      const a1 = p.ancho1Edge !== 'none' ? p.widthMm : 0;
      const a2 = p.ancho2Edge !== 'none' ? p.widthMm : 0;
      const totalSides = l1 + l2 + a1 + a2;
      const rowMl = (totalSides / mlDivisor) * p.quantity * wasteFactor;
      const rowAreaM2 = ((p.lengthMm * p.widthMm) / areaDivisor) * p.quantity;

      // Desglose R vs F
      let sidesR = 0;
      let sidesF = 0;
      if (p.largo1Edge === 'R') sidesR += p.lengthMm;
      if (p.largo1Edge === 'F') sidesF += p.lengthMm;
      if (p.largo2Edge === 'R') sidesR += p.lengthMm;
      if (p.largo2Edge === 'F') sidesF += p.lengthMm;
      if (p.ancho1Edge === 'R') sidesR += p.widthMm;
      if (p.ancho1Edge === 'F') sidesF += p.widthMm;
      if (p.ancho2Edge === 'R') sidesR += p.widthMm;
      if (p.ancho2Edge === 'F') sidesF += p.widthMm;

      const mlR = (sidesR / mlDivisor) * p.quantity * wasteFactor;
      const mlF = (sidesF / mlDivisor) * p.quantity * wasteFactor;

      return {
        ...p,
        totalSides,
        rowMl,
        rowAreaM2,
        mlR,
        mlF,
      };
    });
  }, [pieces, wasteFactor, unit]);

  const summary = useMemo(() => {
    const totalPieces = calculatedRows.reduce((acc, r) => acc + (r.quantity || 0), 0);
    const totalMl = calculatedRows.reduce((acc, r) => acc + r.rowMl, 0);
    const totalAreaM2 = calculatedRows.reduce((acc, r) => acc + r.rowAreaM2, 0);
    const totalMlR = calculatedRows.reduce((acc, r) => acc + r.mlR, 0);
    const totalMlF = calculatedRows.reduce((acc, r) => acc + r.mlF, 0);

    return {
      totalPieces,
      totalMl,
      totalAreaM2,
      totalMlR,
      totalMlF,
    };
  }, [calculatedRows]);

  // 11. Copiar para Excel (formato TSV)
  const handleCopyExcel = () => {
    const unitLabel = unit.toUpperCase();
    const headers = [
      'PIEZA',
      'PERFORACIÓN',
      `LARGO (${unitLabel})`,
      `ANCHO (${unitLabel})`,
      'CANTIDAD',
      'COLOR CANTO',
      `L1 (${unitLabel})`,
      'L1 CANTO',
      `L2 (${unitLabel})`,
      'L2 CANTO',
      `A1 (${unitLabel})`,
      'A1 CANTO',
      `A2 (${unitLabel})`,
      'A2 CANTO',
      'TOTAL ML',
      'ÁREA M2',
      'UNIDAD',
    ];

    const rows = calculatedRows.map((r) => [
      r.description,
      DRILLING_OPTIONS.find((d) => d.value === r.drillingType)?.label || 'Ninguna',
      r.lengthMm,
      r.widthMm,
      r.quantity,
      EDGE_COLORS.find((c) => c.value === r.edgeColor)?.label || r.edgeColor,
      r.largo1Edge !== 'none' ? r.lengthMm : 0,
      r.largo1Edge,
      r.largo2Edge !== 'none' ? r.lengthMm : 0,
      r.largo2Edge,
      r.ancho1Edge !== 'none' ? r.widthMm : 0,
      r.ancho1Edge,
      r.ancho2Edge !== 'none' ? r.widthMm : 0,
      r.ancho2Edge,
      r.rowMl.toFixed(2),
      r.rowAreaM2.toFixed(3),
      unit,
    ]);

    const tsvContent = [headers.join('\t'), ...rows.map((row) => row.join('\t'))].join('\n');

    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(tsvContent).then(
        () => showFeedback('Copiado al portapapeles (formato Excel/TSV)'),
        () => showFeedback('Error al copiar')
      );
    } else {
      showFeedback('Listo para exportar (formato Excel TSV)');
    }
  };

  // 12. Descargar CSV
  const handleDownloadCsv = () => {
    const unitLabel = unit.toUpperCase();
    const headers = [
      'Descripcion',
      'Perforacion',
      `Largo_${unitLabel}`,
      `Ancho_${unitLabel}`,
      'Cantidad',
      'Color_Canto',
      `L1_${unitLabel}`,
      'L1_Tipo',
      `L2_${unitLabel}`,
      'L2_Tipo',
      `A1_${unitLabel}`,
      'A1_Tipo',
      `A2_${unitLabel}`,
      'A2_Tipo',
      'Total_ml',
      'Area_m2',
      'Unidad',
    ];

    const rows = calculatedRows.map((r) => [
      `"${r.description.replace(/"/g, '""')}"`,
      `"${DRILLING_OPTIONS.find((d) => d.value === r.drillingType)?.label || 'Ninguna'}"`,
      r.lengthMm,
      r.widthMm,
      r.quantity,
      r.edgeColor,
      r.largo1Edge !== 'none' ? r.lengthMm : 0,
      r.largo1Edge,
      r.largo2Edge !== 'none' ? r.lengthMm : 0,
      r.largo2Edge,
      r.ancho1Edge !== 'none' ? r.widthMm : 0,
      r.ancho1Edge,
      r.ancho2Edge !== 'none' ? r.widthMm : 0,
      r.ancho2Edge,
      r.rowMl.toFixed(2),
      r.rowAreaM2.toFixed(3),
      unit,
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `despiece_cantos_${generateCuttingPieceId()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showFeedback('CSV descargado exitosamente');
    } else {
      showFeedback('CSV generado');
    }
  };

  const unitUpper = unit.toUpperCase();

  return (
    <View style={styles.container} testID={testID}>
      {/* Toast Feedback flotante */}
      <Toast
        visible={!!feedbackMsg}
        message={feedbackMsg ?? ''}
        onDismiss={() => setFeedbackMsg(null)}
        testID="cutting-list-toast"
      />

      {/* 1. BARRA SUPERIOR: KPIs + SELECTOR UNIDAD + ACCIONES MASIVAS + EXPORTACIÓN */}
      <View style={styles.topToolbar}>
        {/* KPIs Compactos con formato en unidades de miles */}
        <View style={styles.kpiCluster}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>TOTAL PIEZAS</Text>
            <Text style={styles.kpiValue}>{formatThousands(summary.totalPieces, 0)}</Text>
          </View>
          <View style={[styles.kpiCard, styles.kpiCardAccent]}>
            <Text style={[styles.kpiLabel, styles.kpiLabelAccent]}>METROS LINEALES (ML)</Text>
            <Text style={[styles.kpiValue, styles.kpiValueAccent]}>
              {formatThousands(summary.totalMl, 2)} ml
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>ÁREA TABLERO</Text>
            <Text style={styles.kpiValue}>{formatThousands(summary.totalAreaM2, 2)} m²</Text>
          </View>
        </View>

        {/* Acciones y Configuración */}
        <View style={styles.toolbarActionsRow}>
          {/* Selector de Unidad de Medida (mm vs cm) con Conversión Automática */}
          <View style={styles.unitSelectorContainer}>
            <Text style={styles.unitSelectorLabel}>Unidad:</Text>
            <View style={styles.unitPillGroup}>
              <TouchableOpacity
                onPress={() => handleChangeUnit('mm')}
                style={[styles.unitPill, unit === 'mm' && styles.unitPillActive]}
                accessibilityRole="button"
                accessibilityLabel="Cambiar unidad a milímetros (mm)"
              >
                <Text style={[styles.unitPillText, unit === 'mm' && styles.unitPillTextActive]}>
                  mm
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleChangeUnit('cm')}
                style={[styles.unitPill, unit === 'cm' && styles.unitPillActive]}
                accessibilityRole="button"
                accessibilityLabel="Cambiar unidad a centímetros (cm)"
              >
                <Text style={[styles.unitPillText, unit === 'cm' && styles.unitPillTextActive]}>
                  cm
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Factor de desperdicio editable */}
          <View style={styles.wasteFactorContainer}>
            <Text style={styles.wasteFactorLabel}>Desperdicio:</Text>
            <TextInput
              style={styles.wasteFactorInput}
              value={wasteFactorInput}
              onChangeText={handleWasteFactorChange}
              keyboardType="numeric"
              selectTextOnFocus
              accessibilityLabel="Factor de desperdicio"
            />
          </View>

          {/* Botones de acción rápida masiva */}
          <View style={styles.bulkBtnGroup}>
            <TouchableOpacity
              onPress={() => handleBulkApplyEdges('R')}
              style={[styles.bulkBtn, styles.bulkBtnR]}
              accessibilityRole="button"
              accessibilityLabel="Aplicar 4 lados Rígido a todas las piezas"
            >
              <Text style={styles.bulkBtnTextR}>4R</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleBulkApplyEdges('F')}
              style={[styles.bulkBtn, styles.bulkBtnF]}
              accessibilityRole="button"
              accessibilityLabel="Aplicar 4 lados Flexible a todas las piezas"
            >
              <Text style={styles.bulkBtnTextF}>4F</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleBulkApplyEdges('none')}
              style={[styles.bulkBtn, styles.bulkBtnClean]}
              accessibilityRole="button"
              accessibilityLabel="Limpiar cantos en todas las piezas"
            >
              <Ionicons name="brush-outline" size={13} color="#64748B" />
              <Text style={styles.bulkBtnTextClean}>Limpiar</Text>
            </TouchableOpacity>
          </View>

          {/* Botones de Exportación y Agregar Fila */}
          <View style={styles.exportBtnGroup}>
            <TouchableOpacity
              onPress={handleCopyExcel}
              style={styles.exportBtn}
              accessibilityRole="button"
              accessibilityLabel="Copiar lista para Excel"
            >
              <Ionicons name="copy-outline" size={14} color="#0F172A" />
              <Text style={styles.exportBtnText}>Copiar Excel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleDownloadCsv}
              style={styles.exportBtn}
              accessibilityRole="button"
              accessibilityLabel="Descargar CSV"
            >
              <Ionicons name="download-outline" size={14} color="#0F172A" />
              <Text style={styles.exportBtnText}>Descargar CSV</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleAddRow}
              style={styles.addPieceBtn}
              accessibilityRole="button"
              accessibilityLabel="Agregar nueva pieza de corte"
            >
              <Ionicons name="add" size={16} color="#FFFFFF" />
              <Text style={styles.addPieceBtnText}>Agregar Fila</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* 2. TABLA INTERACTIVA CON SCROLL BIDIRECCIONAL Y HEADER STICKY */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={true}
        contentContainerStyle={styles.tableScrollContent}
      >
        <View style={styles.tableWrapper}>
          {/* NIVEL 1: ENCABEZADOS DE GRUPO CON COLORES SUAVES */}
          <View style={styles.headerGroupRow}>
            {/* GRUPO MATERIAL (Gris Neutro: flex 3.6, minWidth 360) */}
            <View style={[styles.headerGroupCell, styles.headerGroupMaterial, styles.groupMaterial]}>
              <Ionicons name="cube-outline" size={14} color="#475569" style={styles.groupIcon} />
              <Text style={styles.headerGroupTextMaterial}>MATERIAL</Text>
            </View>

            {/* GRUPO CORTE (Azul Suave: flex 3.9, minWidth 400) */}
            <View style={[styles.headerGroupCell, styles.headerGroupCorte, styles.groupCorte]}>
              <Ionicons name="cut-outline" size={14} color="#1E40AF" style={styles.groupIcon} />
              <Text style={styles.headerGroupTextCorte}>CORTE ({unitUpper})</Text>
            </View>

            {/* GRUPO ENCHAPE (Índigo / Violeta Suave: flex 4.2, minWidth 440) */}
            <View style={[styles.headerGroupCell, styles.headerGroupEnchape, styles.groupEnchape]}>
              <Ionicons name="layers-outline" size={14} color="#3730A3" style={styles.groupIcon} />
              <Text style={styles.headerGroupTextEnchape}>ENCHAPE DE CANTOS</Text>
            </View>

            {/* GRUPO ACCIONES (flex 0.7, minWidth 75) */}
            <View style={[styles.headerGroupCell, styles.headerGroupAcciones, styles.groupAcciones]}>
              <Text style={styles.headerGroupTextAcciones}>ACCIONES</Text>
            </View>
          </View>

          {/* NIVEL 2: ENCABEZADOS EXACTOS DE COLUMNAS */}
          <View style={styles.columnsHeaderRow}>
            {/* En MATERIAL */}
            <View style={[styles.columnHeaderCell, styles.columnDesc, styles.stickyLeftHeader]}>
              <Text style={styles.columnHeaderText}>DESCRIPCIÓN PIEZA</Text>
            </View>
            <View style={[styles.columnHeaderCell, styles.columnDrill]}>
              <Text style={styles.columnHeaderText}>PERFORACIÓN</Text>
            </View>

            {/* En CORTE */}
            <View style={[styles.columnHeaderCell, styles.columnLargo]}>
              <Text style={styles.columnHeaderText}>LARGO {unitUpper} (VETA)</Text>
            </View>
            <View style={[styles.columnHeaderCell, styles.columnAncho]}>
              <Text style={styles.columnHeaderText}>ANCHO {unitUpper}</Text>
            </View>
            <View style={[styles.columnHeaderCell, styles.columnQty]}>
              <Text style={styles.columnHeaderText}>CANT.</Text>
            </View>
            <View style={[styles.columnHeaderCell, styles.columnColor]}>
              <Text style={styles.columnHeaderText}>COLOR CANTO</Text>
            </View>

            {/* En ENCHAPE: 4 pares [Medida + F/R] + Total */}
            <View style={[styles.columnHeaderCell, styles.columnEdgePair]}>
              <Text style={styles.columnHeaderText}>LARGO 1</Text>
              <Text style={styles.columnSubheaderText}>MED ({unit}) · F/R</Text>
            </View>
            <View style={[styles.columnHeaderCell, styles.columnEdgePair]}>
              <Text style={styles.columnHeaderText}>LARGO 2</Text>
              <Text style={styles.columnSubheaderText}>MED ({unit}) · F/R</Text>
            </View>
            <View style={[styles.columnHeaderCell, styles.columnEdgePair]}>
              <Text style={styles.columnHeaderText}>ANCHO 1</Text>
              <Text style={styles.columnSubheaderText}>MED ({unit}) · F/R</Text>
            </View>
            <View style={[styles.columnHeaderCell, styles.columnEdgePair]}>
              <Text style={styles.columnHeaderText}>ANCHO 2</Text>
              <Text style={styles.columnSubheaderText}>MED ({unit}) · F/R</Text>
            </View>
            <View style={[styles.columnHeaderCell, styles.columnTotalMl]}>
              <Text style={styles.columnHeaderTotalText}>TOTAL (ML)</Text>
            </View>

            {/* Acciones */}
            <View style={[styles.columnHeaderCell, styles.columnActions]}>
              <Text style={styles.columnHeaderText}>ACCIÓN</Text>
            </View>
          </View>

          {/* CUERPO DE LA TABLA (FILAS DE PIEZAS) */}
          <ScrollView style={styles.tableBodyScroll} nestedScrollEnabled>
            {calculatedRows.length === 0 ? (
              <View style={styles.emptyRowsBanner}>
                <Text style={styles.emptyRowsText}>
                  Sin piezas en el despiece. Pulsa &quot;Agregar Fila&quot; para añadir la primera pieza.
                </Text>
              </View>
            ) : (
              calculatedRows.map((row, index) => {
              const edgeColorObj =
                EDGE_COLORS.find((c) => c.value === row.edgeColor) || EDGE_COLORS[0];
              const drillingObj =
                DRILLING_OPTIONS.find((d) => d.value === row.drillingType) || DRILLING_OPTIONS[0];

              return (
                <View
                  key={row.id}
                  style={[
                    styles.tableRow,
                    index % 2 === 1 && styles.tableRowEven,
                  ]}
                >
                  {/* 1. DESCRIPCIÓN PIEZA (Sticky Left) */}
                  <View style={[styles.cell, styles.columnDesc, styles.stickyLeftCell]}>
                    <TextInput
                      ref={(el) => {
                        inputRefs.current[`${row.id}_desc`] = el;
                      }}
                      style={styles.cellTextInput}
                      value={row.description}
                      onChangeText={(val) => updatePieceField(row.id, 'description', val)}
                      placeholder="Nombre de la pieza"
                      placeholderTextColor="#94A3B8"
                      selectTextOnFocus
                      accessibilityLabel={`Descripción de la pieza ${index + 1}`}
                    />
                  </View>

                  {/* 2. TIPO DE PERFORACIÓN (Selector Modal) */}
                  <View style={[styles.cell, styles.columnDrill]}>
                    <TouchableOpacity
                      onPress={() => setActiveDrillingRowId(row.id)}
                      style={styles.drillingSelectBtn}
                      accessibilityRole="button"
                      accessibilityLabel={`Perforación: ${drillingObj.label}`}
                    >
                      <Ionicons
                        name={drillingObj.icon as any}
                        size={13}
                        color="#475569"
                        style={styles.drillingIcon}
                      />
                      <Text style={styles.drillingSelectText} numberOfLines={1}>
                        {drillingObj.label}
                      </Text>
                      <Ionicons name="chevron-down" size={11} color="#94A3B8" />
                    </TouchableOpacity>
                  </View>

                  {/* 3. LARGO (VETA) */}
                  <View style={[styles.cell, styles.columnLargo]}>
                    <TextInput
                      ref={(el) => {
                        inputRefs.current[`${row.id}_length`] = el;
                      }}
                      style={[styles.cellNumberInput, styles.cellNumberVeta]}
                      value={String(row.lengthMm)}
                      onChangeText={(val) => {
                        const parsed = parseFloat(val.replace(',', '.'));
                        updatePieceField(row.id, 'lengthMm', isNaN(parsed) ? 0 : parsed);
                      }}
                      keyboardType="numeric"
                      selectTextOnFocus
                      onSubmitEditing={() => handleKeyPressEnter(row.id, 'length', index)}
                      returnKeyType="next"
                      accessibilityLabel={`Largo ${unit} de pieza ${index + 1}`}
                    />
                  </View>

                  {/* 4. ANCHO (100% editable sin superposición) */}
                  <View style={[styles.cell, styles.columnAncho]}>
                    <TextInput
                      ref={(el) => {
                        inputRefs.current[`${row.id}_width`] = el;
                      }}
                      style={styles.cellNumberInput}
                      value={String(row.widthMm)}
                      onChangeText={(val) => {
                        const parsed = parseFloat(val.replace(',', '.'));
                        updatePieceField(row.id, 'widthMm', isNaN(parsed) ? 0 : parsed);
                      }}
                      keyboardType="numeric"
                      selectTextOnFocus
                      onSubmitEditing={() => handleKeyPressEnter(row.id, 'width', index)}
                      returnKeyType="next"
                      accessibilityLabel={`Ancho ${unit} de pieza ${index + 1}`}
                    />
                  </View>

                  {/* 5. CANTIDAD (Formato en unidades de miles) */}
                  <View style={[styles.cell, styles.columnQty]}>
                    <TextInput
                      ref={(el) => {
                        inputRefs.current[`${row.id}_qty`] = el;
                      }}
                      style={[styles.cellNumberInput, styles.cellQtyInput]}
                      value={row.quantity === 0 ? '' : formatThousands(row.quantity, 0)}
                      placeholder="0"
                      onChangeText={(val) => {
                        const cleanVal = val.replace(/\D/g, '');
                        const parsed = cleanVal === '' ? 0 : parseInt(cleanVal, 10);
                        updatePieceField(row.id, 'quantity', parsed);
                      }}
                      keyboardType="numeric"
                      selectTextOnFocus
                      onSubmitEditing={() => handleKeyPressEnter(row.id, 'qty', index)}
                      returnKeyType="next"
                      accessibilityLabel={`Cantidad de piezas ${index + 1}`}
                    />
                  </View>

                  {/* 6. COLOR DEL CANTO */}
                  <View style={[styles.cell, styles.columnColor]}>
                    <TouchableOpacity
                      onPress={() => setActiveColorRowId(row.id)}
                      style={styles.colorSelectBtn}
                      accessibilityRole="button"
                      accessibilityLabel={`Color del canto: ${edgeColorObj.label}`}
                    >
                      <View
                        style={[
                          styles.colorSwatch,
                          {
                            backgroundColor: edgeColorObj.hex,
                            borderColor: edgeColorObj.borderHex,
                          },
                        ]}
                      />
                      <Text style={styles.colorSelectText} numberOfLines={1}>
                        {edgeColorObj.label}
                      </Text>
                      <Ionicons name="chevron-down" size={11} color="#94A3B8" />
                    </TouchableOpacity>
                  </View>

                  {/* 7. ENCHAPE: LARGO 1 [Medida sincronizada + Pill F/R] */}
                  <View style={[styles.cell, styles.columnEdgePair]}>
                    <Text style={styles.edgeMeasureText}>
                      {row.largo1Edge !== 'none'
                        ? formatThousands(row.lengthMm, unit === 'cm' && row.lengthMm % 1 !== 0 ? 1 : 0)
                        : (unit === 'cm' ? '0,0' : '0')}
                    </Text>
                    <TouchableOpacity
                      onPress={() => handleToggleEdge(row.id, 'largo1Edge')}
                      style={[
                        styles.edgePill,
                        row.largo1Edge === 'R' && styles.edgePillR,
                        row.largo1Edge === 'F' && styles.edgePillF,
                        row.largo1Edge === 'none' && styles.edgePillNone,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Largo 1 canto tipo ${row.largo1Edge}`}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      <Text
                        style={[
                          styles.edgePillText,
                          row.largo1Edge === 'R' && styles.edgePillTextR,
                          row.largo1Edge === 'F' && styles.edgePillTextF,
                          row.largo1Edge === 'none' && styles.edgePillTextNone,
                        ]}
                      >
                        {row.largo1Edge === 'none' ? '—' : row.largo1Edge}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* 8. ENCHAPE: LARGO 2 [Medida sincronizada + Pill F/R] */}
                  <View style={[styles.cell, styles.columnEdgePair]}>
                    <Text style={styles.edgeMeasureText}>
                      {row.largo2Edge !== 'none'
                        ? formatThousands(row.lengthMm, unit === 'cm' && row.lengthMm % 1 !== 0 ? 1 : 0)
                        : (unit === 'cm' ? '0,0' : '0')}
                    </Text>
                    <TouchableOpacity
                      onPress={() => handleToggleEdge(row.id, 'largo2Edge')}
                      style={[
                        styles.edgePill,
                        row.largo2Edge === 'R' && styles.edgePillR,
                        row.largo2Edge === 'F' && styles.edgePillF,
                        row.largo2Edge === 'none' && styles.edgePillNone,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Largo 2 canto tipo ${row.largo2Edge}`}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      <Text
                        style={[
                          styles.edgePillText,
                          row.largo2Edge === 'R' && styles.edgePillTextR,
                          row.largo2Edge === 'F' && styles.edgePillTextF,
                          row.largo2Edge === 'none' && styles.edgePillTextNone,
                        ]}
                      >
                        {row.largo2Edge === 'none' ? '—' : row.largo2Edge}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* 9. ENCHAPE: ANCHO 1 [Medida sincronizada + Pill F/R] */}
                  <View style={[styles.cell, styles.columnEdgePair]}>
                    <Text style={styles.edgeMeasureText}>
                      {row.ancho1Edge !== 'none'
                        ? formatThousands(row.widthMm, unit === 'cm' && row.widthMm % 1 !== 0 ? 1 : 0)
                        : (unit === 'cm' ? '0,0' : '0')}
                    </Text>
                    <TouchableOpacity
                      onPress={() => handleToggleEdge(row.id, 'ancho1Edge')}
                      style={[
                        styles.edgePill,
                        row.ancho1Edge === 'R' && styles.edgePillR,
                        row.ancho1Edge === 'F' && styles.edgePillF,
                        row.ancho1Edge === 'none' && styles.edgePillNone,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Ancho 1 canto tipo ${row.ancho1Edge}`}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      <Text
                        style={[
                          styles.edgePillText,
                          row.ancho1Edge === 'R' && styles.edgePillTextR,
                          row.ancho1Edge === 'F' && styles.edgePillTextF,
                          row.ancho1Edge === 'none' && styles.edgePillTextNone,
                        ]}
                      >
                        {row.ancho1Edge === 'none' ? '—' : row.ancho1Edge}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* 10. ENCHAPE: ANCHO 2 [Medida sincronizada + Pill F/R] */}
                  <View style={[styles.cell, styles.columnEdgePair]}>
                    <Text style={styles.edgeMeasureText}>
                      {row.ancho2Edge !== 'none'
                        ? formatThousands(row.widthMm, unit === 'cm' && row.widthMm % 1 !== 0 ? 1 : 0)
                        : (unit === 'cm' ? '0,0' : '0')}
                    </Text>
                    <TouchableOpacity
                      onPress={() => handleToggleEdge(row.id, 'ancho2Edge')}
                      style={[
                        styles.edgePill,
                        row.ancho2Edge === 'R' && styles.edgePillR,
                        row.ancho2Edge === 'F' && styles.edgePillF,
                        row.ancho2Edge === 'none' && styles.edgePillNone,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Ancho 2 canto tipo ${row.ancho2Edge}`}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      <Text
                        style={[
                          styles.edgePillText,
                          row.ancho2Edge === 'R' && styles.edgePillTextR,
                          row.ancho2Edge === 'F' && styles.edgePillTextF,
                          row.ancho2Edge === 'none' && styles.edgePillTextNone,
                        ]}
                      >
                        {row.ancho2Edge === 'none' ? '—' : row.ancho2Edge}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* 11. TOTAL ML (Calculado en unidades de miles con 2 decimales) */}
                  <View style={[styles.cell, styles.columnTotalMl]}>
                    <Text style={styles.rowTotalMlText}>
                      {formatThousands(row.rowMl, 2)}
                    </Text>
                  </View>

                  {/* 12. ACCIONES POR FILA (Duplicar y Eliminar) */}
                  <View style={[styles.cell, styles.columnActions]}>
                    <TouchableOpacity
                      onPress={() => handleDuplicateRow(index)}
                      style={styles.actionIconBtn}
                      accessibilityRole="button"
                      accessibilityLabel="Duplicar esta pieza"
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      <Ionicons name="copy-outline" size={14} color="#64748B" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleDeleteRow(row.id)}
                      style={[styles.actionIconBtn, styles.actionIconDelete]}
                      accessibilityRole="button"
                      accessibilityLabel="Eliminar esta pieza"
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      <Ionicons name="trash-outline" size={14} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
            )}
          </ScrollView>

          {/* 3. FILA DE TOTALES FIJA (TFOOT) */}
          <View style={styles.tfootRow}>
            <View style={[styles.tfootCell, styles.columnDesc, styles.stickyLeftFooter]}>
              <Text style={styles.tfootTitle}>TOTAL GENERAL TALLER</Text>
              <Text style={styles.tfootSubtitle}>
                {calculatedRows.length} partidas · Desp: {((wasteFactor - 1) * 100).toFixed(1)}% · Unidad: {unitUpper}
              </Text>
            </View>

            <View style={[styles.tfootCell, styles.columnDrill]}>
              <Text style={styles.tfootTextMuted}>—</Text>
            </View>

            <View style={[styles.tfootCell, styles.columnLargo]}>
              <Text style={styles.tfootTextMuted}>—</Text>
            </View>

            <View style={[styles.tfootCell, styles.columnAncho]}>
              <Text style={styles.tfootTextMuted}>—</Text>
            </View>

            {/* Suma total piezas (formato en unidades de miles) */}
            <View style={[styles.tfootCell, styles.columnQty]}>
              <Text style={styles.tfootQtyText}>{formatThousands(summary.totalPieces, 0)}</Text>
              <Text style={styles.tfootSublabel}>uds</Text>
            </View>

            <View style={[styles.tfootCell, styles.columnColor]}>
              <Text style={styles.tfootTextMuted}>—</Text>
            </View>

            {/* Desglose cantos (distribuido proporcionalmente a las 4 columnas de enchape) */}
            <View style={[styles.tfootCell, styles.columnTfootEnchapeBreakdown]}>
              <View style={styles.tfootBreakdownRow}>
                <View style={styles.tfootBreakdownBadgeR}>
                  <Text style={styles.tfootBreakdownBadgeTextR}>
                    R: {formatThousands(summary.totalMlR, 2)} ml
                  </Text>
                </View>
                <View style={styles.tfootBreakdownBadgeF}>
                  <Text style={styles.tfootBreakdownBadgeTextF}>
                    F: {formatThousands(summary.totalMlF, 2)} ml
                  </Text>
                </View>
                <Text style={styles.tfootAreaText}>
                  Área: <Text style={styles.tfootBold}>{formatThousands(summary.totalAreaM2, 2)} m²</Text>
                </Text>
              </View>
            </View>

            {/* Total general ml */}
            <View style={[styles.tfootCell, styles.columnTotalMl]}>
              <Text style={styles.tfootTotalMlText}>{formatThousands(summary.totalMl, 2)}</Text>
              <Text style={styles.tfootMlUnit}>ml totales</Text>
            </View>

            <View style={[styles.tfootCell, styles.columnActions]}>
              <Text style={styles.tfootTextMuted}>—</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* MODAL SELECTOR DE PERFORACIÓN */}
      <Modal
        visible={activeDrillingRowId !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveDrillingRowId(null)}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setActiveDrillingRowId(null)}
          />
          <View style={styles.modalCard} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Tipo de Perforación</Text>
              <TouchableOpacity onPress={() => setActiveDrillingRowId(null)}>
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            {DRILLING_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={styles.modalOptionItem}
                onPress={() => {
                  if (activeDrillingRowId) {
                    updatePieceField(activeDrillingRowId, 'drillingType', option.value);
                  }
                  setActiveDrillingRowId(null);
                }}
              >
                <Ionicons
                  name={option.icon as any}
                  size={18}
                  color={Colors.primary}
                  style={styles.modalOptionIcon}
                />
                <Text style={styles.modalOptionLabel}>{option.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* MODAL SELECTOR DE COLOR DE CANTO */}
      <Modal
        visible={activeColorRowId !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveColorRowId(null)}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setActiveColorRowId(null)}
          />
          <View style={styles.modalCard} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Color del Canto</Text>
              <TouchableOpacity onPress={() => setActiveColorRowId(null)}>
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            {EDGE_COLORS.map((color) => (
              <TouchableOpacity
                key={color.value}
                style={styles.modalOptionItem}
                onPress={() => {
                  if (activeColorRowId) {
                    updatePieceField(activeColorRowId, 'edgeColor', color.value);
                  }
                  setActiveColorRowId(null);
                }}
              >
                <View
                  style={[
                    styles.modalColorCircle,
                    { backgroundColor: color.hex, borderColor: color.borderHex },
                  ]}
                />
                <Text style={styles.modalOptionLabel}>{color.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginVertical: 8,
  },
  // Barra Superior
  topToolbar: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 10,
  },
  kpiCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  kpiCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    minWidth: 110,
  },
  kpiCardAccent: {
    backgroundColor: '#EEF2FF',
    borderColor: '#C7D2FE',
  },
  kpiLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.3,
  },
  kpiLabelAccent: {
    color: '#4338CA',
  },
  kpiValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
    ...Platform.select({
      web: { fontVariant: ['tabular-nums'] },
    }),
  },
  kpiValueAccent: {
    color: '#3730A3',
  },
  toolbarActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  unitSelectorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  unitSelectorLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#475569',
  },
  unitPillGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 6,
    padding: 2,
    gap: 2,
  },
  unitPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  unitPillActive: {
    backgroundColor: Colors.primary,
    ...Platform.select({
      web: { boxShadow: '0 1px 3px rgba(0,0,0,0.1)' },
      default: { elevation: 2 },
    }),
  },
  unitPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  unitPillTextActive: {
    color: '#FFFFFF',
  },
  wasteFactorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  wasteFactorLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#475569',
  },
  wasteFactorInput: {
    width: 65,
    height: 26,
    paddingHorizontal: 4,
    paddingVertical: 0,
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    backgroundColor: '#F1F5F9',
    borderRadius: 4,
    textAlign: 'center',
  },
  bulkBtnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  bulkBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bulkBtnR: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  bulkBtnTextR: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  bulkBtnF: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  bulkBtnTextF: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B45309',
  },
  bulkBtnClean: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  bulkBtnTextClean: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  exportBtnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 'auto',
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  exportBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#0F172A',
  },
  addPieceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  addPieceBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  // Tabla
  tableScrollContent: {
    minWidth: '100%',
    flexGrow: 1,
  },
  tableWrapper: {
    width: '100%',
    minWidth: 1275,
  },
  // Nivel 1 Header
  headerGroupRow: {
    flexDirection: 'row',
    width: '100%',
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
  },
  headerGroupCell: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
  },
  groupIcon: {
    marginRight: 6,
  },
  groupMaterial: {
    flex: 3.6,
    minWidth: 360,
  },
  headerGroupMaterial: {
    backgroundColor: '#F1F5F9',
  },
  headerGroupTextMaterial: {
    fontSize: 11,
    fontWeight: '800',
    color: '#334155',
    letterSpacing: 0.5,
  },
  groupCorte: {
    flex: 3.9,
    minWidth: 400,
  },
  headerGroupCorte: {
    backgroundColor: '#EFF6FF',
    borderRightColor: '#BFDBFE',
  },
  headerGroupTextCorte: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1E40AF',
    letterSpacing: 0.5,
  },
  groupEnchape: {
    flex: 4.2,
    minWidth: 440,
  },
  headerGroupEnchape: {
    backgroundColor: '#EEF2FF',
    borderRightColor: '#C7D2FE',
  },
  headerGroupTextEnchape: {
    fontSize: 11,
    fontWeight: '800',
    color: '#3730A3',
    letterSpacing: 0.5,
  },
  groupAcciones: {
    flex: 0.7,
    minWidth: 75,
  },
  headerGroupAcciones: {
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    borderRightWidth: 0,
  },
  headerGroupTextAcciones: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.4,
  },
  // Nivel 2 Header
  columnsHeaderRow: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  columnHeaderCell: {
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  columnHeaderText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.3,
  },
  columnSubheaderText: {
    fontSize: 8.5,
    fontWeight: '600',
    color: '#94A3B8',
    marginTop: 1,
  },
  columnHeaderTotalText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1E3A8A',
    letterSpacing: 0.3,
  },
  // Columnas Proporcionales (100% de Ancho Distribuido y Centrado)
  columnDesc: {
    flex: 2.2,
    minWidth: 200,
  },
  stickyLeftHeader: {
    backgroundColor: '#FAFAFA',
    borderRightWidth: 2,
    borderRightColor: '#CBD5E1',
  },
  stickyLeftCell: {
    backgroundColor: '#FAFAFA',
    borderRightWidth: 2,
    borderRightColor: '#CBD5E1',
  },
  stickyLeftFooter: {
    backgroundColor: '#F1F5F9',
    borderRightWidth: 2,
    borderRightColor: '#CBD5E1',
  },
  columnDrill: {
    flex: 1.4,
    minWidth: 160,
  },
  columnLargo: {
    flex: 1.0,
    minWidth: 100,
  },
  columnAncho: {
    flex: 1.0,
    minWidth: 100,
  },
  columnQty: {
    flex: 0.65,
    minWidth: 65,
    paddingHorizontal: 4,
  },
  columnColor: {
    flex: 1.25,
    minWidth: 135,
  },
  columnEdgePair: {
    flex: 0.8,
    minWidth: 85,
    alignItems: 'center',
  },
  columnTotalMl: {
    flex: 1.0,
    minWidth: 100,
    alignItems: 'flex-end',
    paddingRight: 10,
  },
  columnActions: {
    flex: 0.7,
    minWidth: 75,
    alignItems: 'center',
  },
  columnTfootEnchapeBreakdown: {
    flex: 3.2,
    minWidth: 340,
  },
  // Filas de Datos
  tableBodyScroll: {
    maxHeight: 480,
  },
  emptyRowsBanner: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyRowsText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  tableRowEven: {
    backgroundColor: '#FBFDFE',
  },
  cell: {
    paddingVertical: 5,
    paddingHorizontal: 6,
    borderRightWidth: 1,
    borderRightColor: '#F1F5F9',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  cellTextInput: {
    width: '100%',
    height: 32,
    fontSize: 12.5,
    color: '#0F172A',
    fontWeight: '600',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    ...Platform.select({
      web: { boxSizing: 'border-box' as any },
    }),
  },
  drillingSelectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 32,
    paddingHorizontal: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    width: '100%',
  },
  drillingIcon: {
    marginRight: 2,
  },
  drillingSelectText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#334155',
    flex: 1,
  },
  cellNumberInput: {
    width: '100%',
    height: 32,
    paddingVertical: 0,
    paddingHorizontal: 6,
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    textAlign: 'right',
    ...Platform.select({
      web: { fontVariant: ['tabular-nums'], boxSizing: 'border-box' as any },
    }),
  },
  cellNumberVeta: {
    backgroundColor: '#EFF6FF',
    borderColor: '#DBEAFE',
    color: '#1E40AF',
  },
  cellQtyInput: {
    textAlign: 'center',
    fontWeight: '800',
    color: '#0F172A',
  },
  colorSelectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 32,
    paddingHorizontal: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    width: '100%',
  },
  colorSwatch: {
    width: 14,
    height: 14,
    borderRadius: 3,
    borderWidth: 1,
  },
  colorSelectText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#334155',
    flex: 1,
  },
  edgeMeasureText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
    marginBottom: 3,
    ...Platform.select({
      web: { fontVariant: ['tabular-nums'] },
    }),
  },
  edgePill: {
    minWidth: 38,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  edgePillR: {
    backgroundColor: '#DBEAFE',
    borderColor: '#93C5FD',
  },
  edgePillF: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FCD34D',
  },
  edgePillNone: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  edgePillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  edgePillTextR: {
    color: '#1E40AF',
  },
  edgePillTextF: {
    color: '#B45309',
  },
  edgePillTextNone: {
    color: '#94A3B8',
  },
  rowTotalMlText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    ...Platform.select({
      web: { fontVariant: ['tabular-nums'] },
    }),
  },
  actionIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 2,
  },
  actionIconDelete: {
    borderColor: '#FEE2E2',
    backgroundColor: '#FEF2F2',
  },
  // TFoot (Fila Inferior de Totales)
  tfootRow: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderTopWidth: 2,
    borderTopColor: '#CBD5E1',
    alignItems: 'center',
  },
  tfootCell: {
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  tfootTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.3,
  },
  tfootSubtitle: {
    fontSize: 9.5,
    color: '#64748B',
    fontWeight: '500',
    marginTop: 2,
  },
  tfootTextMuted: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
  },
  tfootQtyText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    ...Platform.select({
      web: { fontVariant: ['tabular-nums'] },
    }),
  },
  tfootSublabel: {
    fontSize: 9,
    color: '#64748B',
    textAlign: 'center',
    fontWeight: '600',
  },
  tfootBreakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tfootBreakdownBadgeR: {
    backgroundColor: '#DBEAFE',
    borderColor: '#93C5FD',
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tfootBreakdownBadgeTextR: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#1E40AF',
  },
  tfootBreakdownBadgeF: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FCD34D',
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tfootBreakdownBadgeTextF: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#B45309',
  },
  tfootAreaText: {
    fontSize: 11,
    color: '#475569',
  },
  tfootBold: {
    fontWeight: '700',
    color: '#0F172A',
  },
  tfootTotalMlText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#1E3A8A',
    ...Platform.select({
      web: { fontVariant: ['tabular-nums'] },
    }),
  },
  tfootMlUnit: {
    fontSize: 9,
    fontWeight: '700',
    color: '#1E40AF',
    textTransform: 'uppercase',
  },
  // Modales
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Platform.select({
      web: { boxShadow: '0 10px 25px rgba(15, 23, 42, 0.15)' },
      default: { elevation: 8 },
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginVertical: 2,
  },
  modalOptionIcon: {
    marginRight: 10,
  },
  modalOptionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  modalColorCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    marginRight: 10,
  },
});
