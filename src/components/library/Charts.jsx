import { useId, useState } from 'react';
import { Link } from 'react-router';
import { cn } from '../../lib/cn';
import { SegmentedControl } from '../ui/Controls';

/* Charts follow the data-viz spec: thin marks (≤ 24px), 4px rounded data ends square at
   the baseline, hairline solid grid, text in text colours (never the series colour),
   selective direct labels, a hover/focus tooltip per mark, and a table view. */

function niceTicks(max) {
  if (max <= 0) return [0, 1];
  if (max <= 5) return Array.from({ length: max + 1 }, (_, i) => i);
  const rough = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((candidate) => candidate >= rough) ?? 10 * magnitude;
  const ticks = [];
  for (let value = 0; value < max + step; value += step) ticks.push(Math.round(value * 100) / 100);
  return ticks;
}

/** Card frame for one chart, with a Chart / Table switch. */
export function ChartCard({ title, subtitle, table, children, className }) {
  const [mode, setMode] = useState('chart');
  const headingId = useId();
  return (
    <figure aria-labelledby={headingId} className={cn('flex flex-col rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6', className)}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <figcaption className="min-w-0">
          <h3 id={headingId} className="text-base font-semibold text-fg">
            {title}
          </h3>
          {subtitle && <p className="mt-0.5 text-sm text-fg-muted">{subtitle}</p>}
        </figcaption>
        <SegmentedControl
          label={`${title}: display`}
          size="sm"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'chart', label: 'Chart' },
            { value: 'table', label: 'Table' },
          ]}
        />
      </div>
      {mode === 'chart' ? children : table}
    </figure>
  );
}

