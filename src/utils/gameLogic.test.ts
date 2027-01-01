import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyFavoriteToggle,
  applyPlayIncrement,
  buildGameShareUrl,
  buildLobbyUrl,
  createSlug,
  EMPTY_LOCAL_STATE,
  filterGames,
  formatPlayCount,
  generateManifestSnippet,
  isSpaFallbackHtml,
  parseGameSlugFromSearch,
  resolveRecentGames,
} from './gameLogic';
import type { Game } from '../types/game';

const SAMPLE_GAMES: Game[] = [
  {
    id: 'hellcell',
    slug: 'hellcell',
    title: 'Hellcell',
    tagline: 'Subterranean containment FPS',
    description: 'Fight rogue drones across molten steel catwalks.',
    category: 'FPS',
    tags: ['Shooter', '3D', 'Arena'],
    badges: ['NEW', '3D'],
    inputs: ['Desktop', 'Gamepad'],
    version: '1.2.0',
    releaseDate: '2026-12-20',
    thumbnail: '/cover1.jpg',
    fallbackGradient: '#111',
    embedUrl: '/games/hellcell/index.html',
    featured: true,
    controls: [{ key: 'WASD', action: 'Move' }],
  },
  {
    id: 'breach-protocol',
    slug: 'breach-protocol',
    title: 'Breach Protocol',
    tagline: 'Nocturnal stealth tactics',
    description: 'Slip past sweeping searchlights and crack relay nodes.',
    category: 'Tactical',
    tags: ['Stealth', 'Top-Down'],
    badges: ['NEW'],
    inputs: ['Desktop', 'Mobile Touch'],
    version: '0.9.4',
    releaseDate: '2026-12-12',
    thumbnail: '/cover2.jpg',
    fallbackGradient: '#222',
    embedUrl: '/games/breach-protocol/index.html',
    controls: [{ key: 'WASD', action: 'Move' }],
  },
  {
    id: 'spore-line',
    slug: 'spore-line',
    title: 'Spore Line',
    tagline: 'Bioluminescent rail runner',
    description: 'Switch basalt tracks and harvest glowing spore cores.',
    category: 'Action',
    tags: ['Runner', '3D'],
    badges: ['3D'],
    inputs: ['Desktop', 'Mobile Touch', 'Gamepad'],
    version: '1.0.2',
    releaseDate: '2026-11-30',
    thumbnail: '/cover3.jpg',
    fallbackGradient: '#333',
    embedUrl: '/games/spore-line/index.html',
    controls: [{ key: 'A / D', action: 'Switch rail' }],
  },
];

test('createSlug normalizes titles cleanly', () => {
  assert.equal(createSlug('Breach Protocol!'), 'breach-protocol');
  assert.equal(createSlug('  Neon   Drift 3D  '), 'neon-drift-3d');
  assert.equal(createSlug('---'), '');
});

test('filterGames handles category, 3D tag, input, search, and favorites', () => {
  assert.equal(
    filterGames(
      SAMPLE_GAMES,
      { search: '', category: 'All', input: 'All', favoritesOnly: false },
      []
    ).length,
    3
  );

  assert.deepEqual(
    filterGames(
      SAMPLE_GAMES,
      { search: '', category: 'Tactical', input: 'All', favoritesOnly: false },
      []
    ).map((g) => g.slug),
    ['breach-protocol']
  );

  assert.deepEqual(
    filterGames(
      SAMPLE_GAMES,
      { search: '', category: '3D', input: 'All', favoritesOnly: false },
      []
    ).map((g) => g.slug),
    ['hellcell', 'spore-line']
  );

  assert.deepEqual(
    filterGames(
      SAMPLE_GAMES,
      { search: 'spore', category: 'All', input: 'Mobile Touch', favoritesOnly: false },
      []
    ).map((g) => g.slug),
    ['spore-line']
  );

  assert.deepEqual(
    filterGames(
      SAMPLE_GAMES,
      { search: '', category: 'All', input: 'All', favoritesOnly: true },
      ['breach-protocol']
    ).map((g) => g.slug),
    ['breach-protocol']
  );
});

test('play count and recently played ordering stay deduped', () => {
  let state = applyPlayIncrement(EMPTY_LOCAL_STATE, 'hellcell');
  state = applyPlayIncrement(state, 'spore-line');
  state = applyPlayIncrement(state, 'hellcell');

  assert.equal(state.playCounts['hellcell'], 2);
  assert.equal(state.playCounts['spore-line'], 1);
  assert.deepEqual(state.recentlyPlayed, ['hellcell', 'spore-line']);

  const recent = resolveRecentGames(SAMPLE_GAMES, state.recentlyPlayed);
  assert.deepEqual(
    recent.map((g) => g.slug),
    ['hellcell', 'spore-line']
  );
});

test('toggle favorite adds and removes slug idempotently', () => {
  const added = applyFavoriteToggle(EMPTY_LOCAL_STATE, 'hellcell');
  assert.deepEqual(added.favorites, ['hellcell']);
  const removed = applyFavoriteToggle(added, 'hellcell');
  assert.deepEqual(removed.favorites, []);
});

test('URL deep link helpers parse, set, and clear ?game param', () => {
  assert.equal(parseGameSlugFromSearch('?game=breach-protocol'), 'breach-protocol');
  assert.equal(parseGameSlugFromSearch('?foo=bar'), null);
  assert.equal(
    buildGameShareUrl('https://arcade.example/?tab=all', 'hellcell'),
    'https://arcade.example/?tab=all&game=hellcell'
  );
  assert.equal(
    buildLobbyUrl('https://arcade.example/?game=hellcell&tab=all'),
    'https://arcade.example/?tab=all'
  );
});

test('formatPlayCount handles singular, plural, and zero', () => {
  assert.equal(formatPlayCount(0), 'Unplayed');
  assert.equal(formatPlayCount(1), '1 play');
  assert.equal(formatPlayCount(12), '12 plays');
});

test('isSpaFallbackHtml identifies Vite SPA index HTML vs standalone game HTML', () => {
  assert.equal(
    isSpaFallbackHtml('<html><head><title>Arcade Hub</title></head><body><div id="root"></div></body></html>'),
    true
  );
  assert.equal(
    isSpaFallbackHtml('<html><head><title>Real Game</title></head><body><canvas id="game"></canvas></body></html>'),
    false
  );
});

test('generateManifestSnippet outputs valid copy-ready entry with escaped quotes', () => {
  const snippet = generateManifestSnippet({
    title: "Pilot's Drift",
    slug: '',
    version: '0.5.0',
    category: 'Sports',
    inputs: ['Desktop', 'Gamepad'],
    badges: ['NEW'],
    tagline: 'Zero-G canyon racing',
    description: "Carve tight apexes through tomorrow's dust.",
    controls: [{ key: 'WASD', action: 'Steer & throttle' }],
  });

  assert.match(snippet, /slug: 'pilot-s-drift'/);
  assert.match(snippet, /embedUrl: '\/games\/pilot-s-drift\/index\.html'/);
  assert.match(snippet, /title: 'Pilot\\'s Drift'/);
  assert.match(snippet, /inputs: \['Desktop', 'Gamepad'\]/);
  assert.match(snippet, /badges: \['NEW'\]/);
});
