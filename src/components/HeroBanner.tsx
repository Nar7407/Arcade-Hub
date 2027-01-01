import { Heart, Play } from 'lucide-react';
import type { Game } from '../types/game';
import { formatPlayCount } from '../utils/gameLogic';
import { GameCover } from './GameCover';
import { InputIconList } from './InputIcons';

interface HeroBannerProps {
  game: Game;
  playCount: number;
  isFavorite: boolean;
  onPlay: (game: Game) => void;
  onToggleFavorite: (slug: string) => void;
}

export function HeroBanner({
  game,
  playCount,
  isFavorite,
  onPlay,
  onToggleFavorite,
}: HeroBannerProps) {
  return (
    <section
      aria-label="Featured game"
      className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121215]"
    >
      <div className="relative aspect-[16/10] sm:aspect-[21/8] min-h-[280px] max-h-[400px] w-full">
        <GameCover
          game={game}
          priority
          className="h-full w-full"
          imageClassName="object-center transition-transform duration-700 ease-out"
        />

        {/* Measured directional scrim for high contrast text */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#09090b]/95 via-[#09090b]/70 to-[#09090b]/15"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090b]/92 via-transparent to-[#09090b]/25"
          aria-hidden="true"
        />

        {/* Foreground content */}
        <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-8 lg:p-12">
          <div className="max-w-xl">
            <p className="mb-2 text-xs font-medium tracking-wide text-orange-400">
              Featured Release
            </p>

            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-zinc-50 text-balance leading-[1.06]">
              {game.title}
            </h1>

            <p className="mt-3 max-w-lg text-sm sm:text-base leading-relaxed text-zinc-300 line-clamp-2">
              {game.tagline}
            </p>

            {/* Unboxed metadata row */}
            <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-zinc-400">
              <span className="font-medium text-zinc-200">{game.category}</span>
              <span aria-hidden="true">·</span>
              <span>{game.tags.slice(0, 2).join(', ')}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">v{game.version}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatPlayCount(playCount)}</span>
            </div>

            <div className="mt-3">
              <InputIconList inputs={game.inputs} showLabels />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onPlay(game)}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-orange-500 px-6 text-sm font-semibold text-zinc-950 transition-colors hover:bg-orange-400 whitespace-nowrap shrink-0"
              >
                <Play className="h-4 w-4 fill-zinc-950" aria-hidden="true" />
                Play Now
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(game.slug)}
                aria-pressed={isFavorite}
                aria-label={
                  isFavorite
                    ? `Remove ${game.title} from favorites`
                    : `Add ${game.title} to favorites`
                }
                className={`inline-flex h-11 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isFavorite
                    ? 'border-orange-500/50 bg-orange-500/15 text-orange-200'
                    : 'border-white/[0.14] bg-zinc-950/60 text-zinc-200 hover:border-white/[0.28] hover:bg-zinc-900/80'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${
                    isFavorite ? 'fill-orange-400 text-orange-400' : ''
                  }`}
                  aria-hidden="true"
                />
                {isFavorite ? 'Saved' : 'Favorite'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
