/**
 * GPS noise handling. Two concerns kept separate and pure:
 *  1. Accuracy gating — reject fixes too imprecise to trust for statistics.
 *  2. Position smoothing — an accuracy-weighted exponential filter that damps
 *     jitter without lagging real movement (a lightweight 1-D Kalman variant).
 */

import { GPS } from '@config/constants';
import type { GeoFix } from '@core/ports';

export function isAcceptableFix(fix: GeoFix): boolean {
  return fix.accuracy > 0 && fix.accuracy <= GPS.maxAccuracyM;
}

export interface SmoothedPosition {
  readonly lat: number;
  readonly lng: number;
}

/**
 * Accuracy-weighted smoother. A precise fix (small accuracy) is trusted almost
 * fully; a noisy fix barely moves the estimate. Stateful by design — one
 * instance per journey.
 */
export class PositionSmoother {
  private lat: number | null = null;
  private lng: number | null = null;
  private variance = -1;

  /** Process accuracy is how fast we let the estimate drift toward new data. */
  constructor(private readonly processNoiseM = 3) {}

  update(fix: GeoFix): SmoothedPosition {
    const measurementVariance = fix.accuracy * fix.accuracy;

    if (this.lat === null || this.lng === null || this.variance < 0) {
      this.lat = fix.lat;
      this.lng = fix.lng;
      this.variance = measurementVariance;
      return { lat: this.lat, lng: this.lng };
    }

    const predictedVariance =
      this.variance + this.processNoiseM * this.processNoiseM;
    const gain = predictedVariance / (predictedVariance + measurementVariance);

    this.lat += gain * (fix.lat - this.lat);
    this.lng += gain * (fix.lng - this.lng);
    this.variance = (1 - gain) * predictedVariance;

    return { lat: this.lat, lng: this.lng };
  }

  reset(): void {
    this.lat = null;
    this.lng = null;
    this.variance = -1;
  }
}
