import type { ReactElement } from 'react';
import type { WeatherSnapshot } from '@core/models';
import { conditionLabel } from '@weather/weatherCodes';
import styles from './instruments.module.css';

const ICON: Record<string, string> = {
  clear: '☀',
  cloudy: '☁',
  rain: '🌧',
  storm: '⛈',
  fog: '🌫',
  wind: '🌬',
  unknown: '–',
};

export function WeatherWidget({
  weather,
}: {
  weather: WeatherSnapshot | null;
}): ReactElement {
  if (!weather) {
    return (
      <div className={styles.tile}>
        <span className={styles.label}>Weather</span>
        <span className={styles.value}>—</span>
      </div>
    );
  }
  return (
    <div className={styles.tile}>
      <span className={styles.label}>Weather</span>
      <div className={styles.weather}>
        <span className={styles.weatherIcon}>
          {ICON[weather.condition] ?? '–'}
        </span>
        <span className={`${styles.value} tnum`}>
          {Math.round(weather.tempC)}°C
        </span>
      </div>
      <span className={styles.sub}>
        {conditionLabel(weather.condition)}
        {weather.windMps !== null
          ? ` · ${Math.round(weather.windMps)} m/s`
          : ''}
      </span>
    </div>
  );
}
