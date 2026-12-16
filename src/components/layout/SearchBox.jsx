import { useEffect, useId, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ArrowRight, Clock, Film, Search, Star, UserRound, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { LIMITS } from '../../lib/validate';
import { SEARCH_SHORTCUT_LABEL } from '../../lib/platform';
import { yearOf } from '../../lib/format';
import { tmdbImage } from '../../lib/images';
import { prefetch, queries, useApi } from '../../lib/queries';
import { addToSearchHistory, clearSearchHistory, removeFromSearchHistory, useSearchHistory } from '../../lib/storage';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { Img } from '../ui/Img';
import { Spinner } from '../ui/Spinner';

const MIN_QUERY = 2;

function useUrlQuery() {
  const location = useLocation();
  if (location.pathname !== '/search') return '';
  return new URLSearchParams(location.search).get('q') ?? '';
}

function GroupLabel({ id, children, action }) {
  return (
    <div className="flex items-center justify-between px-3 pb-1 pt-3">
      <span id={id} className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
        {children}
      </span>
      {action}
    </div>
  );
}

/**
 * Search field with live suggestions (movies and people), recent searches and full keyboard support.
 * `variant="popover"` shows suggestions in a dropdown (desktop); `"inline"` lists them below (mobile sheet).
 */
export function SearchBox({ variant = 'popover', autoFocus = false, onDone, inputRef: externalInputRef, className }) {
  const navigate = useNavigate();
  const urlQuery = useUrlQuery();
  const history = useSearchHistory();
  const listboxId = useId();
  const localInputRef = useRef(null);
  const inputRef = externalInputRef ?? localInputRef;
  const listRef = useRef(null);

  const [value, setValue] = useState(urlQuery);
  const [syncedQuery, setSyncedQuery] = useState(urlQuery);
  if (urlQuery !== syncedQuery) {
    // Keep the field in step with the results page (back/forward, links).
    setSyncedQuery(urlQuery);
    setValue(urlQuery);
  }
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(-1);

  const trimmed = value.trim();
  const debounced = useDebouncedValue(trimmed, 220);
  const searching = debounced.length >= MIN_QUERY && trimmed.length >= MIN_QUERY;
  const movieResults = useApi(searching ? queries.search(debounced, 1) : null, { keepPrevious: true });
  const peopleResults = useApi(searching ? queries.people(debounced) : null, { keepPrevious: true });

  const open = variant === 'inline' || focused;

  // Build the flat option list the keyboard moves through.
  const options = [];
  const movies = searching ? (movieResults.data?.results ?? []).slice(0, 6) : [];
  const people = searching ? (peopleResults.data ?? []).slice(0, 3) : [];
  const recent = trimmed.length < MIN_QUERY ? history.slice(0, 8) : [];
  for (const { query } of recent) options.push({ type: 'recent', key: `r-${query}`, query });
  for (const movie of movies) options.push({ type: 'movie', key: `m-${movie.id}`, movie });
  for (const person of people) options.push({ type: 'person', key: `p-${person.id}`, person });
  if (trimmed.length >= MIN_QUERY) options.push({ type: 'all', key: 'all' });

  const showList = open && options.length > 0;
  const activeIndex = active < options.length ? active : -1;
  const optionId = (index) => `${listboxId}-${index}`;

  useEffect(() => {
    if (activeIndex < 0) return;
    listRef.current?.querySelector(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const finish = () => {
    setActive(-1);
    if (variant === 'popover') {
      setFocused(false);
      inputRef.current?.blur();
    }
    onDone?.();
  };

  const submit = (query = trimmed) => {
    const q = query.trim().slice(0, LIMITS.searchQuery);
    if (!q) return;
    addToSearchHistory(q);
    navigate(`/search?q=${encodeURIComponent(q)}`);
    finish();
  };

  const select = (option) => {
    if (!option) return;
    if (option.type === 'recent') {
      setValue(option.query);
      submit(option.query);
    } else if (option.type === 'all') {
      submit();
    } else {
      if (trimmed) addToSearchHistory(trimmed);
      navigate(option.type === 'movie' ? `/movie/${option.movie.id}` : `/person/${option.person.id}`);
      finish();
    }
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setFocused(true);
      if (options.length) setActive((activeIndex + 1) % options.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (options.length) setActive(activeIndex <= 0 ? options.length - 1 : activeIndex - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (activeIndex >= 0) select(options[activeIndex]);
      else submit();
    } else if (event.key === 'Escape') {
      if (variant === 'popover') {
        event.preventDefault();
        if (showList && focused) {
          setFocused(false);
          setActive(-1);
        } else if (value) {
          setValue('');
        } else {
          inputRef.current?.blur();
        }
      }
    } else if (event.key === 'Delete' && event.shiftKey && options[activeIndex]?.type === 'recent') {
      event.preventDefault();
      removeFromSearchHistory(options[activeIndex].query);
    }
  };

  const loading = searching && (movieResults.isFetching || peopleResults.isFetching);
  const nothingFound =
    searching && !loading && movieResults.data && peopleResults.data && movies.length === 0 && people.length === 0;

  const renderOption = (option, index) => {
    const isActive = index === activeIndex;
    const common = {
      id: optionId(index),
      role: 'option',
      'aria-selected': isActive,
      'data-index': index,
      onMouseDown: (event) => event.preventDefault(),
      onClick: () => select(option),
      onMouseMove: () => activeIndex !== index && setActive(index),
      className: cn(
        'group/option flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors',
        isActive ? 'bg-surface-2' : 'hover:bg-surface-2/70',
      ),
    };

    if (option.type === 'recent') {
      return (
        <li key={option.key} {...common}>
          <Clock aria-hidden="true" className="size-4 shrink-0 text-fg-subtle" />
          <span className="min-w-0 flex-1 truncate text-sm text-fg">{option.query}</span>
          <button
            type="button"
            tabIndex={-1}
            aria-label={`Remove “${option.query}” from recent searches`}
            onClick={(event) => {
              event.stopPropagation();
              removeFromSearchHistory(option.query);
            }}
            className="grid size-7 place-items-center rounded-lg text-fg-subtle opacity-0 transition-all hover:bg-surface-3 hover:text-fg group-hover/option:opacity-100 pointer-coarse:opacity-100"
          >
            <X aria-hidden="true" className="size-3.5" />
          </button>
        </li>
      );
    }

    if (option.type === 'movie') {
      const { movie } = option;
      return (
        <li key={option.key} {...common} onPointerEnter={() => prefetch(queries.movie(movie.id))}>
          <span className="aspect-[2/3] w-9 shrink-0 overflow-hidden rounded-md bg-surface-3">
            <Img
              key={movie.poster_path}
              src={tmdbImage(movie.poster_path, 'w92')}
              className="size-full object-cover"
              fallback={<Film aria-hidden="true" className="m-auto mt-3 size-4 text-fg-subtle" />}
            />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-fg">{movie.title}</span>
            <span className="block text-xs text-fg-muted">
              {[yearOf(movie.release_date), movie.original_title !== movie.title && movie.original_title]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </span>
          {movie.vote_average > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium tabular-nums text-fg-muted">
              <Star aria-hidden="true" className="size-3 fill-accent text-accent" />
              {movie.vote_average.toFixed(1)}
            </span>
          )}
        </li>
      );
    }

    if (option.type === 'person') {
      const { person } = option;
      return (
        <li key={option.key} {...common}>
          <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-3">
            <Img
              key={person.profile_path}
              src={tmdbImage(person.profile_path, 'w185')}
              className="size-full object-cover"
              fallback={<UserRound aria-hidden="true" className="size-4 text-fg-subtle" />}
            />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-fg">{person.name}</span>
            <span className="block truncate text-xs text-fg-muted">
              {[person.known_for_department, person.known_for.join(', ')].filter(Boolean).join(' · ')}
            </span>
          </span>
        </li>
      );
    }

    return (
      <li key={option.key} {...common}>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent/15 text-accent-text">
          <Search aria-hidden="true" className="size-4" />
        </span>
        <span className="min-w-0 flex-1 truncate text-sm text-fg">
          See all results for <span className="font-semibold">“{trimmed}”</span>
        </span>
        <ArrowRight aria-hidden="true" className="size-4 text-fg-subtle" />
      </li>
    );
  };

  // Split options into labelled groups while keeping one index sequence.
  const groups = [];
  let cursor = 0;
  const pushGroup = (type, label, action) => {
    const items = options.filter((option) => option.type === type);
    if (!items.length) return;
    groups.push({ type, label, action, items, start: cursor });
    cursor += items.length;
  };
  pushGroup(
    'recent',
    'Recent searches',
    <button
      type="button"
      tabIndex={-1}
      onMouseDown={(event) => event.preventDefault()}
      onClick={clearSearchHistory}
      className="rounded-md px-1.5 text-[11px] font-medium text-fg-muted hover:text-fg"
    >
      Clear
    </button>,
  );
  pushGroup('movie', 'Movies');
  pushGroup('person', 'People');
  pushGroup('all');

  const list = (
    <div
      ref={listRef}
      className={cn(
        variant === 'popover'
          ? 'absolute left-0 right-0 top-full z-50 mt-2 max-h-[min(70vh,34rem)] animate-scale-in overflow-y-auto rounded-2xl bg-surface p-1.5 shadow-2xl shadow-black/30 ring-1 ring-line'
          : 'mt-3',
      )}
    >
      <ul id={listboxId} role="listbox" aria-label="Search suggestions" className="flex flex-col">
        {groups.map((group) => (
          <li key={group.type} role="presentation">
            {group.label && <GroupLabel id={`${listboxId}-${group.type}`} action={group.action}>{group.label}</GroupLabel>}
            <ul role="group" aria-labelledby={group.label ? `${listboxId}-${group.type}` : undefined} aria-label={group.label ? undefined : 'All results'} className="flex flex-col gap-0.5">
              {group.items.map((option, offset) => renderOption(option, group.start + offset))}
            </ul>
          </li>
        ))}
      </ul>
      {nothingFound && <p className="px-3 py-3 text-sm text-fg-muted">No movies or people match “{trimmed}”.</p>}
    </div>
  );

  return (
    <div
      className={cn('relative', className)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocused(false);
          setActive(-1);
        }
      }}
    >
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="relative"
      >
        <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-fg-muted" />
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(event) => {
            setValue(event.target.value.slice(0, LIMITS.searchQuery));
            setActive(-1);
          }}
          onKeyDown={onKeyDown}
          autoFocus={autoFocus}
          data-autofocus={autoFocus || undefined}
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={LIMITS.searchQuery}
          placeholder="Search movies and people"
          role="combobox"
          aria-label="Search movies and people"
          aria-expanded={showList}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={showList && activeIndex >= 0 ? optionId(activeIndex) : undefined}
          className={cn(
            'w-full rounded-xl bg-fg/[0.06] pl-10 pr-20 text-sm text-fg ring-1 ring-inset ring-line transition-[background-color,box-shadow] placeholder:text-fg-muted hover:bg-fg/[0.09] focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent',
            variant === 'popover' ? 'h-10' : 'h-12 text-base',
          )}
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {loading && <Spinner className="size-4" label="Searching" />}
          {value ? (
            <button
              type="button"
              onClick={() => {
                setValue('');
                setActive(-1);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="grid size-7 place-items-center rounded-lg text-fg-muted transition-colors hover:bg-surface-3 hover:text-fg"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : (
            variant === 'popover' && (
              <kbd className="hidden rounded-md px-1.5 py-0.5 font-sans text-[11px] font-medium text-fg-subtle ring-1 ring-inset ring-line lg:inline-block">
                {SEARCH_SHORTCUT_LABEL}
              </kbd>
            )
          )}
        </div>
      </form>
      {showList && list}
    </div>
  );
}
