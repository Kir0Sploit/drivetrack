import { describe, expect, it } from 'vitest';
import type { GpsPoint, Trip } from '@core/models';
import { exportTrip, toCSV, toGPX, toJSON } from './tripExport';

const trip: Trip = {
  id: 'abc',
  vehicleId: 'v1',
  startTime: 0,
  endTime: 2000,
  durationMs: 2000,
  status: 'completed',
  destination: { label: 'KLCC & Park', lat: 3.15, lng: 101.71 },
  stats: {
    distanceM: 120,
    avgSpeedMps: 10,
    maxSpeedMps: 14,
    movingTimeMs: 2000,
    stoppedTimeMs: 0,
    peakG: 0.3,
    minAltitude: 30,
    maxAltitude: 45,
  },
};

const points: GpsPoint[] = [
  {
    tripId: 'abc',
    ts: 0,
    lat: 3.1,
    lng: 101.6,
    speedMps: 10,
    heading: 90,
    altitude: 30,
    accuracy: 5,
    accelLong: 0.1,
    accelLat: 0.05,
    gForce: 0.11,
  },
  {
    tripId: 'abc',
    ts: 1000,
    lat: 3.101,
    lng: 101.6,
    speedMps: 12,
    heading: null,
    altitude: null,
    accuracy: 6,
    accelLong: null,
    accelLat: null,
    gForce: null,
  },
];

describe('trip export', () => {
  it('GPX contains trackpoints and escapes the name', () => {
    const out = toGPX(trip, points);
    expect(out.filename.endsWith('.gpx')).toBe(true);
    expect(out.content).toContain('<trkpt lat="3.1" lon="101.6">');
    expect(out.content).toContain('KLCC &amp; Park');
    expect(out.content).toContain('<ele>30</ele>');
  });

  it('JSON round-trips the trip and points', () => {
    const out = toJSON(trip, points);
    const parsed = JSON.parse(out.content) as { trip: Trip; points: GpsPoint[] };
    expect(parsed.trip.id).toBe('abc');
    expect(parsed.points).toHaveLength(2);
  });

  it('CSV has a header and one row per point with empty nulls', () => {
    const out = toCSV(trip, points);
    const lines = out.content.split('\n');
    expect(lines[0]).toContain('lat,lng');
    expect(lines).toHaveLength(3);
    // Second point has null heading/altitude → trailing empties.
    expect(lines[2]).toContain('3.101,101.6,12,,,6,,,');
  });

  it('exportTrip dispatches by format', () => {
    expect(exportTrip('gpx', trip, points).mimeType).toBe('application/gpx+xml');
    expect(exportTrip('json', trip, points).mimeType).toBe('application/json');
    expect(exportTrip('csv', trip, points).mimeType).toBe('text/csv');
  });
});
