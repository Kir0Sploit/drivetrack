import { useCallback, useEffect, useState } from 'react';
import type { StorageInfo } from '@core/ports';
import { container } from '@services/container';

interface StorageInfoState {
  info: StorageInfo | null;
  pendingSync: number;
  refresh: () => void;
}

export function useStorageInfo(): StorageInfoState {
  const [info, setInfo] = useState<StorageInfo | null>(null);
  const [pendingSync, setPendingSync] = useState(0);

  const refresh = useCallback((): void => {
    if (!container.has('storage')) return;
    const storage = container.get('storage');
    void storage.getInfo().then(setInfo);
    void storage.outbox.count().then(setPendingSync);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { info, pendingSync, refresh };
}
