import { useState } from 'react';
import { ExternalLink, Tv } from 'lucide-react';
import { safeExternalUrl, regionName } from '../../lib/format';
import { tmdbImage } from '../../lib/images';
import { usePreferences } from '../../lib/storage';
import { Select } from '../ui/Controls';
import { Img } from '../ui/Img';

const GROUPS = [
  ['flatrate', 'Stream'],
  ['free', 'Free'],
  ['ads', 'With ads'],
  ['rent', 'Rent'],
  ['buy', 'Buy'],
];

/** "Where to watch" for the chosen country, from TMDB's JustWatch data. */
export function WatchProviders({ providers, title }) {
  const prefs = usePreferences();
  const regions = Object.keys(providers || {})
    .filter((code) => /^[A-Z]{2}$/.test(code))
    .sort((a, b) => regionName(a).localeCompare(regionName(b)));
  const fallback = regions.includes(prefs.region) ? prefs.region : regions.includes('US') ? 'US' : regions[0];
  const [chosen, setChosen] = useState(null);
  const region = chosen && regions.includes(chosen) ? chosen : fallback;
  const data = region ? providers[region] : null;
  const link = safeExternalUrl(data?.link);
  const groups = GROUPS.map(([key, label]) => [label, (data?.[key] || []).filter((item) => item?.provider_name).slice(0, 12)]).filter(
    ([, items]) => items.length,
  );

  return (
    <section aria-labelledby="where-to-watch" className="rounded-2xl bg-surface p-5 ring-1 ring-line">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="where-to-watch" className="flex items-center gap-2 text-base font-semibold text-fg">
          <Tv aria-hidden="true" className="size-[18px] text-accent" /> Where to watch
        </h2>
        {regions.length > 1 && (
          <Select
            label="Country"
            hideLabel
            value={region}
            onChange={setChosen}
            options={regions.map((code) => ({ value: code, label: regionName(code) }))}
            className="[&_select]:h-8 [&_select]:max-w-[9.5rem] [&_select]:text-xs"
          />
        )}
      </div>

      {groups.length === 0 ? (
        <p className="text-sm leading-relaxed text-fg-muted">
          {regions.length === 0
            ? `${title} isn’t available to stream, rent or buy anywhere we know of yet.`
            : `No streaming options in ${regionName(region)} yet.`}
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map(([label, items]) => (
            <div key={label}>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">{label}</h3>
              <ul className="flex flex-wrap gap-2">
                {items.map((item) => (
                  <li key={item.provider_id} title={item.provider_name}>
                    <span className="block size-11 overflow-hidden rounded-xl bg-surface-2 ring-1 ring-line">
                      <Img
                        src={tmdbImage(item.logo_path, 'w92')}
                        alt={item.provider_name}
                        className="size-full object-cover"
                        fallback={
                          <span className="grid size-full place-items-center p-1 text-center text-[9px] font-medium leading-tight text-fg-muted">
                            {item.provider_name}
                          </span>
                        }
                      />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-3 text-xs text-fg-subtle">
        <span>Availability data by JustWatch</span>
        {link && (
          <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-fg-muted hover:text-fg">
            All options <ExternalLink aria-hidden="true" className="size-3" />
          </a>
        )}
      </p>
    </section>
  );
}
