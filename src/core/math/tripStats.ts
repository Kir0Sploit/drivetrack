/**
 * Pure trip-statistics accumulation. No side effects — fully unit-testable and
 * portable to Swift. The journey state machine folds GPS points through
 * `accumulate`, then `finalize` produces the persisted TripStats.
 */

import { GPS } from '@config/constants';
import type { GpsPoint, TripStats } from '@core/models';
import { haversineMeters, speedMps as speedBetween } from './geo';

export interface StatsAccumulator {
  readonly distanceM: number;
  readonly maxSpeedMps: number;
  readonly speedSum: number;
  readonly speedCount: number;
  readonly movingTimeMs: number;
  readonly stoppedTimeMs: number;
  readonly peakG: number;
  readonly minAltitude: number | null;
  readonly maxAltitude: number | null;
  readonly lastTs: number | null;
  readonly lastLat: number | null;
  readonly lastLng: number | null;
}

export function emptyAccumulator(): StatsAccumulator {
  return {
    distanceM: 0,
    maxSpeedMps: 0,
    speedSum: 0,
    speedCount: 0,
    movingTimeMs: 0,
    stoppedTimeMs: 0,
    peakG: 0,
    minAltitude: null,
    maxAltitude: null,
    lastTs: null,
    lastLat: null,
    lastLng: null,
  };
}

/** Fold a single point into the accumulator, returning a new accumulator. */
export function accumulate(
  acc: StatsAccumulator,
  point: GpsPoint,
): StatsAccumulator {
  let distanceM = acc.distanceM;
  let movingTimeMs = acc.movingTimeMs;
  let stoppedTimeMs = acc.stoppedTimeMs;
  let speedMps = point.speedMps ?? 0;

  if (acc.lastTs !== null && acc.lastLat !== null && acc.lastLng !== null) {
    const prev = { lat: acc.lastLat, lng: acc.lastLng, ts: acc.lastTs };
    const dtMs = point.ts - prev.ts;

    if (dtMs >= 0 && dtMs <= GPS.maxGapMs) {
      // Contiguous segment: bridge distance and time between the two fixes.
      const segment = haversineMeters(prev, { lat: point.lat, lng: point.lng });
      distanceM += segment;

      // Derive speed from GPS delta when the platform did not provide it.
      if (point.speedMps === null) {
        speedMps = speedBetween(prev, { lat: point.lat, lng: point.lng, ts: point.ts });
      }

      if (speedMps > GPS.stoppedSpeedMps) movingTimeMs += dtMs;
      else stoppedTimeMs += dtMs;
    }
    // else: gap too large (background/tunnel/signal loss) — start a fresh
    // segment. We do NOT fabricate distance or time across the gap; only the
    // platform-provided instantaneous speed (if any) is kept for max speed.
  }

  const maxSpeedMps = Math.max(acc.maxSpeedMps, speedMps);
  const peakG = point.gForce !== null ? Math.max(acc.peakG, point.gForce) : acc.peakG;

  const minAltitude =
    point.altitude === null
      ? acc.minAltitude
      : acc.minAltitude === null
        ? point.altitude
        : Math.min(acc.minAltitude, point.altitude);
  const maxAltitude =
    point.altitude === null
      ? acc.maxAltitude
      : acc.maxAltitude === null
        ? point.altitude
        : Math.max(acc.maxAltitude, point.altitude);

  return {
    distanceM,
    maxSpeedMps,
    speedSum: acc.speedSum + speedMps,
    speedCount: acc.speedCount + 1,
    movingTimeMs,
    stoppedTimeMs,
    peakG,
    minAltitude,
    maxAltitude,
    lastTs: point.ts,
    lastLat: point.lat,
    lastLng: point.lng,
  };
}

export function finalize(acc: StatsAccumulator): TripStats {
  return {
    distanceM: acc.distanceM,
    avgSpeedMps: acc.speedCount > 0 ? acc.speedSum / acc.speedCount : 0,
    maxSpeedMps: acc.maxSpeedMps,
    movingTimeMs: acc.movingTimeMs,
    stoppedTimeMs: acc.stoppedTimeMs,
    peakG: acc.peakG,
    minAltitude: acc.minAltitude,
    maxAltitude: acc.maxAltitude,
  };
}
