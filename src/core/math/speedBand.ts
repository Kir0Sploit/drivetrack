/**
 * Maps a speed to a route polyline color band. Thresholds are vehicle-aware.
 */

import { speedBands, speedThresholds } from '@styles/tokens';
import type { VehicleType } from '@core/models';

export type SpeedBand = keyof typeof speedBands;

export function speedBandFor(speedKmh: number, vehicle: VehicleType): SpeedBand {
  const t = speedThresholds[vehicle];
  if (speedKmh <= t.stopped) return 'stopped';
  if (speedKmh <= t.slow) return 'slow';
  if (speedKmh <= t.normal) return 'normal';
  return 'fast';
}

export function speedBandColor(band: SpeedBand): string {
  return speedBands[band];
}
