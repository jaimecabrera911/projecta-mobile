// src/features/crm/hooks/use-kanban-native-drag.ts
// Arrastre táctil (iOS/Android) de tarjetas del Kanban CRM entre columnas.
// Calcula la columna bajo el dedo (coordenadas de ventana), mueve la tarjeta "fantasma"
// y hace auto-scroll horizontal del tablero cuando el dedo se acerca a los bordes.
import { type ComponentRef, useCallback, useEffect, useMemo, useRef } from 'react';
import { Dimensions, type NativeScrollEvent, type NativeSyntheticEvent, ScrollView, View } from 'react-native';

type ViewHandle = ComponentRef<typeof View>;
type ScrollHandle = ComponentRef<typeof ScrollView>;
import { useSharedValue } from 'react-native-reanimated';
import type { LeadStage } from '@/stores/lead-store';

const EDGE_PX = 56;
const SCROLL_STEP_PX = 14;
const SCROLL_TICK_MS = 16;

interface ColumnRect {
  stage: LeadStage;
  x: number;
  width: number;
}

export interface NativeDragHandlers {
  start: (leadId: string, x: number, y: number) => void;
  move: (x: number, y: number) => void;
  /** success=false cuando el gesto se cancela (no se suelta sobre una columna). */
  end: (success: boolean) => void;
}

interface Options {
  onStart: (leadId: string) => void;
  onHoverStage: (stage: LeadStage | null) => void;
  onDrop: (leadId: string, stage: LeadStage) => void;
  onCancel: () => void;
}

function measureInWindow(view: ViewHandle | null): Promise<{ x: number; y: number; width: number } | null> {
  return new Promise((resolve) => {
    if (!view) return resolve(null);
    view.measureInWindow((x, y, width) => resolve({ x, y, width }));
  });
}

export function useKanbanNativeDrag(options: Options) {
  // Callbacks estables: el gesto de cada tarjeta no debe recrearse en pleno arrastre.
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const boardView = useRef<ScrollHandle | null>(null);
  const overlayView = useRef<ViewHandle | null>(null);
  const attachBoard = useCallback((node: ScrollHandle | null) => {
    boardView.current = node;
  }, []);
  const attachOverlay = useCallback((node: ViewHandle | null) => {
    overlayView.current = node;
  }, []);
  const columnViews = useRef<Partial<Record<LeadStage, ViewHandle | null>>>({});

  const scrollX = useRef(0);
  const scrollXAtMeasure = useRef(0);
  const maxScrollX = useRef(0);
  const rects = useRef<ColumnRect[]>([]);
  const overlayOrigin = useRef({ x: 0, y: 0 });
  const pointer = useRef({ x: 0, y: 0 });
  const hovered = useRef<LeadStage | null>(null);
  const dragLeadId = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const ghostX = useSharedValue(0);
  const ghostY = useSharedValue(0);
  const ghostOpacity = useSharedValue(0);

  const stopAutoScroll = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);

  const stageAt = useCallback((x: number): LeadStage | null => {
    const shift = scrollX.current - scrollXAtMeasure.current;
    for (const r of rects.current) {
      const left = r.x - shift;
      if (x >= left && x <= left + r.width) return r.stage;
    }
    return null;
  }, []);

  const refreshHover = useCallback(() => {
    const next = stageAt(pointer.current.x);
    if (next !== hovered.current) {
      hovered.current = next;
      optionsRef.current.onHoverStage(next);
    }
  }, [stageAt]);

  const startAutoScroll = useCallback(() => {
    stopAutoScroll();
    timer.current = setInterval(() => {
      const screenW = Dimensions.get('window').width;
      let dir = 0;
      if (pointer.current.x < EDGE_PX) dir = -1;
      else if (pointer.current.x > screenW - EDGE_PX) dir = 1;
      if (dir === 0) return;
      const next = Math.max(0, Math.min(maxScrollX.current, scrollX.current + dir * SCROLL_STEP_PX));
      if (next === scrollX.current) return;
      scrollX.current = next;
      boardView.current?.scrollTo({ x: next, animated: false });
      refreshHover();
    }, SCROLL_TICK_MS);
  }, [refreshHover, stopAutoScroll]);

  useEffect(() => stopAutoScroll, [stopAutoScroll]);

  const placeGhost = useCallback(
    (x: number, y: number) => {
      ghostX.set(x - overlayOrigin.current.x);
      ghostY.set(y - overlayOrigin.current.y);
    },
    [ghostX, ghostY]
  );

  const start = useCallback(
    async (leadId: string, x: number, y: number) => {
      dragLeadId.current = leadId;
      pointer.current = { x, y };
      optionsRef.current.onStart(leadId);
      const [overlay, ...cols] = await Promise.all([
        measureInWindow(overlayView.current),
        ...Object.entries(columnViews.current).map(async ([stage, view]) => {
          const m = await measureInWindow(view ?? null);
          return m ? ({ stage: stage as LeadStage, x: m.x, width: m.width } satisfies ColumnRect) : null;
        }),
      ]);
      // El gesto pudo terminar mientras se medía.
      if (dragLeadId.current !== leadId) return;
      overlayOrigin.current = { x: overlay?.x ?? 0, y: overlay?.y ?? 0 };
      rects.current = cols.filter((c): c is ColumnRect => c !== null);
      scrollXAtMeasure.current = scrollX.current;
      placeGhost(pointer.current.x, pointer.current.y);
      ghostOpacity.set(1);
      refreshHover();
      startAutoScroll();
    },
    [ghostOpacity, placeGhost, refreshHover, startAutoScroll]
  );

  const move = useCallback(
    (x: number, y: number) => {
      if (!dragLeadId.current) return;
      pointer.current = { x, y };
      placeGhost(x, y);
      refreshHover();
    },
    [placeGhost, refreshHover]
  );

  const end = useCallback(
    (success: boolean) => {
      const leadId = dragLeadId.current;
      if (!leadId) return;
      const stage = hovered.current;
      dragLeadId.current = null;
      hovered.current = null;
      stopAutoScroll();
      ghostOpacity.set(0);
      optionsRef.current.onHoverStage(null);
      if (success && stage) optionsRef.current.onDrop(leadId, stage);
      else optionsRef.current.onCancel();
    },
    [ghostOpacity, stopAutoScroll]
  );

  const onBoardScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollX.current = e.nativeEvent.contentOffset.x;
  }, []);

  const onBoardContentSizeChange = useCallback((contentWidth: number) => {
    maxScrollX.current = Math.max(0, contentWidth - Dimensions.get('window').width);
  }, []);

  const columnRefSetters = useRef<Partial<Record<LeadStage, (view: ViewHandle | null) => void>>>({});
  const attachColumn = useCallback((stage: LeadStage) => {
    columnRefSetters.current[stage] ??= (view: ViewHandle | null) => {
      columnViews.current[stage] = view;
    };
    return columnRefSetters.current[stage] as (view: ViewHandle | null) => void;
  }, []);

  const handlers = useMemo<NativeDragHandlers>(
    () => ({ start: (id, x, y) => void start(id, x, y), move, end }),
    [start, move, end]
  );

  return {
    attachBoard,
    attachOverlay,
    attachColumn,
    onBoardScroll,
    onBoardContentSizeChange,
    ghost: { x: ghostX, y: ghostY, opacity: ghostOpacity },
    handlers,
  };
}
