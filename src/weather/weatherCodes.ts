/**
 * Pure mapping from WMO weather codes (used by Open-Meteo) to our
 * provider-neutral WeatherCondition. Testable, no I/O.
 * Ref: WMO code table 4677 as exposed by Open-Meteo `weathercode`.
 */

import type { WeatherCondition } from '@core/models';

export function wmoToCondition(code: number): WeatherCondition {
  if (code === 0) return 'clear';
  if (code >= 1 && code <= 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  // Drizzle (51-57), rain (61-67), rain showers (80-82)
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  // Snow (71-77) and snow showers (85-86) — rare in Malaysia, treat as rain.
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'rain';
  // Thunderstorm (95-99)
  if (code >= 95 && code <= 99) return 'storm';
  return 'unknown';
}

/** Short human label for the condition. */
export function conditionLabel(condition: WeatherCondition): string {
  switch (condition) {
    case 'clear':
      return 'Clear';
    case 'cloudy':
      return 'Cloudy';
    case 'rain':
      return 'Rain';
    case 'storm':
      return 'Storm';
    case 'fog':
      return 'Fog';
    case 'wind':
      return 'Windy';
    default:
      return 'Unknown';
  }
}
