import { regionName } from './format';

/** Regions offered for "Where to watch" and "In theaters". */
const REGION_CODES = [
  'US', 'GB', 'CA', 'AU', 'NZ', 'IE', 'IN', 'ZA', 'NG',
  'DE', 'AT', 'CH', 'FR', 'BE', 'NL', 'LU', 'ES', 'PT', 'IT', 'GR',
  'SE', 'NO', 'DK', 'FI', 'IS', 'PL', 'CZ', 'HU', 'RO', 'TR',
  'BR', 'MX', 'AR', 'CL', 'CO', 'PE',
  'JP', 'KR', 'TW', 'HK', 'SG', 'MY', 'PH', 'TH', 'ID',
  'AE', 'SA', 'EG', 'MA', 'IL',
];

export const REGIONS = REGION_CODES.map((code) => ({ code, name: regionName(code) })).sort((a, b) =>
  a.name.localeCompare(b.name),
);

const SUPPORTED = new Set(REGION_CODES);

export function isSupportedRegion(code) {
  return SUPPORTED.has(code);
}

/** Best guess of the visitor's region from the browser locale; falls back to the US. */
export function detectRegion() {
  try {
    const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const tag of languages) {
      const region = new Intl.Locale(tag).maximize().region;
      if (region && SUPPORTED.has(region)) return region;
    }
  } catch {
    /* ignore */
  }
  return 'US';
}

/** Common original languages for the Discover filter. */
export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'zh', name: 'Chinese' },
  { code: 'cn', name: 'Cantonese' },
  { code: 'hi', name: 'Hindi' },
  { code: 'ta', name: 'Tamil' },
  { code: 'te', name: 'Telugu' },
  { code: 'ar', name: 'Arabic' },
  { code: 'tr', name: 'Turkish' },
  { code: 'ru', name: 'Russian' },
  { code: 'sv', name: 'Swedish' },
  { code: 'da', name: 'Danish' },
  { code: 'no', name: 'Norwegian' },
  { code: 'nl', name: 'Dutch' },
  { code: 'pl', name: 'Polish' },
  { code: 'fa', name: 'Persian' },
  { code: 'th', name: 'Thai' },
  { code: 'id', name: 'Indonesian' },
];
