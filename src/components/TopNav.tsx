import { useEffect, useRef } from 'react';
import { Heart, Search, Upload, X } from 'lucide-react';

interface TopNavProps {
  search: string;
  onSearchChange: (value: string) => void;
  favoritesOnly: boolean;
  favoritesCount: number;
  onToggleFavoritesOnly: () => void;
  onOpenAddGame: () => void;
  onNavigateHome: () => void;
  showSearch?: boolean;
}

export function TopNav({
  search,
  onSearchChange,
  favoritesOnly,
  favoritesCount,
  onToggleFavoritesOnly,
  onOpenAddGame,
  onNavigateHome,
  showSearch = true,
}: TopNavProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        if (showSearch && inputRef.current) {
          event.preventDefault();
          inputRef.current.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showSearch]);

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#09090b]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:gap-6 sm:px-6 lg:px-8">
        {/* Brand mark */}
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex shrink-0 items-center gap-2.5 text-left whitespace-nowrap focus-visible:rounded-md"
          aria-label="Arcade Hub home"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect
              x="2"
              y="2"
              width="20"
              height="20"
              rx="5"
              fill="#f97316"
            />
            <polygon points="10,7.5 16.5,12 10,16.5" fill="#09090b" />
          </svg>
          <span className="font-display text-lg font-bold tracking-tight text-zinc-100 whitespace-nowrap">
            Arcade Hub
          </span>
        </button>

        {/* Instant Search */}
        {showSearch ? (
          <div className="relative min-w-0 flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search..."
              aria-label="Search games"
              className={`h-9 w-full rounded-lg border border-white/[0.09] bg-zinc-900/90 pl-9 text-sm text-zinc-100 placeholder:text-zinc-500 transition-colors focus:border-orange-500/60 focus:bg-zinc-900 focus:outline-none ${
                search ? 'pr-9' : 'pr-3 sm:pr-10'
              }`}
            />
            {search ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none hidden sm:inline-flex absolute top-1/2 right-2.5 -translate-y-1/2 items-center rounded border border-white/[0.1] bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
                /
              </kbd>
            )}
          </div>
        ) : (
          <div className="flex-1" />
        )}

        {/* Right actions */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleFavoritesOnly}
            aria-pressed={favoritesOnly}
            aria-label={
              favoritesOnly ? 'Show all games' : 'Filter favorites only'
            }
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 text-xs font-medium whitespace-nowrap transition-colors ${
              favoritesOnly
                ? 'border-orange-500/60 bg-orange-500/15 text-orange-300'
                : 'border-white/[0.09] bg-zinc-900/80 text-zinc-300 hover:border-white/[0.18] hover:text-zinc-100'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                favoritesOnly ? 'fill-orange-400 text-orange-400' : ''
              }`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Favorites</span>
            {favoritesCount > 0 && (
              <span className="font-mono tabular-nums text-[11px] text-zinc-400">
                {favoritesCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAddGame}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-orange-500 px-3 text-xs font-semibold text-zinc-950 whitespace-nowrap transition-colors hover:bg-orange-400"
            aria-label="Add Game"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Add Game</span>
          </button>
        </div>
      </div>
    </header>
  );
}
