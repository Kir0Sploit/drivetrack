/**
 * Used when no Google Maps API key is configured. It degrades honestly: search
 * returns no suggestions and routing reports a clear, actionable error rather
 * than pretending to navigate or fabricating a route.
 */

import type {
  DirectionsResult,
  LatLng,
  NavigationPort,
  PlaceSuggestion,
  ResolvedPlace,
} from '@core/ports';

const MESSAGE =
  'Navigation is unavailable: set VITE_GOOGLE_MAPS_API_KEY to enable search and directions.';

export class UnavailableNavigationAdapter implements NavigationPort {
  suggest(): Promise<PlaceSuggestion[]> {
    return Promise.resolve([]);
  }
  resolvePlace(): Promise<ResolvedPlace> {
    return Promise.reject(new Error(MESSAGE));
  }
  reverseGeocode(_position: LatLng): Promise<string | null> {
    return Promise.resolve(null);
  }
  route(): Promise<DirectionsResult> {
    return Promise.reject(new Error(MESSAGE));
  }
}
