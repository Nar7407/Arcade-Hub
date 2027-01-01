import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileCode2,
  FolderOpen,
  FolderUp,
  ImagePlus,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  ControlBinding,
  Game,
  GameBadge,
  GameCategory,
  InputSupport,
  UploadProgress,
} from '../types/game';
import {
  extractZipFile,
  readFilesFromDataTransfer,
  readFilesFromInputList,
  uploadGameFiles,
} from '../services/uploadService';
import { createSlug, generateManifestSnippet } from '../utils/gameLogic';
import {
  formatBytes,
  inspectIndexHtmlForSourceWarning,
  validateAndNormalizeBundle,
  type BundleValidationResult,
} from '../utils/uploadLogic';

const CATEGORY_OPTIONS: GameCategory[] = [
  'FPS',
  'Tactical',
  'Action',
  '3D',
  'Sports',
];

const INPUT_OPTIONS: InputSupport[] = ['Desktop', 'Mobile Touch', 'Gamepad'];

const BADGE_OPTIONS: GameBadge[] = ['NEW', '3D'];

const DRAFT_GRADIENTS = [
  'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #7c2d12 100%)',
  'linear-gradient(135deg, #09090b 0%, #18181b 52%, #115e59 100%)',
  'linear-gradient(135deg, #090b10 0%, #27272a 52%, #92400e 100%)',
];

interface AddGameModalProps {
  open: boolean;
  onClose: () => void;
  onSaveDraft: (
    game: Game,
    bundle: { entryUrl: string; blobUrls: string[] }
  ) => Promise<void>;
  initialSlugHint?: string;
}

