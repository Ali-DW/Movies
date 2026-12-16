import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Each test starts with empty storage and an unmounted DOM (browser-environment tests only;
// the proxy and script tests run in plain Node).
afterEach(() => {
  if (typeof window === 'undefined') return;
  cleanup();
  window.localStorage.clear();
});
