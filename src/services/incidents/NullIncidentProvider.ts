/**
 * The only incident provider available in v1. It returns NO incidents and
 * reports every layer as unavailable, with the reason from feature flags.
 * This is the architecturally honest stand-in: the seam exists for a real
 * provider, but we never fabricate data.
 */

import { featureFlags } from '@config/featureFlags';
import type {
  Incident,
  IncidentKind,
  IncidentLayerStatus,
  IncidentPort,
} from '@core/ports';

const REASON =
  'Currently unavailable — no data provider exists for this in the browser. A future provider (or crowdsourcing backend) is required.';

const KINDS: IncidentKind[] = [
  'traffic_light',
  'accident',
  'roadblock',
  'pothole',
  'flood',
  'construction',
  'road_closure',
  'hazard',
  'heavy_traffic',
];

export class NullIncidentProvider implements IncidentPort {
  layerStatus(): IncidentLayerStatus[] {
    return KINDS.map((kind) => ({
      kind,
      available: false,
      reason:
        kind === 'heavy_traffic' && featureFlags.liveTraffic.enabled
          ? 'Visual traffic overlay only — no queryable incident data.'
          : REASON,
    }));
  }

  query(): Promise<Incident[]> {
    return Promise.resolve([]);
  }
}
