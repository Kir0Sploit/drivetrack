/**
 * Pure route-progress math: given a planned route and the current position,
 * compute remaining distance, ETA, and which turn instruction is next. No I/O,
 * no provider types — fully unit-testable and portable to Swift.
 */

import type { DirectionsResult, LatLng } from '@core/ports';
import { haversineMeters } from './geo';

export interface RouteProgress {
  /** Index of the nearest vertex on the planned path. */
  readonly nearestIndex: number;
  /** Straight-line-sum distance remaining to the destination, meters. */
  readonly remainingDistanceM: number;
  /** Index of the upcoming step (turn) the driver is approaching. */
  readonly nextStepIndex: number;
  /** Distance to the next maneuver, meters. */
  readonly distanceToNextManeuverM: number;
  /** Estimated remaining duration in seconds (scaled from the route plan). */
  readonly remainingDurationS: number;
}

function nearestVertex(path: LatLng[], pos: LatLng): { index: number } {
  let index = 0;
  let best = Infinity;
  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    if (!p) continue;
    const d = haversineMeters(pos, p);
    if (d < best) {
      best = d;
      index = i;
    }
  }
  return { index };
}

export function computeRouteProgress(
  route: DirectionsResult,
  pos: LatLng,
): RouteProgress {
  const { path, steps, distanceM, durationS } = route;
  if (path.length === 0) {
    return {
      nearestIndex: 0,
      remainingDistanceM: 0,
      nextStepIndex: 0,
      distanceToNextManeuverM: 0,
      remainingDurationS: 0,
    };
  }

  const { index } = nearestVertex(path, pos);

  let remaining = 0;
  for (let i = index; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    if (!a || !b) continue;
    remaining += haversineMeters(a, b);
  }

  const traveled = Math.max(0, distanceM - remaining);

  // Map traveled distance onto the step list to find the next maneuver.
  let cumulative = 0;
  let nextStepIndex = steps.length > 0 ? steps.length - 1 : 0;
  let distanceToNextManeuverM = 0;
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    if (!step) continue;
    cumulative += step.distanceM;
    if (cumulative > traveled + 1) {
      nextStepIndex = i;
      distanceToNextManeuverM = cumulative - traveled;
      break;
    }
  }

  const fraction = distanceM > 0 ? remaining / distanceM : 0;
  const remainingDurationS = Math.round(durationS * fraction);

  return {
    nearestIndex: index,
    remainingDistanceM: remaining,
    nextStepIndex,
    distanceToNextManeuverM,
    remainingDurationS,
  };
}

/** ETA epoch-ms from a remaining duration. */
export function etaFrom(remainingDurationS: number, now = Date.now()): number {
  return now + remainingDurationS * 1000;
}
