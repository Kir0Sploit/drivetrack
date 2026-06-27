import { describe, expect, it } from 'vitest';
import { maneuverIcon, maneuverPhrase } from './maneuvers';

describe('maneuvers', () => {
  it('maps known maneuvers to icon and phrase', () => {
    expect(maneuverPhrase('turn-left')).toBe('Turn left');
    expect(maneuverPhrase('uturn-right')).toBe('Make a U-turn');
    expect(maneuverPhrase('roundabout-left')).toBe('Enter the roundabout');
    expect(maneuverIcon('turn-right')).toBe('↱');
    expect(maneuverIcon('straight')).toBe('↑');
  });

  it('falls back gracefully for unknown/null', () => {
    expect(maneuverPhrase(null)).toBe('Continue');
    expect(maneuverPhrase('warp-speed')).toBe('Continue');
    expect(maneuverIcon(null)).toBe('→');
  });
});
