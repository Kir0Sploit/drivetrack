/**
 * Pure builder that splits a recorded route into speed-banded polyline segments
 * (the colored route described in the spec). Consecutive points sharing a band
 * are merged into one segment to keep the rendered object count low.
 */

import { mpsToKmh } from '@core/math/geo';
import { type SpeedBand, speedBandColor, speedBandFor } from '@core/math/speedBand';
import type { GpsPoint, VehicleType } from '@core/models';
import type { LatLng, RouteSegment } from '@core/ports';

export function buildSpeedSegments(
  points: GpsPoint[],
  vehicle: VehicleType,
): RouteSegment[] {
  if (points.length < 2) return [];

  const segments: RouteSegment[] = [];
  let band: SpeedBand | null = null;
  let path: LatLng[] = [];

  const flush = (): void => {
    if (band !== null && path.length > 1) {
      segments.push({ path, style: { color: speedBandColor(band), weight: 5 } });
    }
  };

  for (const p of points) {
    const here: LatLng = { lat: p.lat, lng: p.lng };
    const b = speedBandFor(mpsToKmh(p.speedMps ?? 0), vehicle);
    if (band === null) {
      band = b;
      path = [here];
    } else if (b === band) {
      path.push(here);
    } else {
      path.push(here); // shared boundary point keeps the line continuous
      flush();
      band = b;
      path = [here];
    }
  }
  flush();
  return segments;
}
