import JSZip from 'jszip';
import type {
  UploadedFileEntry,
  UploadProgress,
  UploadResult,
} from '../types/game';
import {
  buildAssetMapDictionary,
  guessMimeType,
  injectRuntimeShim,
  normalizeRelativePath,
  rewriteAssetReferencesInCss,
  rewriteAssetReferencesInHtml,
  rewriteAssetReferencesInJs,
} from '../utils/uploadLogic';

export interface ReadDropResult {
  sourceName: string;
  files: UploadedFileEntry[];
  isZip: boolean;
}

interface WebkitEntryLike {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  fullPath: string;
  file?: (
    success: (file: File) => void,
    error?: (err: DOMException) => void
  ) => void;
  createReader?: () => {
    readEntries: (
      success: (entries: WebkitEntryLike[]) => void,
      error?: (err: DOMException) => void
    ) => void;
  };
}

function readAllDirectoryEntries(
  reader: NonNullable<ReturnType<NonNullable<WebkitEntryLike['createReader']>>>
): Promise<WebkitEntryLike[]> {
  return new Promise((resolve, reject) => {
    const collected: WebkitEntryLike[] = [];
    const readBatch = () => {
      reader.readEntries(
        (batch) => {
          if (batch.length === 0) {
            resolve(collected);
          } else {
            collected.push(...batch);
            readBatch();
          }
        },
        (err) => reject(err)
      );
    };
    readBatch();
  });
}

function readFileEntry(entry: WebkitEntryLike): Promise<File> {
  return new Promise((resolve, reject) => {
    if (!entry.file) {
      reject(new Error(`Unable to read dropped file: ${entry.name}`));
      return;
    }
    entry.file(resolve, reject);
  });
}

async function traverseWebkitEntry(
  entry: WebkitEntryLike,
  prefix: string,
  out: UploadedFileEntry[]
): Promise<void> {
  const nextPath = prefix ? `${prefix}/${entry.name}` : entry.name;

  if (entry.isFile) {
    const file = await readFileEntry(entry);
    out.push({
      relativePath: normalizeRelativePath(nextPath),
      file,
    });
    return;
  }

  if (entry.isDirectory && entry.createReader) {
    const reader = entry.createReader();
    const children = await readAllDirectoryEntries(reader);
    for (const child of children) {
      await traverseWebkitEntry(child, nextPath, out);
    }
  }
}

export async function extractZipFile(file: File): Promise<ReadDropResult> {
  const zip = await JSZip.loadAsync(file);
  const files: UploadedFileEntry[] = [];
  const entries = Object.values(zip.files);

  for (const zipEntry of entries) {
    if (zipEntry.dir) continue;
    const blob = await zipEntry.async('blob');
    const cleanPath = normalizeRelativePath(zipEntry.name);
    if (!cleanPath) continue;
    const filename = cleanPath.split('/').pop() || 'file';
    const mime = guessMimeType(cleanPath, blob.type);
    const extracted = new File([blob], filename, { type: mime });
    files.push({
      relativePath: cleanPath,
      file: extracted,
    });
  }

  return {
    sourceName: file.name.replace(/\.zip$/i, '') || 'uploaded-game',
    files,
    isZip: true,
  };
}

