// src/features/budgets/components/SignaturePad.tsx
// Lienzo de firma manuscrita con mouse (web) o dedo (iOS/Android). Entrega la firma como SVG data URI.
import React, { useState } from 'react';
import { PanResponder, Platform, StyleSheet, Text, TouchableOpacity, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { strokesToSvg, svgToDataUri, type SignaturePoint } from '../utils-signature';

export interface SignaturePadProps {
  /** Data URI SVG de la firma, o null si el lienzo queda vacío. */
  onChange: (dataUri: string | null) => void;
  /** Avisa si hay un trazo en curso, para bloquear el scroll del contenedor. */
  onDrawingChange?: (drawing: boolean) => void;
  height?: number;
  testID?: string;
}

const toPath = (points: SignaturePoint[]) =>
  points.length === 1
    ? `M${points[0].x} ${points[0].y}h0.1`
    : `M${points[0].x} ${points[0].y}` + points.slice(1).map((p) => `L${p.x} ${p.y}`).join('');

interface PadState {
  strokes: SignaturePoint[][];
  current: SignaturePoint[];
  origin: SignaturePoint;
  size: { width: number; height: number };
  onChange: (dataUri: string | null) => void;
  onDrawingChange?: (drawing: boolean) => void;
  setStrokes: (s: SignaturePoint[][]) => void;
  setCurrent: (s: SignaturePoint[]) => void;
}

function resetPad(state: PadState) {
  state.strokes = [];
  state.current = [];
}

function setPadSize(state: PadState, width: number, height: number) {
  state.size = { width, height };
}

/** Responder fuera del componente: recibe el estado mutable por referencia y no lee refs durante el render. */
function createPadResponder(state: PadState) {
  return PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onStartShouldSetPanResponderCapture: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (evt) => {
      state.onDrawingChange?.(true);
      state.origin = { x: evt.nativeEvent.locationX, y: evt.nativeEvent.locationY };
      state.current = [state.origin];
      state.setCurrent(state.current);
    },
    onPanResponderMove: (_evt, g) => {
      const p = { x: state.origin.x + g.dx, y: state.origin.y + g.dy };
      const last = state.current[state.current.length - 1];
      if (last && Math.abs(last.x - p.x) < 1 && Math.abs(last.y - p.y) < 1) return;
      state.current = [...state.current, p];
      state.setCurrent(state.current);
    },
    onPanResponderRelease: () => {
      state.onDrawingChange?.(false);
      if (state.current.length === 0) return;
      state.strokes = [...state.strokes, state.current];
      state.current = [];
      state.setStrokes(state.strokes);
      state.setCurrent([]);
      state.onChange(svgToDataUri(strokesToSvg(state.strokes, state.size.width, state.size.height)));
    },
    onPanResponderTerminate: () => state.onDrawingChange?.(false),
  });
}

export function SignaturePad({ onChange, onDrawingChange, height = 180, testID = 'signature-pad' }: SignaturePadProps) {
  const [strokes, setStrokes] = useState<SignaturePoint[][]>([]);
  const [current, setCurrent] = useState<SignaturePoint[]>([]);
  const [, setWidth] = useState(300);
  const [pad] = useState<PadState>(() => ({
    strokes: [],
    current: [],
    origin: { x: 0, y: 0 },
    size: { width: 300, height },
    onChange,
    onDrawingChange,
    setStrokes,
    setCurrent,
  }));
  const [panResponder] = useState(() => createPadResponder(pad));

  const clear = () => {
    resetPad(pad);
    setStrokes([]);
    setCurrent([]);
    onChange(null);
  };

  const empty = strokes.length === 0 && current.length === 0;

  return (
    <View testID={testID}>
      <View
        style={[styles.canvas, { height }, Platform.OS === 'web' && ({ touchAction: 'none', userSelect: 'none' } as object)]}
        onLayout={(e: LayoutChangeEvent) => {
          const w = e.nativeEvent.layout.width;
          setPadSize(pad, w, height);
          setWidth(w);
        }}
        accessibilityLabel="Lienzo de firma. Dibuja con el dedo o el mouse."
        {...panResponder.panHandlers}
        testID={`${testID}-canvas`}
      >
        <Svg width="100%" height="100%" pointerEvents="none">
          {[...strokes, ...(current.length ? [current] : [])].map((s, i) => (
            <Path
              key={i}
              d={toPath(s)}
              stroke="#0F172A"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ))}
        </Svg>
        {empty && (
          <View style={styles.placeholder} pointerEvents="none">
            <Ionicons name="pencil" size={22} color={Colors.textMuted} />
            <Text style={styles.placeholderText}>
              {Platform.OS === 'web' ? 'Firma aquí con el mouse o el dedo' : 'Firma aquí con el dedo'}
            </Text>
          </View>
        )}
        <View style={styles.baseline} pointerEvents="none" />
      </View>
      <TouchableOpacity
        onPress={clear}
        disabled={empty}
        style={[styles.clearBtn, empty && { opacity: 0.4 }]}
        accessibilityRole="button"
        accessibilityLabel="Borrar firma"
        testID={`${testID}-clear-btn`}
      >
        <Ionicons name="refresh" size={16} color={Colors.primary} />
        <Text style={styles.clearText}>Borrar y volver a firmar</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  placeholder: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: Spacing.xs },
  placeholderText: { ...Typography.caption, color: Colors.textMuted },
  baseline: { position: 'absolute', left: 16, right: 16, bottom: 36, height: 1, backgroundColor: Colors.border },
  clearBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  clearText: { ...Typography.caption, color: Colors.primary, fontWeight: '700' },
});
