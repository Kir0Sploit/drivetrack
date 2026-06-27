/**
 * Environment abstraction. The rest of the app never reads import.meta.env
 * directly — it imports from here. This isolates the build-tool specifics and
 * makes the eventual Swift port (which reads from Info.plist/secrets) a matter
 * of swapping this one module.
 */

interface AppEnv {
  readonly googleMapsApiKey: string;
  readonly basePath: string;
  readonly apiBase: string;
  readonly isProduction: boolean;
  readonly hasGoogleMaps: boolean;
}

function read(key: keyof ImportMetaEnv): string {
  const value: unknown = import.meta.env[key];
  return typeof value === 'string' ? value : '';
}

const googleMapsApiKey = read('VITE_GOOGLE_MAPS_API_KEY');

export const env: AppEnv = {
  googleMapsApiKey,
  basePath: read('VITE_BASE') || '/',
  // Backend base for serverless proxies (server-only Google APIs). Defaults to
  // same-origin "/api" (Vercel functions live there).
  apiBase: read('VITE_API_BASE') || '/api',
  isProduction: import.meta.env.PROD,
  hasGoogleMaps: googleMapsApiKey.length > 0,
};
