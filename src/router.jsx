import { createBrowserRouter, Navigate } from 'react-router';
import { AppFallback, AppLayout } from './components/layout/AppLayout';
import { ROUTER_BASENAME } from './lib/config';
import { RouteError } from './pages/RouteError';

/** Code-split pages: each route's code loads on first visit. */
const page = (load) => async () => ({ Component: (await load()).default });

export const routes = [
  {
    path: '/',
    Component: AppLayout,
    HydrateFallback: AppFallback,
    ErrorBoundary: RouteError,
    children: [
      {
        // Errors inside a page render within the layout, so navigation keeps working.
        ErrorBoundary: RouteError,
        children: [
          { index: true, handle: { immersive: true }, lazy: page(() => import('./pages/HomePage')) },
          { path: 'discover', lazy: page(() => import('./pages/DiscoverPage')) },
          { path: 'search', lazy: page(() => import('./pages/SearchPage')) },
          { path: 'movie/:id', handle: { immersive: true }, lazy: page(() => import('./pages/MoviePage')) },
          { path: 'person/:id', lazy: page(() => import('./pages/PersonPage')) },
          {
            lazy: page(() => import('./pages/library/LibraryLayout')),
            children: [
              { path: 'library', lazy: page(() => import('./pages/library/LibraryOverviewPage')) },
              { path: 'watchlist', lazy: page(() => import('./pages/library/WatchlistPage')) },
              { path: 'favorites', lazy: page(() => import('./pages/library/FavoritesPage')) },
              { path: 'watched', lazy: page(() => import('./pages/library/WatchedPage')) },
              { path: 'collections', lazy: page(() => import('./pages/library/CollectionsPage')) },
              { path: 'collections/:id', lazy: page(() => import('./pages/library/CollectionPage')) },
            ],
          },
          { path: 'settings', lazy: page(() => import('./pages/SettingsPage')) },
          // Old URLs from the first version of the app.
          { path: 'Movies', element: <Navigate to="/" replace /> },
          { path: '*', lazy: page(() => import('./pages/NotFoundPage')) },
        ],
      },
    ],
  },
];

export function createRouter() {
  return createBrowserRouter(routes, { basename: ROUTER_BASENAME || '/' });
}
