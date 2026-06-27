/**
 * Speaks turn-by-turn instructions through the VoicePort: an early heads-up
 * (~300 m) and an imminent cue (~80 m), each spoken once per step. Respects the
 * voice-guidance setting and does nothing when no voice adapter is available.
 */

import { useEffect, useRef } from 'react';
import type { DirectionsResult } from '@core/ports';
import type { RouteProgress } from '@core/math/route';
import { container } from '@services/container';
import { useSettings } from '@state/settingsStore';

const FAR_M = 300;
const NEAR_M = 80;

interface SpokenState {
  index: number;
  far: boolean;
  near: boolean;
}

export function useVoiceGuidance(
  route: DirectionsResult | null,
  progress: RouteProgress | null,
): void {
  const enabled = useSettings((s) => s.voiceGuidance);
  const spoken = useRef<SpokenState>({ index: -1, far: false, near: false });

  useEffect(() => {
    if (!enabled || !route || !progress || !container.has('voice')) return;
    const step = route.steps[progress.nextStepIndex];
    if (!step) return;
    const voice = container.get('voice');
    if (!voice.isSupported()) return;

    const state = spoken.current;
    if (state.index !== progress.nextStepIndex) {
      state.index = progress.nextStepIndex;
      state.far = false;
      state.near = false;
    }

    const d = progress.distanceToNextManeuverM;
    if (!state.far && d <= FAR_M && d > NEAR_M) {
      state.far = true;
      const rounded = Math.max(10, Math.round(d / 10) * 10);
      voice.speak(`In ${rounded} meters, ${step.instruction}`);
    } else if (!state.near && d <= NEAR_M) {
      state.near = true;
      voice.speak(step.instruction);
    }
  }, [enabled, route, progress]);
}
