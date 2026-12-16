import { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import {
  Download,
  Keyboard,
  LayoutGrid,
  List,
  Monitor,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { SegmentedControl, Select, Switch } from '../components/ui/Controls';
import { Dialog } from '../components/ui/Dialog';
import { useFeedback } from '../components/ui/feedbackContext';
import { pluralize } from '../lib/format';
import { SEARCH_SHORTCUT_LABEL } from '../lib/platform';
import { REGIONS } from '../lib/regions';
import {
  clearAllUserData,
  clearSearchHistory,
  exportUserData,
  importUserData,
  parseBackup,
  setPreference,
  setTheme,
  usePreferences,
  useSearchHistory,
  useThemePreference,
} from '../lib/storage';
import { LIMITS } from '../lib/validate';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function Section({ id, icon: Icon, title, description, children }) {
  const headingId = useId();
  return (
    <section id={id} aria-labelledby={headingId} className="scroll-mt-24 rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-fg-muted ring-1 ring-inset ring-line">
          <Icon aria-hidden="true" className="size-[18px]" />
        </span>
        <div>
          <h2 id={headingId} className="text-base font-semibold text-fg">
            {title}
          </h2>
          {description && <p className="mt-0.5 text-sm text-fg-muted">{description}</p>}
        </div>
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}

function Row({ label, description, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
      <div className="min-w-0 flex-1 basis-60">
        <p className="text-sm font-medium text-fg">{label}</p>
        {description && <p className="mt-0.5 text-[13px] leading-relaxed text-fg-muted">{description}</p>}
      </div>
      {children}
    </div>
  );
}

function downloadBackup() {
  const blob = new Blob([exportUserData()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `yml-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function BackupSection() {
  const { toast, confirm } = useFeedback();
  const fileRef = useRef(null);
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    if (file.size > LIMITS.importBytes) {
      setError('That file is too large to be a YML backup.');
      return;
    }
    try {
      setPending(parseBackup(await file.text()));
    } catch (parseError) {
      setError(parseError.message);
    }
  };

  const apply = async (mode) => {
    if (mode === 'replace') {
      const ok = await confirm({
        title: 'Replace your library?',
        description: 'Everything currently saved in this browser is replaced by the backup. This can’t be undone.',
        confirmLabel: 'Replace library',
        tone: 'danger',
      });
      if (!ok) return;
    }
    importUserData(pending, mode);
    setPending(null);
    toast({ title: mode === 'replace' ? 'Library restored from backup' : 'Backup merged into your library', tone: 'success' });
  };

  const summary = pending?.summary;

  return (
    <Section
      id="backup"
      icon={Download}
      title="Backup & restore"
      description="Your library lives only in this browser. Download a backup to keep it safe or move it to another device."
    >
      <div className="flex flex-wrap gap-2.5">
        <Button
          variant="primary"
          onClick={() => {
            downloadBackup();
            toast({ title: 'Backup downloaded', tone: 'success' });
          }}
        >
          <Download aria-hidden="true" className="size-4" /> Download backup
        </Button>
        <Button variant="secondary" onClick={() => fileRef.current?.click()}>
          <Upload aria-hidden="true" className="size-4" /> Restore from file
        </Button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={onFile} className="sr-only" tabIndex={-1} aria-hidden="true" />
      </div>
      <p className="text-[13px] text-fg-muted">Backups from the previous version of the app work too.</p>
      {error && (
        <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger ring-1 ring-inset ring-danger/25">
          {error}
        </p>
      )}

      <Dialog
        open={Boolean(pending)}
        onClose={() => setPending(null)}
        title="Restore this backup?"
        description="Choose how to combine it with what’s already saved here."
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPending(null)} className="mr-auto">
              Cancel
            </Button>
            <Button variant="danger-soft" onClick={() => apply('replace')}>
              Replace
            </Button>
            <Button variant="primary" onClick={() => apply('merge')}>
              Merge
            </Button>
          </>
        }
      >
        {summary && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-fg-muted">The file contains:</p>
            <ul className="grid grid-cols-2 gap-2 text-sm">
              {[
                ['Watchlist', summary.watchlist],
                ['Favorites', summary.favorites],
                ['Watched', summary.watched],
                ['Ratings', summary.ratings],
                ['Collections', summary.collections],
              ].map(([label, count]) => (
                <li key={label} className="flex justify-between rounded-lg bg-surface-2 px-3 py-2">
                  <span className="text-fg-muted">{label}</span>
                  <span className="font-semibold tabular-nums text-fg">{count}</span>
                </li>
              ))}
            </ul>
            <p className="text-[13px] leading-relaxed text-fg-muted">
              <strong className="text-fg">Merge</strong> keeps your current library and adds anything new.{' '}
              <strong className="text-fg">Replace</strong> swaps your library for the backup.
            </p>
          </div>
        )}
      </Dialog>
    </Section>
  );
}

export default function SettingsPage() {
  useDocumentTitle('Settings');
  const prefs = usePreferences();
  const theme = useThemePreference();
  const history = useSearchHistory();
  const { toast, confirm } = useFeedback();
  const location = useLocation();

  // Support links such as /settings#backup.
  useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    target?.scrollIntoView({ block: 'start' });
  }, [location.hash]);

  const resetEverything = async () => {
    const ok = await confirm({
      title: 'Delete all your data?',
      description:
        'Your watchlist, favorites, watched history, ratings, collections and settings are removed from this browser. Download a backup first if you might want them back.',
      confirmLabel: 'Delete everything',
      tone: 'danger',
    });
    if (!ok) return;
    clearAllUserData();
    toast({ title: 'All data deleted', description: 'YML is back to a fresh start.' });
  };

  return (
    <div className="container-page max-w-3xl pb-8 pt-8 sm:pt-10">
      <h1 className="mb-8 font-display text-5xl leading-none tracking-tight text-fg sm:text-6xl">Settings</h1>
      <div className="flex flex-col gap-5">
        <Section icon={Palette} title="Appearance">
          <Row label="Theme" description="System follows your device’s light or dark setting.">
            <SegmentedControl
              label="Theme"
              value={theme}
              onChange={setTheme}
              options={[
                { value: 'dark', label: 'Dark', icon: Moon },
                { value: 'light', label: 'Light', icon: Sun },
                { value: 'system', label: 'System', icon: Monitor },
              ]}
            />
          </Row>
          <Row label="Default layout" description="How lists of movies are shown.">
            <SegmentedControl
              label="Default layout"
              value={prefs.defaultView}
              onChange={(value) => setPreference('defaultView', value)}
              options={[
                { value: 'grid', label: 'Grid', icon: LayoutGrid },
                { value: 'list', label: 'List', icon: List },
              ]}
            />
          </Row>
          <Switch
            checked={prefs.heroAutoplay}
            onChange={(value) => setPreference('heroAutoplay', value)}
            label="Auto-advance the home page slideshow"
            description="Always off when your device asks for reduced motion."
          />
        </Section>

        <Section icon={ShieldCheck} title="Content & region">
          <Switch
            checked={prefs.familyMode}
            onChange={(value) => setPreference('familyMode', value)}
            label="Family-friendly mode"
            description="Lists only include movies rated up to PG-13 (US ratings), and movies rated higher ask before showing details. Explicit titles are always hidden."
          />
          <Row label="Country" description="Used for what’s in theaters, upcoming releases and where to watch.">
            <Select
              label="Country"
              hideLabel
              value={prefs.region}
              onChange={(value) => setPreference('region', value)}
              options={REGIONS.map((region) => ({ value: region.code, label: region.name }))}
            />
          </Row>
        </Section>

        <Section icon={Keyboard} title="Search">
          <Switch
            checked={prefs.saveSearchHistory}
            onChange={(value) => setPreference('saveSearchHistory', value)}
            label="Remember recent searches"
            description="Kept only in this browser."
          />
          <Row label="Search history" description={history.length ? pluralize(history.length, 'saved search', 'saved searches') : 'Nothing saved.'}>
            <Button
              variant="secondary"
              disabled={!history.length}
              onClick={() => {
                clearSearchHistory();
                toast({ title: 'Search history cleared' });
              }}
            >
              Clear history
            </Button>
          </Row>
          <div className="rounded-xl bg-surface-2/60 p-4 ring-1 ring-inset ring-line">
            <p className="mb-3 text-[13px] font-medium text-fg">Keyboard shortcuts</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px]">
              {[
                [`/  or  ${SEARCH_SHORTCUT_LABEL}`, 'Search'],
                ['Esc', 'Close a dialog or the search suggestions'],
                ['← →', 'Previous / next movie in the home slideshow'],
                ['1 – 9, 0', 'Rate with the focused star rating (0 = 10)'],
              ].map(([keys, action]) => (
                <div key={keys} className="contents">
                  <dt>
                    <kbd className="rounded-md bg-surface px-1.5 py-0.5 font-sans text-xs font-medium text-fg ring-1 ring-inset ring-line">{keys}</kbd>
                  </dt>
                  <dd className="text-fg-muted">{action}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Section>

        <BackupSection />

        <Section icon={Trash2} title="Reset" description="Start over with an empty library.">
          <Row label="Delete all data" description="Removes everything YML has stored in this browser.">
            <Button variant="danger-soft" onClick={resetEverything}>
              <Trash2 aria-hidden="true" className="size-4" /> Delete everything
            </Button>
          </Row>
        </Section>

        <section aria-labelledby="about-heading" className="px-1 text-[13px] leading-relaxed text-fg-muted">
          <h2 id="about-heading" className="mb-2 text-sm font-semibold text-fg">
            About & privacy
          </h2>
          <p>
            YML (Your Movie List) by Ali Slil. Your library is stored in this browser’s local storage and never leaves your
            device. Movie data and images come from TMDB through a secure proxy, so no API key is ever exposed to the browser.
            This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability is provided by
            JustWatch.
          </p>
        </section>
      </div>
    </div>
  );
}
