#!/usr/bin/env node
/**
 * Fails (exit code 1) if anything that looks like a TMDB credential ended up
 * in the build output. Runs in CI after `npm run build`.
 *
 *   node scripts/check-secrets.js dist
 *
 * Besides generic patterns, the real credentials are searched for verbatim
 * whenever this machine has them (environment variables or .env files).
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

const SCANNED_EXTENSIONS = new Set(['.js', '.mjs', '.html', '.css', '.json', '.map', '.txt', '.webmanifest', '.svg', '.xml']);

export const SECRET_PATTERNS = [
  { name: 'TMDB v3 api_key parameter', pattern: /api_key["'`]?\s*[:=]\s*["'`]?[0-9a-f]{32}\b/i },
  { name: 'TMDB v3 api_key in URL', pattern: /[?&]api_key=[0-9a-f]{32}\b/i },
  // Minified code keeps a key constant as a bare string literal, away from any "api_key" text.
  { name: 'quoted 32-character hex string (the shape of a TMDB v3 API key)', pattern: /["'`][0-9a-f]{32}["'`]/i },
  { name: 'JWT / TMDB v4 read access token', pattern: /\beyJhbGciOi[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/ },
  { name: 'Bearer token literal', pattern: /Bearer\s+[A-Za-z0-9_\-.]{40,}/ },
];

const CREDENTIAL_NAMES = ['TMDB_API_KEY', 'TMDB_ACCESS_TOKEN', 'VITE_TMDB_API_KEY', 'REACT_APP_TMDB_API_KEY'];
const ENV_FILES = ['.env', '.env.local', '.env.production', '.env.production.local'];

/** Reads KEY=value pairs for the credential names from a .env file's text. */
export function parseEnvCredentials(text) {
  const values = [];
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (!match || !CREDENTIAL_NAMES.includes(match[1])) continue;
    const value = match[2].replace(/^(['"])(.*)\1$/, '$2').trim();
    if (value.length >= 16) values.push(value);
  }
  return values;
}

/** The actual credentials available on this machine, if any. */
export function knownCredentials(env = process.env, cwd = process.cwd()) {
  const values = new Set();
  for (const name of CREDENTIAL_NAMES) {
    const value = env[name]?.trim();
    if (value && value.length >= 16) values.add(value);
  }
  for (const file of ENV_FILES) {
    const path = join(cwd, file);
    if (!existsSync(path)) continue;
    for (const value of parseEnvCredentials(readFileSync(path, 'utf8'))) values.add(value);
  }
  return [...values];
}

export function findSecrets(text, literals = []) {
  const hits = SECRET_PATTERNS.filter(({ pattern }) => pattern.test(text)).map(({ name }) => name);
  if (literals.some((value) => text.includes(value))) hits.push('a configured TMDB credential (exact match)');
  return hits;
}

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) yield* walk(path);
    else yield path;
  }
}

function main() {
  const root = process.argv[2] || 'dist';
  if (!existsSync(root)) {
    console.error(`✖ ${root}/ does not exist. Run the build first.`);
    process.exit(1);
  }

  const literals = knownCredentials();
  let scanned = 0;
  const problems = [];

  for (const file of walk(root)) {
    if (!SCANNED_EXTENSIONS.has(extname(file))) continue;
    scanned += 1;
    const hits = findSecrets(readFileSync(file, 'utf8'), literals);
    if (hits.length) problems.push(`${relative(process.cwd(), file)}: ${hits.join(', ')}`);
  }

  if (problems.length) {
    console.error('✖ Possible secrets found in the build output:\n  ' + problems.join('\n  '));
    console.error('\nNever expose TMDB credentials to the browser. Use the proxy in ./proxy instead.');
    process.exit(1);
  }
  const extra = literals.length ? ' (including an exact search for your configured credentials)' : '';
  console.log(`✔ No secrets found in ${scanned} files under ${root}/${extra}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
