import { type ReactElement, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@ui/Button';
import { useTrips } from '@hooks/useTrips';
import type { Trip } from '@core/models';
import {
  dayKey,
  formatClock,
  formatDate,
  formatDistance,
  formatDuration,
  speedKmhFromMps,
} from '@utils/format';
import styles from './History.module.css';

interface DayGroup {
  key: string;
  label: string;
  trips: Trip[];
}

function groupByDay(trips: Trip[]): DayGroup[] {
  const map = new Map<string, Trip[]>();
  for (const trip of trips) {
    const key = dayKey(trip.startTime);
    const bucket = map.get(key) ?? [];
    bucket.push(trip);
    map.set(key, bucket);
  }
  return [...map.entries()].map(([key, group]) => ({
    key,
    label: group[0] ? formatDate(group[0].startTime) : key,
    trips: group,
  }));
}

export function HistoryPage(): ReactElement {
  const goTo = useNavigate();
  const [search, setSearch] = useState('');
  const { trips, loading, remove } = useTrips({ search });
  const groups = useMemo(() => groupByDay(trips), [trips]);

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Button variant="ghost" onClick={() => goTo('/')}>
          ‹ Back
        </Button>
        <h2 className={styles.title}>History</h2>
      </header>

      <input
        className={styles.search}
        type="search"
        placeholder="Search by destination"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
        }}
        aria-label="Search trips"
      />

      {loading ? <p className={styles.muted}>Loading…</p> : null}
      {!loading && trips.length === 0 ? (
        <p className={styles.muted}>No trips yet. Start a journey to record one.</p>
      ) : null}

      {groups.map((group) => (
        <section key={group.key} className={styles.group}>
          <h3 className={styles.day}>{group.label}</h3>
          {group.trips.map((trip) => (
            <div key={trip.id} className={styles.row}>
              <button
                className={styles.rowMain}
                onClick={() => goTo(`/trip/${trip.id}`)}
              >
                <span className={styles.time}>{formatClock(trip.startTime)}</span>
                <span className={styles.summary}>
                  {formatDistance(trip.stats.distanceM)} ·{' '}
                  {formatDuration(trip.durationMs)}
                </span>
                <span className={styles.muted}>
                  max {speedKmhFromMps(trip.stats.maxSpeedMps)} · avg{' '}
                  {speedKmhFromMps(trip.stats.avgSpeedMps)} km/h
                </span>
              </button>
              <button
                className={styles.delete}
                aria-label="Delete trip"
                onClick={() => void remove(trip.id)}
              >
                🗑
              </button>
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
