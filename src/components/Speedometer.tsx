import type { CSSProperties, ReactElement } from 'react';
import type { VehicleType } from '@core/models';
import { speedBandColor, speedBandFor } from '@core/math/speedBand';
import { useAnimatedValue } from '@hooks/useAnimatedValue';
import styles from './Speedometer.module.css';

interface SpeedometerProps {
  speedKmh: number;
  vehicleType: VehicleType;
  maxKmh?: number;
  compact?: boolean;
}

const CX = 100;
const CY = 100;
const R = 84;
const START = 135;
const SWEEP = 270;

function polar(deg: number, radius: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return { x: CX + radius * Math.cos(rad), y: CY + radius * Math.sin(rad) };
}

function arc(startDeg: number, endDeg: number, radius: number): string {
  const s = polar(startDeg, radius);
  const e = polar(endDeg, radius);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${s.x} ${s.y} A ${radius} ${radius} 0 ${large} 1 ${e.x} ${e.y}`;
}

export function Speedometer({
  speedKmh,
  vehicleType,
  maxKmh = 180,
  compact = false,
}: SpeedometerProps): ReactElement {
  const animated = useAnimatedValue(Math.max(0, speedKmh));
  const fraction = Math.min(1, animated / maxKmh);
  const needleDeg = START + fraction * SWEEP;
  const band = speedBandFor(animated, vehicleType);
  const color = speedBandColor(band);
  const needle = polar(needleDeg, R - 14);

  const ticks = Array.from({ length: 7 }, (_, i) => {
    const deg = START + (i / 6) * SWEEP;
    const outer = polar(deg, R);
    const inner = polar(deg, R - 8);
    return { x1: outer.x, y1: outer.y, x2: inner.x, y2: inner.y, key: i };
  });

  const wrapStyle = { '--accent': color } as CSSProperties;

  return (
    <div
      className={`${styles.wrap} ${compact ? styles.compact : ''}`}
      style={wrapStyle}
    >
      <svg viewBox="0 0 200 200" className={styles.svg} aria-hidden="true">
        <defs>
          <filter id="neon" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          d={arc(START, START + SWEEP, R)}
          className={styles.track}
          fill="none"
        />
        <path
          d={arc(START, needleDeg, R)}
          fill="none"
          stroke={color}
          strokeWidth={8}
          strokeLinecap="round"
          filter="url(#neon)"
        />
        {ticks.map((t) => (
          <line
            key={t.key}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            className={styles.tick}
          />
        ))}
        <line
          x1={CX}
          y1={CY}
          x2={needle.x}
          y2={needle.y}
          stroke={color}
          strokeWidth={3}
          strokeLinecap="round"
          filter="url(#neon)"
        />
        <circle cx={CX} cy={CY} r={6} className={styles.hub} fill={color} />
      </svg>
      <div className={styles.readout}>
        <span className={`${styles.value} tnum`}>{Math.round(animated)}</span>
        <span className={styles.unit}>KM/H</span>
      </div>
      <output className={styles.srOnly} aria-live="polite">
        {Math.round(speedKmh)} kilometres per hour
      </output>
    </div>
  );
}
