/**
 * PORT: Cloud sync. No provider exists in v1 (local-first), so the only
 * implementation is NullSyncProvider (isConfigured = false). Completed trips are
 * queued in a local outbox; when a real provider (Supabase/Firebase/CloudKit)
 * is added, the queue drains without changing the tracking or storage layers.
 */

import type { GpsPoint, Trip } from '@core/models';

export interface SyncPort {
  isConfigured(): boolean;
  push(trip: Trip, points: GpsPoint[]): Promise<void>;
}
