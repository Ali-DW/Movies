import { useEffect } from 'react';
import { setTheme, useThemePreference } from '../lib/storage';
import { usePrefersDark } from './useMediaQuery';

const THEME_COLORS = { dark: '#0b0b0f', light: '#f6f5f3' };

/** The theme actually shown: the saved choice, with "system" resolved. */
export function useResolvedTheme() {
  const preference = useThemePreference();
  const prefersDark = usePrefersDark();
  if (preference === 'system') return prefersDark ? 'dark' : 'light';
  return preference;
}

/** Keeps <html class="dark"> and the browser's UI colour in step with the theme. */
export function useApplyTheme() {
  const resolved = useResolvedTheme();
  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolved === 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[resolved]);
  }, [resolved]);
  return resolved;
}

export function toggleTheme(resolved) {
  setTheme(resolved === 'dark' ? 'light' : 'dark');
}
