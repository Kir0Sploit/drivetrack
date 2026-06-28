import { type ReactElement, useCallback, useEffect, useRef } from 'react';
import { DEFAULT_CENTER, GPS, MPS_TO_KMH } from '@config/constants';
import type { LatLng, MapPort, UserMarkerMode } from '@core/ports';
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

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Full-bleed dashboard map. GPS arrives ~1 Hz, so the marker and camera are
 * interpolated between fixes with requestAnimationFrame for smooth, real-time
 * motion. The marker is a person when stopped and the chosen vehicle moving.
 */
export function DashboardMap(): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapPort | null>(null);
  const readyRef = useRef(false);
  const dispRef = useRef<LatLng | null>(null);
  const animRef = useRef<number | null>(null);
  const headingRef = useRef<number | null>(null);
  const modeRef = useRef<UserMarkerMode>('person');

  const lat = useTelemetry((s) => s.telemetry.lat);
  const lng = useTelemetry((s) => s.telemetry.lng);
  const heading = useTelemetry((s) => s.telemetry.heading);
  const speedKmh = useTelemetry((s) => s.telemetry.speedKmh);
  const route = useNavigationStore((s) => s.route);
  const vehicleType = useVehicles((s) => s.getActive().type);

  headingRef.current = heading;
  modeRef.current = markerMode(speedKmh, vehicleType);

  useEffect(() => {
    const el = ref.current;
    if (!el || !container.has('map')) return;
    const map = container.get('map');
    mapRef.current = map;
    readyRef.current = false;
    dispRef.current = null;
    void map
      .mount(el, { center: DEFAULT_CENTER, zoom: 16, heading: 0, tilt: 0 })
      .then(() => {
        readyRef.current = true;
        // We drive the camera manually each animation frame for smooth follow.
        map.followUser(false);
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
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
      animRef.current = null;
      readyRef.current = false;
      map.unmount();
      mapRef.current = null;
    };
  }, []);

  // Smoothly interpolate marker + camera from the last shown point to the new fix.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || lat === null || lng === null) return;
    const target: LatLng = { lat, lng };

    if (!dispRef.current) {
      dispRef.current = target;
      map.setUserMarker(target, headingRef.current, modeRef.current);
      map.setCamera({ center: target, zoom: 17 }, false);
      return;
    }

    const from = dispRef.current;
    const duration = prefersReducedMotion() ? 0 : 1000;
    const start = performance.now();
    if (animRef.current !== null) cancelAnimationFrame(animRef.current);

    const tick = (now: number): void => {
      const t = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
      const cur: LatLng = {
        lat: from.lat + (target.lat - from.lat) * t,
        lng: from.lng + (target.lng - from.lng) * t,
      };
      dispRef.current = cur;
      map.setUserMarker(cur, headingRef.current, modeRef.current);
      map.setCamera({ center: cur }, false);
      animRef.current = t < 1 ? requestAnimationFrame(tick) : null;
    };
    animRef.current = requestAnimationFrame(tick);
  }, [lat, lng]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    if (route) {
      map.drawPlannedRoute(route.path);
      map.setDestinationMarker(
        useNavigationStore.getState().destination?.location ?? null,
      );
    } else {
      map.clearRoutes();
      map.setDestinationMarker(null);
    }
  }, [route]);

  const recenter = useCallback((): void => {
    const map = mapRef.current;
    const pos = dispRef.current;
    if (map && pos) map.setCamera({ center: pos, zoom: 17 }, false);
  }, []);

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
