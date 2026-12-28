import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = process.cwd();
const distDir = path.join(root, 'dist');

assert.ok(fs.existsSync(distDir), 'dist/ must exist. Run `npm run build` first.');

// 1. Verify strict CSP in built index.html (C-04, NFR-04)
const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
assert.match(html, /http-equiv="Content-Security-Policy"/i, 'Missing CSP meta tag in index.html');
assert.match(html, /default-src 'self'/, 'CSP must set default-src self');
assert.match(html, /connect-src 'self'/, 'CSP must restrict connect-src to self');
assert.match(
  html,
  /script-src 'self' 'wasm-unsafe-eval'/,
  'CSP must allow wasm-unsafe-eval for yoga-layout WASM inside @react-pdf/renderer',
);
assert.doesNotMatch(html, /'unsafe-eval'/, 'CSP must NOT allow JS unsafe-eval');
assert.match(html, /\/ju-cover-page\//, 'Built index.html must use GitHub Pages subpath');

// 2. Verify Workbox SW, manifest, and SEO assets exist (NFR-03)
assert.ok(fs.existsSync(path.join(distDir, 'sw.js')), 'Missing Workbox sw.js');
assert.ok(
  fs.existsSync(path.join(distDir, 'manifest.webmanifest')),
  'Missing manifest.webmanifest',
);
assert.ok(fs.existsSync(path.join(distDir, 'sitemap.xml')), 'Missing sitemap.xml');
assert.ok(fs.existsSync(path.join(distDir, 'robots.txt')), 'Missing robots.txt');
assert.ok(fs.existsSync(path.join(distDir, 'og-image.png')), 'Missing og-image.png');
assert.ok(fs.existsSync(path.join(distDir, 'favicon.ico')), 'Missing favicon.ico');
assert.ok(fs.existsSync(path.join(distDir, 'favicon-48x48.png')), 'Missing favicon-48x48.png');
assert.ok(fs.existsSync(path.join(distDir, 'favicon-96x96.png')), 'Missing favicon-96x96.png');
assert.ok(
  fs.existsSync(path.join(distDir, 'apple-touch-icon.png')),
  'Missing apple-touch-icon.png',
);
assert.ok(fs.existsSync(path.join(distDir, 'icon-192.png')), 'Missing icon-192.png');
assert.ok(fs.existsSync(path.join(distDir, 'icon-512.png')), 'Missing icon-512.png');
assert.match(
  html,
  /rel="canonical"\s+href="https:\/\/sufal6785\.github\.io\/ju-cover-page\/"/,
  'Missing canonical URL',
);
assert.match(html, /property="og:title"/, 'Missing og:title');
assert.match(html, /property="og:image"/, 'Missing og:image');
assert.match(html, /name="twitter:card"/, 'Missing twitter:card');
const ldBlocks = Array.from(
  html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
).map((m) => JSON.parse(m[1]));
assert.ok(
  ldBlocks.some((b) => b['@type'] === 'WebApplication'),
  'Missing WebApplication JSON-LD structured data',
);
assert.ok(
  ldBlocks.some((b) => b['@type'] === 'WebSite' && b.name === 'JU Cover Page Generator'),
  'Missing WebSite JSON-LD structured data for Google site name',
);

// 3. Scan initial app assets for forbidden trackers/CDNs/external origins (TC-BUG-06)
const assetsDir = path.join(distDir, 'assets');
const assetFiles = fs.readdirSync(assetsDir);
const forbiddenPatterns = [
  /umami/i,
  /googlesyndication/i,
  /googletagmanager/i,
  /fonts\.googleapis\.com/i,
  /fonts\.gstatic\.com/i,
  /tesseract/i,
  /cdn\.jsdelivr\.net/i,
  /unpkg\.com/i,
  /localhost:8787/i,
  /api\.nabilsnigdho\.dev/i,
];

let initialGzipBytes = 0;
let foundDisclaimer = false;

for (const file of assetFiles) {
  const fullPath = path.join(assetsDir, file);
  const content = fs.readFileSync(fullPath, 'utf8');
  const isInitial = file.startsWith('index-') && (file.endsWith('.js') || file.endsWith('.css'));

  if (isInitial) {
    initialGzipBytes += zlib.gzipSync(fs.readFileSync(fullPath), { level: 9 }).length;
    if (content.includes('Unofficial student-built tool')) {
      foundDisclaimer = true;
    }
  }

  for (const pattern of forbiddenPatterns) {
    assert.doesNotMatch(content, pattern, `Forbidden pattern ${pattern} found in ${file}`);
  }
}

assert.ok(foundDisclaimer, 'Missing persistent unofficial disclaimer (C-06) in built app bundle');
assert.ok(
  initialGzipBytes <= 250 * 1024,
  `Initial JS+CSS gzipped (${(initialGzipBytes / 1024).toFixed(1)} KB) exceeds NFR-01 250 KB budget`,
);

// 4. Static security check on src/ (zero innerHTML, eval, alert/confirm)
function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(p);
  }
  return out;
}

const unsafeSrcPatterns = [
  /dangerouslySetInnerHTML/,
  /\.innerHTML\s*=/,
  /\beval\s*\(/,
  /\bnew\s+Function\s*\(/,
  /\bwindow\.alert\s*\(/,
  /\bwindow\.confirm\s*\(/,
];

for (const srcFile of walk(path.join(root, 'src'))) {
  const text = fs.readFileSync(srcFile, 'utf8');
  for (const pat of unsafeSrcPatterns) {
    assert.doesNotMatch(
      text,
      pat,
      `Unsafe pattern ${pat} found in ${path.relative(root, srcFile)}`,
    );
  }
}

console.log(
  `PASS: CSP, zero-tracker/CDN scan, unofficial disclaimer, offline SW, static safety, and initial gzip budget (${(initialGzipBytes / 1024).toFixed(1)} KB <= 250 KB).`,
);
