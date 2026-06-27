/**
 * MotionPort implementation backed by the browser DeviceMotion API.
 *
 * iOS Safari requires DeviceMotionEvent.requestPermission() to be called from a
 * user gesture (handled in onboarding). When motion is unavailable, the tracking
 * service falls back to GPS-derived g-force — it never fabricates sensor data.
 */

import { GRAVITY_MPS2 } from '@config/constants';
import type {
  MotionPermission,
  MotionPort,
  MotionSample,
  MotionUnsubscribe,
} from '@core/ports';

interface IosDeviceMotion {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export class BrowserMotionAdapter implements MotionPort {
  isSupported(): boolean {
    return typeof window !== 'undefined' && 'DeviceMotionEvent' in window;
  }

  async requestPermission(): Promise<MotionPermission> {
    if (!this.isSupported()) return 'unsupported';
    const dme = DeviceMotionEvent as unknown as IosDeviceMotion;
    if (typeof dme.requestPermission === 'function') {
      try {
        const result = await dme.requestPermission();
        return result === 'granted' ? 'granted' : 'denied';
      } catch {
        return 'denied';
      }
    }
    // Non-iOS browsers grant motion implicitly on secure origins.
    return 'granted';
  }

  watch(onSample: (sample: MotionSample) => void): MotionUnsubscribe {
    if (!this.isSupported()) return () => undefined;

    const handler = (e: DeviceMotionEvent): void => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x === null || a.y === null || a.z === null) return;
      onSample({
        ts: Date.now(),
        x: a.x / GRAVITY_MPS2,
        y: a.y / GRAVITY_MPS2,
        z: a.z / GRAVITY_MPS2,
      });
    };

    window.addEventListener('devicemotion', handler);
    return () => {
      window.removeEventListener('devicemotion', handler);
    };
  }
}
