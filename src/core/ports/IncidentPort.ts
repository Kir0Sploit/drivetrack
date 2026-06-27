/**
 * PORT: Road incidents (traffic lights, accidents, roadblocks, potholes, floods,
 * construction, closures, hazards).
 *
 * No browser-accessible provider supplies this data today, so the only concrete
 * implementation in v1 is a NullIncidentProvider that returns nothing and
 * reports the layer as unavailable. This keeps us honest (no fabricated data)
 * while leaving the seam for a real provider or crowdsourcing backend later.
 */

import type { LatLng } from './MapPort';

export type IncidentKind =
  | 'traffic_light'
  | 'accident'
  | 'roadblock'
  | 'pothole'
  | 'flood'
  | 'construction'
  | 'road_closure'
  | 'hazard'
  | 'heavy_traffic';

export interface Incident {
  readonly id: string;
  readonly kind: IncidentKind;
  readonly location: LatLng;
  readonly reportedAt: number;
  readonly source: string;
}

export interface IncidentLayerStatus {
  readonly kind: IncidentKind;
  readonly available: boolean;
  readonly reason?: string;
}

export interface IncidentPort {
  layerStatus(): IncidentLayerStatus[];
  /** Returns [] when no provider is configured. Never fabricates incidents. */
  query(bounds: { sw: LatLng; ne: LatLng }): Promise<Incident[]>;
}
