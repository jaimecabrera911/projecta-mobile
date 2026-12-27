// Mapa nativo (MapLibre) con marcadores. Requiere una compilación de desarrollo: Expo Go no trae el módulo.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { MAP_STYLE_URL } from '@/lib/map-config';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import { boundsOf, type PointsMapProps } from './types';

const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// Se carga bajo demanda: importarlo en Expo Go cerraría la pantalla.
const maplibre = inExpoGo ? null : (require('@maplibre/maplibre-react-native') as typeof import('@maplibre/maplibre-react-native'));

export function PointsMap({ points, focusId, testID }: PointsMapProps) {
  const focus = points.find((p) => p.id === focusId) ?? points[0];
  if (!maplibre) {
    return (
      <View style={styles.fallback} testID={`${testID}-unavailable`}>
        <Text style={styles.message}>El mapa no está disponible en Expo Go. Abre la app instalada o la compilación de desarrollo.</Text>
      </View>
    );
  }
  const { Map, Camera, Marker } = maplibre;
  return (
    <View style={styles.map} testID={testID}>
      <Map style={styles.map} mapStyle={MAP_STYLE_URL}>
        <Camera
          key={focusId ?? 'all'}
          initialViewState={
            !focusId && points.length > 1
              ? { bounds: boundsOf(points), padding: { top: 48, right: 48, bottom: 48, left: 48 } }
              : { center: [focus.lng, focus.lat], zoom: 16 }
          }
        />
        {points.map((p) => (
          <Marker key={p.id} id={p.id} lngLat={[p.lng, p.lat]}>
            <View style={[styles.pin, { backgroundColor: p.color }]} accessibilityLabel={p.label} />
          </Marker>
        ))}
      </Map>
    </View>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  pin: { width: 24, height: 24, borderRadius: 12, borderWidth: 3, borderColor: Colors.surface },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg, backgroundColor: Colors.surfaceSubtle },
  message: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center' },
});
