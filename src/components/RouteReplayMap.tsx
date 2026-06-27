import { type ReactElement, useEffect, useRef, useState } from 'react';
import { DEFAULT_CENTER } from '@config/constants';
import { buildSpeedSegments } from '@core/analytics/segments';
import type { GpsPoint, VehicleType } from '@core/models';
import type { MapPort } from '@core/ports';
import { container } from '@services/container';
import styles from './RouteReplayMap.module.css';

interface RouteReplayMapProps {
  points: GpsPoint[];
  vehicleType: VehicleType;
}

export function RouteReplayMap({
  points,
  vehicleType,
}: RouteReplayMapProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapPort | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !container.has('map') || points.length === 0) return;
    const map = container.get('map');
    mapRef.current = map;
    const mid = points[Math.floor(points.length / 2)];
    const center = mid ? { lat: mid.lat, lng: mid.lng } : DEFAULT_CENTER;
    void map
      .mount(el, { center, zoom: 14, heading: 0, tilt: 0 })
      .then(() => {
        map.followUser(false);
        map.drawRoute(buildSpeedSegments(points, vehicleType));
      })
      .catch(() => undefined);
    return () => {
      map.unmount();
      mapRef.current = null;
    };
  }, [points, vehicleType]);

  useEffect(() => {
    const map = mapRef.current;
    const p = points[index];
    if (map && p) map.setUserMarker({ lat: p.lat, lng: p.lng }, p.heading);
  }, [index, points]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setIndex((i) => {
        if (i >= points.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, 100);
    return () => {
      clearInterval(id);
    };
  }, [playing, points.length]);

  if (points.length === 0) {
    return <p className={styles.empty}>No route points recorded.</p>;
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.map} ref={ref} role="img" aria-label="Route replay" />
      <div className={styles.controls}>
        <button
          className={styles.play}
          onClick={() => {
            if (index >= points.length - 1) setIndex(0);
            setPlaying((p) => !p);
          }}
          aria-label={playing ? 'Pause replay' : 'Play replay'}
        >
          {playing ? '❚❚' : '▶'}
        </button>
        <input
          className={styles.scrub}
          type="range"
          min={0}
          max={points.length - 1}
          value={index}
          onChange={(e) => {
            setPlaying(false);
            setIndex(Number(e.target.value));
          }}
          aria-label="Replay position"
        />
      </div>
    </div>
  );
}
