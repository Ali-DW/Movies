import { useState } from 'react';
import { cn } from '../../lib/cn';

/**
 * Image that fades in once loaded and swaps to `fallback` on error.
 * Keyed by `src` by the caller when the source can change.
 */
export function Img({ src, srcSet, sizes, alt = '', className, fallback = null, loading = 'lazy', fetchPriority, ...props }) {
  const [state, setState] = useState('loading');

  if (!src || state === 'error') return fallback;

  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={sizes}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      onLoad={() => setState('loaded')}
      onError={() => setState('error')}
      className={cn('transition-opacity duration-500', state === 'loaded' ? 'opacity-100' : 'opacity-0', className)}
      {...props}
    />
  );
}
