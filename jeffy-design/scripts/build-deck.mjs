#!/usr/bin/env node
/**
 * Jeffy Design v3.0 — Deterministic & Safe Deck Assembler (build-deck.mjs)
 * - Single-pass template replacement (zero $'/$& corruption, zero chained hijack)
 * - SSOT YAML Frontmatter design loader + OKLCH safe brand override
 * - Safe SVG <defs> ID isolation, local image Base64 inliner, --only subset sync, --clean-client, --unpack
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  SKILL_ROOT,
  assertNodeVersion,
  deriveBrandOverride,
  escapeHtml,
  loadDesign,
  parseCli,
  safeJsonForScript,
  writeFileAtomic,
} from './lib/common.mjs';
import { precompileChartsInHtml } from './chart-gen.mjs';

const CLI_SCHEMA = {
  design: { type: 'string' },
  'design-file': { type: 'string' },
  slides: { type: 'string' },
  out: { type: 'string' },
  manifest: { type: 'string' },
  css: { type: 'string' },
  title: { type: 'string' },
  only: { type: 'string' },
  brand: { type: 'string' },
  'brand-json': { type: 'string' },
  offline: { type: 'boolean', default: false },
  'clean-client': { type: 'boolean', default: false },
  'inline-local-images': { type: 'boolean', default: false },
  unpack: { type: 'string' },
  force: { type: 'boolean', default: false },
};

const RESERVED_IDS = new Set(['stage', 'counter', 'deckBar', 'notesDrawer', 'notesBody', 'scriptModal', 'overviewModal', 'jeffy-manifest']);

function validateSlideFragment(html, fileName) {
  const secOpen = (html.match(/<section\b/gi) || []).length;
  const secClose = (html.match(/<\/section>/gi) || []).length;
  if (secOpen !== secClose) {
    throw new Error(`Unbalanced <section> tags in ${fileName} (open=${secOpen}, close=${secClose})`);
  }
  const svgOpen = (html.match(/<svg\b/gi) || []).length;
  const svgClose = (html.match(/<\/svg>/gi) || []).length;
  if (svgOpen !== svgClose) {
    throw new Error(`Unbalanced <svg> tags in ${fileName} (open=${svgOpen}, close=${svgClose})`);
  }
  for (const m of html.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)) {
    if (RESERVED_IDS.has(m[1])) {
      throw new Error(`Reserved shell ID "${m[1]}" used inside slide ${fileName}`);
    }
  }
}

/** Prefix SVG graphic definition IDs safely using exact Set lookup (never turns g10 into s1_g10 via g1) */
function scopeSvgIds(html, prefix) {
  return html.replace(/<svg\b[\s\S]*?<\/svg>/gi, (svgBlock) => {
    const ids = new Set();
    for (const m of svgBlock.matchAll(/<(?:linearGradient|radialGradient|pattern|clipPath|mask|marker|filter|symbol)\b[^>]*\bid\s*=\s*["']([^"']+)["']/gi)) {
      if (!m[1].startsWith(prefix)) ids.add(m[1]);
    }
    if (!ids.size) return svgBlock;
    return svgBlock
      .replace(/\bid\s*=\s*(["'])([^"']+)\1/gi, (m, q, id) => ids.has(id) ? `id=${q}${prefix}${id}${q}` : m)
      .replace(/url\(\s*(['"]?)#([^\s)'"]+)\1\s*\)/gi, (m, q, id) => ids.has(id) ? `url(#${prefix}${id})` : m)
      .replace(/\b((?:xlink:)?href)\s*=\s*(["'])#([^"']+)\2/gi, (m, attr, q, id) => ids.has(id) ? `${attr}=${q}#${prefix}${id}${q}` : m)
      .replace(/\b(aria-labelledby|aria-describedby)\s*=\s*(["'])([^"']+)\2/gi, (m, attr, q, val) => {
        const mapped = val.split(/\s+/).map(t => ids.has(t) ? `${prefix}${t}` : t).join(' ');
        return `${attr}=${q}${mapped}${q}`;
      });
  });
}

function detectImageMime(buf, ext) {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) return 'image/png';
  if (buf.length >= 3 && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return 'image/jpeg';
  if (buf.length >= 12 && buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  if (ext === '.svg' && /^\s*(?:<\?xml[\s\S]*?\?>\s*)?<svg\b/i.test(buf.toString('utf8'))) return 'image/svg+xml';
  return null;
}

/** Secure local-only image Base64 inliner (zero HTTP SSRF, realpath prefix locked to baseDir, magic-byte checked) */
function inlineLocalImages(html, baseDir) {
  const realBase = fs.realpathSync(baseDir);
  return html.replace(/(<img\b[^>]*\bsrc\s*=\s*)(["'])([^"']+)\2/gi, (full, pre, q, src) => {
    if (/^(data:|blob:|https?:|\/\/)/i.test(src.trim())) return full;
    const candidate = path.resolve(realBase, src);
    if (!fs.existsSync(candidate)) throw new Error(`Local image not found for inlining: ${src}`);
    const realFile = fs.realpathSync(candidate);
    const rel = path.relative(realBase, realFile);
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
      throw new Error(`Security blocked: local image "${src}" escapes slides directory`);
    }
    const buf = fs.readFileSync(realFile);
    if (buf.length > 2 * 1024 * 1024) {
      throw new Error(`Local image "${src}" exceeds 2MB inline limit (${(buf.length / 1024 / 1024).toFixed(2)}MB)`);
    }
    if (buf.length > 500 * 1024) {
      console.warn(`WARN: large inline image "${src}" (${Math.round(buf.length / 1024)}KB); consider compressing.`);
    }
    const mime = detectImageMime(buf, path.extname(realFile).toLowerCase());
    if (!mime) throw new Error(`Security blocked: "${src}" is not a valid PNG/JPEG/WebP/SVG image`);
    return `${pre}${q}data:${mime};base64,${buf.toString('base64')}${q}`;
  });
}

/** Safe --unpack using nested <section> depth scanner (never trusts HTML comments for filenames) */
function unpackDeck(htmlPath, targetDir, force) {
  const absHtml = path.resolve(htmlPath);
  const absDir = path.resolve(targetDir);
  if (!fs.existsSync(absHtml)) throw new Error(`Input HTML not found: ${absHtml}`);
  if (fs.existsSync(absDir) && fs.readdirSync(absDir).length > 0 && !force) {
    throw new Error(`Target unpack directory is not empty: ${absDir} (pass --force to overwrite)`);
  }
  fs.mkdirSync(absDir, { recursive: true });
  const raw = fs.readFileSync(absHtml, 'utf8');

  // Extract #jeffy-manifest
  const mm = raw.match(/<script\b[^>]*\bid=["']jeffy-manifest["'][^>]*>([\s\S]*?)<\/script>/i);
  if (mm) writeFileAtomic(path.join(absDir, 'manifest.json'), mm[1].trim() + '\n');

  // Extract custom CSS between markers
  const cm = raw.match(/<!--\s*@jeffy:custom-css:start\s*-->[\s\S]*?<style[^>]*>([\s\S]*?)<\/style>[\s\S]*?<!--\s*@jeffy:custom-css:end\s*-->/i);
  if (cm && cm[1].trim()) writeFileAtomic(path.join(absDir, 'extra.css'), cm[1].trim() + '\n');

  // Nested <section> scanner for top-level .slide sections
  const slidesDir = path.join(absDir, 'slides');
  fs.mkdirSync(slidesDir, { recursive: true });
  const tagRe = /<(\/?)section\b[^>]*>/gi;
  let depth = 0, startIdx = -1, slideCount = 0;
  for (const m of raw.matchAll(tagRe)) {
    const isClose = m[1] === '/';
    if (!isClose) {
      if (depth === 0 && /\bclass\s*=\s*["'][^"']*\bslide\b/.test(m[0])) {
        startIdx = m.index;
        depth = 1;
      } else if (depth > 0) {
        depth++;
      }
    } else if (depth > 0) {
      depth--;
      if (depth === 0 && startIdx >= 0) {
        const frag = raw.slice(startIdx, m.index + m[0].length);
        slideCount++;
        const name = `p${String(slideCount).padStart(2, '0')}.html`;
        writeFileAtomic(path.join(slidesDir, name), frag + '\n');
        startIdx = -1;
      }
    }
  }
  console.log(`UNPACKED: ${slideCount} slide(s) -> ${absDir}`);
}

function main() {
  assertNodeVersion();
  const { flags } = parseCli(process.argv.slice(2), CLI_SCHEMA);

  if (flags.unpack) {
    if (!flags.out) throw new Error('Usage: node build-deck.mjs --unpack <deck.html> --out <dir> [--force]');
    unpackDeck(flags.unpack, flags.out, flags.force);
    return;
  }

  if (!flags.slides || !flags.out) {
    throw new Error('Usage: node build-deck.mjs --design <style> --slides <dir> --out <file.html> [--manifest <file>] [--css <file>] [--only p01,p03] [--brand "#HEX"] [--clean-client] [--offline]');
  }

  const absSlidesDir = path.resolve(flags.slides);
  const absOut = path.resolve(flags.out);
  if (!fs.existsSync(absSlidesDir) || !fs.statSync(absSlidesDir).isDirectory()) {
    throw new Error(`Slides directory not found: ${absSlidesDir}`);
  }
  if (fs.existsSync(absOut) && fs.statSync(absOut).isDirectory()) {
    throw new Error(`--out points to a directory, not a file: ${absOut}`);
  }

  // Load manifest first (strict: error if --manifest passed but missing/invalid!)
  let manifestJson = {};
  if (flags.manifest) {
    const absManifest = path.resolve(flags.manifest);
    if (!fs.existsSync(absManifest)) throw new Error(`Manifest file not found: ${absManifest}`);
    const parsed = JSON.parse(fs.readFileSync(absManifest, 'utf8').replace(/^\uFEFF/, ''));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error(`Manifest must be a JSON object: ${absManifest}`);
    }
    manifestJson = parsed;
  }

  const designKey = flags.design || manifestJson.design || 'apple';
  const design = loadDesign(flags['design-file'] || designKey, { isFilePath: Boolean(flags['design-file']) });

  // Extra CSS (strict: error if --css passed but missing!)
  let extraCss = '';
  if (flags.css) {
    const absCss = path.resolve(flags.css);
    if (!fs.existsSync(absCss)) throw new Error(`Extra CSS file not found: ${absCss}`);
    extraCss = fs.readFileSync(absCss, 'utf8').replace(/^\uFEFF/, '').trim();
    if (/<\/style\b/i.test(extraCss)) throw new Error(`Unsafe </style> sequence inside ${absCss}`);
  }

  // Safe Brand Override (--brand "#HEX" or --brand-json file.json) — zero CSS injection!
  let brandCss = '';
  if (flags.brand || flags['brand-json']) {
    let brandCfg = {};
    if (flags['brand-json']) {
      const absBrand = path.resolve(flags['brand-json']);
      if (!fs.existsSync(absBrand)) throw new Error(`Brand JSON file not found: ${absBrand}`);
      brandCfg = JSON.parse(fs.readFileSync(absBrand, 'utf8').replace(/^\uFEFF/, ''));
    }
    if (flags.brand) brandCfg.accent = flags.brand;
    const lines = [];
    if (brandCfg.accent) {
      const derived = deriveBrandOverride(
        brandCfg.accent,
        design.polarity,
        design.seedVars['--bg'] || '#FFFFFF',
        design.seedVars['--surface'] || '#F6F7F9'
      );
      lines.push(`  --accent: ${derived.accent};`);
      lines.push(`  --accent-ink: ${derived.accentInk};`);
      lines.push(`  --accent-fill: ${derived.accentFill};`);
      lines.push(`  --accent-fg: ${derived.accentFg};`);
      lines.push(`  --accent-hover: ${derived.accentHover};`);
    }
    if (brandCfg.fontDisplay && !/[;{}<>]/.test(brandCfg.fontDisplay)) {
      lines.push(`  --font-display: ${brandCfg.fontDisplay};`);
    }
    if (brandCfg.fontBody && !/[;{}<>]/.test(brandCfg.fontBody)) {
      lines.push(`  --font-body: ${brandCfg.fontBody};`);
    }
    if (lines.length) brandCss = `\n:root {\n${lines.join('\n')}\n}`;
  }

  // Scan slide files, strictly excluding absOut to prevent recursive self-ingestion
  const allFiles = fs.readdirSync(absSlidesDir)
    .filter(f => f.toLowerCase().endsWith('.html'))
    .filter(f => path.resolve(absSlidesDir, f) !== absOut)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

  let slideFiles = allFiles;
  let subsetNames = null;
  if (flags.only) {
    const requested = flags.only.split(',').map(s => s.trim()).filter(Boolean);
    const lookup = new Map(allFiles.map(f => [f.replace(/\.html$/i, '').toLowerCase(), f]));
    slideFiles = [];
    for (const req of requested) {
      const key = req.replace(/\.html$/i, '').toLowerCase();
      const matched = lookup.get(key);
      if (!matched) throw new Error(`--only target "${req}" not found in ${absSlidesDir}`);
      slideFiles.push(matched);
    }
    subsetNames = slideFiles.map(f => f.replace(/\.html$/i, ''));
  }
  if (!slideFiles.length) throw new Error(`No slide .html files found in ${absSlidesDir}`);

  // Process each slide fragment
  const totalCount = slideFiles.length;
  const processedSlides = slideFiles.map((f, idx) => {
    let frag = fs.readFileSync(path.join(absSlidesDir, f), 'utf8').replace(/^\uFEFF/, '').trim();
    validateSlideFragment(frag, f);
    frag = precompileChartsInHtml(frag).html;
    frag = scopeSvgIds(frag, `s${idx + 1}_`);
    if (flags['inline-local-images']) {
      frag = inlineLocalImages(frag, absSlidesDir);
    }
    if (flags['clean-client']) {
      frag = frag.replace(/<aside\b[^>]*\bclass\s*=\s*["'][^"']*\bspeaker-notes\b[^"']*["'][^>]*>[\s\S]*?<\/aside>/gi, '');
      frag = frag.replace(/<([a-z0-9-]+)\b[^>]*\bdata-internal\b[^>]*>[\s\S]*?<\/\1>/gi, '');
    }
    // Replace explicit {{page}} / {{total}} markers outside <code>/<pre>
    frag = frag
      .replace(/\{\{page\}\}/g, String(idx + 1))
      .replace(/\{\{total\}\}/g, String(totalCount));
    const safeComment = f.replace(/--+/g, '-');
    return flags['clean-client'] ? frag : `<!-- @jeffy:slide:${safeComment} -->\n${frag}`;
  });

  const slidesHtml = processedSlides.join('\n\n');

  // Finalize manifest
  const finalManifest = {
    mode: 'ppt',
    ...manifestJson,
    design: design.id,
  };
  if (subsetNames) {
    finalManifest.subset = subsetNames;
    finalManifest.totalPages = allFiles.length;
    if (Array.isArray(finalManifest.pages)) {
      const idxMap = new Map(allFiles.map((f, i) => [f.replace(/\.html$/i, '').toLowerCase(), i]));
      finalManifest.pages = subsetNames.map(s => finalManifest.pages[idxMap.get(s.toLowerCase())]).filter(Boolean);
    }
  }
  if (flags['clean-client']) {
    finalManifest.clientClean = true;
    delete finalManifest.counterEvidence;
    delete finalManifest.decisions;
    delete finalManifest.new_pattern_candidates;
    delete finalManifest.facts;
  }

  // Load shell & inline IIFE svg-helpers.js if any <svg> exists
  const shellPath = path.join(SKILL_ROOT, 'snippets', 'deck-shell.html');
  let shell = fs.readFileSync(shellPath, 'utf8');
  const needsSvgHelpers = /<svg\b/i.test(slidesHtml);
  const svgHelpersTag = needsSvgHelpers
    ? `<script data-jeffy-runtime="svg-helpers">\n${fs.readFileSync(path.join(SKILL_ROOT, 'snippets', 'svg-helpers.js'), 'utf8')}\n</script>`
    : '';

  // Compute literal @page size from first slide data-size
  const sizeMatch = slidesHtml.match(/\bdata-size\s*=\s*["'](\d+)\s*[x×]\s*(\d+)["']/i);
  if (sizeMatch) {
    shell = shell.replace(
      '<style id="jd-page-size">@page { size: 1280px 720px; margin: 0; }</style>',
      () => `<style id="jd-page-size">@page { size: ${sizeMatch[1]}px ${sizeMatch[2]}px; margin: 0; }</style>`
    );
  }

  const deckTitle = escapeHtml(flags.title || finalManifest.title || `Jeffy Deck (${design.id})`);
  const fontLinksHtml = flags.offline ? '' : design.fontLinks.join('\n  ');
  const tokensCss = design.css + brandCss;

  // Single-pass template replacement (zero $'/$& corruption, zero chained hijack!)
  const MAP = {
    DECK_TITLE: deckTitle,
    FONT_LINKS: fontLinksHtml,
    DESIGN_TOKENS: tokensCss,
    EXTRA_CSS: extraCss,
    SLIDES: slidesHtml,
    MANIFEST_JSON: safeJsonForScript(finalManifest),
  };

  let output = shell.replace(
    /__(DECK_TITLE|FONT_LINKS|DESIGN_TOKENS|EXTRA_CSS|SLIDES|MANIFEST_JSON)__/g,
    (_, key) => MAP[key]
  );
  output = output.replace('<!-- __SVG_HELPERS__ -->', () => svgHelpersTag);

  writeFileAtomic(absOut, output);
  console.log(`BUILT: ${absOut} (${slideFiles.length} slide(s), design=${design.id}${flags['clean-client'] ? ', client-clean' : ''})`);
}

try {
  main();
} catch (err) {
  console.error(`BUILD_ERROR: ${err.message}`);
  process.exit(1);
}
