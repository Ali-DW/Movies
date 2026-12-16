export const LIBRARY_PATHS = ['/library', '/watchlist', '/favorites', '/watched', '/collections'];

export function isLibraryPath(pathname) {
  return LIBRARY_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}
