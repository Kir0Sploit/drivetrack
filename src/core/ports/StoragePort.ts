/**
 * PORT: Persistence. The IndexedDB (Dexie) adapter implements this today; a
 * Supabase/Firebase/CloudKit adapter can implement it later without touching
 * use cases (Repository pattern).
 */

import type { GpsPoint, Trip, Vehicle, WeatherSnapshot } from '../models';

export interface TripQuery {
  readonly search?: string;
  readonly vehicleId?: string;
  readonly from?: number;
  readonly to?: number;
  readonly limit?: number;
  readonly offset?: number;
}

export interface VehicleRepository {
  list(): Promise<Vehicle[]>;
  get(id: string): Promise<Vehicle | undefined>;
  save(vehicle: Vehicle): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface TripRepository {
  create(trip: Trip): Promise<void>;
  update(trip: Trip): Promise<void>;
  get(id: string): Promise<Trip | undefined>;
  list(query?: TripQuery): Promise<Trip[]>;
  remove(id: string): Promise<void>;

  /** Points are written in batches during recording to limit churn. */
  appendPoints(tripId: string, points: GpsPoint[]): Promise<void>;
  getPoints(tripId: string): Promise<GpsPoint[]>;

  addWeather(tripId: string, snapshot: WeatherSnapshot): Promise<void>;
  getWeather(tripId: string): Promise<WeatherSnapshot[]>;
}

export interface StorageInfo {
  readonly usageBytes: number;
  readonly quotaBytes: number;
  readonly persisted: boolean;
}

export interface OutboxEntry {
  readonly tripId: string;
  readonly queuedAt: number;
}

/** Pending-sync queue. Trips land here on completion; drained by SyncService. */
export interface OutboxRepository {
  enqueue(entry: OutboxEntry): Promise<void>;
  list(): Promise<OutboxEntry[]>;
  remove(tripId: string): Promise<void>;
  count(): Promise<number>;
}

export interface StoragePort {
  vehicles: VehicleRepository;
  trips: TripRepository;
  outbox: OutboxRepository;
  /** Ask the browser to make storage persistent (resist eviction). */
  requestPersistence(): Promise<boolean>;
  getInfo(): Promise<StorageInfo>;
  clearAll(): Promise<void>;
}
