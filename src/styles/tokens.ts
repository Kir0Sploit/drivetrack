/**
 * TypeScript mirror of the design tokens that JS/canvas consumers need
 * (speedometer needle, uPlot charts, polyline colors). Keep in sync with
 * tokens.css. These are theme-agnostic raw values; theme-aware colors should
 * be read from CSS custom properties via getComputedStyle when possible.
 */

export const speedBands = {
  stopped: '#71717a',
  slow: '#f59e0b',
  normal: '#4f7cff',
  fast: '#22c55e',
} as const;

export const palette = {
  bg: '#0a0a0f',
  surface: '#16161f',
  brand: '#4f7cff',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#f43f5e',
  text: '#f5f5f7',
  textMuted: '#9ca3af',
} as const;

export const motion = {
  fast: 120,
  base: 200,
  slow: 320,
} as const;

/** Default speed-band thresholds in km/h, overridable per vehicle type. */
export const speedThresholds = {
  car: { stopped: 2, slow: 30, normal: 90 },
  motorcycle: { stopped: 2, slow: 25, normal: 80 },
} as const;

export type VehicleKind = keyof typeof speedThresholds;

/** Resolve a CSS custom property at runtime (theme-aware). */
export function cssVar(name: string): string {
  if (typeof window === 'undefined') return '';
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}
