/**
 * Active navigation state (destination + planned route). Shared so the Phase 6
 * dashboard can render the route/ETA from the same source as the search screen.
 */

import { create } from 'zustand';
import type { DirectionsResult, ResolvedPlace } from '@core/ports';

interface NavigationState {
  destination: ResolvedPlace | null;
  route: DirectionsResult | null;
  setRoute: (destination: ResolvedPlace, route: DirectionsResult) => void;
  clear: () => void;
}

export const useNavigationStore = create<NavigationState>((set) => ({
  destination: null,
  route: null,
  setRoute: (destination, route) => set({ destination, route }),
  clear: () => set({ destination: null, route: null }),
}));
