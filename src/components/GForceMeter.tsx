import type { ReactElement } from 'react';
import styles from './instruments.module.css';

interface GForceMeterProps {
  longG: number;
  latG: number;
  peakG: number;
}

const MAX_G = 1; // full-scale deflection at 1 g

function pct(g: number): number {
  const clamped = Math.max(-MAX_G, Math.min(MAX_G, g));
  return 50 + (clamped / MAX_G) * 42;
}

export function GForceMeter({
  longG,
  latG,
  peakG,
}: GForceMeterProps): ReactElement {
  return (
    <div className={styles.tile}>
      <span className={styles.label}>G-force</span>
      <div className={styles.gmeter} role="img" aria-label="G-force meter">
        <div className={styles.crosshairH} />
        <div className={styles.crosshairV} />
        <div
          className={styles.gdot}
          style={{ left: `${pct(latG)}%`, top: `${pct(-longG)}%` }}
        />
      </div>
      <span className={styles.sub}>peak {peakG.toFixed(2)} g</span>
    </div>
  );
}
