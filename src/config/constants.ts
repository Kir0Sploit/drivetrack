/** App-wide constants. No magic numbers scattered across the codebase. */

export const APP_NAME = 'DriveTrack';

/** Malaysia geographic bounds, used to bias Places/Geocoder and constrain map. */
export const MALAYSIA_BOUNDS = {
  south: 0.85,
  west: 99.6,
  north: 7.4,
  east: 119.3,
} as const;

/** Map default center (Kuala Lumpur). */
export const DEFAULT_CENTER = { lat: 3.139, lng: 101.6869 } as const;

/** GPS tuning. */
export const GPS = {
  /** Desired update cadence; browser may deliver faster/slower. */
  minIntervalMs: 1000,
  /** Reject fixes worse than this accuracy (meters) for stats. */
  maxAccuracyM: 50,
  /** Speed (m/s) below which we treat the vehicle as stopped. */
  stoppedSpeedMps: 0.5,
  /** Auto-pause after this many ms stationary. */
  autoPauseMs: 60_000,
  /**
   * Maximum time gap (ms) between two fixes that we will bridge. A larger gap
   * (backgrounded app, tunnel, lost signal) starts a NEW route segment instead
   * of drawing a fake straight line across the gap. Honest by construction.
   */
  maxGapMs: 20_000,
} as const;

/** Conversions. */
export const MPS_TO_KMH = 3.6;
export const EARTH_RADIUS_M = 6_371_000;
export const GRAVITY_MPS2 = 9.80665;

/** IndexedDB. */
export const DB_NAME = 'drivetrack';
export const DB_VERSION = 2;
