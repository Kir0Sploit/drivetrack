import { type ReactElement, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banner } from '@ui/Banner';
import { Button } from '@ui/Button';
import { useNavigation } from '@hooks/useNavigation';
import { useNavigationStore } from '@state/navigationStore';
import { computeRouteProgress } from '@core/math/route';
import { formatDistance, formatDuration } from '@utils/format';
import { env } from '@config/env';
import styles from './Navigate.module.css';

export function NavigatePage(): ReactElement {
  const goTo = useNavigate();
  const { suggestions, loading, error, search, choose, clear } = useNavigation();
  const destination = useNavigationStore((s) => s.destination);
  const route = useNavigationStore((s) => s.route);
  const [query, setQuery] = useState('');

  const onInput = (value: string): void => {
    setQuery(value);
    void search(value);
  };

  const firstPoint = route?.path[0];
  const progress =
    route && firstPoint ? computeRouteProgress(route, firstPoint) : null;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Button variant="ghost" onClick={() => goTo('/')}>
          ‹ Back
        </Button>
        <h2 className={styles.title}>Navigate</h2>
      </header>

      {!env.hasGoogleMaps ? (
        <Banner tone="warning" title="Maps key not configured">
          Set VITE_GOOGLE_MAPS_API_KEY to enable search and directions.
        </Banner>
      ) : null}

      <input
        className={styles.search}
        type="search"
        inputMode="search"
        placeholder="Search a destination in Malaysia"
        value={query}
        onChange={(e) => {
          onInput(e.target.value);
        }}
        aria-label="Search destination"
      />

      {error ? <Banner tone="danger">{error}</Banner> : null}

      {suggestions.length > 0 ? (
        <ul className={styles.list}>
          {suggestions.map((s) => (
            <li key={s.placeId}>
              <button
                className={styles.row}
                onClick={() => {
                  void choose(s.placeId);
                }}
              >
                <span className={styles.primary}>{s.primaryText}</span>
                <span className={styles.secondary}>{s.secondaryText}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {loading ? <p className={styles.muted}>Building route…</p> : null}

      {destination && route ? (
        <section className={styles.routeCard}>
          <div className={styles.routeHead}>
            <span className={styles.primary}>{destination.label}</span>
            <Button variant="secondary" onClick={clear}>
              Clear
            </Button>
          </div>
          <div className={styles.summary}>
            <span>{formatDistance(route.distanceM)}</span>
            <span>·</span>
            <span>{formatDuration(route.durationS * 1000)}</span>
            {progress ? (
              <span className={styles.muted}>
                ETA in {formatDuration(progress.remainingDurationS * 1000)}
              </span>
            ) : null}
          </div>
          <ol className={styles.steps}>
            {route.steps.map((step, i) => (
              <li key={i} className={styles.step}>
                <span className={styles.stepText}>{step.instruction}</span>
                <span className={styles.muted}>
                  {formatDistance(step.distanceM)}
                </span>
              </li>
            ))}
          </ol>
          <p className={styles.muted}>
            Live map + turn-by-turn overlay arrive with the dashboard (Phase 6).
          </p>
        </section>
      ) : null}
    </main>
  );
}
