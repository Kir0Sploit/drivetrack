/**
 * Journey lifecycle as an explicit finite-state machine (XState v5).
 *
 *   acquiring → tracking ⇄ paused → saving
 *        └────────────→ error → saving
 *
 * "idle" is represented by the absence of a running actor — the TrackingService
 * creates an actor on start() and stops it after persistence. The machine owns
 * stats accumulation (pure fold over GPS points) so the logic is testable and
 * directly portable to a Swift state machine.
 */

import { assign, setup } from 'xstate';
import {
  type StatsAccumulator,
  accumulate,
  emptyAccumulator,
} from '@core/math/tripStats';
import type { GpsPoint } from '@core/models';
import type { GeoError } from '@core/ports';

export interface JourneyContext {
  tripId: string;
  vehicleId: string;
  startTime: number;
  stats: StatsAccumulator;
  lastError: GeoError | null;
}

export type JourneyEvent =
  | { type: 'FIX'; point: GpsPoint }
  | { type: 'MANUAL_PAUSE' }
  | { type: 'AUTO_PAUSE' }
  | { type: 'RESUME' }
  | { type: 'INTERRUPT' }
  | { type: 'RESTORE' }
  | { type: 'STOP' }
  | { type: 'ERROR'; error: GeoError };

export interface JourneyInput {
  tripId: string;
  vehicleId: string;
  startTime: number;
}

export const journeyMachine = setup({
  types: {
    context: {} as JourneyContext,
    events: {} as JourneyEvent,
    input: {} as JourneyInput,
  },
  actions: {
    recordFix: assign({
      stats: ({ context, event }) =>
        event.type === 'FIX'
          ? accumulate(context.stats, event.point)
          : context.stats,
    }),
    setError: assign({
      lastError: ({ event }) => (event.type === 'ERROR' ? event.error : null),
    }),
    // Sever the link to the pre-gap fix so distance/time is not bridged across
    // an interruption (app backgrounded, signal lost). Totals are preserved.
    breakSegment: assign({
      stats: ({ context }) => ({
        ...context.stats,
        lastTs: null,
        lastLat: null,
        lastLng: null,
      }),
    }),
  },
}).createMachine({
  id: 'journey',
  context: ({ input }) => ({
    tripId: input.tripId,
    vehicleId: input.vehicleId,
    startTime: input.startTime,
    stats: emptyAccumulator(),
    lastError: null,
  }),
  initial: 'acquiring',
  states: {
    acquiring: {
      on: {
        FIX: { target: 'tracking', actions: 'recordFix' },
        ERROR: { target: 'error', actions: 'setError' },
        STOP: 'saving',
      },
    },
    tracking: {
      on: {
        FIX: { actions: 'recordFix' },
        MANUAL_PAUSE: 'paused',
        AUTO_PAUSE: 'paused',
        INTERRUPT: 'interrupted',
        STOP: 'saving',
        ERROR: { actions: 'setError' },
      },
    },
    paused: {
      on: {
        RESUME: 'tracking',
        INTERRUPT: 'interrupted',
        STOP: 'saving',
      },
    },
    interrupted: {
      // App backgrounded / screen locked: the browser suspends GPS. On return
      // we break the route segment so the gap is never drawn as a straight line.
      on: {
        RESTORE: { target: 'tracking', actions: 'breakSegment' },
        STOP: 'saving',
      },
    },
    error: {
      on: { STOP: 'saving' },
    },
    saving: { type: 'final' },
  },
});

export type JourneyStatus =
  | 'idle'
  | 'acquiring'
  | 'tracking'
  | 'paused'
  | 'interrupted'
  | 'saving'
  | 'error';
