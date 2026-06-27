/**
 * PORT: Motion / acceleration for g-force. Browser DeviceMotion adapter today;
 * CoreMotion adapter on iOS later. When the device/permission is unavailable,
 * g-force is estimated from GPS speed deltas instead (handled in the service).
 */

export interface MotionSample {
  readonly ts: number;
  /** Acceleration in g, device-frame; service rotates to vehicle frame. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export type MotionPermission = 'granted' | 'denied' | 'unsupported' | 'prompt';

export type MotionUnsubscribe = () => void;

export interface MotionPort {
  isSupported(): boolean;
  /** iOS Safari requires a user-gesture-triggered permission request. */
  requestPermission(): Promise<MotionPermission>;
  watch(onSample: (sample: MotionSample) => void): MotionUnsubscribe;
}
