import { type ReactElement, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@ui/Button';
import { HomeMap } from '@components/HomeMap';
import { useNavigation } from '@hooks/useNavigation';
import { useNavigationStore } from '@state/navigationStore';
import { useRecentPlaces } from '@state/recentPlacesStore';
import { useVehicles } from '@state/vehicleStore';
import { formatDistance, formatDuration } from '@utils/format';
import { needsScreenOnWarning } from '@utils/platform';
import styles from './Home.module.css';

export function HomePage(): ReactElement {
  const navigate = useNavigate();
  const { suggestions, loading, error, search, choose, routeTo, dropPin, clear } =
    useNavigation();
  const destination = useNavigationStore((s) => s.destination);
  const route = useNavigationStore((s) => s.route);
  const recents = useRecentPlaces((s) => s.places);
  const vehicleType = useVehicles((s) => s.getActive().type);
  const setVehicleType = useVehicles((s) => s.setType);
  const [query, setQuery] = useState('');

  const onInput = (value: string): void => {
    setQuery(value);
    void search(value);
  };

  const onChoose = (placeId: string, label: string): void => {
    setQuery(label);
    void choose(placeId);
  };

  const onClear = (): void => {
    clear();
    setQuery('');
  };

  return (
    <main className={styles.home}>
      <HomeMap onMapPick={(p) => void dropPin(p)} />

      <div className={styles.top}>
        <div className={styles.searchRow}>
          <span className={styles.searchIcon}>🔍</span>
          <input
            className={styles.search}
            type="search"
            placeholder="Where to?"
            value={query}
            onChange={(e) => {
              onInput(e.target.value);
            }}
            aria-label="Search destination"
          />
          <button
            className={styles.iconButton}
            onClick={() => navigate('/settings')}
            aria-label="Settings"
          >
            ⚙
          </button>
        </div>

        {error ? <div className={styles.error}>{error}</div> : null}

        {suggestions.length > 0 ? (
          <ul className={styles.suggestions}>
            {suggestions.map((s) => (
              <li key={s.placeId}>
                <button
                  className={styles.suggestion}
                  onClick={() => {
                    onChoose(s.placeId, s.primaryText);
                  }}
                >
                  <span className={styles.primary}>{s.primaryText}</span>
                  <span className={styles.secondary}>{s.secondaryText}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {query.length === 0 &&
        suggestions.length === 0 &&
        !destination &&
        recents.length > 0 ? (
          <ul className={styles.suggestions}>
            {recents.map((p) => (
              <li key={p.placeId}>
                <button
                  className={styles.suggestion}
                  onClick={() => void routeTo(p)}
                >
                  <span className={styles.primary}>🕘 {p.label}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className={styles.bottom}>
        {loading ? <p className={styles.muted}>Building route…</p> : null}

        <div className={styles.vehicleToggle} role="group" aria-label="Vehicle">
          <button
            className={`${styles.vehicleBtn} ${vehicleType === 'car' ? styles.vehicleActive : ''}`}
            onClick={() => {
              setVehicleType('car');
            }}
            aria-pressed={vehicleType === 'car'}
          >
            🚗 Car
          </button>
          <button
            className={`${styles.vehicleBtn} ${vehicleType === 'motorcycle' ? styles.vehicleActive : ''}`}
            onClick={() => {
              setVehicleType('motorcycle');
            }}
            aria-pressed={vehicleType === 'motorcycle'}
          >
            🏍️ Bike
          </button>
        </div>

        {destination && route ? (
          <div className={styles.routeCard}>
            <div className={styles.routeInfo}>
              <span className={styles.primary}>{destination.label}</span>
              <span className={styles.muted}>
                {formatDistance(route.distanceM)} ·{' '}
                {formatDuration(route.durationS * 1000)}
              </span>
            </div>
            <div className={styles.actions}>
              <Button fullWidth onClick={() => navigate('/dashboard')}>
                ◉ Start drive
              </Button>
              <Button variant="secondary" onClick={onClear}>
                Clear
              </Button>
            </div>
          </div>
        ) : (
          <>
            <p className={styles.hint}>
              Search or tap the map to drop a pin and navigate.
            </p>
            <div className={styles.actions}>
              <Button fullWidth onClick={() => navigate('/dashboard')}>
                ◉ Start Journey
              </Button>
              <Button variant="secondary" onClick={() => navigate('/history')}>
                History
              </Button>
            </div>
          </>
        )}

        {needsScreenOnWarning() ? (
          <p className={styles.hint}>
            Keep the screen on while driving — browser GPS pauses when locked.
          </p>
        ) : null}
      </div>
    </main>
  );
}
