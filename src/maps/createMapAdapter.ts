import { env } from '@config/env';
import type { MapPort } from '@core/ports';
import { GoogleMapAdapter } from './google/GoogleMapAdapter';
import { NullMapAdapter } from './NullMapAdapter';

export function createMapAdapter(): MapPort {
  return env.hasGoogleMaps ? new GoogleMapAdapter() : new NullMapAdapter();
}
