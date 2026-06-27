/**
 * MapPort backed by the Google Maps JS API. Handles the camera (follow / north
 * lock / tilt / rotate), the user and destination markers, speed-banded route
 * polylines, the planned-route line, and the visual traffic overlay.
 *
 * NOTE: Google's TrafficLayer is a visual overlay only — there is no queryable
 * incident data (see featureFlags). We never read traffic data programmatically.
 */

/* eslint-disable @typescript-eslint/no-deprecated --
   google.maps.Marker is deprecated but explicitly NOT discontinued and still
   receives regression fixes. The recommended AdvancedMarkerElement requires a
   cloud-provisioned Map ID, which adds deployment friction we deliberately avoid
   for the zero-config GitHub Pages target. Revisit once a Map ID is provisioned. */

import { DEFAULT_CENTER } from '@config/constants';
import type {
  LatLng,
  MapCamera,
  MapPort,
  MapUnsubscribe,
  RouteSegment,
  UserMarkerMode,
} from '@core/ports';
import { getLoader } from './loader';

const MARKER_EMOJI: Record<UserMarkerMode, string> = {
  person: '🧍',
  car: '🚗',
  motorcycle: '🏍️',
};

/** Compact dark basemap style (matches the app's dark theme). */
const DARK_STYLE: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#15151f' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#15151f' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#9ca3af' }] },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#2a2a38' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#1d1d28' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: '#3a3a4d' }],
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#0e1a2b' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ color: '#13241a' }],
  },
  {
    featureType: 'poi',
    elementType: 'labels.icon',
    stylers: [{ visibility: 'off' }],
  },
  {
    featureType: 'transit',
    elementType: 'labels.icon',
    stylers: [{ visibility: 'off' }],
  },
];

export class GoogleMapAdapter implements MapPort {
  private map: google.maps.Map | null = null;
  private userMarker: google.maps.Marker | null = null;
  private destMarker: google.maps.Marker | null = null;
  private routeLines: google.maps.Polyline[] = [];
  private plannedLines: google.maps.Polyline[] = [];
  private traffic: google.maps.TrafficLayer | null = null;
  private following = false;

  async mount(container: HTMLElement, camera: MapCamera): Promise<void> {
    const { Map } = await getLoader().importLibrary('maps');
    this.map = new Map(container, {
      center: camera.center,
      zoom: camera.zoom,
      heading: camera.heading,
      tilt: camera.tilt,
      disableDefaultUI: true,
      gestureHandling: 'greedy',
      clickableIcons: false,
      keyboardShortcuts: false,
      backgroundColor: '#09090b',
    });
  }

  unmount(): void {
    this.clearRoutes();
    this.userMarker?.setMap(null);
    this.destMarker?.setMap(null);
    this.traffic?.setMap(null);
    this.userMarker = null;
    this.destMarker = null;
    this.traffic = null;
    this.map = null;
  }

  setCamera(camera: Partial<MapCamera>, animate = true): void {
    if (!this.map) return;
    if (camera.center) {
      if (animate) this.map.panTo(camera.center);
      else this.map.setCenter(camera.center);
    }
    if (camera.zoom !== undefined) this.map.setZoom(camera.zoom);
    if (camera.heading !== undefined) this.map.setHeading(camera.heading);
    if (camera.tilt !== undefined) this.map.setTilt(camera.tilt);
  }

  followUser(enabled: boolean): void {
    this.following = enabled;
  }

  setNorthLock(enabled: boolean): void {
    if (this.map && enabled) this.map.setHeading(0);
  }

  fitToPath(path: LatLng[], paddingPx = 64): void {
    if (!this.map || path.length === 0) return;
    const bounds = new google.maps.LatLngBounds();
    for (const p of path) bounds.extend(p);
    this.map.fitBounds(bounds, paddingPx);
  }

