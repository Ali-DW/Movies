import { useState } from 'react';
import { Play, VideoOff } from 'lucide-react';
import { cn } from '../../lib/cn';
import { formatShortDate, isValidYouTubeKey } from '../../lib/format';
import { youTubeThumbnail } from '../../lib/images';
import { queries, useApi } from '../../lib/queries';
import { Dialog } from '../ui/Dialog';
import { Img } from '../ui/Img';
import { Spinner } from '../ui/Spinner';
import { ErrorState } from '../ui/States';

function Player({ video }) {
  // youtube-nocookie avoids tracking cookies until the viewer presses play; the
  // embed needs the page origin as referrer, which strict-origin-when-cross-origin sends.
  const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.key)}?autoplay=1&rel=0&playsinline=1`;
  return (
    <iframe
      key={video.key}
      src={src}
      title={video.name || 'Trailer'}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      referrerPolicy="strict-origin-when-cross-origin"
      className="size-full"
    />
  );
}

function TrailerContent({ title, videos: videosProp, movieId, initialKey }) {
  const result = useApi(videosProp ? null : queries.videos(movieId));
  const videos = (videosProp ?? result.data ?? []).filter((video) => isValidYouTubeKey(video.key));
  const [selectedKey, setSelectedKey] = useState(initialKey ?? null);
  const current = videos.find((video) => video.key === selectedKey) ?? videos[0];

  return (
    <div className="flex flex-col">
      <div className="relative aspect-video w-full bg-black">
        {current ? (
          <Player video={current} />
        ) : result.isLoading ? (
          <div className="grid size-full place-items-center">
            <Spinner className="size-8 text-white/70" />
          </div>
        ) : result.isError ? (
          <div className="grid size-full place-items-center p-6">
            <ErrorState compact error={result.error} onRetry={result.refetch} />
          </div>
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-3 text-white/70">
            <VideoOff aria-hidden="true" className="size-8" />
            <p className="text-sm">No trailer available for {title}.</p>
          </div>
        )}
      </div>

      {videos.length > 1 && (
        <div className="border-t border-line px-4 py-3 sm:px-5">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-fg-subtle">More videos</p>
          <ul className="scrollbar-none -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1">
            {videos.slice(0, 12).map((video) => {
              const active = video.key === current?.key;
              return (
                <li key={video.key} className="w-44 shrink-0 snap-start">
                  <button
                    type="button"
                    onClick={() => setSelectedKey(video.key)}
                    aria-current={active ? 'true' : undefined}
                    className="group/video block w-full text-left"
                  >
                    <span
                      className={cn(
                        'relative block aspect-video overflow-hidden rounded-lg bg-surface-2 ring-2 transition-colors',
                        active ? 'ring-accent' : 'ring-transparent group-hover/video:ring-line-strong',
                      )}
                    >
                      <Img src={youTubeThumbnail(video.key)} alt="" className="size-full object-cover" />
                      <span className="absolute inset-0 grid place-items-center bg-black/25 opacity-0 transition-opacity group-hover/video:opacity-100">
                        <Play aria-hidden="true" className="size-6 fill-white text-white" />
                      </span>
                    </span>
                    <span className="mt-1.5 line-clamp-1 text-xs font-medium text-fg">{video.name}</span>
                    <span className="block text-[11px] text-fg-muted">
                      {[video.type, formatShortDate(video.published_at?.slice(0, 10))].filter(Boolean).join(' · ')}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Plays a movie's trailer (and its other videos) in a privacy-friendly YouTube embed. */
export function TrailerDialog({ open, onClose, title, videos, movieId, initialKey }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title ? `${title}: trailer` : 'Trailer'}
      size="video"
      sheet={false}
      padded={false}
    >
      <TrailerContent title={title} videos={videos} movieId={movieId} initialKey={initialKey} />
    </Dialog>
  );
}
