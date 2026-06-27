/**
 * Pure builders that turn recorded GPS points into chart-ready series.
 * No rendering, no I/O — testable and reusable across web and native.
 */

import { mpsToKmh } from '@core/math/geo';
import type { GpsPoint } from '@core/models';

export interface AnalyticsSeries {
  /** Seconds since trip start (chart x-axis). */
  t: number[];
  speedKmh: number[];
  altitude: (number | null)[];
  gForce: (number | null)[];
}

export function buildSeries(points: GpsPoint[]): AnalyticsSeries {
  const t: number[] = [];
  const speedKmh: number[] = [];
  const altitude: (number | null)[] = [];
  const gForce: (number | null)[] = [];

  const start = points[0]?.ts ?? 0;
  for (const p of points) {
    t.push((p.ts - start) / 1000);
    speedKmh.push(Math.round(mpsToKmh(p.speedMps ?? 0)));
    altitude.push(p.altitude);
    gForce.push(p.gForce);
  }

  return { t, speedKmh, altitude, gForce };
}

/** True when a series has at least one non-null value worth charting. */
export function hasData(values: (number | null)[]): boolean {
  return values.some((v) => v !== null);
}
