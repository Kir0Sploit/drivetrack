/**
 * Fetches current weather for a position, refreshing at a low cadence to keep
 * network/battery use minimal. Returns null until the first successful fetch.
 */

import { useEffect, useRef, useState } from 'react';
import type { WeatherSnapshot } from '@core/models';
import type { LatLng } from '@core/ports';
import { container } from '@services/container';

const REFRESH_MS = 10 * 60 * 1000;
const MIN_MOVE_DEG = 0.05; // ~5 km — refetch only after meaningful movement

export function useWeather(position: LatLng | null): WeatherSnapshot | null {
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const lastFetch = useRef(0);
  const lastPos = useRef<LatLng | null>(null);

  useEffect(() => {
    if (!position || !container.has('weather')) return;

    const now = Date.now();
    const moved =
      !lastPos.current ||
      Math.abs(lastPos.current.lat - position.lat) > MIN_MOVE_DEG ||
      Math.abs(lastPos.current.lng - position.lng) > MIN_MOVE_DEG;
    if (now - lastFetch.current < REFRESH_MS && !moved) return;

    lastFetch.current = now;
    lastPos.current = position;
    let cancelled = false;
    void container
      .get('weather')
      .getCurrent(position)
      .then((w) => {
        if (!cancelled) setWeather(w);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [position]);

  return weather;
}
