import type { ReactElement } from 'react';
import { useOnlineStatus } from '@hooks/useOnlineStatus';
import styles from './ConnectionIndicator.module.css';

/**
 * Shows an offline badge. Tracking continues offline (GPS is device-side and
 * trips persist to IndexedDB); only network features (maps tiles, weather,
 * search) are affected.
 */
export function ConnectionIndicator(): ReactElement | null {
  const online = useOnlineStatus();
  if (online) return null;
  return (
    <span className={styles.offline} role="status">
      ⚠ Offline — tracking continues, saved locally
    </span>
  );
}
