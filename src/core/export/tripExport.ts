/**
 * Pure trip serializers (GPX 1.1, JSON, CSV). No I/O — the UI handles the file
 * download. Fully unit-testable and portable.
 */

import type { GpsPoint, Trip } from '@core/models';

export interface ExportResult {
  filename: string;
  mimeType: string;
  content: string;
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isoOrNull(ts: number): string {
  return new Date(ts).toISOString();
}

function baseName(trip: Trip): string {
  return `drivetrack-${new Date(trip.startTime).toISOString().slice(0, 19).replace(/[:T]/g, '-')}`;
}

export function toGPX(trip: Trip, points: GpsPoint[]): ExportResult {
  const name = trip.destination?.label ?? `Trip ${trip.id}`;
  const pts = points
    .map((p) => {
      const ele = p.altitude !== null ? `<ele>${p.altitude}</ele>` : '';
      return `      <trkpt lat="${p.lat}" lon="${p.lng}">${ele}<time>${isoOrNull(p.ts)}</time></trkpt>`;
    })
    .join('\n');

  const content = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="DriveTrack" xmlns="http://www.topografix.com/GPX/1/1">
  <trk>
    <name>${xmlEscape(name)}</name>
    <trkseg>
${pts}
    </trkseg>
  </trk>
</gpx>`;

  return {
    filename: `${baseName(trip)}.gpx`,
    mimeType: 'application/gpx+xml',
    content,
  };
}

export function toJSON(trip: Trip, points: GpsPoint[]): ExportResult {
  return {
    filename: `${baseName(trip)}.json`,
    mimeType: 'application/json',
    content: JSON.stringify({ trip, points }, null, 2),
  };
}

export function toCSV(trip: Trip, points: GpsPoint[]): ExportResult {
  const header = [
    'ts',
    'iso',
    'lat',
    'lng',
    'speedMps',
    'heading',
    'altitude',
    'accuracy',
    'accelLong',
    'accelLat',
    'gForce',
  ].join(',');

  const num = (v: number | null): string => (v === null ? '' : String(v));

  const rows = points.map((p) =>
    [
      p.ts,
      isoOrNull(p.ts),
      p.lat,
      p.lng,
      num(p.speedMps),
      num(p.heading),
      num(p.altitude),
      p.accuracy,
      num(p.accelLong),
      num(p.accelLat),
      num(p.gForce),
    ].join(','),
  );

  return {
    filename: `${baseName(trip)}.csv`,
    mimeType: 'text/csv',
    content: [header, ...rows].join('\n'),
  };
}

export type ExportFormat = 'gpx' | 'json' | 'csv';

export function exportTrip(
  format: ExportFormat,
  trip: Trip,
  points: GpsPoint[],
): ExportResult {
  switch (format) {
    case 'gpx':
      return toGPX(trip, points);
    case 'json':
      return toJSON(trip, points);
    case 'csv':
      return toCSV(trip, points);
  }
}
