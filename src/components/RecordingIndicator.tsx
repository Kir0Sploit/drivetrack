import type { ReactElement } from 'react';
import type { JourneyStatus } from '@tracking/journeyMachine';
import { formatDuration } from '@utils/format';
import styles from './instruments.module.css';

interface RecordingIndicatorProps {
  status: JourneyStatus;
  elapsedMs: number;
}

const LABEL: Record<JourneyStatus, string> = {
  idle: 'IDLE',
  acquiring: 'GPS…',
  tracking: 'REC',
  paused: 'PAUSED',
  interrupted: 'PAUSED (hidden)',
  saving: 'SAVING',
  error: 'GPS ERROR',
};

export function RecordingIndicator({
  status,
  elapsedMs,
}: RecordingIndicatorProps): ReactElement {
  const active = status === 'tracking';
  return (
    <div className={styles.rec}>
      <span className={`${styles.dot} ${active ? '' : styles.dotPaused}`} />
      <span>{LABEL[status]}</span>
      <span className="tnum">{formatDuration(elapsedMs)}</span>
    </div>
  );
}
