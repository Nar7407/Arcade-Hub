import type { UploadedFileEntry } from '../types/game';
import { createSlug } from './gameLogic';

const IGNORED_PATH_SEGMENTS = ['__MACOSX', '.DS_Store', 'Thumbs.db'];

const GENERIC_FOLDER_NAMES = new Set([
  'dist',
  'build',
  'public',
  'out',
  'release',
  'export',
  'web',
  'html5',
]);

export function normalizeRelativePath(raw: string): string {
  const unified = raw.replace(/\\/g, '/').trim();
  const segments = unified
    .split('/')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s !== '.');

  const resolved: string[] = [];
  for (const seg of segments) {
    if (seg === '..') {
      if (resolved.length > 0) resolved.pop();
    } else {
      resolved.push(seg);
    }
  }
  return resolved.join('/');
}

export function isIgnoredArtifact(path: string): boolean {
  const parts = path.split('/');
  return parts.some((part) => IGNORED_PATH_SEGMENTS.includes(part));
}

export function detectSingleRootPrefix(paths: string[]): string | null {
  if (paths.length === 0) return null;
  let commonRoot: string | null = null;

  for (const p of paths) {
    const slashIdx = p.indexOf('/');
    if (slashIdx <= 0) {
      return null;
    }
    const root = p.slice(0, slashIdx);
    if (commonRoot === null) {
      commonRoot = root;
    } else if (commonRoot !== root) {
      return null;
    }
  }

  return commonRoot ? `${commonRoot}/` : null;
}

export function stripLeadingPrefix(path: string, prefix: string): string {
  return path.startsWith(prefix) ? path.slice(prefix.length) : path;
}

