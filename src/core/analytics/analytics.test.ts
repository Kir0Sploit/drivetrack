import { describe, expect, it } from 'vitest';
import type { GpsPoint } from '@core/models';
import { buildSeries, hasData } from './series';
import { buildSpeedSegments } from './segments';

function pt(ts: number, lat: number, speedMps: number, alt: number | null): GpsPoint {
  return {
    tripId: 't',
    ts,
    lat,
    lng: 101.6,
    speedMps,
    heading: null,
    altitude: alt,
    accuracy: 5,
    accelLong: null,
    accelLat: null,
    gForce: null,
  };
}

describe('analytics series', () => {
  it('builds time-relative series', () => {
    const s = buildSeries([
      pt(1000, 3.1, 10, 30),
      pt(3000, 3.11, 25, 40),
    ]);
    expect(s.t).toEqual([0, 2]);
    expect(s.speedKmh[0]).toBe(36);
    expect(s.altitude).toEqual([30, 40]);
  });

  it('detects presence of data', () => {
    expect(hasData([null, null])).toBe(false);
    expect(hasData([null, 5])).toBe(true);
  });
});

describe('speed segments', () => {
  it('splits the route by speed band', () => {
    const points = [
      pt(0, 3.1, 0, null), // stopped
      pt(1000, 3.101, 0, null), // stopped
      pt(2000, 3.102, 20, null), // normal (car)
      pt(3000, 3.103, 22, null), // normal
    ];
    const segments = buildSpeedSegments(points, 'car');
    expect(segments.length).toBeGreaterThanOrEqual(2);
    // First segment should be the "stopped" grey band.
    expect(segments[0]?.style.color).toBe('#71717a');
  });

  it('returns nothing for too-few points', () => {
    expect(buildSpeedSegments([pt(0, 3.1, 10, null)], 'car')).toEqual([]);
  });
});
