import type {
  Game,
  GameFilters,
  GameManifestDraft,
  LocalGameState,
} from '../types/game';

export const EMPTY_LOCAL_STATE: LocalGameState = {
  playCounts: {},
  favorites: [],
  recentlyPlayed: [],
};

export function createSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function filterGames(
  games: Game[],
  filters: GameFilters,
  favorites: string[]
): Game[] {
  const query = filters.search.trim().toLowerCase();
  const favSet = new Set(favorites);

  return games.filter((game) => {
    if (filters.favoritesOnly && !favSet.has(game.slug)) {
      return false;
    }

    if (filters.category !== 'All') {
      const matchesCategory = game.category === filters.category;
      const matches3DBadge =
        filters.category === '3D' &&
        (game.badges.includes('3D') ||
          game.tags.some((t) => t.toLowerCase() === '3d'));
      if (!matchesCategory && !matches3DBadge) {
        return false;
      }
    }

    if (filters.input !== 'All' && !game.inputs.includes(filters.input)) {
      return false;
    }

    if (query.length > 0) {
      const haystack = [
        game.title,
        game.tagline,
        game.description,
        game.category,
        game.slug,
        ...game.tags,
        ...game.inputs,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });
}

export function applyPlayIncrement(
  state: LocalGameState,
  slug: string,
  maxRecent = 8
): LocalGameState {
  const currentCount = state.playCounts[slug] ?? 0;
  const nextRecent = [
    slug,
    ...state.recentlyPlayed.filter((entry) => entry !== slug),
  ].slice(0, maxRecent);

  return {
    ...state,
    playCounts: {
      ...state.playCounts,
      [slug]: currentCount + 1,
    },
    recentlyPlayed: nextRecent,
  };
}

export function applyFavoriteToggle(
  state: LocalGameState,
  slug: string
): LocalGameState {
  const exists = state.favorites.includes(slug);
  return {
    ...state,
    favorites: exists
      ? state.favorites.filter((item) => item !== slug)
      : [...state.favorites, slug],
  };
}

export function resolveRecentGames(
  games: Game[],
  recentlyPlayed: string[]
): Game[] {
  const bySlug = new Map(games.map((g) => [g.slug, g]));
  const result: Game[] = [];
  for (const slug of recentlyPlayed) {
    const game = bySlug.get(slug);
    if (game) result.push(game);
  }
  return result;
}

export function parseGameSlugFromSearch(search: string): string | null {
  if (!search) return null;
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const value = params.get('game');
  return value && value.trim().length > 0 ? value.trim() : null;
}

export function buildGameShareUrl(baseHref: string, slug: string): string {
  const url = new URL(baseHref);
  url.searchParams.set('game', slug);
  return url.toString();
}

export function buildLobbyUrl(baseHref: string): string {
  const url = new URL(baseHref);
  url.searchParams.delete('game');
  return url.toString();
}

export function formatPlayCount(count: number): string {
  if (count <= 0) return 'Unplayed';
  if (count === 1) return '1 play';
  return `${count.toLocaleString()} plays`;
}

export function isSpaFallbackHtml(html: string): boolean {
  const hasRootDiv = html.includes('id="root"') || html.includes("id='root'");
  const hasPortalMarker =
    html.includes('<title>Arcade Hub</title>') ||
    html.includes('/src/main.tsx');
  return hasRootDiv && hasPortalMarker;
}

function escapeSingleQuoted(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r?\n/g, ' ')
    .trim();
}

export function generateManifestSnippet(draft: GameManifestDraft): string {
  const slug = createSlug(draft.slug || draft.title) || 'my-game';
  const title = draft.title.trim() || 'Untitled Game';
  const version = draft.version.trim() || '1.0.0';
  const tagline = draft.tagline.trim() || `Fast ${draft.category.toLowerCase()} web game.`;
  const description =
    draft.description.trim() || 'Describe the objective, core loop, and highlights.';
  const embedUrl = draft.embedUrl?.trim() || `/games/${slug}/index.html`;
  const today = new Date().toISOString().slice(0, 10);

  const controlsLines = draft.controls
    .filter((c) => c.key.trim() && c.action.trim())
    .map(
      (c) =>
        `    { key: '${escapeSingleQuoted(c.key)}', action: '${escapeSingleQuoted(c.action)}' },`
    );

  const inputsList = draft.inputs.length > 0 ? draft.inputs : ['Desktop'];
  const badgesList = draft.badges;

  const lines = [
    '{',
    `  id: '${slug}',`,
    `  slug: '${slug}',`,
    `  title: '${escapeSingleQuoted(title)}',`,
    `  tagline: '${escapeSingleQuoted(tagline)}',`,
    `  description: '${escapeSingleQuoted(description)}',`,
    `  category: '${draft.category}',`,
    `  tags: ['${draft.category}'],`,
    `  badges: [${badgesList.map((b) => `'${b}'`).join(', ')}],`,
    `  inputs: [${inputsList.map((i) => `'${i}'`).join(', ')}],`,
    `  version: '${escapeSingleQuoted(version)}',`,
    `  releaseDate: '${today}',`,
    `  thumbnail: '/games/${slug}/cover.jpg',`,
    `  fallbackGradient: 'linear-gradient(135deg, #18181b 0%, #27272a 50%, #431407 100%)',`,
    `  embedUrl: '${escapeSingleQuoted(embedUrl)}',`,
    `  controls: [`,
    ...(controlsLines.length > 0
      ? controlsLines
      : ["    { key: 'WASD', action: 'Move' },"]),
    `  ],`,
    '}',
  ];

  return lines.join('\n');
}
