import { env } from '@config/env';
import type { NavigationPort } from '@core/ports';
import { GoogleNavigationAdapter } from './google/GoogleNavigationAdapter';
import { UnavailableNavigationAdapter } from './UnavailableNavigationAdapter';

export function createNavigationAdapter(): NavigationPort {
  return env.hasGoogleMaps
    ? new GoogleNavigationAdapter()
    : new UnavailableNavigationAdapter();
}
