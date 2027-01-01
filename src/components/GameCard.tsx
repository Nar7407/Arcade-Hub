import { Heart, Play, Trash2 } from 'lucide-react';
import type { Game } from '../types/game';
import { formatPlayCount } from '../utils/gameLogic';
import { GameCover } from './GameCover';
import { InputIconList } from './InputIcons';

interface GameCardProps {
  game: Game;
  playCount: number;
  isFavorite: boolean;
  onPlay: (game: Game) => void;
  onToggleFavorite: (slug: string) => void;
  onDeleteDraft?: (slug: string) => void;
  compact?: boolean;
}

export function GameCard({
  game,
  playCount,
  isFavorite,
  onPlay,
  onToggleFavorite,
  onDeleteDraft,
  compact = false,
}: GameCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#18181b] transition-colors duration-200 hover:border-orange-500/40">
      <div className="relative">
        <button
          type="button"
          onClick={() => onPlay(game)}
          className="block w-full text-left focus-visible:outline-offset-[-2px]"
          aria-label={`Play ${game.title}`}
        >
          <GameCover
            game={game}
            className="aspect-video w-full"
            imageClassName="transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          />

          {/* Subtle corner labels */}
          {game.badges.length > 0 && (
            <div className="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-1.5">
              {game.badges.map((badge) => (
                <span
                  key={badge}
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider ${
                    badge === 'LOCAL'
                      ? 'bg-teal-400 text-zinc-950'
                      : badge === 'NEW'
                        ? 'bg-orange-500 text-zinc-950'
                        : 'bg-zinc-950/85 text-zinc-100 border border-white/[0.14]'
                  }`}
                >
                  {badge}
                </span>
              ))}
            </div>
          )}

          {/* Hover play overlay */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-zinc-950/0 opacity-0 transition-all duration-200 group-hover:bg-zinc-950/45 group-hover:opacity-100">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-orange-500 text-zinc-950 shadow-lg transition-transform duration-200 group-hover:scale-100 scale-90">
              <Play className="h-5 w-5 fill-zinc-950 translate-x-[1px]" aria-hidden="true" />
            </span>
          </div>
        </button>

        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          {game.isLocalDraft && onDeleteDraft && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteDraft(game.slug);
              }}
              aria-label={`Remove local draft ${game.title}`}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950/75 text-zinc-300 border border-white/[0.1] transition-colors hover:bg-red-950/80 hover:border-red-500/40 hover:text-red-300"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(game.slug);
            }}
            aria-pressed={isFavorite}
            aria-label={
              isFavorite
                ? `Remove ${game.title} from favorites`
                : `Add ${game.title} to favorites`
            }
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950/75 text-zinc-300 border border-white/[0.1] transition-colors hover:bg-zinc-900 hover:text-orange-400"
          >
            <Heart
              className={`h-4 w-4 ${
                isFavorite ? 'fill-orange-500 text-orange-500' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Card body */}
      <div className={`flex flex-1 flex-col ${compact ? 'p-3.5' : 'p-4'}`}>
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onPlay(game)}
            className="min-w-0 flex-1 text-left"
          >
            <h3
              className={`font-display font-semibold tracking-tight text-zinc-100 truncate transition-colors group-hover:text-orange-400 ${
                compact ? 'text-sm' : 'text-base'
              }`}
            >
              {game.title}
            </h3>
          </button>
          <span className="shrink-0 font-mono text-[11px] text-zinc-500 tabular-nums">
            v{game.version}
          </span>
        </div>

        {/* Unboxed metadata with typographic separator */}
        <div className="mt-1 flex items-center gap-1.5 text-xs text-zinc-400">
          <span>{game.category}</span>
          <span aria-hidden="true" className="text-zinc-600">
            ·
          </span>
          <span className="tabular-nums">{formatPlayCount(playCount)}</span>
        </div>

        {!compact && (
          <p className="mt-2.5 text-xs leading-relaxed text-zinc-400 line-clamp-2">
            {game.tagline}
          </p>
        )}

        <div className="mt-auto pt-3.5">
          <div className="flex items-center justify-between border-t border-white/[0.06] pt-3">
            <InputIconList inputs={game.inputs} />
            <button
              type="button"
              onClick={() => onPlay(game)}
              className="text-xs font-medium text-zinc-300 transition-colors hover:text-orange-400 whitespace-nowrap shrink-0"
            >
              Play
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
