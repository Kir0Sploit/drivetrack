import { type ReactElement, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@ui/Button';
import { Banner } from '@ui/Banner';
import { useSettings } from '@state/settingsStore';
import { useVehicles } from '@state/vehicleStore';
import { useStorageInfo } from '@hooks/useStorageInfo';
import { useOnlineStatus } from '@hooks/useOnlineStatus';
import { container } from '@services/container';
import styles from './Settings.module.css';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function SettingsPage(): ReactElement {
  const goTo = useNavigate();
  const settings = useSettings();
  const activeVehicle = useVehicles((s) => s.getActive());
  const { info, pendingSync, refresh } = useStorageInfo();
  const online = useOnlineStatus();
  const [cleared, setCleared] = useState(false);

  const onClear = async (): Promise<void> => {
    if (!container.has('storage')) return;
    await container.get('storage').clearAll();
    setCleared(true);
    refresh();
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Button variant="ghost" onClick={() => goTo('/')}>
          ‹ Back
        </Button>
        <h2 className={styles.title}>Settings</h2>
      </header>

      <section className={styles.group}>
        <div className={styles.row}>
          <span>Vehicle</span>
          <span className={styles.muted}>
            {activeVehicle.make} {activeVehicle.model}
          </span>
        </div>
        <div className={styles.row}>
          <span>Theme</span>
          <Button variant="secondary" onClick={settings.toggleTheme}>
            {settings.theme === 'dark' ? 'Dark' : 'Light'}
          </Button>
        </div>
        <label className={styles.row}>
          <span>High contrast</span>
          <input
            type="checkbox"
            checked={settings.highContrast}
            onChange={(e) => {
              settings.setHighContrast(e.target.checked);
            }}
          />
        </label>
        <label className={styles.row}>
          <span>Voice guidance</span>
          <input
            type="checkbox"
            checked={settings.voiceGuidance}
            onChange={(e) => {
              settings.setVoiceGuidance(e.target.checked);
            }}
          />
        </label>
        <label className={styles.row}>
          <span>Keep screen on</span>
          <input
            type="checkbox"
            checked={settings.keepScreenOn}
            onChange={(e) => {
              settings.setKeepScreenOn(e.target.checked);
            }}
          />
        </label>
      </section>

      <section className={styles.group}>
        <div className={styles.row}>
          <span>Connection</span>
          <span className={styles.muted}>{online ? 'Online' : 'Offline'}</span>
        </div>
        <div className={styles.row}>
          <span>Storage used</span>
          <span className={styles.muted}>
            {info ? formatBytes(info.usageBytes) : '—'}
            {info && info.quotaBytes > 0
              ? ` / ${formatBytes(info.quotaBytes)}`
              : ''}
          </span>
        </div>
        <div className={styles.row}>
          <span>Persistent storage</span>
          <span className={styles.muted}>
            {info?.persisted ? 'Granted' : 'Best-effort'}
          </span>
        </div>
        <div className={styles.row}>
          <span>Pending cloud sync</span>
          <span className={styles.muted}>
            {pendingSync} queued (local-only in v1)
          </span>
        </div>
      </section>

      {cleared ? (
        <Banner tone="info">All local data cleared.</Banner>
      ) : null}

      <section className={styles.group}>
        <Button variant="danger" fullWidth onClick={() => void onClear()}>
          Clear all data
        </Button>
      </section>

      <p className={styles.muted}>
        Offline maps and cloud sync are planned. Map tiles are not cached
        (Google ToS); journey tracking works fully offline.
      </p>
    </main>
  );
}
