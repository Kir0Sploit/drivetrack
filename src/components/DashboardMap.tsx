import { type ReactElement, useCallback, useEffect, useRef } from 'react';
import { DEFAULT_CENTER, GPS, MPS_TO_KMH } from '@config/constants';
import type { MapPort, UserMarkerMode } from '@core/ports';
import type { VehicleType } from '@core/models';
import { container } from '@services/container';
import { useNavigationStore } from '@state/navigationStore';
import { useSettings } from '@state/settingsStore';
import { useTelemetry } from '@state/telemetryStore';
import { useVehicles } from '@state/vehicleStore';
import styles from './DashboardMap.module.css';

function markerMode(speedKmh: number, vehicle: VehicleType): UserMarkerMode {
  if (speedKmh <= GPS.stoppedSpeedMps * MPS_TO_KMH) return 'person';
  return vehicle === 'motorcycle' ? 'motorcycle' : 'car';
}

/**
 * Full-bleed dashboard map. Shows the planned route immediately (fit to bounds),
 * then zooms in and follows the rider once GPS locks. The marker is a person
 * when stopped and the chosen vehicle when moving.
 */
export function DashboardMap(): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapPort | null>(null);
  const readyRef = useRef(false);
  const firstFixRef = useRef(false);

  const lat = useTelemetry((s) => s.telemetry.lat);
  const lng = useTelemetry((s) => s.telemetry.lng);
  const heading = useTelemetry((s) => s.telemetry.heading);
  const speedKmh = useTelemetry((s) => s.telemetry.speedKmh);
  const route = useNavigationStore((s) => s.route);
  const vehicleType = useVehicles((s) => s.getActive().type);

  useEffect(() => {
    const el = ref.current;
    if (!el || !container.has('map')) return;
    const map = container.get('map');
    mapRef.current = map;
    readyRef.current = false;
    firstFixRef.current = false;
    void map
      .mount(el, { center: DEFAULT_CENTER, zoom: 16, heading: 0, tilt: 0 })
      .then(() => {
        readyRef.current = true;
        map.followUser(true);
        map.setTrafficLayer(true);
        map.setNightMode(useSettings.getState().theme === 'dark');
        const { route: r, destination: d } = useNavigationStore.getState();
        if (r) {
          map.drawPlannedRoute(r.path);
          map.setDestinationMarker(d ? d.location : null);
          map.fitToPath(r.path);
        }
      })
      .catch(() => undefined);
    return () => {
      readyRef.current = false;
      map.unmount();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || lat === null || lng === null) return;
    const pos = { lat, lng };
    // First fix: zoom in to the rider. Afterwards followUser pans automatically.
    if (!firstFixRef.current) {
      firstFixRef.current = true;
      map.setCamera({ center: pos, zoom: 17 });
    }
    map.setUserMarker(pos, heading, markerMode(speedKmh, vehicleType));
  }, [lat, lng, heading, speedKmh, vehicleType]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    if (route) {
      map.drawPlannedRoute(route.path);
      map.setDestinationMarker(
        useNavigationStore.getState().destination?.location ?? null,
      );
      if (!firstFixRef.current) map.fitToPath(route.path);
    } else {
      map.clearRoutes();
      map.setDestinationMarker(null);
    }
  }, [route]);

  const recenter = useCallback((): void => {
    const map = mapRef.current;
    if (map && lat !== null && lng !== null) {
      map.followUser(true);
      map.setCamera({ center: { lat, lng }, zoom: 17 });
    }
  }, [lat, lng]);

  return (
    <div className={styles.wrap}>
      <div className={styles.map} ref={ref} role="img" aria-label="Map" />
      <button
        className={styles.locate}
        onClick={recenter}
        aria-label="Recenter on me"
      >
        ◎
      </button>
    </div>
  );
}
