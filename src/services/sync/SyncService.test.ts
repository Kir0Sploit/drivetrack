import { describe, expect, it } from 'vitest';
import type { GpsPoint, Trip } from '@core/models';
import type {
  OutboxEntry,
  OutboxRepository,
  StoragePort,
  SyncPort,
} from '@core/ports';
import { SyncService } from './SyncService';
import { NullSyncProvider } from './NullSyncProvider';

function makeStorage(): {
  storage: StoragePort;
  entries: Map<string, OutboxEntry>;
} {
  const entries = new Map<string, OutboxEntry>();
  const outbox: OutboxRepository = {
    enqueue: (e) => {
      entries.set(e.tripId, e);
      return Promise.resolve();
    },
    list: () => Promise.resolve([...entries.values()]),
    remove: (id) => {
      entries.delete(id);
      return Promise.resolve();
    },
    count: () => Promise.resolve(entries.size),
  };
  const trip: Trip = {
    id: 't1',
    vehicleId: 'v1',
    startTime: 0,
    endTime: 1,
    durationMs: 1,
    status: 'completed',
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
  const storage = {
    outbox,
    trips: {
      get: (id: string) => Promise.resolve(id === 't1' ? trip : undefined),
      getPoints: (): Promise<GpsPoint[]> => Promise.resolve([]),
    },
  } as unknown as StoragePort;
  return { storage, entries };
}

describe('SyncService', () => {
  it('queues completed trips', async () => {
    const { storage, entries } = makeStorage();
    const service = new SyncService(storage, new NullSyncProvider());
    await service.enqueue('t1');
    expect(entries.has('t1')).toBe(true);
    expect(await service.pendingCount()).toBe(1);
  });

  it('does not drain the queue without a configured provider', async () => {
    const { storage, entries } = makeStorage();
    const service = new SyncService(storage, new NullSyncProvider());
    await service.enqueue('t1');
    const pushed = await service.flush();
    expect(pushed).toBe(0);
    expect(entries.has('t1')).toBe(true); // still queued, nothing fabricated
  });

  it('drains the queue when a provider is configured and online', async () => {
    const { storage, entries } = makeStorage();
    const pushed: string[] = [];
    const provider: SyncPort = {
      isConfigured: () => true,
      push: (trip) => {
        pushed.push(trip.id);
        return Promise.resolve();
      },
    };
    const service = new SyncService(storage, provider);
    await service.enqueue('t1');
    const count = await service.flush();
    expect(count).toBe(1);
    expect(pushed).toEqual(['t1']);
    expect(entries.size).toBe(0);
  });
});
