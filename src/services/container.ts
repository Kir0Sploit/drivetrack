/**
 * Composition root / dependency-injection container.
 *
 * Adapters are wired here and ONLY here, so use cases and UI depend on port
 * interfaces, never concrete implementations. Ports filled in later phases:
 *   - geo, motion ......... Phase 4 (tracking engine)
 *   - navigation .......... Phase 5
 *   - map ................. Phase 6 (dashboard)
 *   - storage ............. Phase 4/8
 *   - weather ............. Phase 6
 * The incident provider is wired now as the honest NullIncidentProvider.
 */

import type {
  GeoPort,
  IncidentPort,
  MapPort,
  MotionPort,
  NavigationPort,
  StoragePort,
  SyncPort,
  VoicePort,
  WeatherPort,
} from '@core/ports';
import { NullIncidentProvider } from './incidents/NullIncidentProvider';

export interface Services {
  readonly incidents: IncidentPort;
  geo?: GeoPort;
  motion?: MotionPort;
  navigation?: NavigationPort;
  voice?: VoicePort;
  map?: MapPort;
  storage?: StoragePort;
  weather?: WeatherPort;
  sync?: SyncPort;
}

class Container {
  private readonly services: Services = {
    incidents: new NullIncidentProvider(),
  };

  register<K extends keyof Services>(key: K, impl: Services[K]): void {
    this.services[key] = impl;
  }

  get<K extends keyof Services>(key: K): NonNullable<Services[K]> {
    const value = this.services[key];
    if (value == null) {
      throw new Error(
        `Service "${key}" is not wired yet. It is scheduled for a later phase.`,
      );
    }
    return value;
  }

  has(key: keyof Services): boolean {
    return this.services[key] != null;
  }
}

/** Singleton container for the app. */
export const container = new Container();
