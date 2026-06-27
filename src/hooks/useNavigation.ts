/**
 * React binding for search + directions. Components call search()/choose()/
 * routeTo() and read suggestions, the planned route, and any error — without
 * touching the navigation port, geolocation, or voice adapters directly.
 */

import { useCallback, useState } from 'react';
import { DEFAULT_CENTER } from '@config/constants';
import type { LatLng, PlaceSuggestion, ResolvedPlace } from '@core/ports';
import { container } from '@services/container';
import { useNavigationStore } from '@state/navigationStore';
import { useRecentPlaces } from '@state/recentPlacesStore';

export interface NavigationController {
  suggestions: PlaceSuggestion[];
  loading: boolean;
  error: string | null;
  search: (input: string) => Promise<void>;
  choose: (placeId: string) => Promise<void>;
  routeTo: (place: ResolvedPlace) => Promise<void>;
  dropPin: (position: LatLng) => Promise<void>;
  clear: () => void;
}

async function currentOrigin(): Promise<LatLng> {
  try {
    const fix = await container.get('geo').getCurrent();
    return { lat: fix.lat, lng: fix.lng };
  } catch {
    return { lat: DEFAULT_CENTER.lat, lng: DEFAULT_CENTER.lng };
  }
}

export function useNavigation(): NavigationController {
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setRoute = useNavigationStore((s) => s.setRoute);
  const clearStore = useNavigationStore((s) => s.clear);
  const addRecent = useRecentPlaces((s) => s.add);

  const routeTo = useCallback(
    async (place: ResolvedPlace): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const nav = container.get('navigation');
        const origin = await currentOrigin();
        const route = await nav.route(origin, place.location);
        setRoute(place, route);
        addRecent(place);
        setSuggestions([]);

        const first = route.steps[0];
        if (first && container.has('voice')) {
          container.get('voice').speak(first.instruction);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not build a route');
      } finally {
        setLoading(false);
      }
    },
    [setRoute, addRecent],
  );

  const search = useCallback(async (input: string): Promise<void> => {
    setError(null);
    if (input.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    try {
      const results = await container.get('navigation').suggest(input);
      setSuggestions(results);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Search failed');
      setSuggestions([]);
    }
  }, []);

  const choose = useCallback(
    async (placeId: string): Promise<void> => {
      try {
        const place = await container.get('navigation').resolvePlace(placeId);
        await routeTo(place);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not resolve place');
      }
    },
    [routeTo],
  );

  const dropPin = useCallback(
    async (position: LatLng): Promise<void> => {
      const nav = container.get('navigation');
      let label = 'Dropped pin';
      try {
        label = (await nav.reverseGeocode(position)) ?? label;
      } catch {
        /* keep default label */
      }
      await routeTo({ placeId: `pin:${position.lat},${position.lng}`, label, location: position });
    },
    [routeTo],
  );

  const clear = useCallback((): void => {
    clearStore();
    setSuggestions([]);
    setError(null);
  }, [clearStore]);

  return { suggestions, loading, error, search, choose, routeTo, dropPin, clear };
}
