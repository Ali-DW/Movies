import { useEffect, useRef, useState } from 'react';
import { Outlet, ScrollRestoration, useLocation, useNavigation } from 'react-router';
import { PlugZap } from 'lucide-react';
import { IS_API_CONFIGURED } from '../../lib/config';
import { onPersistError } from '../../lib/storage';
import { useHotkey } from '../../hooks/useHotkey';
import { useApplyTheme } from '../../hooks/useTheme';
import { Dialog } from '../ui/Dialog';
import { FeedbackProvider } from '../ui/Feedback';
import { useFeedback } from '../ui/feedbackContext';
import { Footer } from './Footer';
import { MobileNav } from './MobileNav';
import { Navbar } from './Navbar';
import { SearchBox } from './SearchBox';
import { LogoMark } from './Logo';

function NavProgress() {
  const navigation = useNavigation();
  if (navigation.state === 'idle') return null;
  return (
    <div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-[60] h-0.5 origin-left animate-nav-progress bg-accent shadow-[0_0_10px] shadow-accent"
    />
  );
}

/** Announces the new page title to screen readers after client-side navigation. */
function RouteAnnouncer() {
  const location = useLocation();
  const [message, setMessage] = useState('');
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return undefined;
    }
    const timer = setTimeout(() => setMessage(document.title), 400);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  return (
    <p aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
    </p>
  );
}

function SetupNotice() {
  return (
    <div className="container-page pt-4">
      <div className="flex items-start gap-3 rounded-2xl bg-accent/10 p-4 text-sm ring-1 ring-inset ring-accent/25">
        <PlugZap aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-accent-text" />
        <div>
          <p className="font-semibold text-fg">Movie data isn&apos;t connected</p>
          <p className="mt-1 text-fg-muted">
            This copy of the site was built without a TMDB proxy, so movies can&apos;t be loaded. Your watchlist,
            ratings and collections still work. If you run this site, set <code className="font-mono text-xs">VITE_TMDB_PROXY_URL</code>{' '}
            as described in the README.
          </p>
        </div>
      </div>
    </div>
  );
}

// Every first page load of a tab has the key "default"; key those by URL so a link opened in the
// same tab does not inherit the previous page's scroll position.
const scrollKey = (location) => (location.key === 'default' ? location.pathname + location.search : location.key);

function SearchDialog({ open, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} title="Search" hideTitle size="lg" className="sm:mt-[12vh] sm:mb-auto" bodyClassName="pt-12 sm:pt-12">
      <SearchBox variant="inline" autoFocus onDone={onClose} />
    </Dialog>
  );
}

function Shell() {
  useApplyTheme();
  const { toast } = useFeedback();
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef(null);

  useEffect(() => {
    onPersistError(() =>
      toast({
        title: 'Couldn’t save your changes',
        description: 'Browser storage is full or blocked. Export a backup from Settings.',
        tone: 'error',
      }),
    );
    return () => onPersistError(null);
  }, [toast]);

  const openSearch = () => {
    const input = searchInputRef.current;
    // The navbar field is visible from the md breakpoint; below that, use the search sheet.
    if (input && input.offsetParent !== null) input.focus();
    else setSearchOpen(true);
  };

  useHotkey((event) => (event.key === 'k' || event.key === 'K') && (event.metaKey || event.ctrlKey), (event) => {
    event.preventDefault();
    openSearch();
  }, { allowInInputs: true });
  useHotkey((event) => event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey, (event) => {
    event.preventDefault();
    openSearch();
  });

  return (
    <div className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <a
        href="#main"
        className="sr-only z-[70] rounded-xl bg-accent px-4 py-2 font-semibold text-accent-fg focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
      >
        Skip to content
      </a>
      <NavProgress />
      <Navbar onOpenSearch={openSearch} searchInputRef={searchInputRef} />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        {!IS_API_CONFIGURED && <SetupNotice />}
        <Outlet />
      </main>
      <Footer />
      <MobileNav onOpenSearch={() => setSearchOpen(true)} />
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      <RouteAnnouncer />
      <ScrollRestoration getKey={scrollKey} />
    </div>
  );
}

export function AppLayout() {
  return (
    <FeedbackProvider>
      <Shell />
    </FeedbackProvider>
  );
}

/** Shown while the first page's code loads. Mirrors the shell so nothing jumps. */
export function AppFallback() {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="h-16 border-b border-line">
        <div className="container-page flex h-full items-center gap-2.5">
          <LogoMark />
          <span className="font-display text-[26px] leading-none tracking-tight">YML</span>
        </div>
      </div>
      <div className="grid flex-1 place-items-center">
        <span className="size-8 animate-spin rounded-full border-2 border-line-strong border-t-accent" aria-label="Loading" role="status" />
      </div>
    </div>
  );
}