export async function readFilesFromDataTransfer(
  dataTransfer: DataTransfer
): Promise<ReadDropResult> {
  const rawFiles = Array.from(dataTransfer.files);
  const singleZip =
    rawFiles.length === 1 && rawFiles[0].name.toLowerCase().endsWith('.zip')
      ? rawFiles[0]
      : null;

  if (singleZip) {
    return extractZipFile(singleZip);
  }

  const items = Array.from(dataTransfer.items ?? []);
  const webkitEntries: WebkitEntryLike[] = [];
  for (const item of items) {
    if (item.kind !== 'file') continue;
    const maybeGetEntry = (
      item as DataTransferItem & {
        webkitGetAsEntry?: () => WebkitEntryLike | null;
      }
    ).webkitGetAsEntry;
    if (typeof maybeGetEntry === 'function') {
      const entry = maybeGetEntry.call(item);
      if (entry) webkitEntries.push(entry);
    }
  }

  if (webkitEntries.length > 0) {
    const collected: UploadedFileEntry[] = [];
    for (const entry of webkitEntries) {
      await traverseWebkitEntry(entry, '', collected);
    }
    const sourceName =
      webkitEntries.length === 1
        ? webkitEntries[0].name.replace(/\.zip$/i, '')
        : 'uploaded-game';
    return {
      sourceName,
      files: collected,
      isZip: false,
    };
  }

  // Fallback for browsers without webkitGetAsEntry
  const fallbackFiles: UploadedFileEntry[] = rawFiles.map((file) => {
    const rel =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
      file.name;
    return {
      relativePath: normalizeRelativePath(rel),
      file,
    };
  });
  const firstRel = fallbackFiles[0]?.relativePath ?? '';
  const sourceName = firstRel.includes('/')
    ? firstRel.split('/')[0]
    : rawFiles[0]?.name.replace(/\.[^.]+$/, '') || 'uploaded-game';

  return {
    sourceName,
    files: fallbackFiles,
    isZip: false,
  };
}

export function readFilesFromInputList(fileList: FileList): ReadDropResult {
  const arr = Array.from(fileList);
  const files: UploadedFileEntry[] = arr.map((file) => {
    const rel =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
      file.name;
    return {
      relativePath: normalizeRelativePath(rel),
      file,
    };
  });

  const firstRel = files[0]?.relativePath ?? '';
  const sourceName = firstRel.includes('/')
    ? firstRel.split('/')[0]
    : arr[0]?.name.replace(/\.[^.]+$/, '') || 'uploaded-game';

  return {
    sourceName,
    files,
    isZip: false,
  };
}

