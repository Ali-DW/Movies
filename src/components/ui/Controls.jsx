import { useId } from 'react';
import { ChevronDown, LayoutGrid, List } from 'lucide-react';
import { cn } from '../../lib/cn';

export function Switch({ checked, onChange, label, description, id, className }) {
  const autoId = useId();
  const switchId = id || autoId;
  const descriptionId = `${switchId}-description`;
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <label htmlFor={switchId} className="text-sm font-medium text-fg">
          {label}
        </label>
        {description && (
          <p id={descriptionId} className="mt-0.5 text-[13px] leading-relaxed text-fg-muted">
            {description}
          </p>
        )}
      </div>
      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={description ? descriptionId : undefined}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200',
          checked ? 'bg-accent' : 'bg-surface-3 ring-1 ring-inset ring-line-strong',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'inline-block size-5 rounded-full bg-white shadow-md transition-transform duration-200',
            checked ? 'translate-x-[1.375rem]' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  );
}

/** A row of mutually exclusive options (radio group semantics). */
export function SegmentedControl({ options, value, onChange, label, size = 'md', className }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('inline-flex rounded-xl bg-surface-2 p-1 ring-1 ring-inset ring-line', className)}
      onKeyDown={(event) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
        event.preventDefault();
        const index = options.findIndex((option) => option.value === value);
        const delta = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
        const next = options[(index + delta + options.length) % options.length];
        onChange(next.value);
        event.currentTarget.querySelector(`[data-value="${CSS.escape(String(next.value))}"]`)?.focus();
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.iconOnly ? option.label : undefined}
            title={option.iconOnly ? option.label : undefined}
            tabIndex={selected ? 0 : -1}
            data-value={option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-medium transition-all duration-150',
              size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3 text-[13px]',
              selected ? 'bg-surface text-fg shadow-sm ring-1 ring-line' : 'text-fg-muted hover:text-fg',
            )}
          >
            {Icon && <Icon aria-hidden="true" className="size-4" />}
            {!option.iconOnly && option.label}
          </button>
        );
      })}
    </div>
  );
}

export function ViewToggle({ value, onChange }) {
  return (
    <SegmentedControl
      label="View"
      value={value}
      onChange={onChange}
      options={[
        { value: 'grid', label: 'Grid view', icon: LayoutGrid, iconOnly: true },
        { value: 'list', label: 'List view', icon: List, iconOnly: true },
      ]}
    />
  );
}

/** Styled native <select>: accessible and comfortable on mobile. */
export function Select({ label, value, onChange, options, className, hideLabel = false, id }) {
  const autoId = useId();
  const selectId = id || autoId;
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <label htmlFor={selectId} className={cn('text-[13px] text-fg-muted', hideLabel && 'sr-only')}>
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-full appearance-none rounded-xl bg-surface-2 py-0 pl-3.5 pr-9 text-sm font-medium text-fg ring-1 ring-inset ring-line transition-colors hover:bg-surface-3 focus-visible:outline-2"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
      </div>
    </div>
  );
}

export function Chip({ selected, onClick, children, className, ...props }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-all duration-150',
        selected
          ? 'bg-accent text-accent-fg shadow-[0_4px_14px_-4px] shadow-accent/60'
          : 'bg-surface-2 text-fg-muted ring-1 ring-inset ring-line hover:bg-surface-3 hover:text-fg',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Dual-thumb range slider built from two native range inputs, so each thumb
 * keeps native keyboard and screen-reader support.
 */
export function RangeSlider({ min, max, step = 1, value, onChange, labels = ['Minimum', 'Maximum'], format = String }) {
  const [low, high] = value;
  const percent = (n) => ((n - min) / (max - min)) * 100;
  return (
    <div className="relative h-6">
      <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-surface-3" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-accent"
        style={{ left: `${percent(low)}%`, right: `${100 - percent(high)}%` }}
      />
      <input
        type="range"
        className="range pointer-events-none absolute inset-0"
        min={min}
        max={max}
        step={step}
        value={low}
        aria-label={labels[0]}
        aria-valuetext={format(low)}
        onChange={(event) => onChange([Math.min(Number(event.target.value), high), high])}
      />
      <input
        type="range"
        className="range pointer-events-none absolute inset-0"
        min={min}
        max={max}
        step={step}
        value={high}
        aria-label={labels[1]}
        aria-valuetext={format(high)}
        onChange={(event) => onChange([low, Math.max(Number(event.target.value), low)])}
      />
    </div>
  );
}

export function Slider({ min, max, step = 1, value, onChange, label, format = String }) {
  const percent = ((value - min) / (max - min)) * 100;
  return (
    <div className="relative h-6">
      <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-surface-3" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-accent"
        style={{ width: `${percent}%` }}
      />
      <input
        type="range"
        className="range pointer-events-none absolute inset-0"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        aria-valuetext={format(value)}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}
