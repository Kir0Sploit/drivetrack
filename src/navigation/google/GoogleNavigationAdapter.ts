/**
 * NavigationPort backed by the Google Maps JS API (current Places API +
 * Directions + Geocoding). All results are mapped to our provider-neutral
 * shapes, so swapping to another provider later means writing one new adapter.
 */

import { MALAYSIA_BOUNDS } from '@config/constants';
import type {
  DirectionsResult,
  LatLng,
  NavigationPort,
  PlaceSuggestion,
  ResolvedPlace,
  RouteStep,
} from '@core/ports';
import { stripHtml } from '@utils/html';
import { getLoader } from '@maps/google/loader';

/** Bias autocomplete toward Malaysia. */
const MY_LOCATION_BIAS = {
  west: MALAYSIA_BOUNDS.west,
  south: MALAYSIA_BOUNDS.south,
  east: MALAYSIA_BOUNDS.east,
  north: MALAYSIA_BOUNDS.north,
};

export class GoogleNavigationAdapter implements NavigationPort {
  private placesLib: google.maps.PlacesLibrary | null = null;
  private routesLib: google.maps.RoutesLibrary | null = null;
  private geocodingLib: google.maps.GeocodingLibrary | null = null;

  private async places(): Promise<google.maps.PlacesLibrary> {
    this.placesLib ??= await getLoader().importLibrary('places');
    return this.placesLib;
  }
  private async routes(): Promise<google.maps.RoutesLibrary> {
    this.routesLib ??= await getLoader().importLibrary('routes');
    return this.routesLib;
  }
  private async geocoding(): Promise<google.maps.GeocodingLibrary> {
    this.geocodingLib ??= await getLoader().importLibrary('geocoding');
    return this.geocodingLib;
  }

  async suggest(input: string): Promise<PlaceSuggestion[]> {
    if (input.trim().length === 0) return [];
    const { AutocompleteSuggestion } = await this.places();
    const { suggestions } =
      await AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input,
        includedRegionCodes: ['my'],
        locationBias: MY_LOCATION_BIAS,
        language: 'en',
      });

    return suggestions.flatMap((s): PlaceSuggestion[] => {
      const p = s.placePrediction;
      if (!p) return [];
      const main = p.mainText?.text ?? p.text.text;
      const secondary = p.secondaryText?.text ?? '';
      return [
        { placeId: p.placeId, primaryText: main, secondaryText: secondary },
      ];
    });
  }

  async resolvePlace(placeId: string): Promise<ResolvedPlace> {
    const { Place } = await this.places();
    const place = new Place({ id: placeId });
    await place.fetchFields({
      fields: ['location', 'displayName', 'formattedAddress'],
    });
    const loc = place.location;
    if (!loc) throw new Error('Place has no location');
    return {
      placeId,
      label: place.displayName ?? place.formattedAddress ?? placeId,
      location: { lat: loc.lat(), lng: loc.lng() },
    };
  }

  async reverseGeocode(position: LatLng): Promise<string | null> {
    const { Geocoder } = await this.geocoding();
    const result = await new Geocoder().geocode({ location: position });
    return result.results[0]?.formatted_address ?? null;
  }

  async route(origin: LatLng, destination: LatLng): Promise<DirectionsResult> {
    const { DirectionsService } = await this.routes();
    const result = await new DirectionsService().route({
      origin,
      destination,
      travelMode: google.maps.TravelMode.DRIVING,
      region: 'my',
    });

    const route = result.routes[0];
    const leg = route?.legs[0];
    if (!route || !leg) throw new Error('No route found');

    const path: LatLng[] = route.overview_path.map((p) => ({
      lat: p.lat(),
      lng: p.lng(),
    }));

    const steps: RouteStep[] = leg.steps.map((s) => ({
      instruction: stripHtml(s.instructions),
      distanceM: s.distance?.value ?? 0,
      durationS: s.duration?.value ?? 0,
      maneuver: s.maneuver ? s.maneuver : null,
      start: { lat: s.start_location.lat(), lng: s.start_location.lng() },
      end: { lat: s.end_location.lat(), lng: s.end_location.lng() },
    }));

    return {
      path,
      steps,
      distanceM: leg.distance?.value ?? 0,
      durationS: leg.duration?.value ?? 0,
    };
  }
}
