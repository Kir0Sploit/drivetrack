/**
 * G-force helpers. When a motion sensor is present we use device acceleration;
 * otherwise the tracking service estimates longitudinal g from GPS speed deltas
 * (lateral g is left null in that case — we never fabricate it).
 */

const G = 9.80665; // m/s^2

/** Estimate longitudinal g from a speed change over time. */
export function estimateLongitudinalG(
  prevMps: number,
  nextMps: number,
  dtS: number,
): number {
  if (dtS <= 0) return 0;
  const accel = (nextMps - prevMps) / dtS; // m/s^2
  return accel / G;
}

/**
 * Estimate lateral (cornering) g from the rate of heading change while moving:
 * lateral acceleration = speed * yawRate. This is a legitimate physics-based
 * estimate from GPS alone — used when no motion sensor is available.
 */
export function estimateLateralG(
  speedMps: number,
  prevHeadingDeg: number,
  headingDeg: number,
  dtS: number,
): number {
  if (dtS <= 0) return 0;
  let dHeading = headingDeg - prevHeadingDeg;
  // Normalize to [-180, 180].
  while (dHeading > 180) dHeading -= 360;
  while (dHeading < -180) dHeading += 360;
  const yawRateRad = (dHeading * Math.PI) / 180 / dtS;
  return (speedMps * yawRateRad) / G;
}

/** Combined magnitude of longitudinal and lateral g. */
export function combinedG(long: number, lat: number): number {
  return Math.sqrt(long * long + lat * lat);
}

/** Net g magnitude from a device-frame acceleration sample (gravity removed). */
export function magnitudeFromMotion(x: number, y: number, z: number): number {
  return Math.abs(Math.sqrt(x * x + y * y + z * z) - 1);
}
