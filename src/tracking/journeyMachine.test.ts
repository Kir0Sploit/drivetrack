import { describe, expect, it } from 'vitest';
import { type Actor, createActor } from 'xstate';
import type { GpsPoint } from '@core/models';
import { journeyMachine } from './journeyMachine';

function fix(ts: number, lat: number, lng: number, speedMps: number): GpsPoint {
  return {
    tripId: 't1',
    ts,
    lat,
    lng,
    speedMps,
    heading: null,
    altitude: null,
    accuracy: 5,
    accelLong: null,
    accelLat: null,
    gForce: null,
  };
}

function startActor(): Actor<typeof journeyMachine> {
  const actor = createActor(journeyMachine, {
    input: { tripId: 't1', vehicleId: 'v1', startTime: 0 },
  });
  actor.start();
  return actor;
}

describe('journeyMachine', () => {
  it('begins in acquiring', () => {
    const actor = startActor();
    expect(actor.getSnapshot().value).toBe('acquiring');
  });

  it('moves to tracking on first fix and accumulates', () => {
    const actor = startActor();
    actor.send({ type: 'FIX', point: fix(0, 3.1, 101.6, 10) });
    actor.send({ type: 'FIX', point: fix(1000, 3.101, 101.6, 12) });
    const snap = actor.getSnapshot();
    expect(snap.value).toBe('tracking');
    expect(snap.context.stats.distanceM).toBeGreaterThan(0);
  });

  it('pauses and resumes', () => {
    const actor = startActor();
    actor.send({ type: 'FIX', point: fix(0, 3.1, 101.6, 10) });
    actor.send({ type: 'AUTO_PAUSE' });
    expect(actor.getSnapshot().value).toBe('paused');
    actor.send({ type: 'RESUME' });
    expect(actor.getSnapshot().value).toBe('tracking');
  });

  it('reaches saving (final) on stop', () => {
    const actor = startActor();
    actor.send({ type: 'FIX', point: fix(0, 3.1, 101.6, 10) });
    actor.send({ type: 'STOP' });
    const snap = actor.getSnapshot();
    expect(snap.value).toBe('saving');
    expect(snap.status).toBe('done');
  });

  it('captures geolocation errors', () => {
    const actor = startActor();
    actor.send({ type: 'ERROR', error: 'permission_denied' });
    const snap = actor.getSnapshot();
    expect(snap.value).toBe('error');
    expect(snap.context.lastError).toBe('permission_denied');
  });

  it('interrupts and breaks the segment on restore', () => {
    const actor = startActor();
    actor.send({ type: 'FIX', point: fix(0, 3.1, 101.6, 10) });
    actor.send({ type: 'FIX', point: fix(1000, 3.101, 101.6, 12) });
    actor.send({ type: 'INTERRUPT' });
    expect(actor.getSnapshot().value).toBe('interrupted');

    actor.send({ type: 'RESTORE' });
    const snap = actor.getSnapshot();
    expect(snap.value).toBe('tracking');
    // Segment baseline cleared so the next fix won't bridge the gap.
    expect(snap.context.stats.lastLat).toBeNull();
    expect(snap.context.stats.lastLng).toBeNull();
    expect(snap.context.stats.lastTs).toBeNull();
  });
});
