/**
 * TrackingService — the application-layer orchestrator for a journey.
 *
 * Responsibilities:
 *  - own the journey state-machine actor (lifecycle + stats)
 *  - subscribe to GPS (GeoPort) and motion (MotionPort) adapters
 *  - gate noisy fixes, smooth position, derive speed/heading/g-force
 *  - push live telemetry to a sink, batch-persist points, auto-pause/resume
 *  - finalize and persist the trip on stop
 *
 * It depends only on ports + a telemetry sink, so it is fully testable with fake
 * adapters and contains no React or browser-specific code beyond optional wake
 * lock (feature-detected). This maps cleanly onto a Swift service later.
 */

import { GPS } from '@config/constants';
import { bearingDegrees, mpsToKmh, speedMps as speedBetween } from '@core/math/geo';
import {
  combinedG,
  estimateLateralG,
  estimateLongitudinalG,
} from '@core/math/gforce';
import { finalize } from '@core/math/tripStats';
import type { GpsPoint, LiveTelemetry, Trip, Vehicle } from '@core/models';
import type {
  GeoError,
  GeoFix,
  GeoPort,
  GeoUnsubscribe,
  MotionPort,
  MotionUnsubscribe,
  NavigationPort,
  StoragePort,
  WeatherPort,
} from '@core/ports';
import { uid } from '@utils/id';
import { type Actor, createActor } from 'xstate';
import {
  type JourneyStatus,
  type JourneyContext,
  journeyMachine,
} from './journeyMachine';
import { PositionSmoother, isAcceptableFix } from './smoothing';

export interface TelemetrySink {
  status: (status: JourneyStatus) => void;
  telemetry: (telemetry: LiveTelemetry) => void;
}

export interface TrackingDeps {
  geo: GeoPort;
  motion: MotionPort;
  storage: StoragePort;
  navigation?: NavigationPort;
  weather?: WeatherPort;
  /** Called after a trip is finalized and persisted (e.g. to queue for sync). */
  onTripSaved?: (trip: Trip) => void;
}

interface PrevSample {
  ts: number;
  lat: number;
  lng: number;
  speedMps: number;
  heading: number;
}

const FLUSH_INTERVAL_MS = 5_000;

export class TrackingService {
  private actor: Actor<typeof journeyMachine> | null = null;
  private buffer: GpsPoint[] = [];
  private readonly smoother = new PositionSmoother();
  private unsubGeo: GeoUnsubscribe | null = null;
  private unsubMotion: MotionUnsubscribe | null = null;
  private flushHandle: ReturnType<typeof setInterval> | null = null;
  private wakeLock: WakeLockSentinel | null = null;
  private latestMotionG: number | null = null;
  private prev: PrevSample | null = null;
  private lastMovementTs = 0;
  private readonly onVisibilityChange = (): void => {
    this.handleVisibility();
  };

  private tripId = '';
  private vehicleId = '';
  private startTime = 0;
  private displaySpeedKmh = 0;

  constructor(
    private readonly deps: TrackingDeps,
    private readonly sink: TelemetrySink,
  ) {}

  isActive(): boolean {
    return this.actor !== null;
  }

  async start(vehicle: Vehicle): Promise<string> {
    if (this.actor) await this.stop();

    this.tripId = uid();
    this.vehicleId = vehicle.id;
    this.startTime = Date.now();
    this.buffer = [];
    this.prev = null;
    this.latestMotionG = null;
    this.lastMovementTs = this.startTime;
    this.displaySpeedKmh = 0;
    this.smoother.reset();

    // Persist the trip up front so a crash still leaves a recoverable record.
    const initial: Trip = {
      id: this.tripId,
      vehicleId: this.vehicleId,
      startTime: this.startTime,
      endTime: null,
      durationMs: 0,
      status: 'recording',
      destination: null,
      stats: {
        distanceM: 0,
        avgSpeedMps: 0,
        maxSpeedMps: 0,
        movingTimeMs: 0,
        stoppedTimeMs: 0,
        peakG: 0,
        minAltitude: null,
        maxAltitude: null,
      },
    };
    await this.deps.storage.trips.create(initial);

    this.actor = createActor(journeyMachine, {
      input: {
        tripId: this.tripId,
        vehicleId: this.vehicleId,
        startTime: this.startTime,
      },
    });
    this.actor.subscribe((snap) => {
      this.sink.status(snap.value);
    });
    this.actor.start();

    await this.acquireWakeLock();
    this.subscribeMotion();
    this.subscribeGeo();

    this.flushHandle = setInterval(() => {
      void this.flush();
    }, FLUSH_INTERVAL_MS);

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }

