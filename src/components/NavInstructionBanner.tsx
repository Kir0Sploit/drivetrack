import type { ReactElement } from 'react';
import type { RouteStep } from '@core/ports';
import { maneuverIcon } from '@core/navigation/maneuvers';
import { formatDistance } from '@utils/format';
import styles from './NavInstructionBanner.module.css';

interface NavInstructionBannerProps {
  step: RouteStep | null;
  distanceToManeuverM: number;
  nextStep?: RouteStep | null;
  arrived?: boolean;
}

export function NavInstructionBanner({
  step,
  distanceToManeuverM,
  nextStep = null,
  arrived = false,
}: NavInstructionBannerProps): ReactElement | null {
  if (arrived) {
    return (
      <div className={`${styles.banner} ${styles.arrived}`} role="status">
        <span className={styles.icon}>🏁</span>
        <div className={styles.text}>
          <span className={styles.instruction}>You have arrived</span>
        </div>
      </div>
    );
  }

  if (!step) return null;

  return (
    <div className={styles.banner} role="status" aria-live="polite">
      <span className={styles.icon}>{maneuverIcon(step.maneuver)}</span>
      <div className={styles.text}>
        <span className={styles.distance}>
          In {formatDistance(distanceToManeuverM)}
        </span>
        <span className={styles.instruction}>{step.instruction}</span>
        {nextStep ? (
          <span className={styles.then}>
            then {maneuverIcon(nextStep.maneuver)} {nextStep.instruction}
          </span>
        ) : null}
      </div>
    </div>
  );
}
