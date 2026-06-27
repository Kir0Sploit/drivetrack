import { useCallback, useEffect, useState } from 'react';
import type { Trip } from '@core/models';
import type { TripQuery } from '@core/ports';
import { container } from '@services/container';

interface TripsState {
  trips: Trip[];
  loading: boolean;
  remove: (id: string) => Promise<void>;
  refresh: () => void;
}

export function useTrips(query: TripQuery = {}): TripsState {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const search = query.search ?? '';

  const refresh = useCallback((): void => {
    if (!container.has('storage')) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void container
      .get('storage')
      .trips.list(search ? { search } : {})
      .then((list) => {
        setTrips(list.filter((t) => t.status === 'completed'));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [search]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const remove = useCallback(
    async (id: string): Promise<void> => {
      if (!container.has('storage')) return;
      await container.get('storage').trips.remove(id);
      setTrips((prev) => prev.filter((t) => t.id !== id));
    },
    [],
  );

  return { trips, loading, remove, refresh };
}