    this.sink.status('acquiring');
    return this.tripId;
  }

  pause(): void {
    this.actor?.send({ type: 'MANUAL_PAUSE' });
  }

  resume(): void {
    this.actor?.send({ type: 'RESUME' });
  }

  async stop(): Promise<Trip | null> {
    if (!this.actor) return null;

    const snapshot = this.actor.getSnapshot();
    this.actor.send({ type: 'STOP' });
    await this.flush();

    const ctx: JourneyContext = snapshot.context;
    const endTime = Date.now();
    const trip: Trip = {
      id: ctx.tripId,
      vehicleId: ctx.vehicleId,
      startTime: ctx.startTime,
      endTime,
      durationMs: endTime - ctx.startTime,
      status: 'completed',
      destination: null,
      stats: finalize(ctx.stats),
    };
    await this.deps.storage.trips.update(trip);

    this.cleanup();
    this.sink.status('idle');
    this.deps.onTripSaved?.(trip);
    return trip;
  }

  // --- internals -----------------------------------------------------------

  private subscribeGeo(): void {
    this.unsubGeo = this.deps.geo.watch(
      (fix) => {
        this.onFix(fix);
      },
      (error) => {
        this.onGeoError(error);
      },
      { highAccuracy: true, timeoutMs: 15_000, maximumAgeMs: 0 },
    );
  }

  private subscribeMotion(): void {
    if (!this.deps.motion.isSupported()) return;
    void this.deps.motion.requestPermission().then((perm) => {
      if (perm !== 'granted') return;
      this.unsubMotion = this.deps.motion.watch((sample) => {
        // Net g magnitude (gravity removed) used as a peak-g enhancement.
        this.latestMotionG = Math.abs(
          Math.sqrt(sample.x * sample.x + sample.y * sample.y + sample.z * sample.z) - 1,
        );
      });
    });
  }

  private onGeoError(error: GeoError): void {
    this.actor?.send({ type: 'ERROR', error });
  }

  /**
   * Browser background-suspension handling. When the app is hidden (tab
   * switched / screen locked) GPS stops; we mark the journey "interrupted" so
   * the route segment is broken honestly. On return we re-acquire the screen
   * Wake Lock and resume. True locked-screen tracking is only available in the
   * native build (CapacitorGeoAdapter / iOS CoreLocation).
   */
  private handleVisibility(): void {
    if (!this.actor || typeof document === 'undefined') return;
    const state = this.actor.getSnapshot().value;
    if (document.visibilityState === 'hidden') {
      if (state === 'tracking' || state === 'paused') {
        this.actor.send({ type: 'INTERRUPT' });
      }
    } else {
      void this.acquireWakeLock();
      if (state === 'interrupted') this.actor.send({ type: 'RESTORE' });
    }
  }

  private onFix(fix: GeoFix): void {
    if (!this.actor) return;
    if (!isAcceptableFix(fix)) return;

    const smoothed = this.smoother.update(fix);
    const built = this.buildPoint(fix, smoothed);

    this.handleAutoPause(built.speedMps, fix.ts);

    this.actor.send({ type: 'FIX', point: built.point });
    this.buffer.push(built.point);

    this.prev = {
      ts: fix.ts,
      lat: smoothed.lat,
      lng: smoothed.lng,
      speedMps: built.speedMps,
      heading: built.heading ?? this.prev?.heading ?? 0,
    };

    this.emitTelemetry(fix, built);
  }

  private buildPoint(
    fix: GeoFix,
    smoothed: { lat: number; lng: number },
  ): { point: GpsPoint; speedMps: number; heading: number | null } {
    const prev = this.prev;
    let speed = fix.speedMps ?? 0;
    let heading = fix.heading;
    let accelLong: number | null = null;
    let accelLat: number | null = null;

    if (prev) {
      const dtS = (fix.ts - prev.ts) / 1000;
      if (fix.speedMps === null) {
        speed = speedBetween(
          { lat: prev.lat, lng: prev.lng, ts: prev.ts },
          { lat: smoothed.lat, lng: smoothed.lng, ts: fix.ts },
        );
      }
      if (heading === null) {
        heading = bearingDegrees(
          { lat: prev.lat, lng: prev.lng },
          { lat: smoothed.lat, lng: smoothed.lng },
        );
      }
      accelLong = estimateLongitudinalG(prev.speedMps, speed, dtS);
      accelLat = estimateLateralG(speed, prev.heading, heading, dtS);
    }

    const gpsG =
      accelLong !== null && accelLat !== null
        ? combinedG(accelLong, accelLat)
        : null;
    const gForce = this.latestMotionG ?? gpsG;

    const point: GpsPoint = {
      tripId: this.tripId,
      ts: fix.ts,
      lat: smoothed.lat,
      lng: smoothed.lng,
      speedMps: speed,
      heading,
      altitude: fix.altitude,
      accuracy: fix.accuracy,
      accelLong,
      accelLat,
      gForce,
    };
    return { point, speedMps: speed, heading };
  }

  private handleAutoPause(speedMps: number, ts: number): void {
    if (!this.actor) return;
    const state = this.actor.getSnapshot().value;
    if (speedMps > GPS.stoppedSpeedMps) {
      this.lastMovementTs = ts;
      if (state === 'paused') this.actor.send({ type: 'RESUME' });
    } else if (
      state === 'tracking' &&
      ts - this.lastMovementTs >= GPS.autoPauseMs
    ) {
      this.actor.send({ type: 'AUTO_PAUSE' });
    }
  }

  private emitTelemetry(
    fix: GeoFix,
    built: { point: GpsPoint; speedMps: number; heading: number | null },
  ): void {
    if (!this.actor) return;
    const stats = this.actor.getSnapshot().context.stats;
    // Light exponential smoothing removes GPS speed jitter; the speedometer
    // needle eases on top of this for a smooth, accurate readout.
    const targetKmh = mpsToKmh(built.speedMps);
    this.displaySpeedKmh += (targetKmh - this.displaySpeedKmh) * 0.45;
    const telemetry: LiveTelemetry = {
      speedKmh: this.displaySpeedKmh,
      heading: built.heading,
      altitude: fix.altitude,
      accuracy: fix.accuracy,
      lat: built.point.lat,
      lng: built.point.lng,
      gForceLong: built.point.accelLong ?? 0,
      gForceLat: built.point.accelLat ?? 0,
      peakG: stats.peakG,
      distanceM: stats.distanceM,
      elapsedMs: fix.ts - this.startTime,
      currentStreet: null,
    };
    this.sink.telemetry(telemetry);
  }

  private async flush(): Promise<void> {
    if (this.buffer.length === 0) return;
    const batch = this.buffer;
    this.buffer = [];
    await this.deps.storage.trips.appendPoints(this.tripId, batch);
  }

  private async acquireWakeLock(): Promise<void> {
    // Keep the screen awake during a journey. Feature-detected via try/catch:
    // the API is absent on insecure origins / older browsers.
    try {
      this.wakeLock = await navigator.wakeLock.request('screen');
    } catch {
      this.wakeLock = null;
    }
  }

  private cleanup(): void {
    this.unsubGeo?.();
    this.unsubMotion?.();
    this.unsubGeo = null;
    this.unsubMotion = null;
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
    if (this.flushHandle !== null) {
      clearInterval(this.flushHandle);
      this.flushHandle = null;
    }
    void this.wakeLock?.release();
    this.wakeLock = null;
    this.actor?.stop();
    this.actor = null;
    this.smoother.reset();
    this.prev = null;
    this.latestMotionG = null;
  }
}
