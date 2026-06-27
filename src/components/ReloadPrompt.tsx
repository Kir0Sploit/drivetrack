/**
 * Surfaces service-worker lifecycle events: confirms the app is ready to work
 * offline, and prompts to reload when a new version is available. Backed by
 * vite-plugin-pwa's virtual register module.
 */

import type { ReactElement } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@ui/Button';
import styles from './ReloadPrompt.module.css';

export function ReloadPrompt(): ReactElement | null {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!offlineReady && !needRefresh) return null;

  const dismiss = (): void => {
    setOfflineReady(false);
    setNeedRefresh(false);
  };

  return (
    <div className={styles.toast} role="alert">
      <span className={styles.message}>
        {needRefresh
          ? 'A new version is available.'
          : 'Ready to work offline.'}
      </span>
      <div className={styles.actions}>
        {needRefresh ? (
          <Button onClick={() => void updateServiceWorker(true)}>Reload</Button>
        ) : null}
        <Button variant="ghost" onClick={dismiss}>
          Dismiss
        </Button>
      </div>
    </div>
  );
}
