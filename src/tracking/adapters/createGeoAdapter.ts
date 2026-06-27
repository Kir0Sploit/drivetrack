/**
 * Factory that picks the right GeoPort for the runtime platform:
 *  - native (Capacitor wrapper)  → CapacitorGeoAdapter (background-capable)
 *  - browser / PWA               → BrowserGeoAdapter (foreground + wake lock)
 *
 * This is the single seam where "background-while-locked" is gained — no other
 * code changes between web and native.
 */

import { Capacitor } from '@capacitor/core';
import type { GeoPort } from '@core/ports';
import { BrowserGeoAdapter } from './BrowserGeoAdapter';
import { CapacitorGeoAdapter } from './CapacitorGeoAdapter';

export function createGeoAdapter(): GeoPort {
  return Capacitor.isNativePlatform()
    ? new CapacitorGeoAdapter()
    : new BrowserGeoAdapter();
}
