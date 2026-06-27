/** Applies theme + contrast settings to <html> as data-attributes. */

import { useEffect } from 'react';
import { useSettings } from '@state/settingsStore';

export function useTheme(): void {
  const theme = useSettings((s) => s.theme);
  const highContrast = useSettings((s) => s.highContrast);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-contrast', highContrast ? 'high' : 'normal');
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', theme === 'dark' ? '#09090B' : '#F4F4F5');
  }, [theme, highContrast]);
}
