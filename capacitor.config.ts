import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor wrapper config. The same Vite build (dist/) is shipped to GitHub
 * Pages AND wrapped natively. Background-while-locked tracking on Android comes
 * from the @capacitor-community/background-geolocation plugin, surfaced through
 * CapacitorGeoAdapter (which implements the same GeoPort as the web adapter).
 *
 * Activation (not run here — needs the native SDKs installed locally):
 *   npm i @capacitor-community/background-geolocation
 *   npm i -D @capacitor/android @capacitor/ios
 *   npm run build && npx cap add android && npx cap sync
 */
const config: CapacitorConfig = {
  appId: 'my.drivetrack.app',
  appName: 'DriveTrack',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
