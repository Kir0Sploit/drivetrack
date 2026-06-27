/**
 * Recently navigated destinations (persisted, most-recent first). Powers the
 * "recent" list shown in search, like Google Maps / Waze.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ResolvedPlace } from '@core/ports';

const MAX = 8;

interface RecentPlacesState {
  places: ResolvedPlace[];
  add: (place: ResolvedPlace) => void;
  clear: () => void;
}

export const useRecentPlaces = create<RecentPlacesState>()(
  persist(
    (set) => ({
      places: [],
      add: (place) =>
        set((s) => {
          const deduped = s.places.filter(
            (p) =>
              p.placeId !== place.placeId &&
              (Math.abs(p.location.lat - place.location.lat) > 1e-5 ||
                Math.abs(p.location.lng - place.location.lng) > 1e-5),
          );
          return { places: [place, ...deduped].slice(0, MAX) };
        }),
      clear: () => set({ places: [] }),
    }),
    { name: 'drivetrack.recents' },
  ),
);
