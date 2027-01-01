export type GameCategory = 'FPS' | 'Tactical' | 'Action' | '3D' | 'Sports';

export type InputSupport = 'Desktop' | 'Mobile Touch' | 'Gamepad';

export type GameBadge = 'NEW' | '3D' | 'LOCAL';

export interface ControlBinding {
  key: string;
  action: string;
}

export interface LocalFileSummary {
  fileCount: number;
  totalBytes: number;
  entryPath: string;
}

export interface Game {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: GameCategory;
  tags: string[];
  badges: GameBadge[];
  inputs: InputSupport[];
  version: string;
  releaseDate: string;
  thumbnail: string;
  fallbackGradient: string;
  embedUrl: string;
  featured?: boolean;
  controls: ControlBinding[];
  demoHtml?: string;
  isLocalDraft?: boolean;
  localEntryUrl?: string;
  localFileSummary?: LocalFileSummary;
}

export interface LocalGameState {
  playCounts: Record<string, number>;
  favorites: string[];
  recentlyPlayed: string[];
}

export interface GameFilters {
  search: string;
  category: 'All' | GameCategory;
  input: 'All' | InputSupport;
  favoritesOnly: boolean;
}

export interface GameManifestDraft {
  title: string;
  slug: string;
  version: string;
  category: GameCategory;
  inputs: InputSupport[];
  badges: GameBadge[];
  tagline: string;
  description: string;
  controls: ControlBinding[];
  embedUrl?: string;
}

export interface UploadedFileEntry {
  relativePath: string;
  file: File;
}

export interface ValidatedBundle {
  rootName: string;
  entryPath: string;
  files: UploadedFileEntry[];
  totalBytes: number;
  strippedPrefix: string | null;
}

export interface UploadProgress {
  loadedFiles: number;
  totalFiles: number;
  loadedBytes: number;
  totalBytes: number;
  percent: number;
  phase: 'preparing' | 'bundling' | 'done';
}

export interface UploadResult {
  slug: string;
  entryUrl: string;
  blobUrls: string[];
  isLocalPreview: boolean;
}
