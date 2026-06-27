/**
 * GeoPort implementation for the native (Capacitor) build. It uses the
 * @capacitor-community/background-geolocation plugin, which runs an Android
 * foreground service (and iOS CoreLocation) so tracking continues with the
 * screen locked — the capability browsers cannot provide.
 *
 * The plugin is bound via Capacitor's `registerPlugin`, so this file compiles
 * and ships in the web bundle without the native package installed; it is only
 * ever instantiated when running on a native platform (see createGeoAdapter).
 */

import { registerPlugin } from '@capacitor/core';
import type {
  GeoError,
  GeoFix,
  GeoPort,
  GeoUnsubscribe,
  GeoWatchOptions,
} from '@core/ports';

interface BgLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude: number | null;
  speed: number | null;
  bearing: number | null;
  time: number | null;
}

interface BgCallbackError {
  code: string;
}

interface WatcherOptions {
  backgroundMessage?: string;
  backgroundTitle?: string;
  requestPermissions?: boolean;
  stale?: boolean;
  distanceFilter?: number;
}

interface BackgroundGeolocationPlugin {
  addWatcher(
    options: WatcherOptions,
    callback: (location?: BgLocation, error?: BgCallbackError) => void,
  ): Promise<string>;
  removeWatcher(options: { id: string }): Promise<void>;
}

const BackgroundGeolocation = registerPlugin<BackgroundGeolocationPlugin>(
  'BackgroundGeolocation',
);

function toFix(loc: BgLocation): GeoFix {
  return {
    ts: loc.time ?? Date.now(),
    lat: loc.latitude,
    lng: loc.longitude,
    accuracy: loc.accuracy,
    speedMps: loc.speed,
    heading: loc.bearing,
    altitude: loc.altitude,
  };
}

function toError(code: string): GeoError {
  return code === 'NOT_AUTHORIZED' ? 'permission_denied' : 'position_unavailable';
}

export class CapacitorGeoAdapter implements GeoPort {
  isSupported(): boolean {
    return true;
  }

  getCurrent(): Promise<GeoFix> {
    return new Promise<GeoFix>((resolve, reject) => {
      let settled = false;
      let id: string | null = null;
      void BackgroundGeolocation.addWatcher(
        { requestPermissions: true, stale: true },
        (location, error) => {
          if (settled) return;
          settled = true;
          if (id !== null) void BackgroundGeolocation.removeWatcher({ id });
          if (error) reject(new Error(toError(error.code)));
          else if (location) resolve(toFix(location));
          else reject(new Error('position_unavailable'));
        },
      ).then((watcherId) => {
        id = watcherId;
      });
    });
  }

  watch(
    onFix: (fix: GeoFix) => void,
    onError: (error: GeoError) => void,
    _options?: Partial<GeoWatchOptions>,
  ): GeoUnsubscribe {
    let watcherId: string | null = null;
    let removed = false;

    void BackgroundGeolocation.addWatcher(
      {
        requestPermissions: true,
        backgroundTitle: 'DriveTrack — journey in progress',
        backgroundMessage: 'Recording your route.',
        distanceFilter: 5,
      },
      (location, error) => {
        if (error) {
          onError(toError(error.code));
          return;
        }
        if (location) onFix(toFix(location));
      },
    )
      .then((id) => {
        watcherId = id;
        if (removed) void BackgroundGeolocation.removeWatcher({ id });
      })
      .catch(() => {
        onError('position_unavailable');
      });

    return () => {
      removed = true;
      if (watcherId !== null) {
        void BackgroundGeolocation.removeWatcher({ id: watcherId });
      }
    };
  }
}
