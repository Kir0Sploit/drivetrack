/**
 * Waze/Maps-style automatic re-routing: when the rider drifts far from the
 * planned route, recompute a fresh route from the current position to the same
 * destination. Throttled so it doesn't hammer the Directions API.
 */

import { useEffect, useRef } from 'react';
import { haversineMeters } from '@core/math/geo';
import type { DirectionsResult, LatLng, ResolvedPlace } from '@core/ports';
import { container } from '@services/container';
import { useNavigationStore } from '@state/navigationStore';

const OFF_ROUTE_M = 60;
const MIN_INTERVAL_MS = 15_000;

function minDistanceToPath(path: LatLng[], pos: LatLng): number {
  let best = Infinity;
  for (const p of path) {
    const d = haversineMeters(pos, p);
    if (d < best) best = d;
  }
  return best;
}

export function useReroute(
  route: DirectionsResult | null,
  destination: ResolvedPlace | null,
  position: LatLng | null,
): void {
  const lastRerouteRef = useRef(0);
  const rerouting = useRef(false);

  useEffect(() => {
    if (!route || !destination || !position) return;
    if (rerouting.current) return;
    if (Date.now() - lastRerouteRef.current < MIN_INTERVAL_MS) return;
    if (route.path.length === 0) return;

    const drift = minDistanceToPath(route.path, position);
    if (drift <= OFF_ROUTE_M) return;

    rerouting.current = true;
    lastRerouteRef.current = Date.now();
    void container
      .get('navigation')
      .route(position, destination.location)
      .then((fresh) => {
        useNavigationStore.getState().setRoute(destination, fresh);
        if (container.has('voice')) {
          container.get('voice').speak('Recalculating route');
        }
      })
      .catch(() => undefined)
      .finally(() => {
        rerouting.current = false;
      });
  }, [route, destination, position]);
}
