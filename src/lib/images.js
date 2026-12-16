import { IMAGE_BASE } from './config';

const SAFE_PATH = /^\/[A-Za-z0-9_\-.]+\.(?:jpe?g|png|svg|webp)$/i;

export function isValidImagePath(path) {
  return typeof path === 'string' && SAFE_PATH.test(path);
}

export function tmdbImage(path, size = 'w500') {
  return isValidImagePath(path) ? `${IMAGE_BASE}/${size}${path}` : null;
}

export function posterSrcSet(path) {
  if (!isValidImagePath(path)) return undefined;
  return ['w185 185w', 'w342 342w', 'w500 500w', 'w780 780w']
    .map((entry) => {
      const [size, width] = entry.split(' ');
      return `${IMAGE_BASE}/${size}${path} ${width}`;
    })
    .join(', ');
}

export function backdropSrcSet(path) {
  if (!isValidImagePath(path)) return undefined;
  return `${IMAGE_BASE}/w780${path} 780w, ${IMAGE_BASE}/w1280${path} 1280w`;
}

export function profileSrcSet(path) {
  if (!isValidImagePath(path)) return undefined;
  return `${IMAGE_BASE}/w185${path} 185w, ${IMAGE_BASE}/h632${path} 421w`;
}

export function youTubeThumbnail(key) {
  return `https://i.ytimg.com/vi/${encodeURIComponent(key)}/hqdefault.jpg`;
}
