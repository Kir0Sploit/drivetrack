import { describe, expect, it } from 'vitest';
import type { GpsPoint } from '@core/models';
import { accumulate, emptyAccumulator, finalize } from './tripStats';

function point(p: Partial<GpsPoint> & Pick<GpsPoint, 'ts' | 'lat' | 'lng'>): GpsPoint {
  return {
    tripId: 't1',
    speedMps: null,
    heading: null,
    altitude: null,
    accuracy: 5,
    accelLong: null,
    accelLat: null,
    gForce: null,
    ...p,
  };
}

describe('tripStats', () => {
  it('starts empty', () => {
    const stats = finalize(emptyAccumulator());
    expect(stats.distanceM).toBe(0);
    expect(stats.avgSpeedMps).toBe(0);
    expect(stats.maxSpeedMps).toBe(0);
  });

  it('accumulates distance across points', () => {
    let acc = emptyAccumulator();
    acc = accumulate(acc, point({ ts: 0, lat: 3.1, lng: 101.6 }));
    acc = accumulate(acc, point({ ts: 1000, lat: 3.101, lng: 101.6 }));
    const stats = finalize(acc);
    expect(stats.distanceM).toBeGreaterThan(90);
    expect(stats.distanceM).toBeLessThan(130);
  });

  it('tracks max speed and altitude range', () => {
    let acc = emptyAccumulator();
    acc = accumulate(acc, point({ ts: 0, lat: 3.1, lng: 101.6, speedMps: 10, altitude: 30 }));
    acc = accumulate(acc, point({ ts: 1000, lat: 3.101, lng: 101.6, speedMps: 25, altitude: 45 }));
    const stats = finalize(acc);
    expect(stats.maxSpeedMps).toBe(25);
    expect(stats.minAltitude).toBe(30);
    expect(stats.maxAltitude).toBe(45);
  });

  it('separates moving and stopped time', () => {
    let acc = emptyAccumulator();
    acc = accumulate(acc, point({ ts: 0, lat: 3.1, lng: 101.6, speedMps: 0 }));
    acc = accumulate(acc, point({ ts: 2000, lat: 3.1, lng: 101.6, speedMps: 0 }));
    acc = accumulate(acc, point({ ts: 3000, lat: 3.101, lng: 101.6, speedMps: 20 }));
    const stats = finalize(acc);
    expect(stats.stoppedTimeMs).toBe(2000);
    expect(stats.movingTimeMs).toBe(1000);
  });

  it('records peak g when present', () => {
    let acc = emptyAccumulator();
    acc = accumulate(acc, point({ ts: 0, lat: 3.1, lng: 101.6, gForce: 0.2 }));
    acc = accumulate(acc, point({ ts: 1000, lat: 3.1, lng: 101.6, gForce: 0.55 }));
    expect(finalize(acc).peakG).toBeCloseTo(0.55);
  });

  it('does not bridge distance across a large time gap (interruption)', () => {
    let acc = emptyAccumulator();
    acc = accumulate(acc, point({ ts: 0, lat: 3.1, lng: 101.6 }));
    // 60s gap (e.g. app backgrounded) to a far-away point — must NOT add the
    // straight-line distance across the gap.
    acc = accumulate(acc, point({ ts: 60_000, lat: 3.2, lng: 101.7 }));
    const afterGap = finalize(acc).distanceM;
    expect(afterGap).toBe(0);

    // Resuming contiguous tracking accumulates normally again.
    acc = accumulate(acc, point({ ts: 61_000, lat: 3.201, lng: 101.7 }));
    expect(finalize(acc).distanceM).toBeGreaterThan(0);
  });
});
