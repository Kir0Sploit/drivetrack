import { useEffect, useRef, useState } from 'react';
import type { LatLng } from '@core/ports';
import { container } from '@services/container';

const REFRESH_MS = 12_000;
const MIN_MOVE_DEG = 0.0008; // ~90 m

/** Current street/area name via reverse geocoding, throttled for cost/battery. */
export function useReverseGeocode(position: LatLng | null): string | null {
  const [street, setStreet] = useState<string | null>(null);
  const last = useRef(0);
  const lastPos = useRef<LatLng | null>(null);

  useEffect(() => {
    if (!position || !container.has('navigation')) return;
    const now = Date.now();
    const moved =
      !lastPos.current ||
      Math.abs(lastPos.current.lat - position.lat) > MIN_MOVE_DEG ||
      Math.abs(lastPos.current.lng - position.lng) > MIN_MOVE_DEG;
    if (now - last.current < REFRESH_MS && !moved) return;

    last.current = now;
    lastPos.current = position;
    let cancelled = false;
    void container
      .get('navigation')
      .reverseGeocode(position)
      .then((name) => {
        if (!cancelled) setStreet(name);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [position]);

  return street;
}
