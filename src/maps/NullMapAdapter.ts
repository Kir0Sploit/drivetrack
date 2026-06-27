/**
 * Used when no Google Maps API key is configured. Renders a simple placeholder
 * panel instead of a map. All operations are safe no-ops — the dashboard's
 * instruments still work fully; only the map view is unavailable.
 */

import type {
  LatLng,
  MapCamera,
  MapPort,
  MapUnsubscribe,
  RouteSegment,
  UserMarkerMode,
} from '@core/ports';

export class NullMapAdapter implements MapPort {
  mount(container: HTMLElement, _camera: MapCamera): Promise<void> {
    container.setAttribute('data-map', 'unavailable');
    container.textContent = 'Map unavailable — set VITE_GOOGLE_MAPS_API_KEY';
    return Promise.resolve();
  }
  unmount(): void {}
  setCamera(_camera: Partial<MapCamera>, _animate?: boolean): void {}
  followUser(_enabled: boolean): void {}
  setNorthLock(_enabled: boolean): void {}
  fitToPath(_path: LatLng[], _paddingPx?: number): void {}
  setUserMarker(
    _position: LatLng,
    _heading: number | null,
    _mode?: UserMarkerMode,
  ): void {}
  setDestinationMarker(_position: LatLng | null): void {}
  drawRoute(_segments: RouteSegment[]): void {}
  drawPlannedRoute(_path: LatLng[]): void {}
  clearRoutes(): void {}
  setTrafficLayer(_enabled: boolean): void {}
  setNightMode(_enabled: boolean): void {}
  onMapClick(_cb: (position: LatLng) => void): MapUnsubscribe {
    return () => undefined;
  }
  onCameraChange(_cb: (camera: MapCamera) => void): MapUnsubscribe {
    return () => undefined;
  }
}
