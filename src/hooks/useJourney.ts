/**
 * React binding for the tracking engine. Components call start/stop/pause and
 * read live status + telemetry without knowing about the service or container.
 */

import { useCallback } from 'react';
import type { LiveTelemetry, Trip, Vehicle } from '@core/models';
import { getTrackingService } from '@services/bootstrap';
import { useTelemetry } from '@state/telemetryStore';
import type { JourneyStatus } from '@tracking/journeyMachine';

export interface JourneyController {
  status: JourneyStatus;
  telemetry: LiveTelemetry;
  start: (vehicle: Vehicle) => Promise<string>;
  stop: () => Promise<Trip | null>;
  pause: () => void;
  resume: () => void;
}

export function useJourney(): JourneyController {
  const status = useTelemetry((s) => s.status);
  const telemetry = useTelemetry((s) => s.telemetry);

  const start = useCallback(
    (vehicle: Vehicle): Promise<string> =>
      getTrackingService().start(vehicle),
    [],
  );
  const stop = useCallback(
    (): Promise<Trip | null> => getTrackingService().stop(),
    [],
  );
  const pause = useCallback((): void => {
    getTrackingService().pause();
  }, []);
  const resume = useCallback((): void => {
    getTrackingService().resume();
  }, []);

  return { status, telemetry, start, stop, pause, resume };
}
