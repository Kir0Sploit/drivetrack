/**
 * Live telemetry store (Zustand). Kept separate from other app state so the
 * high-frequency dashboard updates (1–4 Hz) re-render only subscribed gauges,
 * not the whole tree — part of hitting the 60 FPS target.
 */

import { create } from 'zustand';
import type { LiveTelemetry } from '@core/models';
import type { JourneyStatus } from '@tracking/journeyMachine';

export const emptyTelemetry: LiveTelemetry = {
  speedKmh: 0,
  heading: null,
  altitude: null,
  accuracy: 0,
  lat: null,
  lng: null,
  gForceLong: 0,
  gForceLat: 0,
  peakG: 0,
  distanceM: 0,
  elapsedMs: 0,
  currentStreet: null,
};

interface TelemetryState {
  status: JourneyStatus;
  telemetry: LiveTelemetry;
  setStatus: (status: JourneyStatus) => void;
  setTelemetry: (telemetry: LiveTelemetry) => void;
  reset: () => void;
}

export const useTelemetry = create<TelemetryState>((set) => ({
  status: 'idle',
  telemetry: emptyTelemetry,
  setStatus: (status) => set({ status }),
  setTelemetry: (telemetry) => set({ telemetry }),
  reset: () => set({ status: 'idle', telemetry: emptyTelemetry }),
}));
