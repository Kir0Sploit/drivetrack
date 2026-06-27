import { type ReactElement, useCallback, useEffect, useRef } from 'react';
import { DEFAULT_CENTER } from '@config/constants';
import type { LatLng, MapPort } from '@core/ports';
import { container } from '@services/container';
import { useNavigationStore } from '@state/navigationStore';
import { useSettings } from '@state/settingsStore';
import styles from './HomeMap.module.css';

interface HomeMapProps {
  onMapPick?: (position: LatLng) => void;
}

/**
 * Full-screen, pannable map for the home screen. Centers on the user's current
 * location, draws the planned route/destination, supports tap-to-drop-a-pin,
 * matches the app theme (night basemap), and offers a "locate me" button.
 */
export function HomeMap({ onMapPick }: HomeMapProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapPort | null>(null);
  const pickRef = useRef<HomeMapProps['onMapPick']>(onMapPick);
  pickRef.current = onMapPick;
  const route = useNavigationStore((s) => s.route);
  const destination = useNavigationStore((s) => s.destination);
  const theme = useSettings((s) => s.theme);

  const recenter = useCallback((): void => {
    if (!container.has('geo')) return;
    void container
      .get('geo')
      .getCurrent()
      .then((fix) => {
        const pos = { lat: fix.lat, lng: fix.lng };
        mapRef.current?.setCamera({ center: pos, zoom: 16 });
        mapRef.current?.setUserMarker(pos, fix.heading);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !container.has('map')) return;
    const map = container.get('map');
    mapRef.current = map;
    let unsubClick: (() => void) | undefined;
    void map
      .mount(el, { center: DEFAULT_CENTER, zoom: 13, heading: 0, tilt: 0 })
      .then(() => {
        map.setNightMode(useSettings.getState().theme === 'dark');
        map.setTrafficLayer(true);
        unsubClick = map.onMapClick((p) => pickRef.current?.(p));
        const existing = useNavigationStore.getState().route;
        if (existing) {
          map.drawPlannedRoute(existing.path);
          map.fitToPath(existing.path);
        } else {
          recenter();
        }
      })
      .catch(() => undefined);
    return () => {
      unsubClick?.();
      map.unmount();
      mapRef.current = null;
    };
  }, [recenter]);

  useEffect(() => {
    mapRef.current?.setNightMode(theme === 'dark');
  }, [theme]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (route) {
      map.drawPlannedRoute(route.path);
      map.fitToPath(route.path);
    } else {
      map.clearRoutes();
    }
    map.setDestinationMarker(destination ? destination.location : null);
  }, [route, destination]);

  return (
    <div className={styles.wrap}>
      <div className={styles.map} ref={ref} role="img" aria-label="Map" />
      <button
        className={styles.locate}
        onClick={recenter}
        aria-label="Center on my location"
      >
        ◎
      </button>
    </div>
  );
}
