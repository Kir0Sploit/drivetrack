import { describe, expect, it } from 'vitest';
import type { DirectionsResult, LatLng, RouteStep } from '@core/ports';
import { computeRouteProgress, etaFrom } from './route';

// A simple straight eastward route across 4 vertices (~each ~111 m apart at
// the equator for 0.001 deg), split into two steps.
function step(
  instruction: string,
  distanceM: number,
  durationS: number,
  start: LatLng,
  end: LatLng,
): RouteStep {
  return { instruction, distanceM, durationS, maneuver: null, start, end };
}

const v0: LatLng = { lat: 0, lng: 0 };
const v1: LatLng = { lat: 0, lng: 0.001 };
const v2: LatLng = { lat: 0, lng: 0.002 };
const v3: LatLng = { lat: 0, lng: 0.003 };

const path: LatLng[] = [v0, v1, v2, v3];

const route: DirectionsResult = {
  path,
  steps: [step('Head east', 222, 30, v0, v2), step('Arrive', 111, 15, v2, v3)],
  distanceM: 333,
  durationS: 45,
};

describe('route progress', () => {
  it('reports full distance at the origin', () => {
    const p = computeRouteProgress(route, { lat: 0, lng: 0 });
    expect(p.remainingDistanceM).toBeGreaterThan(300);
    expect(p.nextStepIndex).toBe(0);
  });

  it('reduces remaining distance partway along', () => {
    const atStart = computeRouteProgress(route, { lat: 0, lng: 0 });
    const midway = computeRouteProgress(route, { lat: 0, lng: 0.002 });
    expect(midway.remainingDistanceM).toBeLessThan(atStart.remainingDistanceM);
  });

  it('advances to the final step near the destination', () => {
    const p = computeRouteProgress(route, { lat: 0, lng: 0.0025 });
    expect(p.nextStepIndex).toBe(1);
  });

  it('scales remaining duration with remaining distance', () => {
    const p = computeRouteProgress(route, { lat: 0, lng: 0.0015 });
    expect(p.remainingDurationS).toBeGreaterThan(0);
    expect(p.remainingDurationS).toBeLessThan(45);
  });

  it('handles an empty route safely', () => {
    const empty: DirectionsResult = {
      path: [],
      steps: [],
      distanceM: 0,
      durationS: 0,
    };
    const p = computeRouteProgress(empty, { lat: 0, lng: 0 });
    expect(p.remainingDistanceM).toBe(0);
  });

  it('computes ETA from now', () => {
    const now = 1_000_000;
    expect(etaFrom(60, now)).toBe(now + 60_000);
  });
});
