/**
 * PORT: Weather. Open-Meteo adapter today (keyless — nothing to leak on a
 * static host). Provider-neutral so OpenWeatherMap/Apple WeatherKit can drop in.
 */

import type { WeatherSnapshot } from '../models';
import type { LatLng } from './MapPort';

export interface WeatherPort {
  getCurrent(position: LatLng): Promise<WeatherSnapshot>;
}
