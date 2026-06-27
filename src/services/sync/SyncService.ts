/**
 * Queues completed trips for cloud sync and drains the queue when a provider is
 * configured and the device is online. With the NullSyncProvider (v1) trips
 * stay queued locally — this is the seam a real backend plugs into later.
 */

import type { StoragePort, SyncPort } from '@core/ports';

export class SyncService {
  constructor(
    private readonly storage: StoragePort,
    private readonly provider: SyncPort,
  ) {}

  async enqueue(tripId: string): Promise<void> {
    await this.storage.outbox.enqueue({ tripId, queuedAt: Date.now() });
  }

  pendingCount(): Promise<number> {
    return this.storage.outbox.count();
  }

  /** Push all queued trips. No-op when offline or no provider is configured. */
  async flush(): Promise<number> {
    if (!this.provider.isConfigured()) return 0;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;

    const entries = await this.storage.outbox.list();
    let pushed = 0;
    for (const entry of entries) {
      const trip = await this.storage.trips.get(entry.tripId);
      if (!trip) {
        await this.storage.outbox.remove(entry.tripId);
        continue;
      }
      const points = await this.storage.trips.getPoints(entry.tripId);
      try {
        await this.provider.push(trip, points);
        await this.storage.outbox.remove(entry.tripId);
        pushed += 1;
      } catch {
        // Leave it queued; retry on the next flush.
        break;
      }
    }
    return pushed;
  }
}
