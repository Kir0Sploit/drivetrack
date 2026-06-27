import { type ReactElement, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@ui/Button';
import { StatTile } from '@components/StatTile';
import { RouteReplayMap } from '@components/RouteReplayMap';
import { TimeSeriesChart } from '@components/TimeSeriesChart';
import type { GpsPoint, Trip, VehicleType } from '@core/models';
import { buildSeries, hasData } from '@core/analytics/series';
import { type ExportFormat, exportTrip } from '@core/export/tripExport';
import { container } from '@services/container';
import { useVehicles } from '@state/vehicleStore';
import { downloadFile } from '@utils/download';
import { palette } from '@styles/tokens';
import {
  formatDate,
  formatClock,
  formatDistance,
  formatDuration,
  speedKmhFromMps,
} from '@utils/format';
import styles from './TripDetail.module.css';

export function TripDetailPage(): ReactElement {
  const goTo = useNavigate();
  const { id = '' } = useParams<{ id: string }>();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [points, setPoints] = useState<GpsPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const vehicles = useVehicles((s) => s.vehicles);

  const series = useMemo(() => buildSeries(points), [points]);
  const vehicleType: VehicleType =
    vehicles.find((v) => v.id === trip?.vehicleId)?.type ?? 'car';

  useEffect(() => {
    if (!container.has('storage') || !id) {
      setLoading(false);
      return;
    }
    const storage = container.get('storage');
    let cancelled = false;
    void Promise.all([storage.trips.get(id), storage.trips.getPoints(id)]).then(
      ([t, p]) => {
        if (cancelled) return;
        setTrip(t ?? null);
        setPoints(p);
        setLoading(false);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [id]);

  const onExport = (format: ExportFormat): void => {
    if (!trip) return;
    downloadFile(exportTrip(format, trip, points));
  };

  if (loading) {
    return (
      <main className={styles.page}>
        <p className={styles.muted}>Loading…</p>
      </main>
    );
  }

  if (!trip) {
    return (
      <main className={styles.page}>
        <Button variant="ghost" onClick={() => goTo('/history')}>
          ‹ Back
        </Button>
        <p className={styles.muted}>Trip not found.</p>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Button variant="ghost" onClick={() => goTo('/history')}>
          ‹ Back
        </Button>
        <h2 className={styles.title}>
          {formatDate(trip.startTime)} · {formatClock(trip.startTime)}
        </h2>
      </header>

      <div className={styles.tiles}>
        <StatTile label="Distance" value={formatDistance(trip.stats.distanceM)} />
        <StatTile label="Duration" value={formatDuration(trip.durationMs)} />
        <StatTile
          label="Moving"
          value={formatDuration(trip.stats.movingTimeMs)}
        />
        <StatTile
          label="Stopped"
          value={formatDuration(trip.stats.stoppedTimeMs)}
        />
        <StatTile
          label="Max speed"
          value={`${speedKmhFromMps(trip.stats.maxSpeedMps)} km/h`}
        />
        <StatTile
          label="Avg speed"
          value={`${speedKmhFromMps(trip.stats.avgSpeedMps)} km/h`}
        />
        <StatTile label="Peak G" value={`${trip.stats.peakG.toFixed(2)} g`} />
        <StatTile
          label="Altitude"
          value={
            trip.stats.minAltitude === null || trip.stats.maxAltitude === null
              ? '—'
              : `${Math.round(trip.stats.minAltitude)}–${Math.round(trip.stats.maxAltitude)} m`
          }
        />
      </div>

      <div className={styles.analytics}>
        <RouteReplayMap points={points} vehicleType={vehicleType} />
        {points.length > 1 ? (
          <>
            <TimeSeriesChart
              title="Speed (km/h)"
              x={series.t}
              series={[
                { label: 'km/h', stroke: palette.brand, values: series.speedKmh },
              ]}
            />
            {hasData(series.altitude) ? (
              <TimeSeriesChart
                title="Elevation (m)"
                x={series.t}
                series={[
                  { label: 'm', stroke: palette.success, values: series.altitude },
                ]}
              />
            ) : null}
            {hasData(series.gForce) ? (
              <TimeSeriesChart
                title="G-force"
                x={series.t}
                series={[
                  { label: 'g', stroke: palette.warning, values: series.gForce },
                ]}
              />
            ) : null}
          </>
        ) : null}
      </div>

      <section className={styles.export}>
        <span className={styles.muted}>Export {points.length} points</span>
        <div className={styles.exportButtons}>
          <Button variant="secondary" onClick={() => onExport('gpx')}>
            GPX
          </Button>
          <Button variant="secondary" onClick={() => onExport('json')}>
            JSON
          </Button>
          <Button variant="secondary" onClick={() => onExport('csv')}>
            CSV
          </Button>
        </div>
      </section>
    </main>
  );
}
