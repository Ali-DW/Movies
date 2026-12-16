import { useEffect, useId, useRef, useState } from 'react';
import { Check, ShieldCheck, Tag, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { MAX_YEAR, MIN_YEAR, QUICK_PRESETS, RUNTIME_OPTIONS } from '../../lib/discover';
import { GENRES } from '../../lib/genres';
import { LANGUAGES } from '../../lib/regions';
import { Chip, RangeSlider, Select, Slider, Switch } from '../ui/Controls';

function Section({ title, value, children, className }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn('border-t border-line py-5 first:border-t-0 first:pt-0', className)}>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 id={id} className="text-[13px] font-semibold uppercase tracking-wider text-fg-subtle">
          {title}
        </h3>
        {value && <span className="text-sm font-medium tabular-nums text-fg">{value}</span>}
      </div>
      {children}
    </section>
  );
}

function presetActive(preset, filters) {
  return Object.entries(preset.filters).every(([key, value]) => filters[key] === value);
}

/**
 * Discover filters. Discrete choices apply immediately; sliders apply shortly after
 * you stop dragging so the URL (and history) isn't flooded with intermediate values.
 */
export function FilterPanel({ filters, onChange, familyMode, onFamilyModeChange }) {
  const [rating, setRating] = useState(filters.rating);
  const [years, setYears] = useState([filters.from ?? MIN_YEAR, filters.to ?? MAX_YEAR]);
  const [synced, setSynced] = useState(filters);
  if (synced.rating !== filters.rating || synced.from !== filters.from || synced.to !== filters.to) {
    // The URL changed elsewhere (preset, chip, back button): follow it.
    setSynced(filters);
    setRating(filters.rating);
    setYears([filters.from ?? MIN_YEAR, filters.to ?? MAX_YEAR]);
  }

  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const commitSoon = (patch) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange(patch, { replace: true }), 350);
  };

  const toggleGenre = (id) => {
    const genres = filters.genres.includes(id) ? filters.genres.filter((genre) => genre !== id) : [...filters.genres, id];
    onChange({ genres });
  };

  const [low, high] = years;
  let yearLabel = 'Any year';
  if (low !== MIN_YEAR && high !== MAX_YEAR) yearLabel = low === high ? String(low) : `${low}–${high}`;
  else if (low !== MIN_YEAR) yearLabel = `${low} and later`;
  else if (high !== MAX_YEAR) yearLabel = `Up to ${high}`;

  return (
    <div className="flex flex-col">
      <Section title="Content">
        <div className="rounded-xl bg-surface-2/60 p-3 ring-1 ring-inset ring-line">
          <Switch
            checked={familyMode}
            onChange={onFamilyModeChange}
            label={
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck aria-hidden="true" className="size-4 text-seen" /> Family-friendly
              </span>
            }
            description="Only movies rated up to PG-13 (US ratings). Explicit titles are always hidden."
          />
        </div>
      </Section>

      <Section title="Quick picks">
        <div className="flex flex-wrap gap-2">
          {QUICK_PRESETS.map((preset) => {
            const active = presetActive(preset, filters);
            return (
              <Chip
                key={preset.id}
                selected={active}
                onClick={() =>
                  onChange(
                    active
                      ? Object.fromEntries(Object.keys(preset.filters).map((key) => [key, key === 'runtime' ? '' : key === 'rating' ? 0 : null]))
                      : preset.filters,
                  )
                }
              >
                {preset.label}
              </Chip>
            );
          })}
        </div>
      </Section>

      <Section title="Genres" value={filters.genres.length > 1 ? 'Matching all' : undefined}>
        <div className="flex flex-wrap gap-2">
          {GENRES.map((genre) => {
            const selected = filters.genres.includes(genre.id);
            return (
              <Chip key={genre.id} selected={selected} onClick={() => toggleGenre(genre.id)}>
                {selected && <Check aria-hidden="true" className="-ml-0.5 size-3.5" strokeWidth={3} />}
                {genre.name}
              </Chip>
            );
          })}
        </div>
      </Section>

      <Section title="Minimum rating" value={rating > 0 ? `★ ${rating}+` : 'Any'}>
        <Slider
          min={0}
          max={9}
          value={rating}
          label="Minimum TMDB rating"
          format={(value) => (value > 0 ? `${value} or higher` : 'Any rating')}
          onChange={(value) => {
            setRating(value);
            commitSoon({ rating: value });
          }}
        />
        <div className="mt-1.5 flex justify-between text-[11px] text-fg-subtle" aria-hidden="true">
          <span>Any</span>
          <span>9+</span>
        </div>
      </Section>

      <Section title="Release year" value={yearLabel}>
        <RangeSlider
          min={MIN_YEAR}
          max={MAX_YEAR}
          value={years}
          labels={['Earliest release year', 'Latest release year']}
          onChange={(next) => {
            setYears(next);
            commitSoon({ from: next[0] === MIN_YEAR ? null : next[0], to: next[1] === MAX_YEAR ? null : next[1] });
          }}
        />
        <div className="mt-1.5 flex justify-between text-[11px] text-fg-subtle" aria-hidden="true">
          <span>{MIN_YEAR}</span>
          <span>{MAX_YEAR}</span>
        </div>
      </Section>

      <Section title="Length">
        <div className="flex flex-wrap gap-2">
          {RUNTIME_OPTIONS.map((option) => (
            <Chip key={option.value || 'any'} selected={filters.runtime === option.value} onClick={() => onChange({ runtime: option.value })}>
              {option.label}
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="Original language">
        <Select
          label="Original language"
          hideLabel
          value={filters.lang}
          onChange={(lang) => onChange({ lang })}
          options={[{ value: '', label: 'Any language' }, ...LANGUAGES.map((language) => ({ value: language.code, label: language.name }))]}
          className="[&>div]:w-full"
        />
      </Section>

      {filters.keyword && (
        <Section title="Keyword">
          <button
            type="button"
            onClick={() => onChange({ keyword: null, keywordName: '' })}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-accent/15 px-3 text-[13px] font-medium text-accent-text ring-1 ring-inset ring-accent/30"
          >
            <Tag aria-hidden="true" className="size-3.5" />
            {filters.keywordName || `#${filters.keyword}`}
            <X aria-hidden="true" className="size-3.5" />
            <span className="sr-only">Remove keyword filter</span>
          </button>
        </Section>
      )}
    </div>
  );
}
