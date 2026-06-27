/**
 * Single shared Google Maps JS API loader, used by both the map adapter and the
 * navigation adapter. There must be exactly one Loader instance per app.
 * Libraries are imported on demand via importLibrary so we only pull what each
 * feature needs (better load time and battery).
 */

import { Loader } from '@googlemaps/js-api-loader';
import { env } from '@config/env';

let loader: Loader | null = null;

export function getLoader(): Loader {
  loader ??= new Loader({
    apiKey: env.googleMapsApiKey,
    version: 'weekly',
  });
  return loader;
}
