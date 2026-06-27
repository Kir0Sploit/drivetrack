/**
 * WeatherPort backed by Open-Meteo — keyless (nothing to leak on a static host),
 * free, and returns temperature/humidity/wind/visibility/UV. Results are mapped
 * to our provider-neutral WeatherSnapshot.
 */

import type { WeatherSnapshot } from '@core/models';
import type { LatLng, WeatherPort } from '@core/ports';
import { wmoToCondition } from './weatherCodes';

interface OpenMeteoResponse {
  current?: {
    time?: string;
    temperature_2m?: number;
    relative_humidity_2m?: number;
    apparent_temperature?: number;
    weather_code?: number;
    wind_speed_10m?: number;
    visibility?: number;
  };
}

const BASE = 'https://api.open-meteo.com/v1/forecast';

export class OpenMeteoWeatherAdapter implements WeatherPort {
  async getCurrent(position: LatLng): Promise<WeatherSnapshot> {
    const params = new URLSearchParams({
      latitude: position.lat.toFixed(4),
      longitude: position.lng.toFixed(4),
      current: [
        'temperature_2m',
        'relative_humidity_2m',
        'apparent_temperature',
        'weather_code',
        'wind_speed_10m',
        'visibility',
      ].join(','),
      wind_speed_unit: 'ms',
      timezone: 'auto',
    });

    const res = await fetch(`${BASE}?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`Weather request failed: ${res.status}`);
    }
    const data = (await res.json()) as OpenMeteoResponse;
    const c = data.current ?? {};

    return {
      ts: Date.now(),
      tempC: c.temperature_2m ?? 0,
      feelsLikeC: c.apparent_temperature ?? null,
      humidity: c.relative_humidity_2m ?? null,
      windMps: c.wind_speed_10m ?? null,
      visibilityM: c.visibility ?? null,
      uv: null,
      condition: wmoToCondition(c.weather_code ?? -1),
    };
  }
}
