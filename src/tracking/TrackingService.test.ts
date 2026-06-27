import { describe, expect, it } from 'vitest';
import type { GpsPoint, Trip, Vehicle } from '@core/models';
import type {
  GeoError,
  GeoFix,
  GeoPort,
  MotionPort,
  MotionPermission,
  OutboxRepository,
  StorageInfo,
  StoragePort,
  TripQuery,
  TripRepository,
  VehicleRepository,
} from '@core/ports';
import type { LiveTelemetry } from '@core/models';
import type { JourneyStatus } from './journeyMachine';
import { TrackingService, type TelemetrySink } from './TrackingService';

class FakeGeo implements GeoPort {
  private onFix: ((f: GeoFix) => void) | null = null;
  isSupported(): boolean {
    return true;
  }
  getCurrent(): Promise<GeoFix> {
    return Promise.reject(new Error('not used'));
  }
  watch(onFix: (f: GeoFix) => void, _onError: (e: GeoError) => void): () => void {
    this.onFix = onFix;
    return () => {
      this.onFix = null;
    };
  }
  emit(f: GeoFix): void {
    this.onFix?.(f);
  }
}

class FakeMotion implements MotionPort {
  isSupported(): boolean {
    return false;
  }
  requestPermission(): Promise<MotionPermission> {
    return Promise.resolve('unsupported');
  }
  watch(): () => void {
    return () => undefined;
  }
}

class FakeTripRepo implements TripRepository {
  trips = new Map<string, Trip>();
  points: GpsPoint[] = [];
  create(trip: Trip): Promise<void> {
    this.trips.set(trip.id, trip);
    return Promise.resolve();
  }
  update(trip: Trip): Promise<void> {
    this.trips.set(trip.id, trip);
    return Promise.resolve();
  }
  get(id: string): Promise<Trip | undefined> {
    return Promise.resolve(this.trips.get(id));
  }
  list(_q?: TripQuery): Promise<Trip[]> {
    return Promise.resolve([...this.trips.values()]);
  }
  remove(id: string): Promise<void> {
    this.trips.delete(id);
    return Promise.resolve();
  }
  appendPoints(_tripId: string, points: GpsPoint[]): Promise<void> {
    this.points.push(...points);
    return Promise.resolve();
  }
  getPoints(): Promise<GpsPoint[]> {
    return Promise.resolve(this.points);
  }
  addWeather(): Promise<void> {
    return Promise.resolve();
  }
  getWeather(): Promise<[]> {
    return Promise.resolve([]);
  }
}

class FakeStorage implements StoragePort {
  tripRepo = new FakeTripRepo();
  vehicles: VehicleRepository = {
    list: () => Promise.resolve([]),
    get: () => Promise.resolve(undefined),
    save: () => Promise.resolve(),
    remove: () => Promise.resolve(),
  };
  outbox: OutboxRepository = {
    enqueue: () => Promise.resolve(),
    list: () => Promise.resolve([]),
    remove: () => Promise.resolve(),
    count: () => Promise.resolve(0),
  };
  get trips(): TripRepository {
    return this.tripRepo;
  }
  requestPersistence(): Promise<boolean> {
    return Promise.resolve(true);
  }
  getInfo(): Promise<StorageInfo> {
    return Promise.resolve({ usageBytes: 0, quotaBytes: 0, persisted: true });
  }
  clearAll(): Promise<void> {
    return Promise.resolve();
  }
}

const vehicle: Vehicle = {
  id: 'v1',
  type: 'car',
  make: 'Perodua',
  model: 'Myvi',
  isCustom: false,
  createdAt: 0,
};

function fix(ts: number, lat: number, lng: number, speedMps: number): GeoFix {
  return { ts, lat, lng, accuracy: 5, speedMps, heading: null, altitude: 40 };
}

describe('TrackingService (integration with fakes)', () => {
  it('records a journey end-to-end and persists a completed trip', async () => {
    const geo = new FakeGeo();
    const storage = new FakeStorage();
    let status: JourneyStatus = 'idle';
    const telemetryLog: LiveTelemetry[] = [];
    const sink: TelemetrySink = {
      status: (s) => {
        status = s;
      },
      telemetry: (t) => {
        telemetryLog.push(t);
      },
    };

    const service = new TrackingService(
      { geo, motion: new FakeMotion(), storage },
      sink,
    );

    const tripId = await service.start(vehicle);
    expect(tripId).toBeTruthy();
    expect(storage.tripRepo.trips.get(tripId)?.status).toBe('recording');

    geo.emit(fix(1000, 3.1, 101.6, 10));
    geo.emit(fix(2000, 3.101, 101.6, 12));
    geo.emit(fix(3000, 3.102, 101.6, 14));

    expect(status).toBe('tracking');
    const last = telemetryLog.at(-1);
    if (!last) throw new Error('expected telemetry to be emitted');
    expect(last.speedKmh).toBeGreaterThan(0);
    expect(last.distanceM).toBeGreaterThan(0);

    const trip = await service.stop();
    expect(trip).not.toBeNull();
    expect(trip?.status).toBe('completed');
    expect(trip?.stats.distanceM).toBeGreaterThan(0);
    expect(trip?.stats.maxSpeedMps).toBeGreaterThanOrEqual(14);
    expect(storage.tripRepo.points.length).toBe(3);
    expect(status).toBe('idle');
    expect(service.isActive()).toBe(false);
  });

  it('ignores fixes with poor accuracy', async () => {
    const geo = new FakeGeo();
    const storage = new FakeStorage();
    const sink: TelemetrySink = { status: () => {}, telemetry: () => {} };
    const service = new TrackingService(
      { geo, motion: new FakeMotion(), storage },
      sink,
    );

    await service.start(vehicle);
    geo.emit({ ts: 1000, lat: 3.1, lng: 101.6, accuracy: 500, speedMps: 10, heading: null, altitude: null });
    const trip = await service.stop();
    expect(trip?.stats.distanceM).toBe(0);
    expect(storage.tripRepo.points.length).toBe(0);
  });
});
