import { Capacitor } from '@capacitor/core';

/** Running inside the native Capacitor wrapper (background tracking available). */
export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

/** Coarse mobile-browser detection for UX hints (not for feature gating). */
export function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

/**
 * True when we should warn the user that the screen must stay on for the whole
 * journey — i.e. a mobile browser that is NOT the background-capable native app.
 */
export function needsScreenOnWarning(): boolean {
  return isMobileBrowser() && !isNativeApp();
}
