import type { ReactElement, ReactNode } from 'react';
import styles from './Banner.module.css';

type Tone = 'info' | 'warning' | 'danger';

interface BannerProps {
  tone?: Tone;
  title?: string;
  children: ReactNode;
}

export function Banner({
  tone = 'info',
  title,
  children,
}: BannerProps): ReactElement {
  return (
    <div className={`${styles.banner} ${styles[tone]}`} role="note">
      {title ? <span className={styles.title}>{title}</span> : null}
      <span className={styles.body}>{children}</span>
    </div>
  );
}
