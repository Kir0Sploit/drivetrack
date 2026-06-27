import { describe, expect, it } from 'vitest';
import { UnavailableNavigationAdapter } from './UnavailableNavigationAdapter';

describe('UnavailableNavigationAdapter', () => {
  const adapter = new UnavailableNavigationAdapter();

  it('returns no suggestions instead of crashing', async () => {
    await expect(adapter.suggest()).resolves.toEqual([]);
  });

  it('returns null for reverse geocoding', async () => {
    await expect(adapter.reverseGeocode({ lat: 3.1, lng: 101.6 })).resolves.toBeNull();
  });

  it('rejects routing with an actionable message', async () => {
    await expect(adapter.route()).rejects.toThrow(/VITE_GOOGLE_MAPS_API_KEY/);
  });

  it('rejects place resolution with an actionable message', async () => {
    await expect(adapter.resolvePlace()).rejects.toThrow(/unavailable/i);
  });
});
