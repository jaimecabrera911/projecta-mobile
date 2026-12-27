// Mapa web (MapLibre GL) con marcadores. La librería va empaquetada con la app, sin CDN.
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type HostInstance } from 'react-native';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MAP_STYLE_URL } from '@/lib/map-config';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import { boundsOf, type PointsMapProps } from './types';

export function PointsMap({ points, focusId, testID }: PointsMapProps) {
  const container = useRef<HostInstance>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let disposed = false;
    let remove: (() => void) | undefined;
    // Carga diferida: la librería necesita `window` y no debe evaluarse en el render estático.
    import('maplibre-gl')
      .then((module) => {
        const element = container.current as unknown as HTMLElement | null;
        if (disposed || !element) return;
        const maplibregl = module.default ?? module;
        const focus = points.find((p) => p.id === focusId) ?? points[0];
        const map = new maplibregl.Map({ container: element, style: MAP_STYLE_URL, center: [focus.lng, focus.lat], zoom: 16 });
        if (!focusId && points.length > 1) map.fitBounds(boundsOf(points), { padding: 48, maxZoom: 16, animate: false });
        map.addControl(new maplibregl.NavigationControl(), 'top-right');
        for (const p of points) {
          new maplibregl.Marker({ color: p.color }).setLngLat([p.lng, p.lat]).setPopup(new maplibregl.Popup().setText(p.label)).addTo(map);
        }
        remove = () => map.remove();
      })
      .catch(() => setFailed(true));
    return () => {
      disposed = true;
      remove?.();
    };
  }, [points, focusId]);

  return (
    <View style={styles.wrap} testID={testID}>
      {failed && <Text style={styles.message}>No se pudo cargar el mapa. Revisa la conexión.</Text>}
      <View ref={container} style={styles.map} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  map: { flex: 1 },
  message: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center', padding: Spacing.md },
});
