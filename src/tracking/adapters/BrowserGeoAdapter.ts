/**
 * GeoPort implementation backed by the browser Geolocation API.
 *
 * Platform limitation: geolocation is suspended when the tab is backgrounded or
 * the device locks. The Screen Wake Lock API (managed by the tracking service)
 * mitigates this; true background tracking arrives with the native iOS layer.
 */

import type {
  GeoError,
  GeoFix,
  GeoPort,
  GeoUnsubscribe,
  GeoWatchOptions,
} from '@core/ports';

const DEFAULTS: GeoWatchOptions = {
  highAccuracy: true,
  timeoutMs: 15_000,
  maximumAgeMs: 0,
};

function toFix(p: GeolocationPosition): GeoFix {
  const c = p.coords;
  return {
    ts: p.timestamp,
    lat: c.latitude,
    lng: c.longitude,
    accuracy: c.accuracy,
    speedMps: c.speed,
    heading: c.heading,
    altitude: c.altitude,
  };
}

function toError(e: GeolocationPositionError): GeoError {
  switch (e.code) {
    case e.PERMISSION_DENIED:
      return 'permission_denied';
    case e.POSITION_UNAVAILABLE:
      return 'position_unavailable';
    case e.TIMEOUT:
      return 'timeout';
    default:
      return 'position_unavailable';
  }
}

function toPositionOptions(o: GeoWatchOptions): PositionOptions {
  return {
    enableHighAccuracy: o.highAccuracy,
    timeout: o.timeoutMs,
    maximumAge: o.maximumAgeMs,
  };
}

export class BrowserGeoAdapter implements GeoPort {
  isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'geolocation' in navigator;
  }

  getCurrent(options?: Partial<GeoWatchOptions>): Promise<GeoFix> {
    const opts = { ...DEFAULTS, ...options };
    return new Promise<GeoFix>((resolve, reject) => {
      if (!this.isSupported()) {
        reject(new Error('unsupported'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (p) => {
          resolve(toFix(p));
        },
        (e) => {
          reject(new Error(toError(e)));
        },
        toPositionOptions(opts),
      );
    });
  }

  watch(
    onFix: (fix: GeoFix) => void,
    onError: (error: GeoError) => void,
    options?: Partial<GeoWatchOptions>,
  ): GeoUnsubscribe {
    if (!this.isSupported()) {
      onError('unsupported');
      return () => undefined;
    }
    const opts = { ...DEFAULTS, ...options };
    const id = navigator.geolocation.watchPosition(
      (p) => {
        onFix(toFix(p));
      },
      (e) => {
        onError(toError(e));
      },
      toPositionOptions(opts),
    );
    return () => {
      navigator.geolocation.clearWatch(id);
    };
  }
}
