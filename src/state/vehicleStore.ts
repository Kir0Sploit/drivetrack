/**
 * Vehicle garage (persisted). A sensible default is provided so journeys can
 * start before the onboarding/garage UI is built. Custom entry + the full
 * picker land with the settings screen.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Vehicle } from '@core/models';
import { uid } from '@utils/id';

const defaultVehicle: Vehicle = {
  id: 'default-myvi',
  type: 'car',
  make: 'Perodua',
  model: 'Myvi',
  isCustom: false,
  createdAt: 0,
};

interface VehicleState {
  vehicles: Vehicle[];
  activeId: string;
  getActive: () => Vehicle;
  add: (input: Omit<Vehicle, 'id' | 'createdAt'>) => Vehicle;
  setActive: (id: string) => void;
  setType: (type: Vehicle['type']) => void;
}

export const useVehicles = create<VehicleState>()(
  persist(
    (set, get) => ({
      vehicles: [defaultVehicle],
      activeId: defaultVehicle.id,
      getActive: () => {
        const { vehicles, activeId } = get();
        return vehicles.find((v) => v.id === activeId) ?? defaultVehicle;
      },
      add: (input) => {
        const vehicle: Vehicle = { ...input, id: uid(), createdAt: Date.now() };
        set((s) => ({
          vehicles: [...s.vehicles, vehicle],
          activeId: vehicle.id,
        }));
        return vehicle;
      },
      setActive: (id) => set({ activeId: id }),
      setType: (type) =>
        set((s) => ({
          vehicles: s.vehicles.map((v) =>
            v.id === s.activeId ? { ...v, type } : v,
          ),
        })),
    }),
    { name: 'drivetrack.vehicles' },
  ),
);
