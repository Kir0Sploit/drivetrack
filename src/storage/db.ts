/**
 * IndexedDB schema via Dexie. Records use an internal auto-increment `pk` for
 * GPS points / weather so domain entities (GpsPoint, WeatherSnapshot) stay
 * clean. Versioned migrations live here.
 */

import Dexie, { type Table } from 'dexie';
import { DB_NAME, DB_VERSION } from '@config/constants';
import type {
  GpsPoint,
  Trip,
  Vehicle,
  WeatherSnapshot,
} from '@core/models';
import type { OutboxEntry } from '@core/ports';

export interface PointRecord extends GpsPoint {
  pk?: number;
}

export interface WeatherRecord extends WeatherSnapshot {
  tripId: string;
  pk?: number;
}

export class DriveTrackDB extends Dexie {
  vehicles!: Table<Vehicle, string>;
  trips!: Table<Trip, string>;
  points!: Table<PointRecord, number>;
  weather!: Table<WeatherRecord, number>;
  outbox!: Table<OutboxEntry, string>;

  constructor() {
    super(DB_NAME);
    this.version(DB_VERSION).stores({
      vehicles: 'id, type, createdAt',
      trips: 'id, startTime, vehicleId, status',
      points: '++pk, tripId, ts',
      weather: '++pk, tripId',
      outbox: 'tripId, queuedAt',
    });
  }
}

export const db = new DriveTrackDB();