export function DataTable({ caption, columns, rows }) {
  return (
    <div className="max-h-72 overflow-y-auto rounded-xl ring-1 ring-line">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 bg-surface-2 text-left text-xs text-fg-muted">
          <tr>
            {columns.map((column, index) => (
              <th key={column} scope="col" className={cn('px-3 py-2 font-medium', index > 0 && 'text-right')}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, index) =>
                index === 0 ? (
                  <th key={index} scope="row" className="px-3 py-2 text-left font-normal text-fg">
                    {cell}
                  </th>
                ) : (
                  <td key={index} className="px-3 py-2 text-right tabular-nums text-fg">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Tooltip({ value, label, left }) {
  // Keep the tooltip inside the card near either edge.
  const align = left < 18 ? '-translate-x-3' : left > 82 ? '-translate-x-[calc(100%-0.75rem)]' : '-translate-x-1/2';
  return (
    <div
      role="presentation"
      className={cn(
        'pointer-events-none absolute bottom-full z-10 mb-2 whitespace-nowrap rounded-lg bg-neutral-950 px-2.5 py-1.5 text-white shadow-xl ring-1 ring-white/10',
        align,
      )}
      style={{ left: `${left}%` }}
    >
      <span className="block text-sm font-semibold tabular-nums">{value}</span>
      <span className="block text-[11px] text-white/70">{label}</span>
    </div>
  );
}

/** Keyboard support shared by the charts: one tab stop, arrow keys move between marks. */
function useRovingMarks(count) {
  const [active, setActive] = useState(null);
  const [focusIndex, setFocusIndex] = useState(0);
  const onKeyDown = (event) => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let next = null;
    if (event.key in keys) next = Math.min(count - 1, Math.max(0, focusIndex + keys[event.key]));
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    if (next === null) return;
    event.preventDefault();
    setFocusIndex(next);
    setActive(next);
    event.currentTarget.querySelector(`[data-mark="${next}"]`)?.focus();
  };
  return { active, setActive, focusIndex, setFocusIndex, onKeyDown };
}

/**
 * Column chart for one series over ordered categories (ratings 1–10, months, decades).
 * `data`: [{ key, label, value, description }]; the tallest column is labelled directly.
 */
export function ColumnChart({ data, color, height = 168, formatValue = String, ariaLabel, labelEvery = 1 }) {
  const max = Math.max(0, ...data.map((item) => item.value));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1] || 1;
  const peak = data.findIndex((item) => item.value === max && max > 0);
  const roving = useRovingMarks(data.length);

  return (
    <div className="flex gap-2 pt-5">
      {/* y axis */}
      <div className="relative w-7 shrink-0 text-right text-[11px] tabular-nums text-fg-muted" style={{ height }} aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - (tick / top) * 100}%` }}>
            {tick}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative" style={{ height }} onPointerLeave={() => roving.setActive(null)}>
          {ticks.map((tick) => (
            <div
              key={tick}
              aria-hidden="true"
              className={cn('absolute inset-x-0 h-px', tick === 0 ? 'bg-chart-axis' : 'bg-chart-grid')}
              style={{ top: `${100 - (tick / top) * 100}%` }}
            />
          ))}
          <div role="list" aria-label={ariaLabel} onKeyDown={roving.onKeyDown} className="absolute inset-0 flex">
            {data.map((item, index) => {
              const barHeight = (item.value / top) * 100;
              const isActive = roving.active === index;
              return (
                <div
                  key={item.key}
                  role="listitem"
                  data-mark={index}
                  tabIndex={roving.focusIndex === index ? 0 : -1}
                  aria-label={`${item.description ?? item.label}: ${formatValue(item.value)}`}
                  onPointerEnter={() => roving.setActive(index)}
                  onFocus={() => {
                    roving.setActive(index);
                    roving.setFocusIndex(index);
                  }}
                  onBlur={() => roving.setActive(null)}
                  className="group/mark relative flex h-full flex-1 items-end justify-center rounded-md outline-offset-0 focus-visible:outline-2"
                >
                  {index === peak && !isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute z-[1] -translate-y-1 text-[11px] font-semibold tabular-nums text-fg"
                      style={{ bottom: `${barHeight}%` }}
                    >
                      {item.value}
                    </span>
                  )}
                  <span
                    aria-hidden="true"
                    className={cn('w-[min(24px,70%)] rounded-t-[4px] transition-[filter,height] duration-500', isActive && 'brightness-110')}
                    style={{ height: `${barHeight}%`, backgroundColor: color, minHeight: item.value > 0 ? 2 : 0 }}
                  />
                </div>
              );
            })}
          </div>
          {roving.active !== null && data[roving.active] && (
            <Tooltip
              value={formatValue(data[roving.active].value)}
              label={data[roving.active].description ?? data[roving.active].label}
              left={((roving.active + 0.5) / data.length) * 100}
            />
          )}
        </div>
        {/* x axis */}
        <div className="mt-2 flex text-[11px] text-fg-muted" aria-hidden="true">
          {data.map((item, index) => (
            <span key={item.key} className={cn('flex-1 truncate text-center', index % labelEvery !== 0 && 'invisible')}>
              {item.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Ranked horizontal bars, largest first, value at the tip. */
export function BarList({ data, color, formatValue = String, total, ariaLabel }) {
  const max = Math.max(1, ...data.map((item) => item.value));
  const roving = useRovingMarks(data.length);
  return (
    <ul aria-label={ariaLabel} onKeyDown={roving.onKeyDown} className="flex flex-col gap-1" onPointerLeave={() => roving.setActive(null)}>
      {data.map((item, index) => {
        const share = total ? Math.round((item.value / total) * 100) : null;
        const isActive = roving.active === index;
        const body = (
          <>
            <span className="w-28 shrink-0 truncate text-sm text-fg">{item.label}</span>
            <span className="relative flex h-6 min-w-0 flex-1 items-center">
              <span
                aria-hidden="true"
                className={cn('h-3 rounded-r-[4px] transition-[filter,width] duration-500', isActive && 'brightness-110')}
                style={{ width: `${(item.value / max) * 100}%`, backgroundColor: color, minWidth: 2 }}
              />
              <span className="ml-2 shrink-0 text-xs font-semibold tabular-nums text-fg">{formatValue(item.value)}</span>
              {isActive && share !== null && (
                <span className="ml-2 shrink-0 text-xs text-fg-muted" aria-hidden="true">
                  {share}%
                </span>
              )}
            </span>
          </>
        );
        const common = {
          'data-mark': index,
          tabIndex: roving.focusIndex === index ? 0 : -1,
          'aria-label': `${item.label}: ${formatValue(item.value)}${share !== null ? `, ${share}%` : ''}`,
          onPointerEnter: () => roving.setActive(index),
          onFocus: () => {
            roving.setActive(index);
            roving.setFocusIndex(index);
          },
          onBlur: () => roving.setActive(null),
          className: cn('flex items-center gap-3 rounded-lg px-1.5 py-0.5 transition-colors', isActive && 'bg-surface-2'),
        };
        return (
          <li key={item.key}>
            {item.href ? (
              <Link to={item.href} {...common}>
                {body}
              </Link>
            ) : (
              <div {...common}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Stat tile: label, value (sans, proportional figures) and an optional detail line. */
export function StatTile({ label, value, detail, icon: Icon, tone, to }) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-fg-muted">{label}</p>
        {Icon && <Icon aria-hidden="true" className={cn('size-[18px] shrink-0', tone)} />}
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-fg">{value}</p>
      {detail && <p className="mt-1 line-clamp-1 text-xs text-fg-subtle">{detail}</p>}
    </>
  );
  const className = 'flex flex-col rounded-2xl bg-surface p-4 ring-1 ring-line transition-colors sm:p-5';
  if (to) {
    return (
      <Link to={to} className={cn(className, 'hover:bg-surface-2/70 hover:ring-line-strong')}>
        {body}
      </Link>
    );
  }
  return <div className={className}>{body}</div>;
}
