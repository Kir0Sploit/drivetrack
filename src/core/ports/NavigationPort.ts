/**
 * PORT: Search (Places), geocoding, and turn-by-turn directions.
 * Google adapter today; provider-neutral results keep the UI decoupled.
 */

import type { LatLng } from './MapPort';

export interface PlaceSuggestion {
  readonly placeId: string;
  readonly primaryText: string;
  readonly secondaryText: string;
}

export interface ResolvedPlace {
  readonly placeId: string;
  readonly label: string;
  readonly location: LatLng;
}

export interface RouteStep {
  readonly instruction: string;
  readonly distanceM: number;
  readonly durationS: number;
  readonly maneuver: string | null;
  readonly start: LatLng;
  readonly end: LatLng;
}

export interface DirectionsResult {
  readonly path: LatLng[];
  readonly steps: RouteStep[];
  readonly distanceM: number;
  readonly durationS: number;
}

export interface NavigationPort {
  /** Autocomplete biased to Malaysia. */
  suggest(input: string): Promise<PlaceSuggestion[]>;
  resolvePlace(placeId: string): Promise<ResolvedPlace>;
  reverseGeocode(position: LatLng): Promise<string | null>;
  route(origin: LatLng, destination: LatLng): Promise<DirectionsResult>;
}