  setUserMarker(
    position: LatLng,
    _heading: number | null,
    mode: UserMarkerMode = 'person',
  ): void {
    if (!this.map) return;
    const label: google.maps.MarkerLabel = {
      text: MARKER_EMOJI[mode],
      fontSize: '24px',
    };
    // A zero-scale symbol hides the default red pin so only the emoji shows.
    const hidden: google.maps.Symbol = {
      path: google.maps.SymbolPath.CIRCLE,
      scale: 0,
    };
    if (!this.userMarker) {
      this.userMarker = new google.maps.Marker({
        map: this.map,
        label,
        icon: hidden,
      });
    } else {
      this.userMarker.setLabel(label);
    }
    this.userMarker.setPosition(position);
    if (this.following) this.map.panTo(position);
  }

  setDestinationMarker(position: LatLng | null): void {
    if (!this.map) return;
    if (position === null) {
      this.destMarker?.setMap(null);
      this.destMarker = null;
      return;
    }
    this.destMarker ??= new google.maps.Marker({
      map: this.map,
      label: { text: '📍', fontSize: '26px' },
      icon: { path: google.maps.SymbolPath.CIRCLE, scale: 0 },
    });
    this.destMarker.setPosition(position);
  }

  drawRoute(segments: RouteSegment[]): void {
    if (!this.map) return;
    this.clearRouteLines();
    const map = this.map;
    this.routeLines = segments.map(
      (seg) =>
        new google.maps.Polyline({
          map,
          path: seg.path,
          strokeColor: seg.style.color,
          strokeWeight: seg.style.weight,
          strokeOpacity: 0.95,
        }),
    );
  }

  drawPlannedRoute(path: LatLng[]): void {
    if (!this.map) return;
    this.clearPlannedLines();
    const map = this.map;
    // Halo + core for a modern, high-contrast route line.
    this.plannedLines = [
      new google.maps.Polyline({
        map,
        path,
        strokeColor: '#1e3a8a',
        strokeOpacity: 0.5,
        strokeWeight: 11,
      }),
      new google.maps.Polyline({
        map,
        path,
        strokeColor: '#3b82f6',
        strokeOpacity: 1,
        strokeWeight: 5,
      }),
    ];
  }

  clearRoutes(): void {
    this.clearRouteLines();
    this.clearPlannedLines();
  }

  setTrafficLayer(enabled: boolean): void {
    if (!this.map) return;
    if (enabled) {
      this.traffic ??= new google.maps.TrafficLayer();
      this.traffic.setMap(this.map);
    } else {
      this.traffic?.setMap(null);
    }
  }

  setNightMode(enabled: boolean): void {
    this.map?.setOptions({ styles: enabled ? DARK_STYLE : null });
  }

  onMapClick(cb: (position: LatLng) => void): MapUnsubscribe {
    if (!this.map) return () => undefined;
    const listener = this.map.addListener(
      'click',
      (e: google.maps.MapMouseEvent) => {
        const ll = e.latLng;
        if (ll) cb({ lat: ll.lat(), lng: ll.lng() });
      },
    );
    return () => {
      listener.remove();
    };
  }

  onCameraChange(cb: (camera: MapCamera) => void): MapUnsubscribe {
    if (!this.map) return () => undefined;
    const map = this.map;
    const listener = map.addListener('idle', () => {
      const center = map.getCenter();
      cb({
        center: center
          ? { lat: center.lat(), lng: center.lng() }
          : DEFAULT_CENTER,
        zoom: map.getZoom() ?? 15,
        heading: map.getHeading() ?? 0,
        tilt: map.getTilt() ?? 0,
      });
    });
    return () => {
      listener.remove();
    };
  }

  private clearRouteLines(): void {
    for (const line of this.routeLines) line.setMap(null);
    this.routeLines = [];
  }

  private clearPlannedLines(): void {
    for (const line of this.plannedLines) line.setMap(null);
    this.plannedLines = [];
  }
}
