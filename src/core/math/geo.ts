/**
 * Pure geographic math. No side effects, fully unit-testable, portable to Swift.
 */

import { EARTH_RADIUS_M, MPS_TO_KMH } from '@config/constants';
import type { LatLng } from '@core/ports';

const toRad = (deg: number): number => (deg * Math.PI) / 180;
const toDeg = (rad: number): number => (rad * 180) / Math.PI;

/** Great-circle distance between two coordinates, in meters (haversine). */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Initial bearing from a to b, degrees 0–360 (true north). */
export function bearingDegrees(a: LatLng, b: LatLng): number {
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const dLng = toRad(b.lng - a.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Speed from two timestamped fixes, in m/s. Returns 0 for non-positive dt. */
export function speedMps(
  a: LatLng & { ts: number },
  b: LatLng & { ts: number },
): number {
  const dtS = (b.ts - a.ts) / 1000;
  if (dtS <= 0) return 0;
  return haversineMeters(a, b) / dtS;
}

export const mpsToKmh = (mps: number): number => mps * MPS_TO_KMH;
