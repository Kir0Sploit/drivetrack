/**
 * PORT: Map rendering & camera. Google Maps adapter today; OSM/MapLibre adapter
 * later (which also unlocks ToS-compliant offline tiles). The dashboard/map UI
 * depends only on this interface.
 */

export interface LatLng {
  readonly lat: number;
  readonly lng: number;
}

export interface MapCamera {
  readonly center: LatLng;
  readonly zoom: number;
  readonly heading: number;
  readonly tilt: number;
}

export interface PolylineStyle {
  readonly color: string;
  readonly weight: number;
}

/** A colored segment of the recorded route (color encodes speed band). */
export interface RouteSegment {
  readonly path: LatLng[];
  readonly style: PolylineStyle;
}

export type MapUnsubscribe = () => void;

/** How the user's position is depicted: a person when stopped, a vehicle moving. */
export type UserMarkerMode = 'person' | 'car' | 'motorcycle';

export interface MapPort {
  /** Attach the map to a DOM element (web) / view (native). */
  mount(container: HTMLElement, camera: MapCamera): Promise<void>;
  unmount(): void;

  setCamera(camera: Partial<MapCamera>, animate?: boolean): void;
  followUser(enabled: boolean): void;
  setNorthLock(enabled: boolean): void;
  /** Fit the viewport to a path (e.g. show a whole planned route). */
  fitToPath(path: LatLng[], paddingPx?: number): void;

  setUserMarker(
    position: LatLng,
    heading: number | null,
    mode?: UserMarkerMode,
  ): void;
  setDestinationMarker(position: LatLng | null): void;

  /** Replace the rendered route with speed-banded segments. */
  drawRoute(segments: RouteSegment[]): void;
  drawPlannedRoute(path: LatLng[]): void;
  clearRoutes(): void;

  /** Visual-only traffic overlay (no queryable data — see featureFlags). */
  setTrafficLayer(enabled: boolean): void;

  /** Apply a dark or light basemap style to match the app theme. */
  setNightMode(enabled: boolean): void;

  /** Fires when the user taps the map (drop-a-pin to navigate). */
  onMapClick(cb: (position: LatLng) => void): MapUnsubscribe;

  onCameraChange(cb: (camera: MapCamera) => void): MapUnsubscribe;
}
