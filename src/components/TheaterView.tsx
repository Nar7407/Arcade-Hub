import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Game } from '../types/game';
import { checkEmbedAvailable } from '../services/gameService';
import { buildGameShareUrl, formatPlayCount } from '../utils/gameLogic';
import { formatBytes } from '../utils/uploadLogic';
import { GameCard } from './GameCard';
import { GameCover } from './GameCover';
import { InputIconList } from './InputIcons';

interface TheaterViewProps {
  game: Game;
  moreGames: Game[];
  playCounts: Record<string, number>;
  favorites: string[];
  onBack: () => void;
  onSelectGame: (game: Game) => void;
  onToggleFavorite: (slug: string) => void;
  onDeleteDraft: (slug: string) => void;
  onReuploadDraft: (slug: string) => void;
}

type EmbedMode = 'probing' | 'url' | 'local' | 'local-expired' | 'demo' | 'missing';

export function TheaterView({
  game,
  moreGames,
  playCounts,
  favorites,
  onBack,
  onSelectGame,
  onToggleFavorite,
  onDeleteDraft,
  onReuploadDraft,
}: TheaterViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const [embedMode, setEmbedMode] = useState<EmbedMode>('probing');
  const [iframeKey, setIframeKey] = useState(0);
  const [activated, setActivated] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);

  const isFavorite = favorites.includes(game.slug);

  useEffect(() => {
    let active = true;
    setEmbedMode('probing');
    setActivated(false);
    setIframeKey((k) => k + 1);

    if (game.isLocalDraft) {
      setEmbedMode(game.localEntryUrl ? 'local' : 'local-expired');
      return () => {
        active = false;
      };
    }

    checkEmbedAvailable(game.embedUrl).then((available) => {
      if (!active) return;
      if (available) {
        setEmbedMode('url');
      } else if (game.demoHtml) {
        setEmbedMode('demo');
      } else {
        setEmbedMode('missing');
      }
    });

    return () => {
      active = false;
    };
  }, [game.slug, game.embedUrl, game.demoHtml, game.isLocalDraft, game.localEntryUrl]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Prevent arrow/space scrolling when playing inside the iframe
  useEffect(() => {
    if (!activated) return;
    const handleKey = (e: KeyboardEvent) => {
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key) &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', handleKey, { passive: false });
    return () => window.removeEventListener('keydown', handleKey);
  }, [activated]);

  const handleActivate = () => {
    setActivated(true);
    window.setTimeout(() => {
      try {
        iframeRef.current?.focus();
        iframeRef.current?.contentWindow?.focus();
      } catch {
        // Cross-origin iframe focus fallback
      }
    }, 60);
  };

  const handleRestart = () => {
    setIframeKey((prev) => prev + 1);
    setActivated(true);
    window.setTimeout(() => {
      try {
        iframeRef.current?.focus();
        iframeRef.current?.contentWindow?.focus();
      } catch {
        // Ignore cross-origin focus
      }
    }, 120);
  };

  const handleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial inside restricted iframes
    }
  };

  const handleShare = async () => {
    const shareUrl = buildGameShareUrl(window.location.href, game.slug);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const temp = document.createElement('input');
      temp.value = shareUrl;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const canPlay = embedMode === 'url' || embedMode === 'demo' || embedMode === 'local';

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Back to lobby */}
      <div className="mb-4 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/[0.08] bg-zinc-900/80 px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-white/[0.2] hover:text-white whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Lobby
        </button>

        <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-500">
          {game.isLocalDraft && (
            <>
              <span className="font-mono text-teal-400">LOCAL DRAFT</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{game.category}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {formatPlayCount(playCounts[game.slug] ?? 0)}
          </span>
        </div>
      </div>

      {/* Playable 16:9 Theater Container */}
      <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#121215]">
        <div
          ref={containerRef}
          className="relative aspect-video w-full bg-black"
        >
          {embedMode === 'probing' && (
            <div className="flex h-full w-full items-center justify-center bg-zinc-950 text-sm text-zinc-400">
              Loading game theater...
            </div>
          )}

          {activated && embedMode === 'url' && (
            <iframe
              key={`${game.slug}-${iframeKey}`}
              ref={iframeRef}
              title={game.title}
              src={game.embedUrl}
              allow="fullscreen; pointer-lock; gamepad; autoplay"
              allowFullScreen
              className="h-full w-full border-0 bg-black"
            />
          )}

          {activated && embedMode === 'local' && game.localEntryUrl && (
            <iframe
              key={`${game.slug}-local-${iframeKey}`}
              ref={iframeRef}
              title={`${game.title} local draft`}
              src={game.localEntryUrl}
              allow="fullscreen; pointer-lock; gamepad; autoplay"
              allowFullScreen
              className="h-full w-full border-0 bg-black"
            />
          )}

          {activated && embedMode === 'demo' && game.demoHtml && (
            <iframe
              key={`${game.slug}-demo-${iframeKey}`}
              ref={iframeRef}
              title={`${game.title} interactive preview`}
              srcDoc={game.demoHtml}
              allow="fullscreen; pointer-lock; gamepad; autoplay"
              allowFullScreen
              className="h-full w-full border-0 bg-black"
            />
          )}

          {embedMode === 'local-expired' && (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-zinc-950 px-6 text-center">
              <p className="font-display text-lg font-semibold text-zinc-100">
                Local preview expired after reload
              </p>
              <p className="max-w-md text-sm text-zinc-400">
                Browser Blob URLs only live for the current session. Re-drop your
                game folder or .zip to play it again, or commit the build to{' '}
                <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-xs text-orange-300">
                  /public{game.embedUrl}
                </code>
                .
              </p>
              <button
                type="button"
                onClick={() => onReuploadDraft(game.slug)}
                className="mt-2 inline-flex h-10 items-center gap-2 rounded-lg bg-orange-500 px-5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-orange-400"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Re-upload Folder or .zip
              </button>
            </div>
          )}

          {embedMode === 'missing' && (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-zinc-950 px-6 text-center">
              <p className="font-display text-lg font-semibold text-zinc-100">
                Build Not Found
              </p>
              <p className="max-w-md text-sm text-zinc-400">
                Place the compiled static build at{' '}
                <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-xs text-orange-300">
                  /public{game.embedUrl}
                </code>{' '}
                to launch this game here.
              </p>
            </div>
          )}

          {/* Click to Play overlay with clean cover art backdrop */}
          {!activated && canPlay && (
            <div className="absolute inset-0 z-10 overflow-hidden bg-zinc-950">
              <GameCover
                game={game}
                priority
                className="h-full w-full"
                imageClassName="object-center scale-[1.02]"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#09090b]/88 via-[#09090b]/45 to-[#09090b]/35"
                aria-hidden="true"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                <button
                  type="button"
                  onClick={handleActivate}
                  className="inline-flex h-14 items-center gap-3 rounded-xl bg-orange-500 px-8 text-sm font-bold text-zinc-950 shadow-2xl transition-transform duration-150 hover:bg-orange-400 active:scale-[0.98]"
                >
                  <Play className="h-5 w-5 fill-zinc-950" aria-hidden="true" />
                  Click to Play
                </button>
                <p className="mt-3 text-xs font-medium text-zinc-200 drop-shadow">
                  Focuses keyboard &amp; mouse controls inside the game
                </p>
                {embedMode === 'local' && game.localFileSummary && (
                  <p className="mt-2 font-mono text-[11px] text-teal-300">
                    Local Draft · {game.localFileSummary.fileCount} files ·{' '}
                    {formatBytes(game.localFileSummary.totalBytes)}
                  </p>
                )}
                {embedMode === 'demo' && (
                  <p className="mt-2 font-mono text-[11px] text-zinc-400">
                    Interactive preview · Full build path: /public{game.embedUrl}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Theater Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#18181b] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-zinc-100 truncate">
              {game.title}
            </h1>
            <span className="shrink-0 rounded border border-white/[0.1] bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] text-zinc-400 tabular-nums">
              v{game.version}
            </span>
            {game.isLocalDraft && (
              <span className="shrink-0 rounded bg-teal-400 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-zinc-950">
                LOCAL
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {game.isLocalDraft && (
              <button
                type="button"
                onClick={() => onDeleteDraft(game.slug)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-zinc-900 px-3 text-xs font-medium text-zinc-300 transition-colors hover:border-red-500/40 hover:bg-red-950/60 hover:text-red-300 whitespace-nowrap shrink-0"
                aria-label={`Remove local draft ${game.title}`}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Remove</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRestart}
              disabled={!canPlay}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-zinc-900 px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-white/[0.22] hover:text-white disabled:opacity-40 whitespace-nowrap shrink-0"
              aria-label={`Restart ${game.title}`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Restart</span>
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
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isFavorite
                  ? 'border-orange-500/50 bg-orange-500/15 text-orange-300'
                  : 'border-white/[0.1] bg-zinc-900 text-zinc-200 hover:border-white/[0.22] hover:text-white'
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  isFavorite ? 'fill-orange-400 text-orange-400' : ''
                }`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">
                {isFavorite ? 'Saved' : 'Favorite'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label={`Copy share link for ${game.title}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-zinc-900 px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-white/[0.22] hover:text-white whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-300">Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Share</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleFullscreen}
              disabled={!canPlay}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-100 px-3 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {isFullscreen ? 'Exit' : 'Fullscreen'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Info & Controls Panel */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          <section aria-label="About this game">
            <h2 className="font-display text-lg font-semibold text-zinc-100">
              About
            </h2>
            <p className="mt-2.5 max-w-2xl text-sm sm:text-[15px] leading-relaxed text-zinc-300">
              {game.description}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-400">
              <span>{game.category}</span>
              <span aria-hidden="true">·</span>
              <span>{game.tags.join(', ')}</span>
              <span aria-hidden="true">·</span>
              <span>Released {game.releaseDate}</span>
            </div>
            <div className="mt-4 border-t border-white/[0.07] pt-4">
              <p className="mb-2 text-xs font-medium text-zinc-500">
                Supported Inputs
              </p>
              <InputIconList inputs={game.inputs} showLabels />
            </div>
          </section>

          <section aria-label="Controls cheat sheet">
            <h2 className="font-display text-lg font-semibold text-zinc-100">
              Controls
            </h2>
            <dl className="mt-3 divide-y divide-white/[0.07] rounded-xl border border-white/[0.08] bg-[#18181b]">
              {game.controls.map((binding) => (
                <div
                  key={`${binding.key}-${binding.action}`}
                  className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                >
                  <dt className="text-zinc-300">{binding.action}</dt>
                  <dd className="shrink-0">
                    <kbd className="rounded border border-white/[0.14] bg-zinc-950 px-2.5 py-1 font-mono text-xs font-medium text-orange-300 whitespace-nowrap">
                      {binding.key}
                    </kbd>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {/* More Games sidebar */}
        <aside className="lg:col-span-4" aria-label="More games">
          <h2 className="font-display text-lg font-semibold text-zinc-100">
            More Games
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {moreGames.map((other) => (
              <GameCard
                key={other.slug}
                game={other}
                playCount={playCounts[other.slug] ?? 0}
                isFavorite={favorites.includes(other.slug)}
                onPlay={onSelectGame}
                onToggleFavorite={onToggleFavorite}
                onDeleteDraft={onDeleteDraft}
                compact
              />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
