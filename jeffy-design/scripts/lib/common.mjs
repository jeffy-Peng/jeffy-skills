// Jeffy Design v3.0 — Shared Runtime, SSOT Design Loader, OKLCH Brand Engine & Safe CLI
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const VERSION = '3.0.0';
export const SKILL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export function assertNodeVersion() {
  const major = Number(process.versions.node.split('.')[0]);
  if (!Number.isFinite(major) || major < 18) {
    throw new Error(`Node.js 18+ required (current: ${process.versions.node})`);
  }
}

/* ---------------- Declarative Schema CLI Parser ---------------- */
export function parseCli(argv, schema = {}) {
  const flags = {};
  const positional = [];
  for (const [k, def] of Object.entries(schema)) {
    if (def.default !== undefined) flags[k] = def.default;
  }

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--') {
      positional.push(...argv.slice(i + 1));
      break;
    }
    if (!arg.startsWith('--') || arg === '--') {
      positional.push(arg);
      continue;
    }
    const eqIdx = arg.indexOf('=');
    const rawKey = eqIdx >= 0 ? arg.slice(2, eqIdx) : arg.slice(2);
    const def = schema[rawKey];
    if (!def) {
      throw new Error(`Unknown CLI flag: --${rawKey}`);
    }
    if (def.type === 'boolean') {
      if (eqIdx >= 0) {
        const v = arg.slice(eqIdx + 1).toLowerCase();
        flags[rawKey] = v === 'true' || v === '1' || v === 'yes';
      } else {
        flags[rawKey] = true;
      }
      continue;
    }
    let val;
    if (eqIdx >= 0) {
      val = arg.slice(eqIdx + 1);
    } else {
      if (i + 1 >= argv.length) throw new Error(`Missing value for --${rawKey}`);
      val = argv[++i];
    }
    if (def.type === 'number') {
      const n = Number(val);
      if (!Number.isFinite(n)) throw new Error(`Invalid number for --${rawKey}: ${val}`);
      if (def.min !== undefined && n < def.min) throw new Error(`--${rawKey} must be >= ${def.min}`);
      if (def.max !== undefined && n > def.max) throw new Error(`--${rawKey} must be <= ${def.max}`);
      flags[rawKey] = n;
    } else {
      flags[rawKey] = val;
    }
  }
  return { flags, positional };
}

