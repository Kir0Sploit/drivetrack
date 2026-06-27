import type { ReactElement } from 'react';
import styles from './instruments.module.css';

interface CompassProps {
  heading: number | null;
}

const DIRECTIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export function Compass({ heading }: CompassProps): ReactElement {
  const deg = heading ?? 0;
  const dir = DIRECTIONS[Math.round(deg / 45) % 8] ?? 'N';
  return (
    <div className={styles.tile}>
      <span className={styles.label}>Heading</span>
      <div className={styles.compass} role="img" aria-label={`Heading ${dir}`}>
        <span className={styles.compassN}>N</span>
        <div
          className={styles.needle}
          style={{ transform: `rotate(${deg}deg)` }}
        />
      </div>
      <span className={styles.sub}>
        {heading === null ? '—' : `${Math.round(deg)}° ${dir}`}
      </span>
    </div>
  );
}
