/**
 * DOMAIN ENTITIES — pure TypeScript, zero browser/framework imports.
 * These translate almost verbatim to Swift structs for the iOS port.
 */

export type VehicleType = 'car' | 'motorcycle';

export interface Vehicle {
  readonly id: string;
  readonly type: VehicleType;
  readonly make: string;
  readonly model: string;
  readonly isCustom: boolean;
  readonly createdAt: number;
}

/** A single recorded GPS sample with derived/sensor telemetry. */
export interface GpsPoint {
  readonly tripId: string;
  /** Epoch ms. */
  readonly ts: number;
  readonly lat: number;
  readonly lng: number;
  /** Ground speed, m/s. Null when the platform does not provide it. */
  readonly speedMps: number | null;
  /** Degrees from true north, 0–360. Null when unavailable. */
  readonly heading: number | null;
  /** Meters above sea level. Null/low-confidence on most devices. */
  readonly altitude: number | null;
  /** Horizontal accuracy in meters (always present). */
  readonly accuracy: number;
  /** Longitudinal g (accel/brake). Null when motion sensor unavailable. */
  readonly accelLong: number | null;
  /** Lateral g (cornering). Null when unavailable. */
  readonly accelLat: number | null;
  /** Combined g-force magnitude. Null when unavailable. */
  readonly gForce: number | null;
}

export type TripStatus = 'recording' | 'paused' | 'completed' | 'aborted';

export interface Destination {
  readonly label: string;
  readonly lat: number;
  readonly lng: number;
  readonly placeId?: string;
}

export interface TripStats {
  readonly distanceM: number;
  readonly avgSpeedMps: number;
  readonly maxSpeedMps: number;
  readonly movingTimeMs: number;
  readonly stoppedTimeMs: number;
  readonly peakG: number;
  readonly minAltitude: number | null;
  readonly maxAltitude: number | null;
}

export interface WeatherSnapshot {
  readonly ts: number;
  readonly tempC: number;
  readonly feelsLikeC: number | null;
  readonly humidity: number | null;
  readonly windMps: number | null;
  readonly visibilityM: number | null;
  readonly uv: number | null;
  /** Provider-neutral condition code. */
  readonly condition: WeatherCondition;
}

export type WeatherCondition =
  | 'clear'
  | 'cloudy'
  | 'rain'
  | 'storm'
  | 'fog'
  | 'wind'
  | 'unknown';

export interface Trip {
  readonly id: string;
  readonly vehicleId: string;
  readonly startTime: number;
  readonly endTime: number | null;
  readonly durationMs: number;
  readonly status: TripStatus;
  readonly destination: Destination | null;
  readonly stats: TripStats;
}

/** Live, in-progress telemetry pushed to the dashboard (not persisted as-is). */
export interface LiveTelemetry {
  readonly speedKmh: number;
  readonly heading: number | null;
  readonly altitude: number | null;
  readonly accuracy: number;
  readonly lat: number | null;
  readonly lng: number | null;
  readonly gForceLong: number;
  readonly gForceLat: number;
  readonly peakG: number;
  readonly distanceM: number;
  readonly elapsedMs: number;
  readonly currentStreet: string | null;
}
