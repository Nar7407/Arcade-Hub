import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAssetMapDictionary,
  detectSingleRootPrefix,
  formatBytes,
  guessMimeType,
  humanizeFolderName,
  injectRuntimeShim,
  inspectIndexHtmlForSourceWarning,
  normalizeRelativePath,
  resolveRelativeAssetPath,
  rewriteAssetReferencesInCss,
  rewriteAssetReferencesInHtml,
  rewriteAssetReferencesInJs,
  stripIntegrityAndCrossorigin,
  validateAndNormalizeBundle,
} from './uploadLogic';
import type { UploadedFileEntry } from '../types/game';

function mockEntry(relativePath: string, size = 1024): UploadedFileEntry {
  const bytes = new Uint8Array(Math.min(size, 16));
  const file = new File([bytes], relativePath.split('/').pop() || 'file');
  Object.defineProperty(file, 'size', { value: size });
  return { relativePath, file };
}

test('normalizeRelativePath cleans slashes, dots, and parent segments', () => {
  assert.equal(normalizeRelativePath('./dist\\assets\\../index.html'), 'dist/index.html');
  assert.equal(normalizeRelativePath('/assets//main.js'), 'assets/main.js');
});

test('detectSingleRootPrefix returns prefix only when all files share one root folder', () => {
  assert.equal(
    detectSingleRootPrefix(['dist/index.html', 'dist/assets/app.js']),
    'dist/'
  );
  assert.equal(
    detectSingleRootPrefix(['index.html', 'assets/app.js']),
    null
  );
  assert.equal(
    detectSingleRootPrefix(['a/index.html', 'b/app.js']),
    null
  );
});

test('validateAndNormalizeBundle strips single root wrapper and ignores macOS metadata', () => {
  const result = validateAndNormalizeBundle([
    mockEntry('my-arcade-game/index.html', 2048),
    mockEntry('my-arcade-game/assets/main.js', 4096),
    mockEntry('__MACOSX/._index.html', 128),
    mockEntry('my-arcade-game/.DS_Store', 64),
  ]);

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.entryPath, 'index.html');
  assert.equal(result.strippedPrefix, 'my-arcade-game/');
  assert.equal(result.files.length, 2);
  assert.equal(result.totalBytes, 6144);
  assert.equal(result.suggestedTitle, 'My Arcade Game');
  assert.equal(result.suggestedSlug, 'my-arcade-game');
});

test('validateAndNormalizeBundle returns clear error when index.html is missing', () => {
  const result = validateAndNormalizeBundle([
    mockEntry('dist/assets/app.js', 100),
    mockEntry('dist/styles.css', 100),
  ]);

  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /index\.html/i);
});

test('resolveRelativeAssetPath resolves relative refs and skips external URLs', () => {
  assert.equal(
    resolveRelativeAssetPath('index.html', './assets/main.js?v=2'),
    'assets/main.js'
  );
  assert.equal(
    resolveRelativeAssetPath('assets/main.css', '../textures/wall.png'),
    'textures/wall.png'
  );
  assert.equal(resolveRelativeAssetPath('index.html', 'https://cdn.example/a.js'), null);
  assert.equal(resolveRelativeAssetPath('index.html', 'data:image/png;base64,abc'), null);
});

test('HTML, CSS, and JS rewriters map relative paths to Blob URLs', () => {
  const urls = new Map<string, string>([
    ['assets/main.css', 'blob:css'],
    ['assets/app.js', 'blob:js'],
    ['assets/chunk.js', 'blob:chunk'],
    ['textures/grid.png', 'blob:grid'],
  ]);

  const html = rewriteAssetReferencesInHtml(
    '<link rel="stylesheet" href="./assets/main.css"><script type="module" src="assets/app.js"></script><style>body{background:url("./textures/grid.png")}</style>',
    'index.html',
    urls
  );
  assert.ok(html.includes('href="blob:css"'));
  assert.ok(html.includes('src="blob:js"'));
  assert.ok(html.includes('url("blob:grid")'));

  const css = rewriteAssetReferencesInCss(
    '.bg { background-image: url(../textures/grid.png); }',
    'assets/main.css',
    urls
  );
  assert.ok(css.includes('url(blob:grid)'));

  const js = rewriteAssetReferencesInJs(
    'import { init } from "./chunk.js"; const tex = "textures/grid.png";',
    'assets/app.js',
    urls
  );
  assert.ok(js.includes('from "blob:chunk"'));
  assert.ok(js.includes('"blob:grid"'));
});

