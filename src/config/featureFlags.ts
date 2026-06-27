/**
 * Feature flags. Many "incident detection" layers from the spec have no real
 * data provider available through Google Maps' web APIs. Rather than fake data,
 * we expose them here as explicitly disabled flags with a stated reason, so the
 * UI can render an honest "Currently unavailable — future provider required"
 * notice and the architecture stays ready for a real provider later.
 */

export type FeatureStatus =
  | { enabled: true }
  | { enabled: false; reason: string };

export interface FeatureFlags {
  readonly liveTraffic: FeatureStatus; // Google visual TrafficLayer
  readonly trafficLights: FeatureStatus;
  readonly accidents: FeatureStatus;
  readonly roadblocks: FeatureStatus;
  readonly potholes: FeatureStatus;
  readonly floods: FeatureStatus;
  readonly construction: FeatureStatus;
  readonly roadClosures: FeatureStatus;
  readonly crowdsourcedReports: FeatureStatus;
  readonly offlineMapTiles: FeatureStatus;
  readonly cloudSync: FeatureStatus;
  readonly voiceGuidance: FeatureStatus;
}

const UNAVAILABLE_NO_PROVIDER =
  'Currently unavailable — no data provider exists for this in the browser. A future provider (or crowdsourcing backend) is required.';

export const featureFlags: FeatureFlags = {
  liveTraffic: { enabled: true }, // visual overlay only, no queryable data
  trafficLights: { enabled: false, reason: UNAVAILABLE_NO_PROVIDER },
  accidents: { enabled: false, reason: UNAVAILABLE_NO_PROVIDER },
  roadblocks: { enabled: false, reason: UNAVAILABLE_NO_PROVIDER },
  potholes: { enabled: false, reason: UNAVAILABLE_NO_PROVIDER },
  floods: { enabled: false, reason: UNAVAILABLE_NO_PROVIDER },
  construction: { enabled: false, reason: UNAVAILABLE_NO_PROVIDER },
  roadClosures: { enabled: false, reason: UNAVAILABLE_NO_PROVIDER },
  crowdsourcedReports: {
    enabled: false,
    reason: 'Planned — requires a backend. Out of scope for v1.',
  },
  offlineMapTiles: {
    enabled: false,
    reason:
      'Caching Google map tiles violates Google Maps Platform ToS. Offline maps require switching to an OSM/MapLibre provider (planned).',
  },
  cloudSync: {
    enabled: false,
    reason: 'Planned — local-first in v1. Cloud adapter to be added later.',
  },
  voiceGuidance: { enabled: true }, // Web Speech API (SpeechSynthesis)
};