export function humanizeFolderName(rawName: string): string {
  const cleaned = rawName
    .replace(/\.zip$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return 'New Game';
  return cleaned
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export interface BundleValidationResult {
  ok: true;
  rootName: string;
  suggestedTitle: string;
  suggestedSlug: string;
  entryPath: string;
  files: UploadedFileEntry[];
  totalBytes: number;
  strippedPrefix: string | null;
}

export interface BundleValidationError {
  ok: false;
  error: string;
  fileCount: number;
}

export function validateAndNormalizeBundle(
  rawEntries: UploadedFileEntry[],
  fallbackName = 'New Game'
): BundleValidationResult | BundleValidationError {
  const normalized: UploadedFileEntry[] = [];

  for (const entry of rawEntries) {
    const cleanPath = normalizeRelativePath(entry.relativePath);
    if (!cleanPath || isIgnoredArtifact(cleanPath)) continue;
    normalized.push({ relativePath: cleanPath, file: entry.file });
  }

  if (normalized.length === 0) {
    return {
      ok: false,
      error: 'No valid files found. Drop a built game folder or .zip archive containing index.html.',
      fileCount: 0,
    };
  }

  const paths = normalized.map((e) => e.relativePath);
  const singlePrefix = detectSingleRootPrefix(paths);

  let files = normalized;
  let strippedPrefix: string | null = null;
  let derivedName = fallbackName.replace(/\.zip$/i, '').trim();

  if (singlePrefix) {
    const strippedFiles = normalized.map((entry) => ({
      relativePath: stripLeadingPrefix(entry.relativePath, singlePrefix),
      file: entry.file,
    }));
    const hasRootIndexAfterStrip = strippedFiles.some(
      (f) => f.relativePath.toLowerCase() === 'index.html'
    );
    const hadRootIndexBefore = normalized.some(
      (f) => f.relativePath.toLowerCase() === 'index.html'
    );

    if (hasRootIndexAfterStrip && !hadRootIndexBefore) {
      files = strippedFiles;
      strippedPrefix = singlePrefix;
      const prefixName = singlePrefix.slice(0, -1);
      if (
        !derivedName ||
        GENERIC_FOLDER_NAMES.has(derivedName.toLowerCase()) ||
        prefixName.length > 0
      ) {
        if (!GENERIC_FOLDER_NAMES.has(prefixName.toLowerCase())) {
          derivedName = prefixName;
        } else if (!derivedName) {
          derivedName = prefixName;
        }
      }
    }
  }

  const exactRootEntry = files.find(
    (f) => f.relativePath.toLowerCase() === 'index.html'
  );

  if (!exactRootEntry) {
    return {
      ok: false,
      error:
        'Missing index.html at the root of your build folder (or inside one top-level folder like dist/index.html).',
      fileCount: files.length,
    };
  }

  // Sort predictably so index.html is first, then alphabetical
  files = [...files].sort((a, b) => {
    if (a.relativePath === exactRootEntry.relativePath) return -1;
    if (b.relativePath === exactRootEntry.relativePath) return 1;
    return a.relativePath.localeCompare(b.relativePath);
  });

  const totalBytes = files.reduce((sum, entry) => sum + (entry.file.size ?? 0), 0);
  const title = humanizeFolderName(derivedName || 'New Game');
  const slug = createSlug(title) || 'new-game';

  return {
    ok: true,
    rootName: derivedName || 'new-game',
    suggestedTitle: title,
    suggestedSlug: slug,
    entryPath: exactRootEntry.relativePath,
    files,
    totalBytes,
    strippedPrefix,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 KB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 0.1) {
    return `${mb.toFixed(2)} MB`;
  }
  const kb = Math.max(0.1, bytes / 1024);
  return `${kb.toFixed(1)} KB`;
}

export function resolveRelativeAssetPath(
  baseFilePath: string,
  rawRef: string
): string | null {
  const trimmed = rawRef.trim();
  if (!trimmed) return null;

  // Ignore external, absolute protocol, hash, or data/blob references
  if (
    /^(https?:|data:|blob:|mailto:|javascript:|\/\/|#)/i.test(trimmed)
  ) {
    return null;
  }

  // Strip query string and hash fragments for lookup
  const withoutQuery = trimmed.split('#')[0].split('?')[0];
  if (!withoutQuery) return null;

  if (withoutQuery.startsWith('/')) {
    return normalizeRelativePath(withoutQuery.slice(1));
  }

  const baseDir = baseFilePath.includes('/')
    ? baseFilePath.slice(0, baseFilePath.lastIndexOf('/'))
    : '';
  const combined = baseDir ? `${baseDir}/${withoutQuery}` : withoutQuery;
  return normalizeRelativePath(combined);
}

function lookupBlobUrl(
  baseFilePath: string,
  rawRef: string,
  urlByPath: Map<string, string>,
  allowRootFallback = false
): string | null {
  const resolved = resolveRelativeAssetPath(baseFilePath, rawRef);
  if (resolved) {
    const match =
      urlByPath.get(resolved) ?? urlByPath.get(resolved.toLowerCase());
    if (match) return match;
  }

  if (allowRootFallback) {
    const cleaned = rawRef.trim().split('#')[0].split('?')[0];
    if (!/^(https?:|data:|blob:|mailto:|javascript:|\/\/|#)/i.test(cleaned)) {
      const rootResolved = normalizeRelativePath(
        cleaned.replace(/^(?:\.\/|\/)/, '')
      );
      if (rootResolved) {
        return (
          urlByPath.get(rootResolved) ??
          urlByPath.get(rootResolved.toLowerCase()) ??
          null
        );
      }
    }
  }

  return null;
}

export const RAW_SOURCE_WARNING =
  'This looks like an unbuilt source folder. Run `npm run build` first and drop the `dist/` folder instead.';

export function inspectIndexHtmlForSourceWarning(html: string): string | null {
  if (!html) return null;
  // Detect Vite/React dev entry references to /src/main or .ts/.tsx modules
  const referencesSrcMain = /\/src\/main\b/i.test(html);
  const referencesTsScript =
    /<script\b[^>]*\bsrc\s*=\s*['"][^'"]*\.(?:tsx|ts|mts)(?:\?[^'"]*)?['"][^>]*>/i.test(
      html
    );
  const referencesTsModule =
    /\b(?:src|href)\s*=\s*['"][^'"]*\.(?:tsx|ts)(?:\?[^'"]*)?['"]/i.test(html);

  if (referencesSrcMain || referencesTsScript || referencesTsModule) {
    return RAW_SOURCE_WARNING;
  }
  return null;
}

export function stripIntegrityAndCrossorigin(html: string): string {
  return html.replace(
    /<(script|link)\b([^>]*)>/gi,
    (_full, tag: string, attrs: string) => {
      let cleaned = attrs
        // Remove integrity="...", integrity='...', or unquoted integrity=...
        .replace(/\s+integrity\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        // Remove crossorigin="...", crossorigin='...', or boolean crossorigin
        .replace(/\s+crossorigin(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/gi, '');
      // Keep tidy spacing before self-closing slash if present
      cleaned = cleaned.replace(/\s{2,}/g, ' ');
      return `<${tag}${cleaned}>`;
    }
  );
}

export function rewriteAssetReferencesInCss(
  css: string,
  basePath: string,
  urlByPath: Map<string, string>
): string {
  let output = css.replace(
    /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi,
    (full, quote: string, ref: string) => {
      const replacement = lookupBlobUrl(basePath, ref, urlByPath, true);
      return replacement ? `url(${quote}${replacement}${quote})` : full;
    }
  );

  output = output.replace(
    /@import\s+(['"])([^'"]+)\1/gi,
    (full, quote: string, ref: string) => {
      const replacement = lookupBlobUrl(basePath, ref, urlByPath, true);
      return replacement ? `@import ${quote}${replacement}${quote}` : full;
    }
  );

  return output;
}

const KNOWN_ASSET_EXT_RE =
  /\.(?:m?js|css|json|wasm|png|jpe?g|webp|gif|svg|ico|mp3|wav|ogg|m4a|mp4|webm|woff2?|ttf|otf|glb|gltf|bin|hdr|exr|ktx2|dds|obj|fbx|mtl|data|pck|mem)(?:\?[^'"\\]*)?(?:#[^'"\\]*)?$/i;

export function rewriteAssetReferencesInJs(
  js: string,
  basePath: string,
  urlByPath: Map<string, string>
): string {
  // 1. Static ES import / export ... from './foo.js' or '/assets/foo.js'
  let output = js.replace(
    /(\b(?:import|export)\s+(?:[^'"]*?\s+from\s+)?)(['"])(\.{0,2}\/[^'"]+|[^'"/:]+\.(?:m?js|css))\2/gi,
    (full, prefix: string, quote: string, ref: string) => {
      const replacement = lookupBlobUrl(basePath, ref, urlByPath, true);
      return replacement ? `${prefix}${quote}${replacement}${quote}` : full;
    }
  );

  // 2. Dynamic import('./chunk.js') or import('/assets/chunk.js')
  output = output.replace(
    /(\bimport\s*\(\s*)(['"])([^'"]+)\2(\s*\))/gi,
    (full, prefix: string, quote: string, ref: string, suffix: string) => {
      const replacement = lookupBlobUrl(basePath, ref, urlByPath, true);
      return replacement
        ? `${prefix}${quote}${replacement}${quote}${suffix}`
        : full;
    }
  );

  // 3. new URL('./asset.png', import.meta.url)
  output = output.replace(
    /new\s+URL\(\s*(['"])([^'"]+)\1\s*,\s*import\.meta\.url\s*\)/gi,
    (full, quote: string, ref: string) => {
      const replacement = lookupBlobUrl(basePath, ref, urlByPath, true);
      return replacement
        ? `new URL(${quote}${replacement}${quote})`
        : full;
    }
  );

  // 4. Quoted relative or root-relative asset paths in Vite / Three.js / WebGL builds
  // Skip strings immediately preceded by `+` (e.g. "/" + "assets/foo.json") so we never produce "/blob:..."
  output = output.replace(
    /(['"])((?:\.\/|\/)?(?:assets|models|textures|audio|sounds|sprites|images|data|fonts|Build|wasm|static)\/[^'"\\\n]+)\1/gi,
    (full, quote: string, ref: string, offset: number, source: string) => {
      const before = source.slice(Math.max(0, offset - 12), offset);
      if (/\+\s*$/.test(before)) return full;
      const replacement = lookupBlobUrl(basePath, ref, urlByPath, true);
      return replacement ? `${quote}${replacement}${quote}` : full;
    }
  );

  // 5. Fallback for any quoted local path matching a known asset extension in urlByPath
  output = output.replace(
    /(['"])(\.{0,2}\/?[^'"\\\s\n<>()]+\.[a-z0-9]{2,5}(?:\?[^'"\\\n]*)?)\1/gi,
    (full, quote: string, ref: string, offset: number, source: string) => {
      const before = source.slice(Math.max(0, offset - 12), offset);
      if (/\+\s*$/.test(before)) return full;
      if (!KNOWN_ASSET_EXT_RE.test(ref)) return full;
      const replacement = lookupBlobUrl(basePath, ref, urlByPath, true);
      return replacement ? `${quote}${replacement}${quote}` : full;
    }
  );

  return output;
}

export function rewriteAssetReferencesInHtml(
  html: string,
  basePath: string,
  urlByPath: Map<string, string>
): string {
  // First strip crossorigin and integrity attributes so blob: URLs are never blocked
  let output = stripIntegrityAndCrossorigin(html);

  // Rewrite src, href, poster, data, xlink:href attributes (relative and root-relative)
  output = output.replace(
    /\b(src|href|poster|data|xlink:href)\s*=\s*(['"])([^'"]+)\2/gi,
    (full, attr: string, quote: string, ref: string) => {
      const replacement = lookupBlobUrl(basePath, ref, urlByPath, true);
      return replacement ? `${attr}=${quote}${replacement}${quote}` : full;
    }
  );

  // Rewrite url(...) inside inline <style> blocks
  output = output.replace(
    /(<style[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_full, openTag: string, cssBody: string, closeTag: string) => {
      const rewritten = rewriteAssetReferencesInCss(cssBody, basePath, urlByPath);
      return `${openTag}${rewritten}${closeTag}`;
    }
  );

  // Rewrite url(...) inside inline style="..." attributes
  output = output.replace(
    /\bstyle\s*=\s*(['"])([\s\S]*?)\1/gi,
    (_full, quote: string, styleBody: string) => {
      const rewritten = rewriteAssetReferencesInCss(styleBody, basePath, urlByPath);
      return `style=${quote}${rewritten}${quote}`;
    }
  );

  return output;
}

export function buildAssetMapDictionary(
  canonicalUrlByPath: Map<string, string>
): Record<string, string> {
  const dict: Record<string, string> = {};
  for (const [rawPath, blobUrl] of canonicalUrlByPath.entries()) {
    const clean = normalizeRelativePath(rawPath);
    if (!clean) continue;
    dict[clean] = blobUrl;
    dict[`./${clean}`] = blobUrl;
    dict[`/${clean}`] = blobUrl;
  }
  return dict;
}

export function buildRuntimeShimScript(
  assetMap: Record<string, string>
): string {
  const serializedMap = JSON.stringify(assetMap).replace(/</g, '\\u003c');

  return `<script data-arcade-hub-shim="true">
(function () {
  var ASSET_MAP = ${serializedMap};
  window.__ASSET_MAP__ = ASSET_MAP;

  var LOWER_MAP = Object.create(null);
  var keys = Object.keys(ASSET_MAP);
  for (var i = 0; i < keys.length; i++) {
    LOWER_MAP[keys[i].toLowerCase()] = ASSET_MAP[keys[i]];
  }

  function normalizePath(p) {
    var parts = p.replace(/\\\\/g, '/').split('/');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var seg = parts[i];
      if (!seg || seg === '.') continue;
      if (seg === '..') { if (out.length) out.pop(); }
      else out.push(seg);
    }
    return out.join('/');
  }

  function resolveAssetUrl(input) {
    if (!input || typeof input !== 'string') return null;
    var trimmed = input.trim();
    if (!trimmed) return null;
    // Recover cleanly if a build's BASE_URL join produced "/blob:..." or "./blob:..."
    var unwrappedBlob = trimmed.replace(/^(?:\\.\\/|\\/)+(?=blob:)/i, '');
    if (/^blob:/i.test(unwrappedBlob)) {
      return unwrappedBlob !== trimmed ? unwrappedBlob : null;
    }
    if (/^(data:|mailto:|javascript:|#)/i.test(trimmed)) return null;

    var pathPart = trimmed;
    if (/^https?:\\/\\//i.test(trimmed)) {
      try {
        var parsed = new URL(trimmed);
        if (parsed.origin !== window.location.origin) return null;
        pathPart = parsed.pathname;
      } catch (e) {
        return null;
      }
    }

    var stripped = pathPart.split('#')[0].split('?')[0];
    if (!stripped) return null;
    var clean = normalizePath(stripped.replace(/^\\//, ''));
    if (!clean) return null;

    return (
      ASSET_MAP[clean] ||
      ASSET_MAP['./' + clean] ||
      ASSET_MAP['/' + clean] ||
      ASSET_MAP[stripped] ||
      LOWER_MAP[clean.toLowerCase()] ||
      null
    );
  }

  // Patch window.fetch for runtime asset loading (Three.js, JSON, WASM, audio)
  if (typeof window.fetch === 'function') {
    var origFetch = window.fetch.bind(window);
    window.fetch = function (resource, init) {
      try {
        if (typeof resource === 'string') {
          var hit = resolveAssetUrl(resource);
          if (hit) return origFetch(hit, init);
        } else if (typeof URL !== 'undefined' && resource instanceof URL) {
          var hitUrl = resolveAssetUrl(resource.href);
          if (hitUrl) return origFetch(hitUrl, init);
        } else if (typeof Request !== 'undefined' && resource instanceof Request) {
          var hitReq = resolveAssetUrl(resource.url);
          if (hitReq) return origFetch(hitReq, init);
        }
      } catch (e) {}
      return origFetch(resource, init);
    };
  }

  // Patch XMLHttpRequest.prototype.open for XHR-based loaders
  if (typeof XMLHttpRequest !== 'undefined' && XMLHttpRequest.prototype && XMLHttpRequest.prototype.open) {
    var origOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url) {
      var args = Array.prototype.slice.call(arguments);
      try {
        var raw = typeof url === 'string' ? url : (url && url.href ? url.href : '');
        var hit = resolveAssetUrl(raw);
        if (hit) args[1] = hit;
      } catch (e) {}
      return origOpen.apply(this, args);
    };
  }

  // Render dark runtime error overlay so local drafts never fail silently to a white screen
  function showErrorOverlay(kind, message, detail) {
    function mount() {
      var root = document.body || document.documentElement;
      if (!root) return;
      var existing = document.getElementById('arcade-hub-error-overlay');
      if (existing) {
        var list = existing.querySelector('#arcade-hub-error-list');
        if (list) {
          var extra = document.createElement('div');
          extra.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08);font-size:12px;color:#fda4af;';
          extra.textContent = message + (detail ? ' (' + detail + ')' : '');
          list.appendChild(extra);
        }
        return;
      }
      var wrap = document.createElement('div');
      wrap.id = 'arcade-hub-error-overlay';
      wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:#09090b;color:#f4f4f5;padding:24px;font-family:ui-sans-serif,system-ui,sans-serif;box-sizing:border-box;';
      wrap.innerHTML =
        '<div style="width:min(560px,100%);background:#18181b;border:1px solid rgba(248,113,113,0.4);border-radius:12px;padding:24px;box-shadow:0 24px 60px rgba(0,0,0,0.65);">' +
          '<div style="font-size:11px;font-family:ui-monospace,monospace;letter-spacing:0.08em;text-transform:uppercase;color:#f87171;margin-bottom:8px;">' + kind + '</div>' +
          '<h2 style="margin:0 0 10px;font-size:18px;font-weight:700;color:#fafafa;">Game failed to run inside local preview</h2>' +
          '<pre id="arcade-hub-error-list" style="margin:0 0 14px;padding:12px;background:#09090b;border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#fecaca;font-size:12px;font-family:ui-monospace,monospace;white-space:pre-wrap;word-break:break-word;max-height:220px;overflow:auto;"></pre>' +
          '<p style="margin:0;font-size:12px;color:#a1a1aa;line-height:1.5;">Check that you dropped a compiled build folder (like <code>dist/</code> or <code>Build/</code>) rather than raw source files, and that relative paths match your uploaded assets.</p>' +
        '</div>';
      var pre = wrap.querySelector('#arcade-hub-error-list');
      if (pre) pre.textContent = message + (detail ? '\\n' + detail : '');
      root.appendChild(wrap);
    }
    if (document.body) mount();
    else window.addEventListener('DOMContentLoaded', mount, { once: true });
  }

  window.onerror = function (msg, src, line, col, err) {
    var detail = '';
    if (err && err.stack) detail = String(err.stack);
    else if (src) detail = String(src) + (line ? ':' + line + (col ? ':' + col : '') : '');
    showErrorOverlay('Runtime Error', String(msg || 'Unknown script error'), detail);
    return false;
  };

  window.onunhandledrejection = function (event) {
    var reason = event && event.reason;
    var msg = reason && reason.message ? String(reason.message) : String(reason || 'Unhandled promise rejection');
    var detail = reason && reason.stack ? String(reason.stack) : '';
    showErrorOverlay('Unhandled Promise Rejection', msg, detail);
  };
})();
</script>`;
}

export function injectRuntimeShim(
  html: string,
  assetMap: Record<string, string>
): string {
  const shim = buildRuntimeShimScript(assetMap);
  if (/<head\b[^>]*>/i.test(html)) {
    return html.replace(/<head\b[^>]*>/i, (match) => `${match}\n${shim}`);
  }
  if (/<html\b[^>]*>/i.test(html)) {
    return html.replace(/<html\b[^>]*>/i, (match) => `${match}\n<head>${shim}</head>`);
  }
  return `${shim}\n${html}`;
}

export function guessMimeType(path: string, fallback?: string): string {
  const ext = path.includes('.')
    ? path.slice(path.lastIndexOf('.') + 1).toLowerCase()
    : '';
  const map: Record<string, string> = {
    html: 'text/html; charset=utf-8',
    htm: 'text/html; charset=utf-8',
    js: 'application/javascript; charset=utf-8',
    mjs: 'application/javascript; charset=utf-8',
    css: 'text/css; charset=utf-8',
    json: 'application/json; charset=utf-8',
    svg: 'image/svg+xml',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
    ico: 'image/x-icon',
    wasm: 'application/wasm',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    m4a: 'audio/mp4',
    mp4: 'video/mp4',
    webm: 'video/webm',
    woff: 'font/woff',
    woff2: 'font/woff2',
    ttf: 'font/ttf',
    glb: 'model/gltf-binary',
    gltf: 'model/gltf+json',
    txt: 'text/plain; charset=utf-8',
  };

  if (map[ext]) return map[ext];
  if (fallback && fallback.length > 0) return fallback;
  return 'application/octet-stream';
}