test('humanizeFolderName, formatBytes, and guessMimeType format values cleanly', () => {
  assert.equal(humanizeFolderName('cyber_drift-2026.zip'), 'Cyber Drift 2026');
  assert.equal(formatBytes(0), '0 KB');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(2.5 * 1024 * 1024), '2.50 MB');
  assert.equal(guessMimeType('game.wasm'), 'application/wasm');
  assert.equal(guessMimeType('assets/main.mjs'), 'application/javascript; charset=utf-8');
});

test('inspectIndexHtmlForSourceWarning detects .tsx, .ts, and /src/main references', () => {
  assert.ok(
    inspectIndexHtmlForSourceWarning('<script type="module" src="/src/main.tsx"></script>')
  );
  assert.ok(
    inspectIndexHtmlForSourceWarning('<script type="module" src="./entry.ts"></script>')
  );
  assert.ok(
    inspectIndexHtmlForSourceWarning('<script type="module" src="/src/main.jsx"></script>')
  );
  assert.equal(
    inspectIndexHtmlForSourceWarning('<script type="module" src="/assets/index-abc123.js"></script>'),
    null
  );
});

test('stripIntegrityAndCrossorigin removes crossorigin and integrity from script/link tags', () => {
  const input =
    '<link rel="stylesheet" crossorigin href="/assets/app.css" integrity="sha384-xyz"><script type="module" crossorigin="anonymous" integrity="sha256-abc" src="/assets/app.js"></script>';
  const output = stripIntegrityAndCrossorigin(input);
  assert.equal(output.includes('crossorigin'), false);
  assert.equal(output.includes('integrity'), false);
  assert.ok(output.includes('href="/assets/app.css"'));
  assert.ok(output.includes('src="/assets/app.js"'));
});

test('rewriteAssetReferencesInHtml handles root-relative /assets/... and strips crossorigin/integrity', () => {
  const urls = new Map<string, string>([
    ['assets/app.css', 'blob:css'],
    ['assets/app.js', 'blob:js'],
    ['assets/bg.png', 'blob:bg'],
  ]);
  const html = rewriteAssetReferencesInHtml(
    '<link rel="stylesheet" crossorigin href="/assets/app.css"><script type="module" crossorigin integrity="sha384-1" src="/assets/app.js"></script><div style="background:url(\'/assets/bg.png\')"></div>',
    'index.html',
    urls
  );
  assert.equal(html.includes('crossorigin'), false);
  assert.equal(html.includes('integrity'), false);
  assert.ok(html.includes('href="blob:css"'));
  assert.ok(html.includes('src="blob:js"'));
  assert.ok(html.includes("url('blob:bg')"));
});

test('buildAssetMapDictionary and injectRuntimeShim place shim at top of <head> with all path variants', () => {
  const canonical = new Map<string, string>([
    ['assets/model.glb', 'blob:model'],
  ]);
  const map = buildAssetMapDictionary(canonical);
  assert.equal(map['assets/model.glb'], 'blob:model');
  assert.equal(map['./assets/model.glb'], 'blob:model');
  assert.equal(map['/assets/model.glb'], 'blob:model');

  const html = injectRuntimeShim(
    '<!doctype html><html><head><title>Test</title></head><body></body></html>',
    map
  );
  const headIdx = html.indexOf('<head>');
  const shimIdx = html.indexOf('window.__ASSET_MAP__');
  const titleIdx = html.indexOf('<title>Test</title>');
  assert.ok(headIdx !== -1 && shimIdx > headIdx && shimIdx < titleIdx);
  assert.ok(html.includes('XMLHttpRequest.prototype.open'));
  assert.ok(html.includes('window.fetch'));
  assert.ok(html.includes('window.onerror'));
  assert.ok(html.includes('window.onunhandledrejection'));
});

test('rewriteAssetReferencesInJs leaves concatenated base-path strings untouched for runtime shim', () => {
  const urls = new Map<string, string>([
    ['assets/data.json', 'blob:data'],
    ['assets/stats.json', 'blob:stats'],
  ]);
  const js = 'fetch("/" + "assets/data.json"); x.open("GET", "./" + "assets/stats.json");';
  const output = rewriteAssetReferencesInJs(js, 'assets/index.js', urls);
  assert.equal(output, js);
});

test('injected runtime shim script has valid JavaScript syntax', () => {
  const html = injectRuntimeShim('<head></head>', {
    'assets/model.glb': 'blob:model',
    './assets/model.glb': 'blob:model',
    '/assets/model.glb': 'blob:model',
  });
  const match = html.match(/<script[^>]*>([\s\S]*?)<\/script>/i);
  assert.ok(match && match[1]);
  // Throws SyntaxError if any template-literal regex escaping breaks
  assert.doesNotThrow(() => new Function(match[1]));
});
