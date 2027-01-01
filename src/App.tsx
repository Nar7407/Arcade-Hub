import { useEffect, useMemo, useState } from 'react';
import { Clock, Heart, SearchX } from 'lucide-react';
import { AddGameModal } from './components/AddGameModal';
import { FilterBar } from './components/FilterBar';
import { GameCard } from './components/GameCard';
import { HeroBanner } from './components/HeroBanner';
import { TheaterView } from './components/TheaterView';
import { TopNav } from './components/TopNav';
import {
  deleteLocalDraftGame,
  getFeaturedGame,
  getGameBySlug,
  getGames,
  getLocalGameState,
  incrementPlayCount,
  saveLocalDraftGame,
  toggleFavorite,
} from './services/gameService';
import type {
  Game,
  GameCategory,
  InputSupport,
  LocalGameState,
} from './types/game';
import {
  buildGameShareUrl,
  buildLobbyUrl,
  EMPTY_LOCAL_STATE,
  filterGames,
  parseGameSlugFromSearch,
  resolveRecentGames,
} from './utils/gameLogic';

export default function App() {
  const [games, setGames] = useState<Game[]>([]);
  const [featuredGame, setFeaturedGame] = useState<Game | null>(null);
  const [localState, setLocalState] =
    useState<LocalGameState>(EMPTY_LOCAL_STATE);
  const [loading, setLoading] = useState(true);

  const [activeGame, setActiveGame] = useState<Game | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | GameCategory>('All');
  const [inputFilter, setInputFilter] = useState<'All' | InputSupport>('All');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [addGameOpen, setAddGameOpen] = useState(false);
  const [reuploadSlugHint, setReuploadSlugHint] = useState<string | undefined>(
    undefined
  );

  // Initial async hydration from gameService (ready for Supabase + R2 swap)
  useEffect(() => {
    let mounted = true;
    async function load() {
      const [allGames, featured, storedState] = await Promise.all([
        getGames(),
        getFeaturedGame(),
        getLocalGameState(),
      ]);
      if (!mounted) return;
      setGames(allGames);
      setFeaturedGame(featured);
      setLocalState(storedState);

      const initialSlug = parseGameSlugFromSearch(window.location.search);
      if (initialSlug) {
        const match = await getGameBySlug(initialSlug);
        if (mounted && match) {
          setActiveGame(match);
          const updated = await incrementPlayCount(match.slug);
          if (mounted) setLocalState(updated);
        }
      }
      setLoading(false);
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  // Support browser back/forward navigation with ?game=<slug>
  useEffect(() => {
    const onPopState = async () => {
      const slug = parseGameSlugFromSearch(window.location.search);
      if (!slug) {
        setActiveGame(null);
        return;
      }
      const found = await getGameBySlug(slug);
      setActiveGame(found);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleLaunchGame = async (game: Game) => {
    setActiveGame(game);
    const nextUrl = buildGameShareUrl(window.location.href, game.slug);
    window.history.pushState({ game: game.slug }, '', nextUrl);
    window.scrollTo({ top: 0, behavior: 'auto' });
    const updated = await incrementPlayCount(game.slug);
    setLocalState(updated);
  };

  const handleBackToLobby = () => {
    setActiveGame(null);
    const lobbyUrl = buildLobbyUrl(window.location.href);
    window.history.pushState({}, '', lobbyUrl);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleToggleFavorite = async (slug: string) => {
    const updated = await toggleFavorite(slug);
    setLocalState(updated);
  };

  const handleSaveDraft = async (
    draftGame: Game,
    bundle: { entryUrl: string; blobUrls: string[] }
  ) => {
    const updatedGames = await saveLocalDraftGame(draftGame, bundle);
    setGames(updatedGames);
    setAddGameOpen(false);
    setReuploadSlugHint(undefined);

    const saved =
      updatedGames.find((g) => g.slug === draftGame.slug) ?? draftGame;
    await handleLaunchGame(saved);
  };

  const handleDeleteDraft = async (slug: string) => {
    const updatedGames = await deleteLocalDraftGame(slug);
    setGames(updatedGames);
    if (activeGame?.slug === slug) {
      handleBackToLobby();
    }
  };

  const handleOpenAddGame = (slugHint?: string) => {
    setReuploadSlugHint(slugHint);
    setAddGameOpen(true);
  };

  const handleToggleFavoritesFilter = () => {
    if (activeGame) {
      handleBackToLobby();
      setFavoritesOnly(true);
    } else {
      setFavoritesOnly((prev) => !prev);
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setCategory('All');
    setInputFilter('All');
    setFavoritesOnly(false);
  };

  const filteredGames = useMemo(
    () =>
      filterGames(
        games,
        {
          search,
          category,
          input: inputFilter,
          favoritesOnly,
        },
        localState.favorites
      ),
    [games, search, category, inputFilter, favoritesOnly, localState.favorites]
  );

  const recentGames = useMemo(
    () => resolveRecentGames(games, localState.recentlyPlayed),
    [games, localState.recentlyPlayed]
  );

  const hasActiveFilters =
    search.trim().length > 0 ||
    category !== 'All' ||
    inputFilter !== 'All' ||
    favoritesOnly;

  const moreGames = useMemo(
    () => games.filter((g) => g.slug !== activeGame?.slug),
    [games, activeGame]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#09090b] text-zinc-100">
      <TopNav
        search={search}
        onSearchChange={(val) => {
          if (activeGame) handleBackToLobby();
          setSearch(val);
        }}
        favoritesOnly={favoritesOnly}
        favoritesCount={localState.favorites.length}
        onToggleFavoritesOnly={handleToggleFavoritesFilter}
        onOpenAddGame={() => handleOpenAddGame()}
        onNavigateHome={handleBackToLobby}
        showSearch={!activeGame}
      />

      <main className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="aspect-[21/9] min-h-[280px] animate-pulse rounded-2xl border border-white/[0.06] bg-zinc-900/60" />
            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {[0, 1, 2].map((key) => (
                <div
                  key={key}
                  className="aspect-[16/13] animate-pulse rounded-xl border border-white/[0.06] bg-zinc-900/60"
                />
              ))}
            </div>
          </div>
        ) : activeGame ? (
          <TheaterView
            game={activeGame}
            moreGames={moreGames}
            playCounts={localState.playCounts}
            favorites={localState.favorites}
            onBack={handleBackToLobby}
            onSelectGame={handleLaunchGame}
            onToggleFavorite={handleToggleFavorite}
            onDeleteDraft={handleDeleteDraft}
            onReuploadDraft={(slug) => handleOpenAddGame(slug)}
          />
        ) : (
          <div className="mx-auto max-w-7xl space-y-8 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
            {/* Featured Hero Banner */}
            {featuredGame && !hasActiveFilters && (
              <HeroBanner
                game={featuredGame}
                playCount={localState.playCounts[featuredGame.slug] ?? 0}
                isFavorite={localState.favorites.includes(featuredGame.slug)}
                onPlay={handleLaunchGame}
                onToggleFavorite={handleToggleFavorite}
              />
            )}

            {/* Continue Playing Row (auto-appears once at least one game is launched) */}
            {recentGames.length > 0 && !hasActiveFilters && (
              <section aria-label="Continue playing">
                <div className="mb-4 flex items-center gap-2">
                  <Clock
                    className="h-4 w-4 text-orange-400"
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-lg font-semibold tracking-tight text-zinc-100">
                    Continue Playing
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {recentGames.map((game) => (
                    <GameCard
                      key={`recent-${game.slug}`}
                      game={game}
                      playCount={localState.playCounts[game.slug] ?? 0}
                      isFavorite={localState.favorites.includes(game.slug)}
                      onPlay={handleLaunchGame}
                      onToggleFavorite={handleToggleFavorite}
                      onDeleteDraft={handleDeleteDraft}
                      compact
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Library & Filters */}
            <section aria-label="Game library" className="space-y-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-semibold tracking-tight text-zinc-100">
                  {favoritesOnly ? 'Favorites' : 'Library'}
                </h2>
                {favoritesOnly && (
                  <p className="text-xs text-zinc-400">
                    Saved locally in this browser
                  </p>
                )}
              </div>

              <FilterBar
                category={category}
                input={inputFilter}
                resultCount={filteredGames.length}
                hasActiveFilters={hasActiveFilters}
                onCategoryChange={setCategory}
                onInputChange={setInputFilter}
                onReset={handleResetFilters}
              />

              {filteredGames.length > 0 ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredGames.map((game) => (
                    <GameCard
                      key={game.slug}
                      game={game}
                      playCount={localState.playCounts[game.slug] ?? 0}
                      isFavorite={localState.favorites.includes(game.slug)}
                      onPlay={handleLaunchGame}
                      onToggleFavorite={handleToggleFavorite}
                      onDeleteDraft={handleDeleteDraft}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.1] bg-zinc-900/35 px-6 py-16 text-center">
                  {favoritesOnly ? (
                    <Heart
                      className="h-7 w-7 text-zinc-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <SearchX
                      className="h-7 w-7 text-zinc-600"
                      aria-hidden="true"
                    />
                  )}
                  <h3 className="mt-3 font-display text-base font-semibold text-zinc-200">
                    {favoritesOnly
                      ? 'No favorites saved yet'
                      : 'No matching games'}
                  </h3>
                  <p className="mt-1 max-w-sm text-sm text-zinc-400">
                    {favoritesOnly
                      ? 'Click the heart icon on any game card to pin it here for quick access.'
                      : 'Try clearing your search query or switching category and input filters.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-5 inline-flex h-9 items-center rounded-lg bg-zinc-100 px-4 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white"
                  >
                    Show All Games
                  </button>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <footer className="mt-16 border-t border-white/[0.06] py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 px-4 text-xs text-zinc-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <span>Arcade Hub · Personal Web Game Registry</span>
          <span>
            Add builds under{' '}
            <code className="font-mono text-zinc-400">/public/games/&lt;slug&gt;/index.html</code>
          </span>
        </div>
      </footer>

      <AddGameModal
        open={addGameOpen}
        onClose={() => {
          setAddGameOpen(false);
          setReuploadSlugHint(undefined);
        }}
        onSaveDraft={handleSaveDraft}
        initialSlugHint={reuploadSlugHint}
      />
    </div>
  );
}
