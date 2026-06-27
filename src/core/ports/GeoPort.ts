/**
 * PORT: Geolocation. Implemented by the browser Geolocation adapter today and
 * by a CoreLocation adapter in the future iOS port. The domain depends only on
 * this interface, never on navigator.geolocation.
 */

export interface GeoFix {
  readonly ts: number;
  readonly lat: number;
  readonly lng: number;
  readonly accuracy: number;
  readonly speedMps: number | null;
  readonly heading: number | null;
  readonly altitude: number | null;
}

export type GeoError =
  | 'permission_denied'
  | 'position_unavailable'
  | 'timeout'
  | 'unsupported';

export interface GeoWatchOptions {
  readonly highAccuracy: boolean;
  readonly timeoutMs: number;
  readonly maximumAgeMs: number;
}

export type GeoUnsubscribe = () => void;

export interface GeoPort {
  isSupported(): boolean;
  getCurrent(options?: Partial<GeoWatchOptions>): Promise<GeoFix>;
  watch(
    onFix: (fix: GeoFix) => void,
    onError: (error: GeoError) => void,
    options?: Partial<GeoWatchOptions>,
  ): GeoUnsubscribe;
}
