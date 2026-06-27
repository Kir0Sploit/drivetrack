/**
 * The only sync provider in v1. It is not configured, so the SyncService never
 * attempts a network push — completed trips simply remain queued in the local
 * outbox until a real cloud provider is added. No data leaves the device.
 */

import type { SyncPort } from '@core/ports';

export class NullSyncProvider implements SyncPort {
  isConfigured(): boolean {
    return false;
  }
  push(): Promise<void> {
    return Promise.reject(new Error('No cloud sync provider configured'));
  }
}
