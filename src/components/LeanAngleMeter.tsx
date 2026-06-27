import { type ReactElement, useRef } from 'react';
import styles from './LeanAngleMeter.module.css';

interface LeanAngleMeterProps {
  /** Lateral g (positive = right, negative = left). */
  latG: number;
}

/**
 * Lean-angle indicator (sport-bike style). The ideal lean for a given lateral
 * acceleration is atan(a_lat / g); with a_lat already in g this is atan(latG).
 * A horizon line tilts with the lean and we track the session peak. This is a
 * physics estimate from GPS/motion — not a calibrated IMU reading.
 */
export function LeanAngleMeter({ latG }: LeanAngleMeterProps): ReactElement {
  const deg = (Math.atan(latG) * 180) / Math.PI;
  const mag = Math.abs(deg);
  const peakRef = useRef(0);
  if (mag > peakRef.current) peakRef.current = mag;

  const side = deg > 1 ? 'R' : deg < -1 ? 'L' : '–';

  return (
    <div className={styles.lean} role="img" aria-label={`Lean ${Math.round(mag)} degrees`}>
      <div className={styles.dial}>
        <div
          className={styles.horizon}
          style={{ transform: `rotate(${-deg}deg)` }}
        />
        <div className={styles.center}>
          <span className={`${styles.value} tnum`}>{Math.round(mag)}°</span>
        </div>
      </div>
      <span className={styles.sub}>
        Lean {side} · peak {Math.round(peakRef.current)}°
      </span>
    </div>
  );
}
