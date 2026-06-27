import { describe, expect, it } from 'vitest';
import { bearingDegrees, haversineMeters, mpsToKmh, speedMps } from './geo';

describe('geo math', () => {
  it('computes haversine distance between KL landmarks (~3.6 km)', () => {
    const klcc = { lat: 3.1579, lng: 101.7116 };
    const klSentral = { lat: 3.1339, lng: 101.6869 };
    const d = haversineMeters(klcc, klSentral);
    expect(d).toBeGreaterThan(3000);
    expect(d).toBeLessThan(4200);
  });

  it('returns ~90 degrees bearing for due-east movement', () => {
    const a = { lat: 0, lng: 0 };
    const b = { lat: 0, lng: 1 };
    expect(Math.round(bearingDegrees(a, b))).toBe(90);
  });

  it('derives speed from timestamped fixes', () => {
    const a = { lat: 0, lng: 0, ts: 0 };
    const b = { lat: 0, lng: 0.001, ts: 1000 };
    const v = speedMps(a, b);
    expect(v).toBeGreaterThan(0);
  });

  it('converts m/s to km/h', () => {
    expect(mpsToKmh(10)).toBeCloseTo(36);
  });

  it('guards against non-positive time deltas', () => {
    const a = { lat: 0, lng: 0, ts: 1000 };
    const b = { lat: 0, lng: 1, ts: 1000 };
    expect(speedMps(a, b)).toBe(0);
  });
});
