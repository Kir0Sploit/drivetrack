/**
 * Application bootstrap — constructs concrete adapters, registers them in the
 * DI container, and wires the TrackingService to the telemetry store. This is
 * the only place that knows about both infrastructure and the UI store.
 */

import type { Trip } from '@core/models';
import { DexieStorageAdapter } from '@storage/DexieStorageAdapter';
import { useTelemetry } from '@state/telemetryStore';
import { createGeoAdapter } from '@tracking/adapters/createGeoAdapter';
import { BrowserMotionAdapter } from '@tracking/adapters/BrowserMotionAdapter';
import { TrackingService, type TelemetrySink } from '@tracking/TrackingService';
import { createNavigationAdapter } from '@navigation/createNavigationAdapter';
import { WebSpeechVoiceAdapter } from '@navigation/voice/WebSpeechVoiceAdapter';
import { createMapAdapter } from '@maps/createMapAdapter';
import { OpenMeteoWeatherAdapter } from '@weather/OpenMeteoWeatherAdapter';
import { NullSyncProvider } from './sync/NullSyncProvider';
import { SyncService } from './sync/SyncService';
import { container } from './container';

let tracking: TrackingService | null = null;
let sync: SyncService | null = null;

export function bootstrapServices(): TrackingService {
  if (tracking) return tracking;

  const geo = createGeoAdapter();
  const motion = new BrowserMotionAdapter();
  const storage = new DexieStorageAdapter();
  const syncProvider = new NullSyncProvider();

  container.register('geo', geo);
  container.register('motion', motion);
  container.register('storage', storage);
  container.register('navigation', createNavigationAdapter());
  container.register('voice', new WebSpeechVoiceAdapter());
  container.register('map', createMapAdapter());
  container.register('weather', new OpenMeteoWeatherAdapter());
  container.register('sync', syncProvider);

  sync = new SyncService(storage, syncProvider);

  const sink: TelemetrySink = {
    status: (status) => {
      useTelemetry.getState().setStatus(status);
    },
    telemetry: (telemetry) => {
      useTelemetry.getState().setTelemetry(telemetry);
    },
  };

  tracking = new TrackingService(
    { geo, motion, storage, onTripSaved: handleTripSaved },
    sink,
  );

  // Best-effort: ask the browser to keep our IndexedDB data from being evicted.
  void storage.requestPersistence();

  return tracking;
}

/** Queue a completed trip for cloud sync and attempt to drain immediately. */
function handleTripSaved(trip: Trip): void {
  const service = sync;
  if (!service) return;
  void service.enqueue(trip.id).then(() => service.flush());
}

export function getSyncService(): SyncService {
  if (!sync) bootstrapServices();
  if (!sync) throw new Error('SyncService not initialized');
  return sync;
}

export function getTrackingService(): TrackingService {
  return tracking ?? bootstrapServices();
}
