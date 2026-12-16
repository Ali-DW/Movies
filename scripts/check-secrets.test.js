// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { findSecrets, parseEnvCredentials } from './check-secrets.js';

const FAKE_KEY = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';

describe('findSecrets', () => {
  it('catches a key kept in a constant, as the original app shipped it', () => {
    // What a minifier makes of `const API_KEY = '…'; params: { api_key: API_KEY }`.
    const bundle = `const Pe="${FAKE_KEY}";fetch(u,{params:{api_key:Pe,page:1}})`;
    expect(findSecrets(bundle)).not.toEqual([]);
  });

  it('catches keys in URLs and assignments', () => {
    expect(findSecrets(`https://api.themoviedb.org/3/movie/550?api_key=${FAKE_KEY}`)).not.toEqual([]);
    expect(findSecrets(`{"api_key": "${FAKE_KEY}"}`)).not.toEqual([]);
  });

  it('catches TMDB read access tokens', () => {
    const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJmYWtlIiwibmJmIjoxNzAwMDAwMDAwfQ.c2lnbmF0dXJlLXNpZ25hdHVyZS1zaWduYXR1cmU';
    expect(findSecrets(`headers:{Authorization:"Bearer ${jwt}"}`)).not.toEqual([]);
  });

  it('finds configured credentials verbatim', () => {
    const literal = 'my-real-token-value-1234567890';
    expect(findSecrets(`x=${literal}`, [literal])).toEqual(['a configured TMDB credential (exact match)']);
  });

  it('does not flag ordinary bundle code', () => {
    expect(findSecrets('const API_BASE="https://proxy.example.workers.dev";fetch(`${API_BASE}/movie/550`)')).toEqual([]);
    expect(findSecrets('<script type="module" crossorigin src="/Movies/assets/index-BB3-w90-.js"></script>')).toEqual([]);
  });
});

describe('parseEnvCredentials', () => {
  it('reads credential variables from a .env file', () => {
    const text = [
      '# comment',
      `TMDB_API_KEY=${FAKE_KEY}`,
      'export TMDB_ACCESS_TOKEN="eyJhbGciOiJIUzI1NiJ9.payload.signature"',
      'VITE_TMDB_PROXY_URL=https://proxy.example.workers.dev',
      'TMDB_API_KEY_SHORT=abc',
    ].join('\n');
    expect(parseEnvCredentials(text)).toEqual([FAKE_KEY, 'eyJhbGciOiJIUzI1NiJ9.payload.signature']);
  });
});
