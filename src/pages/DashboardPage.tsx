import { type ReactElement, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@ui/Button';
import { Speedometer } from '@components/Speedometer';
import { DashboardMap } from '@components/DashboardMap';
import { LeanAngleMeter } from '@components/LeanAngleMeter';
import { NavInstructionBanner } from '@components/NavInstructionBanner';
import { ConnectionIndicator } from '@components/ConnectionIndicator';
import { RecordingIndicator } from '@components/RecordingIndicator';
import { computeRouteProgress } from '@core/math/route';
import { useJourney } from '@hooks/useJourney';
import { useClock } from '@hooks/useClock';
import { useReverseGeocode } from '@hooks/useReverseGeocode';
import { useVoiceGuidance } from '@hooks/useVoiceGuidance';
import { useReroute } from '@hooks/useReroute';
import { useVehicles } from '@state/vehicleStore';
import { useNavigationStore } from '@state/navigationStore';
import { formatClock, formatDistance, formatDuration } from '@utils/format';
import styles from './Dashboard.module.css';

export function DashboardPage(): ReactElement {
  const goTo = useNavigate();
  const { status, telemetry, start, stop } = useJourney();
  const getActive = useVehicles((s) => s.getActive);
  const route = useNavigationStore((s) => s.route);
  const destination = useNavigationStore((s) => s.destination);
  const now = useClock();
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    if (status === 'idle') void start(getActive());
  }, [status, start, getActive]);

  const position =
    telemetry.lat !== null && telemetry.lng !== null
      ? { lat: telemetry.lat, lng: telemetry.lng }
      : null;
  const street = useReverseGeocode(position);

  const progress =
    route && position ? computeRouteProgress(route, position) : null;
  const nextStep =
    route && progress ? (route.steps[progress.nextStepIndex] ?? null) : null;
  const followingStep =
    route && progress
      ? (route.steps[progress.nextStepIndex + 1] ?? null)
      : null;
  const arrived = progress !== null && progress.remainingDistanceM <= 25;

  useVoiceGuidance(route, progress);
  useReroute(route, destination, position);

  const onStop = async (): Promise<void> => {
    await stop();
    goTo('/');
  };

  return (
    <main className={styles.dashboard}>
      <DashboardMap />

      <div className={styles.topOverlay}>
        <div className={styles.chips}>
          <span className={styles.chip}>
            <RecordingIndicator status={status} elapsedMs={telemetry.elapsedMs} />
          </span>
          <span className={styles.chip}>
            GPS{' '}
            {telemetry.accuracy > 0
              ? `±${Math.round(telemetry.accuracy)}m`
              : '—'}
          </span>
          <span className={styles.chip}>{formatClock(now)}</span>
          <ConnectionIndicator />
        </div>
        {street ? <div className={styles.street}>{street}</div> : null}
        {route && (nextStep || arrived) ? (
          <NavInstructionBanner
            step={nextStep}
            distanceToManeuverM={progress?.distanceToNextManeuverM ?? 0}
            nextStep={followingStep}
            arrived={arrived}
          />
        ) : null}
        {progress && !arrived ? (
          <div className={styles.eta}>
            <span>{formatDistance(progress.remainingDistanceM)} left</span>
            <span>·</span>
            <span>
              ETA {formatDuration(progress.remainingDurationS * 1000)}
            </span>
          </div>
        ) : null}
      </div>

      <div className={styles.bottomOverlay}>
        <div className={styles.cluster}>
          <Speedometer
            speedKmh={telemetry.speedKmh}
            vehicleType={getActive().type}
            compact
          />
          <LeanAngleMeter latG={telemetry.gForceLat} />
          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Distance</span>
              <span className={`${styles.statValue} tnum`}>
                {formatDistance(telemetry.distanceM)}
              </span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Time</span>
              <span className={`${styles.statValue} tnum`}>
                {formatDuration(telemetry.elapsedMs)}
              </span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Peak G</span>
              <span className={`${styles.statValue} tnum`}>
                {telemetry.peakG.toFixed(2)}
              </span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Altitude</span>
              <span className={`${styles.statValue} tnum`}>
                {telemetry.altitude === null
                  ? '—'
                  : `${Math.round(telemetry.altitude)}m`}
              </span>
            </div>
          </div>
        </div>
        <Button variant="danger" fullWidth onClick={() => void onStop()}>
          ◼ Stop journey
        </Button>
      </div>
    </main>
  );
}