/* ---------------- Atomic File Write (Windows lock-safe) ---------------- */
export function writeFileAtomic(targetPath, content) {
  const abs = path.resolve(targetPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const tmp = `${abs}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, content, typeof content === 'string' ? 'utf8' : undefined);
  let lastErr;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      fs.renameSync(tmp, abs);
      return;
    } catch (err) {
      lastErr = err;
      if (err && (err.code === 'EPERM' || err.code === 'EBUSY' || err.code === 'EACCES')) {
        const until = Date.now() + 60 * (attempt + 1);
        while (Date.now() < until) { /* short sync backoff */ }
        continue;
      }
      break;
    }
  }
  try { fs.unlinkSync(tmp); } catch {}
  throw new Error(`无法写入目标文件 ${abs}（请确认该文件未被 PDF/浏览器/编辑器占用）：${lastErr?.message || lastErr}`);
}

/* ---------------- Color Math: WCAG 2.1 + OKLCH ---------------- */
export function hexToRgb(hex) {
  const clean = String(hex || '').trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

export function rgbToHex([r, g, b]) {
  const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
}

function srgbToLinear(c) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function linearToSrgb(v) {
  const clamped = Math.max(0, Math.min(1, v));
  return clamped <= 0.0031308 ? clamped * 12.92 * 255 : (1.055 * Math.pow(clamped, 1 / 2.4) - 0.055) * 255;
}

export function relativeLuminance(rgb) {
  const [r, g, b] = rgb.map(srgbToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA, hexB) {
  const a = Array.isArray(hexA) ? hexA : hexToRgb(hexA);
  const b = Array.isArray(hexB) ? hexB : hexToRgb(hexB);
  if (!a || !b) return 0;
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function mixSrgb(hexFg, pct, hexBg) {
  const a = Array.isArray(hexFg) ? hexFg : hexToRgb(hexFg);
  const b = Array.isArray(hexBg) ? hexBg : hexToRgb(hexBg);
  if (!a || !b) return null;
  const p = pct / 100;
  return [
    a[0] * p + b[0] * (1 - p),
    a[1] * p + b[1] * (1 - p),
    a[2] * p + b[2] * (1 - p),
  ];
}

export function rgbToOklch(rgb) {
  const [r, g, b] = rgb.map(srgbToLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  const C = Math.hypot(A, B);
  const H = (Math.atan2(B, A) * 180 / Math.PI + 360) % 360;
  return { L, C, H };
}

export function oklchToRgb({ L, C, H }) {
  const rad = (H * Math.PI) / 180;
  const A = C * Math.cos(rad);
  const B = C * Math.sin(rad);
  const l_ = L + 0.3963377774 * A + 0.2158037573 * B;
  const m_ = L - 0.1055613458 * A - 0.0638541728 * B;
  const s_ = L - 0.0894841775 * A - 1.2914855480 * B;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  const r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const b = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  return [linearToSrgb(r), linearToSrgb(g), linearToSrgb(b)];
}

/**
 * OKLCH 4-tuple brand derivation — prevents Meituan-yellow / Alipay-blue contrast failures
 */
export function deriveBrandOverride(brandHex, polarity = 'light', bgHex = '#FFFFFF', surfaceHex = '#F6F7F9') {
  const rgb = hexToRgb(brandHex);
  if (!rgb) throw new Error(`Invalid brand hex color: ${brandHex}`);
  const base = rgbToOklch(rgb);

  // 1. --accent-fill & --accent-fg: ensure fill has >= 4.5:1 against either #FFFFFF or #141413
  let fillHex = rgbToHex(rgb);
  let fgHex = '#FFFFFF';
  const crWhite = contrastRatio(fillHex, '#FFFFFF');
  const crDark = contrastRatio(fillHex, '#141413');
  if (Math.max(crWhite, crDark) >= 4.5) {
    fgHex = crWhite >= crDark ? '#FFFFFF' : '#141413';
  } else {
    // Death zone (e.g., #1677FF): nudge L down until white text >= 4.6:1
    let lo = 0.25, hi = base.L;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      const cand = rgbToHex(oklchToRgb({ L: mid, C: base.C, H: base.H }));
      if (contrastRatio(cand, '#FFFFFF') >= 4.6) lo = mid;
      else hi = mid;
    }
    fillHex = rgbToHex(oklchToRgb({ L: lo, C: base.C, H: base.H }));
    fgHex = '#FFFFFF';
  }

  // 2. --accent-ink: readable text color on BOTH bgHex and surfaceHex (>= 4.8:1)
  let inkHex = fillHex;
  const needsDarkInk = polarity !== 'dark';
  const minCr = h => Math.min(contrastRatio(h, bgHex), contrastRatio(h, surfaceHex));
  if (minCr(inkHex) < 4.8) {
    let lo = needsDarkInk ? 0.20 : base.L;
    let hi = needsDarkInk ? base.L : 0.92;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      const cand = rgbToHex(oklchToRgb({ L: mid, C: Math.min(base.C, 0.22), H: base.H }));
      if (minCr(cand) >= 4.8) {
        if (needsDarkInk) lo = mid; else hi = mid;
      } else {
        if (needsDarkInk) hi = mid; else lo = mid;
      }
    }
    inkHex = rgbToHex(oklchToRgb({ L: needsDarkInk ? lo : hi, C: Math.min(base.C, 0.22), H: base.H }));
  }

  // 3. --accent-hover: slightly darker/lighter than fill
  const hoverL = needsDarkInk ? Math.max(0.18, rgbToOklch(hexToRgb(fillHex)).L - 0.06)
                              : Math.min(0.92, rgbToOklch(hexToRgb(fillHex)).L + 0.06);
  const hoverHex = rgbToHex(oklchToRgb({ L: hoverL, C: base.C, H: base.H }));

  return {
    accent: inkHex,
    accentInk: inkHex,
    accentFill: fillHex,
    accentFg: fgHex,
    accentHover: hoverHex,
  };
}

/* ---------------- YAML Frontmatter & SSOT DESIGN.md Loader ---------------- */
export function parseSimpleYaml(text) {
  const out = {};
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  let curArrayKey = null;
  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, '').trimEnd();
    if (!line.trim()) continue;
    if (/^\s*-\s+/.test(line) && curArrayKey) {
      const item = line.replace(/^\s*-\s+/, '').trim().replace(/^["']|["']$/g, '');
      out[curArrayKey].push(item);
      continue;
    }
    curArrayKey = null;
    const m = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1];
    const val = m[2].trim();
    if (!val) {
      out[key] = [];
      curArrayKey = key;
    } else if (val.startsWith('[') && val.endsWith(']')) {
      const inner = val.slice(1, -1).trim();
      out[key] = inner ? inner.split(',').map(s => {
        const t = s.trim().replace(/^["']|["']$/g, '');
        return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : t;
      }) : [];
    } else if (val === 'true' || val === 'false') {
      out[key] = val === 'true';
    } else if (/^-?\d+(\.\d+)?$/.test(val)) {
      out[key] = Number(val);
    } else {
      out[key] = val.replace(/^["']|["']$/g, '');
    }
  }
  return out;
}

export function listBuiltinDesigns(skillRoot = SKILL_ROOT) {
  const dir = path.join(skillRoot, 'designs');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter(d => d.isDirectory() && fs.existsSync(path.join(dir, d.name, 'DESIGN.md')))
    .map(d => d.name)
    .sort();
}

export function loadDesign(designNameOrPath, { skillRoot = SKILL_ROOT, isFilePath = false } = {}) {
  let designPath;
  if (isFilePath) {
    designPath = path.resolve(designNameOrPath);
  } else {
    const name = String(designNameOrPath || 'apple').toLowerCase().trim();
    if (!/^[a-z0-9_-]+$/.test(name)) {
      throw new Error(`Invalid design name "${designNameOrPath}" (only [a-z0-9_-] allowed)`);
    }
    designPath = path.join(skillRoot, 'designs', name, 'DESIGN.md');
  }
  if (!fs.existsSync(designPath)) {
    throw new Error(`Design file not found: ${designPath}`);
  }
  const md = fs.readFileSync(designPath, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');

  // Parse YAML frontmatter
  let meta = {};
  const fmMatch = md.match(/^---\n([\s\S]*?)\n---/);
  if (fmMatch) {
    meta = parseSimpleYaml(fmMatch[1]);
  }

  // Extract ONLY CSS blocks containing :root or .t-hero (avoid example snippets)
  const cssBlocks = [...md.matchAll(/```css\n([\s\S]*?)```/g)]
    .map(m => m[1].trim())
    .filter(b => /:root\b/.test(b) || /\.t-hero\b/.test(b));
  if (cssBlocks.length === 0) {
    throw new Error(`No :root or typography CSS block found in ${designPath}`);
  }

  // Extract seed CSS variable values from :root block
  const seedVars = {};
  for (const block of cssBlocks) {
    for (const m of block.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
      seedVars[m[1]] = m[2].trim();
    }
  }

  // Extract ALL font <link> tags (from frontmatter fonts[] or HTML blocks)
  const fontLinks = [];
  if (Array.isArray(meta.fonts)) {
    for (const url of meta.fonts) {
      if (/^https:\/\//.test(url)) {
        fontLinks.push(`<link rel="stylesheet" href="${url}" />`);
      }
    }
  }
  if (fontLinks.length === 0) {
    for (const m of md.matchAll(/<link\s+[^>]*href=["'](https:\/\/[^"']+)["'][^>]*\/?>/gi)) {
      fontLinks.push(`<link rel="stylesheet" href="${m[1]}" />`);
    }
  }

  // Tier-2 automatic derivation (fills defaults without overriding explicit theme definitions)
  const polarity = meta.polarity || 'light';
  const slidePad = meta.slidePad || '36px 48px 32px';
  const tier2Defaults = {
    '--slide-pad': slidePad,
    '--surface-elevated': polarity === 'dark'
      ? 'color-mix(in srgb, var(--fg) 5%, var(--surface))'
      : 'color-mix(in srgb, var(--bg) 50%, var(--surface))',
    '--accent-ink': 'var(--accent)',
    '--accent-fill': seedVars['--accent-solid'] ? 'var(--accent-solid)' : 'var(--accent)',
    '--accent-hover': 'color-mix(in srgb, var(--accent) 85%, var(--fg))',
    '--scrim-dark': 'rgba(11, 12, 14, 0.84)',
    '--on-scrim': '#FAF9F5',
    '--backdrop': 'rgba(11, 12, 14, 0.68)',
    '--bg-hover': 'color-mix(in srgb, var(--fg) 6%, var(--surface))',
    '--bg-active': 'color-mix(in srgb, var(--fg) 10%, var(--surface))',
    '--focus-ring': 'color-mix(in srgb, var(--accent) 45%, transparent)',
    '--disabled-bg': 'color-mix(in srgb, var(--fg) 6%, var(--bg))',
    '--disabled-fg': 'color-mix(in srgb, var(--fg) 38%, var(--bg))',
  };

  const derivedLines = [];
  for (const [k, v] of Object.entries(tier2Defaults)) {
    if (!(k in seedVars)) derivedLines.push(`  ${k}: ${v};`);
  }
  const tier2Css = derivedLines.length ? `:root {\n${derivedLines.join('\n')}\n}` : '';

  const fullCss = [cssBlocks[0], tier2Css, ...cssBlocks.slice(1)].filter(Boolean).join('\n\n');
  if (/<\/style\b/i.test(fullCss)) {
    throw new Error(`Unsafe </style> sequence detected in ${designPath}`);
  }

  const sizes = Array.isArray(meta.sizes) && meta.sizes.length
    ? meta.sizes.map(Number).filter(n => Number.isFinite(n) && n > 0)
    : [11, 12, 14, 16, 20, 28, 44, 60];

  return {
    id: meta.id || path.basename(path.dirname(designPath)),
    path: designPath,
    meta,
    polarity,
    sizes,
    slidePad,
    coverScale: Array.isArray(meta.coverScale) ? meta.coverScale : [1.0, 1.75],
    seedVars,
    fontLinks,
    css: fullCss,
  };
}

/* ---------------- Pure Node.js Playwright Launcher + Strict Network ---------------- */
let _pwCache = null;
async function getPlaywright() {
  if (_pwCache) return _pwCache;
  try {
    _pwCache = await import('playwright-core');
    return _pwCache;
  } catch {
    try {
      _pwCache = await import('playwright');
      return _pwCache;
    } catch {
      throw new Error(
        'Missing playwright-core. Run `npm install` inside jeffy-design/ (uses your local Edge/Chrome, zero browser download needed).'
      );
    }
  }
}

export async function launchBrowser() {
  const pw = await getPlaywright();
  const isLinuxRoot = process.platform === 'linux' && typeof process.getuid === 'function' && process.getuid() === 0;
  const baseArgs = isLinuxRoot ? ['--no-sandbox', '--disable-setuid-sandbox'] : [];

  // Try system Edge / Chrome first (zero 160MB download!), then bundled Chromium
  const channels = process.platform === 'win32'
    ? ['msedge', 'chrome', undefined]
    : ['chrome', 'msedge', undefined];

  let lastErr;
  for (const channel of channels) {
    try {
      const opts = { headless: true, args: baseArgs };
      if (channel) opts.channel = channel;
      const browser = await pw.chromium.launch(opts);
      return browser;
    } catch (err) {
      lastErr = err;
    }
  }
  throw new Error(`Unable to launch Chromium/Edge/Chrome: ${lastErr?.message || lastErr}`);
}

/**
 * Strict Network Policy + All-or-Nothing Atomic Font Fallback (max 3s total font budget, never timeout=0)
 */
export async function attachStrictNetwork(page, { baseDir, offline = false, fontBudgetMs = 3000 } = {}) {
  const state = {
    fontFallback: false,
    blockedRequests: [],
    fontStartTs: null,
  };
  const resolvedBase = baseDir ? path.resolve(baseDir) : null;
  const FONT_HOSTS = new Set(['fonts.googleapis.com', 'fonts.gstatic.com']);

  await page.route('**/*', async (route) => {
    const urlStr = route.request().url();
    if (urlStr.startsWith('data:') || urlStr.startsWith('blob:')) {
      return route.continue();
    }
    if (urlStr.startsWith('file://')) {
      if (!resolvedBase) return route.continue();
      try {
        const reqPath = path.resolve(fileURLToPath(urlStr));
        const rel = path.relative(resolvedBase, reqPath);
        if (!rel.startsWith('..') && !path.isAbsolute(rel)) {
          return route.continue();
        }
      } catch {}
      state.blockedRequests.push(urlStr);
      return route.abort('accessdenied');
    }

    let parsed;
    try { parsed = new URL(urlStr); } catch { return route.abort(); }

    // Google Fonts: atomic all-or-nothing 3s budget
    if (FONT_HOSTS.has(parsed.hostname)) {
      if (offline || state.fontFallback) {
        state.fontFallback = true;
        return route.abort();
      }
      if (!state.fontStartTs) state.fontStartTs = Date.now();
      const remaining = fontBudgetMs - (Date.now() - state.fontStartTs);
      if (remaining < 200) {
        // NEVER pass timeout=0 to Playwright (0 means infinite!)
        state.fontFallback = true;
        return route.abort();
      }
      try {
        const resp = await route.fetch({ timeout: remaining });
        const ct = (resp.headers()['content-type'] || '').toLowerCase();
        if (!resp.ok() || (!ct.includes('text/css') && !ct.includes('font/') && !ct.includes('application/octet-stream'))) {
          state.fontFallback = true;
          return route.abort();
        }
        return route.fulfill({ response: resp });
      } catch {
        state.fontFallback = true;
        return route.abort();
      }
    }

    // Strict Network Policy: block all other external requests (prevents SSRF / data exfil)
    state.blockedRequests.push(urlStr);
    return route.abort('blockedbyclient');
  });

  // Always dismiss blocking JS dialogs
  page.on('dialog', d => d.dismiss().catch(() => {}));

  return state;
}

export function toFileUrl(filePath) {
  return pathToFileURL(path.resolve(filePath)).href;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeJsonForScript(obj) {
  return JSON.stringify(obj, null, 2).replace(/</g, '\\u003c').replace(/-->/g, '--\\u003e');
}
