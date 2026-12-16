import { useState } from 'react';
import { Play } from 'lucide-react';
import { formatShortDate } from '../../lib/format';
import { youTubeThumbnail } from '../../lib/images';
import { Img } from '../ui/Img';
import { Rail, railListClass } from '../ui/Rail';
import { TrailerDialog } from '../movie/TrailerDialog';

export function VideosSection({ movie }) {
  const [playing, setPlaying] = useState(null);
  const videos = movie.videos || [];
  if (!videos.length) return null;

  return (
    <>
      <Rail title="Videos" description={videos.length > 1 ? `${videos.length} trailers, teasers and clips` : undefined} bleed={false} size="md" contentKey={videos.length}>
        <ul className={railListClass}>
          {videos.slice(0, 16).map((video) => (
            <li key={video.key} className="w-64 shrink-0 snap-start sm:w-72">
              <button type="button" onClick={() => setPlaying(video.key)} className="group/video block w-full rounded-xl text-left">
                <span className="relative block aspect-video overflow-hidden rounded-xl bg-surface-2 ring-1 ring-line">
                  <Img src={youTubeThumbnail(video.key)} alt="" className="size-full object-cover transition-transform duration-500 group-hover/video:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <span className="absolute left-1/2 top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-neutral-950 shadow-xl transition-transform duration-300 group-hover/video:scale-110">
                    <Play aria-hidden="true" className="ml-0.5 size-5 fill-current" />
                  </span>
                  <span className="absolute bottom-2 left-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] font-medium text-white">
                    {video.type}
                  </span>
                </span>
                <span className="mt-2 line-clamp-1 text-sm font-medium text-fg group-hover/video:text-accent-text">{video.name}</span>
                <span className="block text-xs text-fg-muted">{formatShortDate(video.published_at?.slice(0, 10))}</span>
              </button>
            </li>
          ))}
        </ul>
      </Rail>
      <TrailerDialog
        open={playing !== null}
        onClose={() => setPlaying(null)}
        title={movie.title}
        videos={videos}
        initialKey={playing}
      />
    </>
  );
}
