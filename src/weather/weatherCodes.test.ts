import { describe, expect, it } from 'vitest';
import { conditionLabel, wmoToCondition } from './weatherCodes';

describe('wmoToCondition', () => {
  it('maps clear and cloudy', () => {
    expect(wmoToCondition(0)).toBe('clear');
    expect(wmoToCondition(2)).toBe('cloudy');
  });

  it('maps fog, rain and storm', () => {
    expect(wmoToCondition(45)).toBe('fog');
    expect(wmoToCondition(61)).toBe('rain');
    expect(wmoToCondition(81)).toBe('rain');
    expect(wmoToCondition(95)).toBe('storm');
  });

  it('falls back to unknown for unmapped codes', () => {
    expect(wmoToCondition(-1)).toBe('unknown');
    expect(wmoToCondition(1000)).toBe('unknown');
  });

  it('labels conditions', () => {
    expect(conditionLabel('clear')).toBe('Clear');
    expect(conditionLabel('storm')).toBe('Storm');
  });
});