export function revokeBundleUrls(urls: string[]): void {
  for (const url of urls) {
    if (url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  }
}

/**
 * Phase 1 (Local Browser Preview):
 * Turns dropped files into Blob URLs and rewrites relative references inside CSS, JS, and index.html
 * so the game runs immediately in the Theater iframe.
 *
 * Phase 2 (Cloudflare R2 + Supabase):
 * Replace the body of this function to PUT each `{ relativePath, file }` to your R2 bucket
 * under `games/${slug}/${relativePath}`, report progress from upload events, and return the
 * public R2 URL `https://<cdn>/games/${slug}/index.html`.
 */
export async function uploadGameFiles(
  slug: string,
  files: UploadedFileEntry[],
  onProgress?: (progress: UploadProgress) => void
): Promise<UploadResult> {
  const totalFiles = files.length;
  const totalBytes = files.reduce((sum, entry) => sum + (entry.file.size ?? 0), 0);
  const urlByPath = new Map<string, string>();
  const canonicalUrlByPath = new Map<string, string>();
  const createdUrls: string[] = [];

  let loadedFiles = 0;
  let loadedBytes = 0;

  const report = (phase: UploadProgress['phase']) => {
    const percent =
      phase === 'done'
        ? 100
        : totalBytes > 0
          ? Math.min(96, Math.round((loadedBytes / totalBytes) * 85))
          : totalFiles > 0
            ? Math.min(96, Math.round((loadedFiles / totalFiles) * 85))
            : 0;
    onProgress?.({
      loadedFiles,
      totalFiles,
      loadedBytes,
      totalBytes,
      percent,
      phase,
    });
  };

  report('preparing');

  // Step 1: Create initial Blob URLs for every binary/asset file so references can resolve
  for (const entry of files) {
    const cleanPath = normalizeRelativePath(entry.relativePath);
    const mime = guessMimeType(cleanPath, entry.file.type);
    const typedBlob =
      entry.file.type === mime
        ? entry.file
        : new Blob([entry.file], { type: mime });
    const url = URL.createObjectURL(typedBlob);
    createdUrls.push(url);
    canonicalUrlByPath.set(cleanPath, url);
    urlByPath.set(cleanPath, url);
    urlByPath.set(cleanPath.toLowerCase(), url);

    loadedFiles += 1;
    loadedBytes += entry.file.size ?? 0;
    report('bundling');
  }

  // Brief yield so progress UI visibly updates even for tiny builds
  await new Promise((resolve) => window.setTimeout(resolve, 60));

  // Step 2: Rewrite local CSS files so relative and root-relative url(...) and @import point to Blob URLs
  for (const entry of files) {
    const cleanPath = normalizeRelativePath(entry.relativePath);
    if (!cleanPath.toLowerCase().endsWith('.css')) continue;
    try {
      const cssText = await entry.file.text();
      const rewritten = rewriteAssetReferencesInCss(
        cssText,
        cleanPath,
        urlByPath
      );
      if (rewritten !== cssText) {
        const nextUrl = URL.createObjectURL(
          new Blob([rewritten], { type: 'text/css; charset=utf-8' })
        );
        createdUrls.push(nextUrl);
        canonicalUrlByPath.set(cleanPath, nextUrl);
        urlByPath.set(cleanPath, nextUrl);
        urlByPath.set(cleanPath.toLowerCase(), nextUrl);
      }
    } catch {
      // Leave original Blob URL intact if text read fails
    }
  }

  // Step 3: Rewrite JS/MJS module imports & local asset paths
  // Two passes handle nested module chunks referencing each other.
  const jsEntries = files.filter((entry) =>
    /\.(m?js)$/i.test(entry.relativePath)
  );
  const jsSourceCache = new Map<string, string>();
  for (const entry of jsEntries) {
    try {
      const cleanPath = normalizeRelativePath(entry.relativePath);
      jsSourceCache.set(cleanPath, await entry.file.text());
    } catch {
      // Ignore unreadable file
    }
  }

  for (let pass = 0; pass < 2; pass++) {
    let anyChanged = false;
    for (const entry of jsEntries) {
      const cleanPath = normalizeRelativePath(entry.relativePath);
      const raw = jsSourceCache.get(cleanPath);
      if (!raw) continue;
      const rewritten = rewriteAssetReferencesInJs(raw, cleanPath, urlByPath);
      if (rewritten !== raw) {
        const nextUrl = URL.createObjectURL(
          new Blob([rewritten], {
            type: 'application/javascript; charset=utf-8',
          })
        );
        createdUrls.push(nextUrl);
        canonicalUrlByPath.set(cleanPath, nextUrl);
        urlByPath.set(cleanPath, nextUrl);
        urlByPath.set(cleanPath.toLowerCase(), nextUrl);
        anyChanged = true;
      }
    }
    if (!anyChanged) break;
  }

  // Step 4: Strip integrity/crossorigin, rewrite relative & root-relative refs,
  // and inject runtime __ASSET_MAP__ + fetch/XHR + error overlay shim at the top of <head>
  const indexEntry = files.find(
    (entry) => normalizeRelativePath(entry.relativePath).toLowerCase() === 'index.html'
  );
  if (!indexEntry) {
    revokeBundleUrls(createdUrls);
    throw new Error('Could not locate index.html in uploaded game files.');
  }

  const indexCleanPath = normalizeRelativePath(indexEntry.relativePath);
  const rawHtml = await indexEntry.file.text();
  const rewrittenHtml = rewriteAssetReferencesInHtml(
    rawHtml,
    indexCleanPath,
    urlByPath
  );
  const assetMap = buildAssetMapDictionary(canonicalUrlByPath);
  const finalHtml = injectRuntimeShim(rewrittenHtml, assetMap);

  const entryUrl = URL.createObjectURL(
    new Blob([finalHtml], { type: 'text/html; charset=utf-8' })
  );
  createdUrls.push(entryUrl);

  report('done');

  return {
    slug,
    entryUrl,
    blobUrls: createdUrls,
    isLocalPreview: true,
  };
}
