/**
 * StoragePort implementation over Dexie/IndexedDB (Repository pattern). Swapping
 * to a cloud backend later means writing a new adapter that satisfies the same
 * port — use cases and UI are untouched.
 */

import type {
  GpsPoint,
  Trip,
  Vehicle,
  WeatherSnapshot,
} from '@core/models';
import type {
  OutboxEntry,
  OutboxRepository,
  StorageInfo,
  StoragePort,
  TripQuery,
  TripRepository,
  VehicleRepository,
} from '@core/ports';
import { db } from './db';

class DexieVehicleRepository implements VehicleRepository {
  list(): Promise<Vehicle[]> {
    return db.vehicles.orderBy('createdAt').toArray();
  }
  get(id: string): Promise<Vehicle | undefined> {
    return db.vehicles.get(id);
  }
  async save(vehicle: Vehicle): Promise<void> {
    await db.vehicles.put(vehicle);
  }
  async remove(id: string): Promise<void> {
    await db.vehicles.delete(id);
  }
}

class DexieTripRepository implements TripRepository {
  async create(trip: Trip): Promise<void> {
    await db.trips.add(trip);
  }
  async update(trip: Trip): Promise<void> {
    await db.trips.put(trip);
  }
  get(id: string): Promise<Trip | undefined> {
    return db.trips.get(id);
  }

  async list(query: TripQuery = {}): Promise<Trip[]> {
    let trips = await db.trips.orderBy('startTime').reverse().toArray();

    if (query.vehicleId !== undefined) {
      trips = trips.filter((t) => t.vehicleId === query.vehicleId);
    }
    if (query.from !== undefined) {
      trips = trips.filter((t) => t.startTime >= (query.from ?? 0));
    }
    if (query.to !== undefined) {
      trips = trips.filter((t) => t.startTime <= (query.to ?? Infinity));
    }
    if (query.search) {
      const needle = query.search.toLowerCase();
      trips = trips.filter((t) =>
        (t.destination?.label ?? '').toLowerCase().includes(needle),
      );
    }

    const offset = query.offset ?? 0;
    const limit = query.limit ?? trips.length;
    return trips.slice(offset, offset + limit);
  }

  async remove(id: string): Promise<void> {
    await db.transaction('rw', db.trips, db.points, db.weather, async () => {
      await db.trips.delete(id);
      await db.points.where('tripId').equals(id).delete();
      await db.weather.where('tripId').equals(id).delete();
    });
  }

  async appendPoints(_tripId: string, points: GpsPoint[]): Promise<void> {
    if (points.length === 0) return;
    await db.points.bulkAdd(points);
  }

  async getPoints(tripId: string): Promise<GpsPoint[]> {
    const records = await db.points.where('tripId').equals(tripId).sortBy('ts');
    return records.map(({ pk: _pk, ...point }) => point);
  }

  async addWeather(tripId: string, snapshot: WeatherSnapshot): Promise<void> {
    await db.weather.add({ ...snapshot, tripId });
  }

  async getWeather(tripId: string): Promise<WeatherSnapshot[]> {
    const records = await db.weather.where('tripId').equals(tripId).sortBy('ts');
    return records.map(({ pk: _pk, tripId: _tripId, ...rest }) => rest);
  }
}

class DexieOutboxRepository implements OutboxRepository {
  async enqueue(entry: OutboxEntry): Promise<void> {
    await db.outbox.put(entry);
  }
  list(): Promise<OutboxEntry[]> {
    return db.outbox.orderBy('queuedAt').toArray();
  }
  async remove(tripId: string): Promise<void> {
    await db.outbox.delete(tripId);
  }
  count(): Promise<number> {
    return db.outbox.count();
  }
}

export class DexieStorageAdapter implements StoragePort {
  readonly vehicles: VehicleRepository = new DexieVehicleRepository();
  readonly trips: TripRepository = new DexieTripRepository();
  readonly outbox: OutboxRepository = new DexieOutboxRepository();

  async requestPersistence(): Promise<boolean> {
    const sm = navigator.storage as StorageManager | undefined;
    return sm ? sm.persist() : false;
  }

  async getInfo(): Promise<StorageInfo> {
    const sm = navigator.storage as StorageManager | undefined;
    if (!sm) return { usageBytes: 0, quotaBytes: 0, persisted: false };
    const est = await sm.estimate();
    const persisted = await sm.persisted();
    return {
      usageBytes: est.usage ?? 0,
      quotaBytes: est.quota ?? 0,
      persisted,
    };
  }

  async clearAll(): Promise<void> {
    await db.transaction(
      'rw',
      db.vehicles,
      db.trips,
      db.points,
      db.weather,
      db.outbox,
      async () => {
        await Promise.all([
          db.vehicles.clear(),
          db.trips.clear(),
          db.points.clear(),
          db.weather.clear(),
          db.outbox.clear(),
        ]);
      },
    );
  }
}