export function AddGameModal({
  open,
  onClose,
  onSaveDraft,
  initialSlugHint,
}: AddGameModalProps) {
  const folderInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);

  const [step, setStep] = useState<1 | 2>(1);
  const [dragging, setDragging] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceWarning, setSourceWarning] = useState<string | null>(null);
  const [bundle, setBundle] = useState<BundleValidationResult | null>(null);
  const [sourceIsZip, setSourceIsZip] = useState(false);
  const [showFileList, setShowFileList] = useState(false);

  // Step 2 Metadata
  const [title, setTitle] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [customSlug, setCustomSlug] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [category, setCategory] = useState<GameCategory>('Action');
  const [inputs, setInputs] = useState<InputSupport[]>(['Desktop']);
  const [badges, setBadges] = useState<GameBadge[]>(['NEW']);
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnailDataUrl, setThumbnailDataUrl] = useState<string | null>(null);
  const [thumbnailName, setThumbnailName] = useState<string | null>(null);
  const [controls, setControls] = useState<ControlBinding[]>([
    { key: 'WASD / Arrows', action: 'Move' },
    { key: 'Space', action: 'Action / Jump' },
    { key: 'ESC', action: 'Pause' },
  ]);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [copiedManifest, setCopiedManifest] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !uploading) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, uploading, onClose]);

  useEffect(() => {
    if (!open) return;
    if (initialSlugHint && !bundle) {
      setCustomSlug(initialSlugHint);
      setSlugTouched(true);
    }
  }, [open, initialSlugHint, bundle]);

  const effectiveSlug = useMemo(
    () =>
      createSlug(slugTouched ? customSlug : title) ||
      bundle?.suggestedSlug ||
      'new-game',
    [slugTouched, customSlug, title, bundle]
  );

  const manifestSnippet = useMemo(
    () =>
      generateManifestSnippet({
        title: title || bundle?.suggestedTitle || 'Untitled Game',
        slug: effectiveSlug,
        version,
        category,
        inputs,
        badges,
        tagline:
          tagline || `Playable ${category.toLowerCase()} game built for web.`,
        description:
          description ||
          'Local build previewed in Arcade Hub. Place compiled files in /public/games/<slug>/ before pushing to Git.',
        controls,
      }),
    [
      title,
      bundle,
      effectiveSlug,
      version,
      category,
      inputs,
      badges,
      tagline,
      description,
      controls,
    ]
  );

  if (!open) return null;

  const resetDrop = () => {
    setBundle(null);
    setError(null);
    setSourceWarning(null);
    setShowFileList(false);
    setSourceIsZip(false);
    setProgress(null);
  };

  const applyValidatedBundle = async (
    rawFiles: { relativePath: string; file: File }[],
    sourceName: string,
    isZip: boolean
  ) => {
    const validated = validateAndNormalizeBundle(rawFiles, sourceName);
    if (!validated.ok) {
      setBundle(null);
      setSourceWarning(null);
      setError(validated.error);
      return;
    }

    // Inspect index.html to detect raw unbuilt source folders (e.g. .tsx, .ts, /src/main)
    let detectedWarning: string | null = null;
    try {
      const indexEntry = validated.files.find(
        (f) => f.relativePath.toLowerCase() === validated.entryPath.toLowerCase()
      );
      if (indexEntry) {
        const htmlText = await indexEntry.file.text();
        detectedWarning = inspectIndexHtmlForSourceWarning(htmlText);
      }
    } catch {
      // Ignore read errors during warning scan
    }

    setError(null);
    setSourceWarning(detectedWarning);
    setBundle(validated);
    setSourceIsZip(isZip);
    setTitle(validated.suggestedTitle);
    setCustomSlug(validated.suggestedSlug);
    setSlugTouched(false);
    setTagline((prev) => prev || `Playable web build (${validated.files.length} files).`);
    setDescription(
      (prev) =>
        prev ||
        `Local preview loaded from ${isZip ? '.zip archive' : 'game folder'}. Test controls and fullscreen before publishing to Git.`
    );
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setDragging(false);
    if (scanning || uploading) return;

    setScanning(true);
    setError(null);
    try {
      const result = await readFilesFromDataTransfer(e.dataTransfer);
      await applyValidatedBundle(result.files, result.sourceName, result.isZip);
    } catch (err) {
      setBundle(null);
      setSourceWarning(null);
      setError(
        err instanceof Error
          ? err.message
          : 'Could not read the dropped folder or archive.'
      );
    } finally {
      setScanning(false);
    }
  };

  const handleFolderPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list || list.length === 0) return;
    setScanning(true);
    setError(null);
    try {
      const result = readFilesFromInputList(list);
      await applyValidatedBundle(result.files, result.sourceName, false);
    } catch (err) {
      setBundle(null);
      setSourceWarning(null);
      setError(
        err instanceof Error ? err.message : 'Could not read selected folder.'
      );
    } finally {
      setScanning(false);
      e.target.value = '';
    }
  };

  const handleZipPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    setError(null);
    try {
      const result = await extractZipFile(file);
      await applyValidatedBundle(result.files, result.sourceName, true);
    } catch (err) {
      setBundle(null);
      setSourceWarning(null);
      setError(
        err instanceof Error
          ? `Failed to extract zip: ${err.message}`
          : 'Could not extract the selected .zip file.'
      );
    } finally {
      setScanning(false);
      e.target.value = '';
    }
  };

  const handleThumbnailFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Thumbnail must be an image file (PNG, JPG, WebP, or GIF).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setThumbnailDataUrl(reader.result);
        setThumbnailName(file.name);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleInput = (value: InputSupport) => {
    setInputs((prev) =>
      prev.includes(value)
        ? prev.length > 1
          ? prev.filter((item) => item !== value)
          : prev
        : [...prev, value]
    );
  };

  const toggleBadge = (value: GameBadge) => {
    setBadges((prev) =>
      prev.includes(value)
        ? prev.filter((item) => item !== value)
        : [...prev, value]
    );
  };

  const updateControl = (
    index: number,
    field: 'key' | 'action',
    value: string
  ) => {
    setControls((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const handleCopyManifest = async () => {
    try {
      await navigator.clipboard.writeText(manifestSnippet);
      setCopiedManifest(true);
      window.setTimeout(() => setCopiedManifest(false), 2000);
    } catch {
      const area = document.createElement('textarea');
      area.value = manifestSnippet;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopiedManifest(true);
      window.setTimeout(() => setCopiedManifest(false), 2000);
    }
  };

  const handleLaunchDraft = async () => {
    if (!bundle || uploading) return;
    setUploading(true);
    setError(null);

    try {
      const uploadResult = await uploadGameFiles(
        effectiveSlug,
        bundle.files,
        (prog) => setProgress(prog)
      );

      const gradient =
        DRAFT_GRADIENTS[effectiveSlug.length % DRAFT_GRADIENTS.length];
      const today = new Date().toISOString().slice(0, 10);

      const draftGame: Game = {
        id: effectiveSlug,
        slug: effectiveSlug,
        title: title.trim() || bundle.suggestedTitle,
        tagline:
          tagline.trim() ||
          `Local ${category.toLowerCase()} preview (${bundle.files.length} files).`,
        description:
          description.trim() ||
          `Browser preview loaded directly from your machine. To publish permanently, drop these files into /public/games/${effectiveSlug}/ and paste the Git manifest into src/data/games.ts.`,
        category,
        tags: [category, 'Local Draft'],
        badges: ['LOCAL', ...badges.filter((b) => b !== 'LOCAL')],
        inputs,
        version: version.trim() || '1.0.0',
        releaseDate: today,
        thumbnail: thumbnailDataUrl ?? '',
        fallbackGradient: gradient,
        embedUrl: `/games/${effectiveSlug}/index.html`,
        controls: controls.filter((c) => c.key.trim() && c.action.trim()),
        isLocalDraft: true,
        localEntryUrl: uploadResult.entryUrl,
        localFileSummary: {
          fileCount: bundle.files.length,
          totalBytes: bundle.totalBytes,
          entryPath: bundle.entryPath,
        },
      };

      await onSaveDraft(draftGame, {
        entryUrl: uploadResult.entryUrl,
        blobUrls: uploadResult.blobUrls,
      });

      // Reset modal state cleanly for next drop
      setStep(1);
      setBundle(null);
      setProgress(null);
      setUploading(false);
    } catch (err) {
      setUploading(false);
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to prepare game build for local preview.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-game-modal-title"
      onClick={() => {
        if (!uploading) onClose();
      }}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/[0.12] bg-[#141417] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="add-game-modal-title"
              className="font-display text-lg font-bold text-zinc-100"
            >
              Add Game Build
            </h2>
            <div className="mt-1 flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => !uploading && setStep(1)}
                className={`font-medium transition-colors whitespace-nowrap ${
                  step === 1 ? 'text-orange-400' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                1. Drop Folder or Zip
              </button>
              <span aria-hidden="true" className="text-zinc-600">
                /
              </span>
              <button
                type="button"
                disabled={!bundle || uploading}
                onClick={() => bundle && setStep(2)}
                className={`font-medium transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 ${
                  step === 2 ? 'text-orange-400' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                2. Metadata &amp; Launch
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            aria-label="Close Add Game modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-zinc-900 text-zinc-400 transition-colors hover:border-white/[0.2] hover:text-zinc-100 disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Hidden file inputs */}
        <input
          ref={folderInputRef}
          type="file"
          multiple
          onChange={handleFolderPick}
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
          {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
        />
        <input
          ref={zipInputRef}
          type="file"
          accept=".zip,application/zip"
          onChange={handleZipPick}
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
        />

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-xs text-red-200"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-400"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          {sourceWarning && (
            <div
              role="alert"
              data-testid="raw-source-warning"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-100"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                aria-hidden="true"
              />
              <span>
                This looks like an unbuilt source folder. Run{' '}
                <code className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-amber-200">
                  npm run build
                </code>{' '}
                first and drop the{' '}
                <code className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-amber-200">
                  dist/
                </code>{' '}
                folder instead.
              </span>
            </div>
          )}

          {step === 1 ? (
            <div className="space-y-5">
              {/* Drop Zone */}
              <div
                onDragEnter={(e) => {
                  e.preventDefault();
                  dragDepthRef.current += 1;
                  setDragging(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'copy';
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
                  if (dragDepthRef.current === 0) setDragging(false);
                }}
                onDrop={handleDrop}
                data-testid="game-drop-zone"
                className={`flex min-h-[250px] flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
                  dragging
                    ? 'border-orange-500 bg-orange-500/[0.08]'
                    : bundle
                      ? 'border-emerald-500/45 bg-emerald-500/[0.04]'
                      : 'border-white/[0.15] bg-zinc-950/60 hover:border-white/[0.28]'
                }`}
              >
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl border ${
                    dragging
                      ? 'border-orange-500/50 bg-orange-500/15 text-orange-400'
                      : bundle
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                        : 'border-white/[0.1] bg-zinc-900 text-zinc-300'
                  }`}
                >
                  {bundle ? (
                    <Check className="h-6 w-6" aria-hidden="true" />
                  ) : (
                    <FolderUp className="h-6 w-6" aria-hidden="true" />
                  )}
                </div>

                <h3 className="mt-4 font-display text-lg font-semibold text-zinc-100">
                  {scanning
                    ? 'Scanning build files...'
                    : bundle
                      ? `${bundle.suggestedTitle} ready to preview`
                      : 'Drop your built game folder or .zip'}
                </h3>

                <p className="mt-1.5 max-w-md text-xs sm:text-sm text-zinc-400">
                  {bundle
                    ? 'All nested assets were indexed and validated for instant local play.'
                    : 'Supports dist/, Build/, or nested folders containing index.html and assets like JS, CSS, models, or textures.'}
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => folderInputRef.current?.click()}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-zinc-100 px-4 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white whitespace-nowrap"
                  >
                    <FolderOpen className="h-4 w-4" aria-hidden="true" />
                    Select Folder
                  </button>

                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => zipInputRef.current?.click()}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/[0.14] bg-zinc-900 px-4 text-xs font-medium text-zinc-200 transition-colors hover:border-white/[0.28] hover:text-white whitespace-nowrap"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    Select .zip
                  </button>

                  {bundle && (
                    <button
                      type="button"
                      onClick={resetDrop}
                      className="text-xs font-medium text-zinc-400 hover:text-zinc-200"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Validation summary & collapsible file list */}
              {bundle && (
                <div className="overflow-hidden rounded-xl border border-white/[0.09] bg-zinc-950">
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-300">
                      <span className="font-mono tabular-nums text-zinc-100">
                        {bundle.files.length}{' '}
                        {bundle.files.length === 1 ? 'file' : 'files'}
                      </span>
                      <span aria-hidden="true" className="text-zinc-600">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatBytes(bundle.totalBytes)}
                      </span>
                      <span aria-hidden="true" className="text-zinc-600">
                        ·
                      </span>
                      <span>
                        Entry:{' '}
                        <code className="font-mono text-emerald-400">
                          {bundle.entryPath}
                        </code>
                      </span>
                      {sourceIsZip && (
                        <>
                          <span aria-hidden="true" className="text-zinc-600">
                            ·
                          </span>
                          <span className="text-zinc-400">ZIP archive</span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowFileList((prev) => !prev)}
                      aria-expanded={showFileList}
                      className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-zinc-100 whitespace-nowrap"
                    >
                      {showFileList ? (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {showFileList ? 'Hide files' : 'View files'}
                    </button>
                  </div>

                  {bundle.strippedPrefix && (
                    <div className="border-t border-white/[0.06] bg-orange-500/[0.05] px-4 py-2 text-[11px] text-orange-200/90">
                      Automatically stripped top-level wrapper folder{' '}
                      <code className="font-mono text-orange-300">
                        {bundle.strippedPrefix}
                      </code>
                    </div>
                  )}

                  {showFileList && (
                    <ul className="max-h-48 divide-y divide-white/[0.05] overflow-y-auto border-t border-white/[0.07] text-xs">
                      {bundle.files.map((entry) => (
                        <li
                          key={entry.relativePath}
                          className="flex items-center justify-between gap-4 px-4 py-2"
                        >
                          <span className="inline-flex min-w-0 items-center gap-2 font-mono text-[11px] text-zinc-300 truncate">
                            <FileCode2
                              className="h-3.5 w-3.5 shrink-0 text-zinc-500"
                              aria-hidden="true"
                            />
                            <span className="truncate">{entry.relativePath}</span>
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-zinc-500 tabular-nums">
                            {formatBytes(entry.file.size)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Metadata Form */}
              <div className="space-y-4 lg:col-span-7">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-zinc-300">
                      Game Title
                    </span>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        if (!slugTouched) setCustomSlug(createSlug(e.target.value));
                      }}
                      placeholder="My Game"
                      className="h-9 w-full rounded-lg border border-white/[0.1] bg-zinc-950 px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-orange-500/60 focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-zinc-300">
                      Slug
                    </span>
                    <input
                      type="text"
                      value={slugTouched ? customSlug : effectiveSlug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setCustomSlug(e.target.value);
                      }}
                      placeholder="my-game"
                      className="h-9 w-full rounded-lg border border-white/[0.1] bg-zinc-950 px-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-orange-500/60 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-zinc-300">
                      Category
                    </span>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as GameCategory)}
                      className="h-9 w-full rounded-lg border border-white/[0.1] bg-zinc-950 px-3 text-sm text-zinc-100 focus:border-orange-500/60 focus:outline-none"
                    >
                      {CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-zinc-300">
                      Version
                    </span>
                    <input
                      type="text"
                      value={version}
                      onChange={(e) => setVersion(e.target.value)}
                      className="h-9 w-full rounded-lg border border-white/[0.1] bg-zinc-950 px-3 font-mono text-xs text-zinc-100 focus:border-orange-500/60 focus:outline-none"
                    />
                  </label>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Input Support
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {INPUT_OPTIONS.map((opt) => {
                      const active = inputs.includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => toggleInput(opt)}
                          aria-pressed={active}
                          className={`h-8 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                            active
                              ? 'border-orange-500/60 bg-orange-500/15 text-orange-300'
                              : 'border-white/[0.08] bg-zinc-950 text-zinc-400 hover:border-white/[0.2] hover:text-zinc-200'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-zinc-300">
                      Tags
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {BADGE_OPTIONS.map((opt) => {
                        const active = badges.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => toggleBadge(opt)}
                            aria-pressed={active}
                            className={`h-8 rounded-lg border px-3 font-mono text-xs font-medium transition-colors ${
                              active
                                ? 'border-zinc-100 bg-zinc-100 text-zinc-950'
                                : 'border-white/[0.08] bg-zinc-950 text-zinc-400 hover:border-white/[0.2] hover:text-zinc-200'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-zinc-300">
                      Optional Thumbnail
                    </span>
                    <input
                      ref={thumbInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleThumbnailFile(e.target.files?.[0])}
                      className="sr-only"
                      tabIndex={-1}
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => thumbInputRef.current?.click()}
                        className="inline-flex h-8 min-w-0 flex-1 items-center gap-2 rounded-lg border border-white/[0.1] bg-zinc-950 px-3 text-xs text-zinc-300 hover:border-white/[0.24] truncate"
                      >
                        <ImagePlus
                          className="h-3.5 w-3.5 shrink-0 text-zinc-400"
                          aria-hidden="true"
                        />
                        <span className="truncate">
                          {thumbnailName ?? 'Upload 16:9 cover'}
                        </span>
                      </button>
                      {thumbnailDataUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setThumbnailDataUrl(null);
                            setThumbnailName(null);
                          }}
                          aria-label="Remove thumbnail"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-zinc-950 text-zinc-400 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Description
                  </span>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What is the objective and feel of your game?"
                    className="w-full rounded-lg border border-white/[0.1] bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-orange-500/60 focus:outline-none"
                  />
                </label>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-300">
                      Controls Cheat Sheet
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setControls((prev) => [...prev, { key: '', action: '' }])
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-orange-400 hover:text-orange-300"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add row
                    </button>
                  </div>
                  <div className="space-y-2">
                    {controls.map((row, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={row.key}
                          onChange={(e) =>
                            updateControl(index, 'key', e.target.value)
                          }
                          placeholder="WASD"
                          aria-label={`Control key ${index + 1}`}
                          className="h-8 w-28 shrink-0 rounded-lg border border-white/[0.1] bg-zinc-950 px-2.5 font-mono text-xs text-orange-300 focus:border-orange-500/60 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={row.action}
                          onChange={(e) =>
                            updateControl(index, 'action', e.target.value)
                          }
                          placeholder="Action"
                          aria-label={`Control action ${index + 1}`}
                          className="h-8 min-w-0 flex-1 rounded-lg border border-white/[0.1] bg-zinc-950 px-2.5 text-xs text-zinc-100 focus:border-orange-500/60 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setControls((prev) =>
                              prev.filter((_, i) => i !== index)
                            )
                          }
                          aria-label={`Remove control row ${index + 1}`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-zinc-950 text-zinc-500 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right preview & Git manifest box */}
              <div className="flex flex-col gap-4 lg:col-span-5">
                {thumbnailDataUrl && (
                  <div className="aspect-video overflow-hidden rounded-xl border border-white/[0.1] bg-zinc-950">
                    <img
                      src={thumbnailDataUrl}
                      alt="Uploaded thumbnail preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <div className="rounded-xl border border-orange-500/25 bg-orange-500/[0.06] px-4 py-3">
                  <p className="text-xs font-medium text-orange-200">
                    Git Publish Path
                  </p>
                  <code className="mt-1 block break-all font-mono text-xs text-orange-300">
                    /public/games/{effectiveSlug}/index.html
                  </code>
                  <p className="mt-1 text-[11px] text-zinc-400">
                    Drop the folder contents here before{' '}
                    <code className="font-mono text-zinc-300">git push</code>.
                  </p>
                </div>

                <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-white/[0.09] bg-zinc-950">
                  <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] px-3.5 py-2.5">
                    <span className="font-mono text-[11px] text-zinc-400 truncate">
                      src/data/games.ts
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyManifest}
                      className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-white/[0.14] bg-zinc-900 px-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/[0.28] hover:text-white whitespace-nowrap"
                    >
                      {copiedManifest ? (
                        <>
                          <Check
                            className="h-3.5 w-3.5 text-emerald-400"
                            aria-hidden="true"
                          />
                          <span className="text-emerald-300">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copy Git Manifest
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="max-h-56 flex-1 overflow-auto p-3.5 font-mono text-[11px] leading-relaxed text-zinc-300 whitespace-pre-wrap break-words">
                    <code>{manifestSnippet}</code>
                  </pre>
                </div>
              </div>
            </div>
          )}

          {/* Upload / Bundle Progress Bar */}
          {uploading && progress && (
            <div className="mt-5 rounded-xl border border-white/[0.09] bg-zinc-950 px-4 py-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-200">
                  {progress.phase === 'done'
                    ? 'Ready to launch'
                    : `Bundling local preview (${progress.loadedFiles}/${progress.totalFiles} files)`}
                </span>
                <span className="font-mono tabular-nums text-orange-400">
                  {progress.percent}%
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-orange-500 transition-all duration-150"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] bg-[#18181b] px-5 py-3.5 sm:px-6">
          {step === 1 ? (
            <>
              <span className="text-xs text-zinc-500">
                Preview runs locally in your browser via Blob URLs
              </span>
              <button
                type="button"
                disabled={!bundle}
                onClick={() => setStep(2)}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-orange-500 px-5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
              >
                Continue to Details
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={uploading}
                onClick={() => setStep(1)}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/[0.1] bg-zinc-900 px-4 text-xs font-medium text-zinc-300 transition-colors hover:border-white/[0.22] hover:text-white disabled:opacity-40 whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back
              </button>

              <button
                type="button"
                disabled={!bundle || uploading}
                onClick={handleLaunchDraft}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-orange-500 px-5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5 fill-zinc-950" aria-hidden="true" />
                {uploading ? 'Bundling...' : 'Save & Launch Draft'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
