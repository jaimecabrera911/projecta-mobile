export interface MapPoint {
  id: string;
  label: string;
  lat: number;
  lng: number;
  color: string;
}

export interface PointsMapProps {
  points: MapPoint[];
  /** Punto en el que se centra el mapa; sin él se encuadran todos. */
  focusId?: string;
  testID: string;
}

/** [oeste, sur, este, norte] que contiene todos los puntos. */
export const boundsOf = (points: MapPoint[]): [number, number, number, number] => [
  Math.min(...points.map((p) => p.lng)),
  Math.min(...points.map((p) => p.lat)),
  Math.max(...points.map((p) => p.lng)),
  Math.max(...points.map((p) => p.lat)),
];
