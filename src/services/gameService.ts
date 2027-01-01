import { GAMES_REGISTRY } from '../data/games';
import type { Game, LocalGameState } from '../types/game';
import {
  applyFavoriteToggle,
  applyPlayIncrement,
  EMPTY_LOCAL_STATE,
  isSpaFallbackHtml,
} from '../utils/gameLogic';
import { revokeBundleUrls } from './uploadService';

const STORAGE_KEY = 'arcade-hub:local-state:v1';
const DRAFTS_STORAGE_KEY = 'arcade-hub:local-drafts:v1';

// In-memory Blob URLs for active browser session previews (never serialized to localStorage)
const activeDraftBundles = new Map<
  string,
  { entryUrl: string; blobUrls: string[] }
>();

function readLocalState(): LocalGameState {
  if (typeof window === 'undefined') return EMPTY_LOCAL_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_LOCAL_STATE;
    const parsed = JSON.parse(raw) as Partial<LocalGameState>;
    return {
      playCounts:
        parsed.playCounts && typeof parsed.playCounts === 'object'
          ? parsed.playCounts
          : {},
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      recentlyPlayed: Array.isArray(parsed.recentlyPlayed)
        ? parsed.recentlyPlayed
        : [],
    };
  } catch {
    return EMPTY_LOCAL_STATE;
  }
}

function writeLocalState(state: LocalGameState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing failures silently
  }
}

function readLocalDrafts(): Game[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DRAFTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Game[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((draft) => {
      const liveBundle = activeDraftBundles.get(draft.slug);
      return {
        ...draft,
        isLocalDraft: true,
        localEntryUrl: liveBundle?.entryUrl,
      };
    });
  } catch {
    return [];
  }
}

function writeLocalDrafts(drafts: Game[]): void {
  if (typeof window === 'undefined') return;
  try {
    const serializable = drafts.map(
      ({ localEntryUrl: _entryUrl, ...rest }) => rest
    );
    window.localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore quota errors (e.g. very large thumbnails)
  }
}

/**
 * Git-first async service layer.
 * Swap these methods to Supabase + Cloudflare R2 in Phase 2 without changing UI components.
 */
export async function getGames(): Promise<Game[]> {
  const drafts = readLocalDrafts();
  const draftSlugs = new Set(drafts.map((d) => d.slug));
  const registry = GAMES_REGISTRY.filter((g) => !draftSlugs.has(g.slug));
  return [...drafts, ...registry];
}

export async function getGameBySlug(slug: string): Promise<Game | null> {
  const all = await getGames();
  return all.find((game) => game.slug === slug) ?? null;
}

export async function getFeaturedGame(): Promise<Game | null> {
  return (
    GAMES_REGISTRY.find((game) => game.featured) ?? GAMES_REGISTRY[0] ?? null
  );
}

export async function saveLocalDraftGame(
  game: Game,
  bundle?: { entryUrl: string; blobUrls: string[] }
): Promise<Game[]> {
  const existing = activeDraftBundles.get(game.slug);
  if (existing && bundle && existing.entryUrl !== bundle.entryUrl) {
    revokeBundleUrls(existing.blobUrls);
  }
  if (bundle) {
    activeDraftBundles.set(game.slug, bundle);
  }

  const nextDraft: Game = {
    ...game,
    isLocalDraft: true,
    badges: game.badges.includes('LOCAL')
      ? game.badges
      : ['LOCAL', ...game.badges],
    localEntryUrl: bundle?.entryUrl ?? existing?.entryUrl,
  };

  const current = readLocalDrafts().filter((item) => item.slug !== game.slug);
  const updated = [nextDraft, ...current];
  writeLocalDrafts(updated);
  return getGames();
}

export async function deleteLocalDraftGame(slug: string): Promise<Game[]> {
  const existing = activeDraftBundles.get(slug);
  if (existing) {
    revokeBundleUrls(existing.blobUrls);
    activeDraftBundles.delete(slug);
  }

  const updated = readLocalDrafts().filter((item) => item.slug !== slug);
  writeLocalDrafts(updated);
  return getGames();
}

export async function getLocalGameState(): Promise<LocalGameState> {
  return readLocalState();
}

export async function incrementPlayCount(slug: string): Promise<LocalGameState> {
  const next = applyPlayIncrement(readLocalState(), slug);
  writeLocalState(next);
  return next;
}

export async function toggleFavorite(slug: string): Promise<LocalGameState> {
  const next = applyFavoriteToggle(readLocalState(), slug);
  writeLocalState(next);
  return next;
}

/**
 * Checks whether a static game build exists at /public/games/<slug>/index.html.
 * Because SPA dev servers often return the portal index.html with HTTP 200 on unknown paths,
 * we inspect the response body to distinguish a real standalone game build from the SPA fallback.
 */
export async function checkEmbedAvailable(embedUrl: string): Promise<boolean> {
  if (!embedUrl) return false;
  if (embedUrl.startsWith('blob:') || /^https?:\/\//i.test(embedUrl)) {
    return true;
  }
  try {
    const response = await fetch(embedUrl, { method: 'GET', cache: 'no-store' });
    if (!response.ok) return false;
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('text/html')) return false;
    const text = await response.text();
    return !isSpaFallbackHtml(text);
  } catch {
    return false;
  }
}
