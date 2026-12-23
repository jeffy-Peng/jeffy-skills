#!/usr/bin/env node
/**
 * Jeffy Design v3.0 — Browser-Native Visual & Contract Inspector (inspect.mjs)
 * - Pure Node.js + playwright-core (auto-detects local Edge/Chrome) + --static-only fallback
 * - SSOT YAML Frontmatter design loader (zero hardcoded DESIGN_SIZES)
 * - 3-Tier Output: issues (hard errors, must be []), warnings (strict-upgradeable), telemetry (read-only)
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  assertNodeVersion,
  attachStrictNetwork,
  launchBrowser,
  loadDesign,
  parseCli,
  toFileUrl,
} from './lib/common.mjs';

const CLI_SCHEMA = {
  shot: { type: 'string' },
  mode: { type: 'string' },
  design: { type: 'string' },
  'design-file': { type: 'string' },
  sizes: { type: 'string' },
  viewports: { type: 'string' },
  offline: { type: 'boolean', default: false },
  strict: { type: 'boolean', default: false },
  'static-only': { type: 'boolean', default: false },
  timeout: { type: 'number', default: 90, min: 15, max: 300 },
};

const COLOR_PROPS = new Set([
  'color', 'background', 'background-color', 'border', 'border-color',
  'border-top', 'border-right', 'border-bottom', 'border-left',
  'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
  'outline', 'outline-color', 'fill', 'stroke', 'stop-color', 'flood-color',
  'text-decoration-color', 'accent-color', 'caret-color', 'box-shadow', 'text-shadow',
]);

const RAW_COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\s*\(/i;

function stripHtmlComments(html) {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

/** Static-only raw color scanner: allows pure `--*` custom property blocks anywhere, flags raw colors in color props/attrs */
function scanStaticHtml(rawHtml, modeOverride) {
  const issues = [];
  const warnings = [];
  const cleanHtml = stripHtmlComments(rawHtml);

  // 1. Parse #jeffy-manifest (after stripping HTML comments!)
  let manifest = null;
  const mm = cleanHtml.match(/<script\b[^>]*\bid\s*=\s*["']jeffy-manifest["'][^>]*>([\s\S]*?)<\/script>/i);
  if (mm) {
    try {
      const parsed = JSON.parse(mm[1].trim());
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) manifest = parsed;
      else issues.push({ code: 'MANIFEST_INVALID_JSON', message: '#jeffy-manifest must be a JSON object' });
    } catch (e) {
      issues.push({ code: 'MANIFEST_INVALID_JSON', message: `#jeffy-manifest JSON parse error: ${e.message}` });
    }
  }

  // Detect mode cleanly: explicit --mode > manifest.mode > DOM heuristic
  const hasSlides = /<section\b[^>]*\bclass\s*=\s*["'][^"']*\bslide\b/i.test(cleanHtml);
  const mode = (modeOverride || manifest?.mode || (hasSlides ? 'ppt' : 'product')).toLowerCase();
  const submode = (manifest?.submode || manifest?.subtype || (mode === 'product' ? 'workspace' : 'standard')).toLowerCase();

  if (!manifest) {
    warnings.push({ code: 'MANIFEST_MISSING', message: 'Missing #jeffy-manifest JSON block' });
  } else if (mode === 'ppt' && !manifest.clientClean) {
    const missing = ['design'].filter(k => !manifest[k]);
    if (missing.length) warnings.push({ code: 'MANIFEST_INCOMPLETE', message: `Missing manifest fields: ${missing.join(', ')}` });
  }

  // 2. Static CSS raw color scan (pure `--*` declaration blocks allowed, `:root .card { color:#f00 }` caught!)
  const rawColorHits = [];
  const noScriptHtml = cleanHtml.replace(/<script\b[\s\S]*?<\/script>/gi, '');
  for (const sm of noScriptHtml.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    const css = sm[1].replace(/\/\*[\s\S]*?\*\//g, '');
    // Scan declaration blocks {...}
    for (const bm of css.matchAll(/([^{}@]+)\{([^{}]+)\}/g)) {
      const selector = bm[1].trim();
      const body = bm[2];
      const decls = body.split(';').map(s => s.trim()).filter(Boolean);
      const isPureVarBlock = /^(?::root|\[data-theme[^\]]*\])$/.test(selector)
        && decls.every(d => d.startsWith('--'));
      if (isPureVarBlock) continue;

      for (const decl of decls) {
        const colon = decl.indexOf(':');
        if (colon < 0) continue;
        const prop = decl.slice(0, colon).trim().toLowerCase();
        const val = decl.slice(colon + 1).trim();
        if (prop.startsWith('--')) {
          if (!/^(?::root|\[data-theme[^\]]*\])$/.test(selector) && RAW_COLOR_RE.test(val)) {
            rawColorHits.push(`${selector} { ${prop}: ${val.slice(0, 32)} }`);
          }
          continue;
        }
        if (!COLOR_PROPS.has(prop)) continue;
        // Strip quoted strings (e.g., url(...) or content)
        const unquoted = val.replace(/(["'])(?:\\.|[^\\])*?\1/g, '');
        if (RAW_COLOR_RE.test(unquoted)) {
          rawColorHits.push(`${selector} { ${prop}: ${val.slice(0, 32)} }`);
        }
      }
    }
  }

  // Inline style & SVG fill/stroke attributes (excluding inside <mask> and <defs>)
  const noMaskHtml = noScriptHtml.replace(/<mask\b[\s\S]*?<\/mask>/gi, '');
  for (const m of noMaskHtml.matchAll(/\bstyle\s*=\s*(["'])([\s\S]*?)\1/gi)) {
    for (const decl of m[2].split(';')) {
      const colon = decl.indexOf(':');
      if (colon < 0) continue;
      const prop = decl.slice(0, colon).trim().toLowerCase();
      const val = decl.slice(colon + 1).trim();
      if (COLOR_PROPS.has(prop) && RAW_COLOR_RE.test(val)) {
        rawColorHits.push(`style="${prop}:${val.slice(0, 28)}"`);
      }
    }
  }
  for (const m of noMaskHtml.matchAll(/\b(fill|stroke|stop-color)\s*=\s*(?:(["'])([^"']+)\2|([^\s>]+))/gi)) {
    const val = (m[3] || m[4] || '').trim();
    if (RAW_COLOR_RE.test(val)) rawColorHits.push(`${m[1]}=${val}`);
  }
  if (rawColorHits.length) {
    issues.push({
      code: 'RAW_COLOR',
      count: rawColorHits.length,
      samples: rawColorHits.slice(0, 6),
      fix: 'Replace hardcoded color values with var(--...) design tokens from :root',
    });
  }

  // 3. Poster static-only enforcement (exempt application/json & official svg-helpers runtime)
  if (mode === 'poster') {
    const badScripts = [];
    for (const m of cleanHtml.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      const attrs = m[1] || '';
      const body = (m[2] || '').trim();
      if (/\btype\s*=\s*["']application\/json["']/i.test(attrs)) continue;
      if (/\bdata-jeffy-runtime\s*=\s*["']svg-helpers["']/i.test(attrs)) continue;
      if (body || /\bsrc\s*=/i.test(attrs)) badScripts.push(attrs.trim() || body.slice(0, 40));
    }
    const hasInlineEvent = /\bon(?:click|input|change|submit|mouseover|keydown)\s*=/i.test(noScriptHtml);
    const hasFormInput = /<(?:input|select|textarea)\b/i.test(noScriptHtml);
    if (badScripts.length || hasInlineEvent || hasFormInput) {
      issues.push({
        code: 'POSTER_DYNAMIC_CONTENT',
        message: 'Poster must be 100% static (found executable <script>, inline event handler, or form input)',
        samples: badScripts.slice(0, 3),
        fix: 'Remove interactive scripts/inputs; keep only <script type="application/json" id="jeffy-manifest">',
      });
    }
  }

  return { manifest, mode, submode, issues, warnings };
}

/** Browser-side comprehensive audit function executed inside Chromium */
function buildBrowserAuditFn() {
  return ({ allowedSizes, coverScale, mode, submode, manifest }) => {
    const issues = [];
    const warnings = [];
    const exemptions = [];

    // 1x1 OffscreenCanvas color resolver (handles oklch, oklab, display-p3, color-mix accurately!)
    const cvs = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas');
    cvs.width = 1; cvs.height = 1;
    const ctx = cvs.getContext('2d', { willReadFrequently: true });

    function resolveColor(str) {
      if (!str || str === 'none' || str === 'transparent') return [0, 0, 0, 0];
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'rgba(0,0,0,0)';
      ctx.fillStyle = str;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    }

    function composite(fg, bg) {
      const a = fg[3];
      return [
        fg[0] * a + bg[0] * (1 - a),
        fg[1] * a + bg[1] * (1 - a),
        fg[2] * a + bg[2] * (1 - a),
        1,
      ];
    }

    function relLum([r, g, b]) {
      const f = c => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    }

    function cr(c1, c2) {
      const l1 = relLum(c1), l2 = relLum(c2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }

    function isVisible(el) {
      if (!el || !el.isConnected) return false;
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const cs = getComputedStyle(cur);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
        cur = cur.parentElement;
      }
      const r = el.getBoundingClientRect();
      return r.width > 0.5 && r.height > 0.5;
    }

    function effectiveOpacity(el) {
      let op = 1, cur = el;
      while (cur && cur.nodeType === 1) {
        op *= parseFloat(getComputedStyle(cur).opacity) || 1;
        cur = cur.parentElement;
      }
      return op;
    }

    function shortLoc(el) {
      const tag = (el.tagName || '').toLowerCase();
      const cls = typeof el.className === 'string' && el.className.trim()
        ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
        : '';
      const txt = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24);
      return `${tag}${cls}${txt ? ` "${txt}"` : ''}`;
    }

    function checkExempt(el, code) {
      const attr = el.closest?.('[data-inspect-exempt]')?.getAttribute('data-inspect-exempt') || '';
      if (!attr) return false;
      const [rule, ...rest] = attr.split(':');
      if (rule.trim() === code && !['RAW_COLOR', 'SCALE_CHEAT', 'BROKEN_IMAGE'].includes(code)) {
        exemptions.push({ code, reason: rest.join(':').trim() || 'exempt', loc: shortLoc(el) });
        return true;
      }
      return false;
    }

    // Visual background stack via native elementsFromPoint (accurately sees sibling .scrim & media!)
    function getVisualBackground(el, rect) {
      const cx = Math.min(window.innerWidth - 1, Math.max(0, rect.left + rect.width / 2));
      const cy = Math.min(window.innerHeight - 1, Math.max(0, rect.top + rect.height / 2));
      const stack = document.elementsFromPoint(cx, cy);
      let hitMedia = false;
      let hasScrim = false;
      const layers = [];
      let seenSelf = false;
      // Only fall back to preceding SVG shape bbox check when the SVG has pointer-events:none (skipped by elementsFromPoint)
      if (el.namespaceURI === 'http://www.w3.org/2000/svg') {
        const svg = el.closest('svg');
        if (svg && getComputedStyle(svg).pointerEvents === 'none') {
          const allNodes = Array.from(svg.querySelectorAll('rect,circle,ellipse,polygon,path,text'));
          const myIdx = allNodes.indexOf(el);
          for (let i = myIdx - 1; i >= 0; i--) {
            const sh = allNodes[i];
            if (sh.tagName.toLowerCase() === 'text') continue;
            const sr = sh.getBoundingClientRect();
            if (cx >= sr.left && cx <= sr.right && cy >= sr.top && cy <= sr.bottom) {
              const scs = getComputedStyle(sh);
              const fillCol = resolveColor(scs.fill);
              if (fillCol[3] > 0.01) {
                fillCol[3] *= (parseFloat(scs.fillOpacity) || 1) * (parseFloat(scs.opacity) || 1);
                layers.push(fillCol);
                if (fillCol[3] >= 0.99) return { bg: fillCol, hitMedia: false, hasScrim: false };
              }
            }
          }
        }
      }
      for (const node of stack) {
        if (node === el || el.contains(node)) {
          seenSelf = true;
          const ownBg = resolveColor(getComputedStyle(node).backgroundColor);
          if (ownBg[3] > 0.01) {
            ownBg[3] *= parseFloat(getComputedStyle(node).opacity) || 1;
            layers.push(ownBg);
            if (ownBg[3] >= 0.99) break;
          }
          continue;
        }
        if (!seenSelf && !node.contains(el)) continue;
        const cs = getComputedStyle(node);
        const tag = node.tagName.toLowerCase();
        if (tag === 'img' || tag === 'video' || tag === 'canvas' || (cs.backgroundImage && cs.backgroundImage !== 'none')) {
          hitMedia = true;
          if (/linear-gradient|radial-gradient/i.test(cs.backgroundImage) && /rgba?\(\s*(?:0|1[0-9]|2[0-9]|3[0-9])\s*,/i.test(cs.backgroundImage)) {
            hasScrim = true;
          }
        }
        let bg = resolveColor(cs.backgroundColor);
        if (bg[3] <= 0.01 && node.namespaceURI === 'http://www.w3.org/2000/svg' && ['rect', 'circle', 'ellipse', 'polygon', 'path'].includes(tag)) {
          const fillCol = resolveColor(cs.fill);
          if (fillCol[3] > 0.01) {
            fillCol[3] *= (parseFloat(cs.fillOpacity) || 1) * (parseFloat(cs.opacity) || 1);
            bg = fillCol;
          }
        }
        if (bg[3] > 0.01) {
          bg[3] *= parseFloat(cs.opacity) || 1;
          layers.push(bg);
          if (bg[3] >= 0.52 && relLum(bg) < 0.08) hasScrim = true;
          if (bg[3] >= 0.99) break;
        }
      }
      let acc = [255, 255, 255, 1];
      for (let i = layers.length - 1; i >= 0; i--) acc = composite(layers[i], acc);
      return { bg: acc, hitMedia, hasScrim };
    }

    // 1. SCALE_CHEAT (covers transform, matrix3d w, standalone scale, zoom, nested, html/body)
    const scaleCheats = [];
    const scaleTargets = [document.documentElement, document.body, ...document.querySelectorAll('body *')];
    for (const el of scaleTargets) {
      if (el.closest?.('[data-print-hide], aside.speaker-notes')) continue;
      if (el.matches?.('.deck-viewport > .stage-wrapper[data-jeffy-viewport-scale="1"]')) continue;
      if (!isVisible(el)) continue;
      const hasContent = (el.textContent || '').trim().length > 0 || el.querySelector('img, svg');
      if (!hasContent) continue;

      const cs = getComputedStyle(el);
      const zoom = parseFloat(cs.zoom || '1');
      if (Number.isFinite(zoom) && zoom < 0.95) {
        scaleCheats.push(`${shortLoc(el)} (zoom:${zoom})`);
        continue;
      }
      if (cs.scale && cs.scale !== 'none') {
        const parts = cs.scale.split(/\s+/).map(parseFloat).filter(Number.isFinite);
        if (parts.some(p => p < 0.95)) {
          scaleCheats.push(`${shortLoc(el)} (scale:${cs.scale})`);
          continue;
        }
      }
      if (cs.transform && cs.transform !== 'none') {
        const m2 = cs.transform.match(/^matrix\(([^)]+)\)$/);
        const m3 = cs.transform.match(/^matrix3d\(([^)]+)\)$/);
        let sx = 1, sy = 1;
        if (m2) {
          const n = m2[1].split(',').map(Number);
          sx = Math.hypot(n[0], n[1]); sy = Math.hypot(n[2], n[3]);
        } else if (m3) {
          const n = m3[1].split(',').map(Number);
          const w = Math.abs(n[15]) || 1;
          sx = Math.hypot(n[0], n[1], n[2]) / w;
          sy = Math.hypot(n[4], n[5], n[6]) / w;
        }
        if (sx < 0.95 || sy < 0.95) {
          scaleCheats.push(`${shortLoc(el)} (transform:${sx.toFixed(2)}x${sy.toFixed(2)})`);
        }
      }
    }
    // Also check SVG viewBox passive shrink / overflow flags
    for (const svg of document.querySelectorAll('svg')) {
      if (svg.closest('[data-print-hide], aside.speaker-notes') || !isVisible(svg)) continue;
      const ov = svg.getAttribute('data-viewbox-overflow');
      if (ov) {
        warnings.push({ code: 'SVG_OVERFLOW_RESCALE', loc: shortLoc(svg), ratio: ov, fix: 'Increase SVG container or simplify nodes instead of shrinking viewBox' });
      }
      const vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
      if (vb.length === 4 && vb[2] > 0) {
        const r = svg.getBoundingClientRect();
        const ratio = r.width / vb[2];
        if (ratio < 0.72) {
          for (const t of svg.querySelectorAll('text, tspan')) {
            const fs = parseFloat(getComputedStyle(t).fontSize) * ratio;
            if (fs < 9.5 && (t.textContent || '').trim()) {
              scaleCheats.push(`${shortLoc(t)} (svg effective font ${fs.toFixed(1)}px)`);
              break;
            }
          }
        }
      }
    }
    if (scaleCheats.length) {
      issues.push({ code: 'SCALE_CHEAT', count: scaleCheats.length, samples: scaleCheats.slice(0, 5), fix: 'Remove scale/zoom shrinking; split content or simplify layout' });
    }

    // 2. FONT SIZE WHITELIST, CONTRAST, AND TEXT COLLISION
    const maxAllowed = Math.max(...allowedSizes);
    const minAllowed = Math.min(...allowedSizes);
    const offSizes = [];
    const lowContrasts = [];
    const mediaContrastWarns = [];
    const textBoxes = [];
    const canvases = Array.from(document.querySelectorAll('[data-canvas]'));
    const canvasRect = canvases[0]?.getBoundingClientRect() || { width: window.innerWidth, height: window.innerHeight };

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let tn;
    while ((tn = walker.nextNode())) {
      const rawTxt = tn.nodeValue || '';
      if (!rawTxt.trim()) continue;
      const el = tn.parentElement;
      if (!el || el.closest('[data-print-hide], aside.speaker-notes, script, style, title, desc')) continue;
      if (!isVisible(el)) continue;
      const cs = getComputedStyle(el);

      // Font size whitelist
      const fs = parseFloat(cs.fontSize);
      const fsRound = Math.round(fs * 2) / 2;
      const inList = allowedSizes.some(s => Math.abs(s - fs) <= 0.6);
      if (!inList) {
        // Bounded exemptions for cover titles / poster hero / mobile h1
        const isCoverH1 = Boolean(el.closest('.slide:first-of-type h1, .slide:first-of-type .t-hero, [data-rhythm="anchor"] h1'));
        const isCoverScale = Boolean(el.closest('[data-cover-scale], [data-poster-hero]'));
        const txtLen = (el.textContent || '').trim().length;
        const maxPosterHero = Math.min(maxAllowed * 2.5, Math.min(canvasRect.width, canvasRect.height) * 0.22);
        const validCoverScale = isCoverScale && txtLen <= 28 && fs >= minAllowed && (
          mode === 'poster' ? fs <= maxPosterHero : fs <= maxAllowed * (coverScale[1] || 1.75)
        );
        const validCoverH1 = isCoverH1 && fs >= maxAllowed * 0.75 && fs <= maxAllowed * (coverScale[1] || 1.75);
        const validMobileH1 = window.innerWidth <= 480 && Math.abs(fs - 24) <= 1.5;
        if (!validCoverScale && !validCoverH1 && !validMobileH1 && !checkExempt(el, 'OFF_SCALE_FONT_SIZE')) {
          offSizes.push(`${shortLoc(el)} (${fsRound}px)`);
        }
      }

      // Line rects via getClientRects (eliminates wrapped inline false positives!)
      const range = document.createRange();
      range.selectNodeContents(tn);
      const isSvgText = el.namespaceURI === 'http://www.w3.org/2000/svg';
      const rects = isSvgText ? [el.getBoundingClientRect()] : Array.from(range.getClientRects());
      const validRects = rects.filter(r => r.width > 1 && r.height > 1);
      if (!validRects.length) continue;

      // Contrast check (WCAG 2.1: 3:1 large text, 4.5:1 normal; exempt native :disabled)
      const isDisabled = el.matches?.(':disabled') || Boolean(el.closest?.('button:disabled,input:disabled,select:disabled,textarea:disabled'));
      const isWatermark = el.hasAttribute('data-watermark') || Boolean(el.closest('[data-watermark]'));
      if (!isDisabled && !isWatermark && !checkExempt(el, 'LOW_CONTRAST')) {
        const fgRaw = resolveColor(isSvgText ? (cs.fill || cs.color) : cs.color);
        const effOp = effectiveOpacity(el);
        fgRaw[3] *= effOp;
        if (fgRaw[3] > 0.05) {
          const { bg, hitMedia, hasScrim } = getVisualBackground(el, validRects[0]);
          const fgComp = composite(fgRaw, bg);
          const ratio = cr(fgComp, bg);
          const weight = parseInt(cs.fontWeight, 10) || 400;
          const isLarge = fs >= 24 || (fs >= 18.67 && weight >= 700);
          const minCr = isLarge ? 3.0 : 4.5;
          if (hitMedia && !hasScrim) {
            if (ratio < minCr) mediaContrastWarns.push(`${shortLoc(el)} (over media, verify visually)`);
          } else if (hitMedia && hasScrim) {
            // Scrim-protected text over media: verify foreground is light/high-contrast against dark scrim
            const scrimCr = cr(fgRaw, [20, 24, 26, 1]);
            if (scrimCr < minCr) lowContrasts.push(`${shortLoc(el)} (${scrimCr.toFixed(2)}:1 on scrim)`);
          } else if (ratio < minCr) {
            lowContrasts.push(`${shortLoc(el)} (${ratio.toFixed(2)}:1 < ${minCr}:1)`);
          }
        }
      }

      // Collect boxes for collision check (skip valid subtle watermarks & rotated axis labels)
      const validWatermark = isWatermark && cs.pointerEvents === 'none' && effectiveOpacity(el) <= 0.16;
      const isRotated = cs.transform && cs.transform !== 'none' && !/^matrix\(1,\s*0,\s*0,\s*1,/.test(cs.transform);
      if (!validWatermark && !isRotated) {
        const isSupSub = el.tagName === 'SUP' || el.tagName === 'SUB';
        for (const r of validRects) {
          textBoxes.push({ el, r, isSvg: isSvgText, isSupSub });
        }
      }
    }

    if (offSizes.length) {
      issues.push({ code: 'OFF_SCALE_FONT_SIZE', count: offSizes.length, allowed: allowedSizes, samples: offSizes.slice(0, 6), fix: 'Use .t-* typography classes from the selected DESIGN.md' });
    }
    if (lowContrasts.length) {
      issues.push({ code: 'LOW_CONTRAST', count: lowContrasts.length, samples: lowContrasts.slice(0, 6), fix: 'Use high-contrast paired tokens (--fg on --bg, --on-scrim on --scrim-dark)' });
    }
    if (mediaContrastWarns.length) {
      warnings.push({ code: 'CONTRAST_OVER_MEDIA', count: mediaContrastWarns.length, samples: mediaContrastWarns.slice(0, 4) });
    }

    // Text collision with native elementsFromPoint opaque stacking-context filter (zero Modal false positives!)
    const collisions = [];
    for (let i = 0; i < textBoxes.length && collisions.length < 10; i++) {
      const a = textBoxes[i];
      for (let j = i + 1; j < textBoxes.length; j++) {
        const b = textBoxes[j];
        if (a.el === b.el) continue;
        if (a.isSvg !== b.isSvg && (a.el.contains(b.el) || b.el.contains(a.el))) continue;
        const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        const minH = Math.min(a.r.height, b.r.height);
        const minOy = (a.isSupSub || b.isSupSub) ? minH * 0.45 : Math.max(3, minH * 0.22);
        if (ox > 3 && oy > minOy) {
          // Verify both are NOT separated by an opaque layer (e.g., Modal/Drawer backdrop)
          const mx = (Math.max(a.r.left, b.r.left) + Math.min(a.r.right, b.r.right)) / 2;
          const my = (Math.max(a.r.top, b.r.top) + Math.min(a.r.bottom, b.r.bottom)) / 2;
          const stack = document.elementsFromPoint(mx, my);
          let idxA = stack.findIndex(n => n === a.el || a.el.contains(n));
          let idxB = stack.findIndex(n => n === b.el || b.el.contains(n));
          let separatedByOpaque = false;
          if (idxA >= 0 && idxB >= 0 && Math.abs(idxA - idxB) > 1) {
            const lo = Math.min(idxA, idxB), hi = Math.max(idxA, idxB);
            for (let k = lo + 1; k < hi; k++) {
              const bg = resolveColor(getComputedStyle(stack[k]).backgroundColor);
              if (bg[3] >= 0.85) { separatedByOpaque = true; break; }
            }
          }
          if (!separatedByOpaque && !checkExempt(a.el, 'TEXT_COLLISION')) {
            collisions.push(`${shortLoc(a.el)} <-> ${shortLoc(b.el)}`);
          }
        }
      }
    }
    if (collisions.length) {
      issues.push({ code: 'TEXT_COLLISION', count: collisions.length, samples: collisions.slice(0, 5), fix: 'Increase spacing, wrap long labels, or remove absolute overlap' });
    }

    // 3. SAFE_ZONE_OVERFLOW & INNER_CLIP (works for PPT, Poster AND Product!)
    const overflows = [];
    const innerClips = [];
    const isStaticMode = mode === 'ppt' || mode === 'poster';

    for (const c of canvases) {
      if (!isVisible(c)) continue;
      const crRect = c.getBoundingClientRect();
      // Poster data-size check (+/- 2px tolerance)
      if (mode === 'poster') {
        const ds = c.getAttribute('data-size') || '';
        const mf = ds.match(/^(\d+)\s*[x×]\s*(\d+)$/i);
        const ma = ds.match(/^(\d+)\s*[x×]\s*auto$/i);
        if (mf && (Math.abs(crRect.width - Number(mf[1])) > 2 || Math.abs(crRect.height - Number(mf[2])) > 2)) {
          issues.push({ code: 'POSTER_SIZE_MISMATCH', message: `data-size="${ds}" but rendered ${Math.round(crRect.width)}x${Math.round(crRect.height)}` });
        } else if (ma && (Math.abs(crRect.width - Number(ma[1])) > 2 || crRect.height < 400)) {
          issues.push({ code: 'POSTER_SIZE_MISMATCH', message: `data-size="${ds}" but rendered ${Math.round(crRect.width)}x${Math.round(crRect.height)}` });
        }
      }
      for (const el of c.querySelectorAll('h1,h2,h3,h4,p,li,table,img,svg,div,span,a,button')) {
        if (el.closest('[data-print-hide], aside.speaker-notes, [data-full-bleed]') || !isVisible(el)) continue;
        if ((el.tagName === 'DIV' || el.tagName === 'SPAN') && el.children.length > 0 && !(el.textContent || '').trim()) continue;
        const r = el.getBoundingClientRect();
        const inset = mode === 'poster' && !el.closest('svg') && ['H1', 'H2', 'H3', 'P'].includes(el.tagName) ? 16 : -2;
        if (r.left < crRect.left + inset || r.right > crRect.right - inset || r.top < crRect.top + inset || r.bottom > crRect.bottom - inset) {
          if (!checkExempt(el, 'SAFE_ZONE_OVERFLOW')) {
            overflows.push(shortLoc(el));
            if (overflows.length >= 6) break;
          }
        }
      }
    }
    if (!canvases.length && document.documentElement.scrollWidth > window.innerWidth + 2) {
      overflows.push(`documentElement scrollWidth=${document.documentElement.scrollWidth} > viewport=${window.innerWidth}`);
    }
    if (overflows.length) {
      issues.push({ code: 'SAFE_ZONE_OVERFLOW', count: overflows.length, samples: overflows.slice(0, 5), fix: 'Keep content inside canvas safe zone without overflowing edges' });
    }

    // INNER_CLIP across ALL text-bearing containers (both X and Y, including Product!)
    for (const el of document.querySelectorAll('div,section,article,main,p,li,td,th,h1,h2,h3,h4,span')) {
      if (el.closest('[data-print-hide], aside.speaker-notes, [data-scroll-x]') || !isVisible(el)) continue;
      if (!(el.textContent || '').trim()) continue;
      const cs = getComputedStyle(el);
      const clipY = cs.overflowY === 'hidden' || cs.overflowY === 'clip' || (isStaticMode && (cs.overflowY === 'auto' || cs.overflowY === 'scroll'));
      const clipX = cs.overflowX === 'hidden' || cs.overflowX === 'clip' || (isStaticMode && (cs.overflowX === 'auto' || cs.overflowX === 'scroll'));
      const isIntentionalEllipsis = mode === 'product' && cs.textOverflow === 'ellipsis' && cs.whiteSpace === 'nowrap';
      if (clipY && el.clientHeight > 12 && el.scrollHeight > el.clientHeight + 4) {
        if (!checkExempt(el, 'INNER_CLIP')) innerClips.push(`${shortLoc(el)} (Y ${el.scrollHeight}>${el.clientHeight})`);
      } else if (clipX && !isIntentionalEllipsis && el.clientWidth > 16 && el.scrollWidth > el.clientWidth + 4) {
        if (!checkExempt(el, 'INNER_CLIP')) innerClips.push(`${shortLoc(el)} (X ${el.scrollWidth}>${el.clientWidth})`);
      }
      if (innerClips.length >= 6) break;
    }
    if (innerClips.length) {
      issues.push({ code: 'INNER_CLIP', count: innerClips.length, samples: innerClips.slice(0, 5), fix: 'Shorten text, widen container, or remove clipping overflow' });
    }

    // 4. LEFT_ACCENT_BAR (border-left, inset box-shadow, ::before tall narrow bar; Product exempts <nav>/[aria-current])
    const leftBars = [];
    for (const el of document.querySelectorAll('body *')) {
      if (el.closest('[data-print-hide], aside.speaker-notes, svg') || !isVisible(el)) continue;
      if (mode === 'product' && el.closest('nav,[role="tablist"],[aria-current]')) continue;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const bl = parseFloat(cs.borderLeftWidth) || 0;
      const br = parseFloat(cs.borderRightWidth) || 0;
      const bt = parseFloat(cs.borderTopWidth) || 0;
      const blCol = resolveColor(cs.borderLeftColor);
      // Exclude CSS triangles (0x0 content box) & transparent borders
      if (bl >= 2.5 && blCol[3] > 0.1 && r.height >= 24 && (bl > br + 0.5 || bl > bt + 0.5)) {
        leftBars.push(`${shortLoc(el)} (border-left ${bl}px)`);
        continue;
      }
      if (/\binset\b/i.test(cs.boxShadow || '') && /\b([3-9]|\d{2,})px\s+0px\s+0px/i.test(cs.boxShadow || '')) {
        leftBars.push(`${shortLoc(el)} (inset box-shadow bar)`);
        continue;
      }
      const bef = getComputedStyle(el, '::before');
      if (bef.content && bef.content !== 'none' && bef.position === 'absolute') {
        const bw = parseFloat(bef.width) || 0, bh = parseFloat(bef.height) || 0;
        const bbg = resolveColor(bef.backgroundColor);
        if (bw >= 2.5 && bw <= 8 && bh >= 24 && bh / bw >= 4 && bbg[3] > 0.2 && (parseFloat(bef.left) || 0) <= 2) {
          leftBars.push(`${shortLoc(el)} (::before left bar)`);
        }
      }
    }
    if (leftBars.length) {
      issues.push({ code: 'LEFT_ACCENT_BAR', count: leftBars.length, samples: leftBars.slice(0, 5), fix: 'Remove left accent bar; use typography, spacing, or top hairline instead' });
    }

    // 5. BROKEN_IMAGE / STRETCHED_IMAGE / IMAGE_OVER_CROP (covers <img>, SVG <image>)
    const brokenImgs = [], stretchedImgs = [], overCrops = [];
    for (const img of document.querySelectorAll('img')) {
      if (img.closest('[data-print-hide], aside.speaker-notes') || !isVisible(img)) continue;
      if (!img.complete || img.naturalWidth === 0) {
        brokenImgs.push(img.getAttribute('src') || shortLoc(img));
        continue;
      }
      const r = img.getBoundingClientRect();
      const natRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
      const renRatio = r.width / Math.max(1, r.height);
      const diff = Math.max(natRatio / renRatio, renRatio / natRatio);
      const fit = getComputedStyle(img).objectFit;
      if (fit === 'cover') {
        if (diff > 2.2) overCrops.push(`${shortLoc(img)} (crop ratio ${diff.toFixed(1)}x)`);
      } else if (diff > 1.08) {
        stretchedImgs.push(`${shortLoc(img)} (ratio ${diff.toFixed(2)}x)`);
      }
    }
    for (const si of document.querySelectorAll('svg image')) {
      if (si.closest('[data-print-hide], aside.speaker-notes') || !isVisible(si)) continue;
      const r = si.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) brokenImgs.push(si.getAttribute('href') || '<svg image>');
    }
    if (brokenImgs.length) issues.push({ code: 'BROKEN_IMAGE', count: brokenImgs.length, samples: brokenImgs.slice(0, 5), fix: 'Fix image path, inline locally, or use deterministic SVG fallback' });
    if (stretchedImgs.length) issues.push({ code: 'STRETCHED_IMAGE', count: stretchedImgs.length, samples: stretchedImgs.slice(0, 5), fix: 'Set object-fit: cover or match container aspect ratio' });
    if (overCrops.length) warnings.push({ code: 'IMAGE_OVER_CROP', count: overCrops.length, samples: overCrops.slice(0, 4) });

    // 6. Poster running animations check
    if (mode === 'poster' && typeof document.getAnimations === 'function') {
      const running = document.getAnimations().filter(a => a.playState === 'running');
      if (running.length) {
        issues.push({ code: 'POSTER_DYNAMIC_CONTENT', message: `Poster has ${running.length} running CSS/Web animation(s)` });
      }
    }

    // 7. Mobile touch target check (ONLY on mobile viewport <= 480px, as warning!)
    if (mode === 'product' && window.innerWidth <= 480) {
      const smallBtns = [];
      for (const b of document.querySelectorAll('button, [role="button"], input[type="submit"]')) {
        if (b.closest('[data-print-hide]') || !isVisible(b)) continue;
        const r = b.getBoundingClientRect();
        if (r.width < 44 || r.height < 44) smallBtns.push(`${shortLoc(b)} (${Math.round(r.width)}x${Math.round(r.height)})`);
      }
      if (smallBtns.length) warnings.push({ code: 'MOBILE_TOUCH_TARGET', count: smallBtns.length, samples: smallBtns.slice(0, 5) });
    }

    // 8. Placeholder QR warning
    const qrPlaceholders = document.querySelectorAll('[data-placeholder="qr"]');
    if (qrPlaceholders.length) {
      warnings.push({ code: 'UNREPLACED_PLACEHOLDER', count: qrPlaceholders.length, message: 'Contains unreplaced QR placeholder(s)' });
    }

    // 9. Terminology avoid warning
    const avoidList = manifest?.terminology?.avoid;
    if (Array.isArray(avoidList) && avoidList.length) {
      const fullTxt = document.body.innerText || '';
      const avoidHits = [];
      for (const term of avoidList) {
        if (!term) continue;
        const isAscii = /^[a-zA-Z0-9 _-]+$/.test(term);
        const re = isAscii ? new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i') : new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        if (re.test(fullTxt)) avoidHits.push(term);
      }
      if (avoidHits.length) warnings.push({ code: 'TERMINOLOGY_AVOID', terms: avoidHits });
    }

    return { issues, warnings, exemptions };
  };
}

/** Collect PPT telemetry + anti-Reward-Hacking checks (breathing abuse, conceptual tier check, data-fact consistency) */
function buildPptTelemetryFn() {
  return (manifest) => {
    const slides = Array.from(document.querySelectorAll('.slide'));
    const warnings = [];
    const perSlide = [];
    let breathingCount = 0, maxConsecBreathing = 0, curConsecBreathing = 0;
    let totalNoteChars = 0, totalOverlapSum = 0, notesWithText = 0;
    const factMap = new Map();
    let totalNumericAssertions = 0;

    slides.forEach((s, idx) => {
      const rhythm = s.getAttribute('data-rhythm') || (idx === 0 ? 'anchor' : 'dense');
      if (rhythm === 'breathing') {
        breathingCount++;
        curConsecBreathing++;
        if (curConsecBreathing > maxConsecBreathing) maxConsecBreathing = curConsecBreathing;
      } else {
        curConsecBreathing = 0;
      }

      // Weighted CJK + EN word count (visible content excluding notes & print-hide)
      const clone = s.cloneNode(true);
      clone.querySelectorAll('aside.speaker-notes,[data-print-hide],script,style').forEach(n => n.remove());
      const rawText = (clone.textContent || '').trim();
      const cjkCount = (rawText.match(/[\u4e00-\u9fff]/g) || []).length;
      const enWords = (rawText.replace(/[\u4e00-\u9fff]/g, ' ').match(/[a-zA-Z0-9]+/g) || []).length;
      const weightedChars = cjkCount + enWords;
      totalNumericAssertions += (rawText.match(/(?:^|[^\d.])\d+(?:\.\d+)?(?:\s*%|[万亿kKmMbB]|年)/g) || []).length;

      // Substantive SVGs (> 64px in either dimension)
      const substantiveSvgs = Array.from(s.querySelectorAll('svg')).filter(svg => {
        const r = svg.getBoundingClientRect();
        return Math.max(r.width, r.height) >= 64;
      }).length;

      // Bottom void ratio (fix: ch.tagName.toLowerCase() === 'svg'!)
      const body = s.querySelector('.slide-body') || s;
      const bodyRect = body.getBoundingClientRect();
      let maxBottom = bodyRect.top;
      for (const ch of body.querySelectorAll('*')) {
        const tag = ch.tagName.toLowerCase();
        const cs = getComputedStyle(ch);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const hasTxt = Array.from(ch.childNodes).some(n => n.nodeType === 3 && n.nodeValue.trim());
        const hasBg = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent';
        if (hasTxt || tag === 'svg' || tag === 'img' || hasBg) {
          const r = ch.getBoundingClientRect();
          if (r.height > 1 && r.bottom > maxBottom) maxBottom = r.bottom;
        }
      }
      const bottomVoidPx = Math.max(0, Math.round(bodyRect.bottom - maxBottom));
      const bottomVoidPct = bodyRect.height > 0 ? Math.round((bottomVoidPx / bodyRect.height) * 100) : 0;

      if (rhythm === 'breathing' && weightedChars > 90) {
        warnings.push({ code: 'RHYTHM_ABUSE', page: idx + 1, message: `Breathing slide has ${weightedChars} weighted words (>90)` });
      } else if (rhythm === 'dense' && idx > 0 && bottomVoidPct > 22 && bottomVoidPx > 150) {
        warnings.push({ code: 'LAYOUT_VOID', page: idx + 1, bottomVoidPx, bottomVoidPct });
      }

      // Speaker notes & overlap ratio
      const noteTxt = (s.querySelector('aside.speaker-notes')?.textContent || '').trim();
      const noteLen = (noteTxt.match(/[\u4e00-\u9fff]/g) || []).length + (noteTxt.replace(/[\u4e00-\u9fff]/g, ' ').match(/[a-zA-Z0-9]+/g) || []).length;
      totalNoteChars += noteLen;
      if (noteLen > 0 && rawText.length > 0) {
        notesWithText++;
        const slideTokens = new Set((rawText.match(/[\u4e00-\u9fff]{2}|[a-zA-Z0-9]{3,}/g) || []));
        const noteTokens = (noteTxt.match(/[\u4e00-\u9fff]{2}|[a-zA-Z0-9]{3,}/g) || []);
        const overlap = noteTokens.length ? noteTokens.filter(t => slideTokens.has(t)).length / noteTokens.length : 0;
        totalOverlapSum += overlap;
      }

      // Explicit data-fact consistency tracking
      for (const fEl of s.querySelectorAll('[data-fact]')) {
        const fid = fEl.getAttribute('data-fact');
        const val = (fEl.textContent || '').trim();
        if (!fEl.hasAttribute('data-approx')) {
          if (!factMap.has(fid)) factMap.set(fid, { val, pages: [idx + 1] });
          else {
            const entry = factMap.get(fid);
            if (entry.val !== val) {
              warnings.push({ code: 'FACT_MISMATCH', factId: fid, expected: entry.val, got: val, page: idx + 1 });
            }
            entry.pages.push(idx + 1);
          }
        }
      }

      perSlide.push({ page: idx + 1, rhythm, chars: weightedChars, svgs: substantiveSvgs, bottomVoidPx, noteChars: noteLen });
    });

    if (slides.length >= 3 && breathingCount / slides.length > 0.35) {
      warnings.push({ code: 'RHYTHM_ABUSE', message: `Breathing slides ${breathingCount}/${slides.length} exceed 35% cap` });
    }
    if (maxConsecBreathing > 2) {
      warnings.push({ code: 'RHYTHM_ABUSE', message: `Consecutive breathing slides (${maxConsecBreathing}) exceed max 2` });
    }
    if (manifest?.evidenceTier === 'conceptual' && totalNumericAssertions >= 3) {
      warnings.push({ code: 'TIER_MISCLASSIFICATION', message: `Marked conceptual but contains ${totalNumericAssertions} quantitative claims` });
    }

    const avgChars = perSlide.length ? Math.round(perSlide.reduce((a, b) => a + b.chars, 0) / perSlide.length) : 0;
    const totalSvgs = perSlide.reduce((a, b) => a + b.svgs, 0);
    const estSpeakMinutes = Number((totalNoteChars / 220).toFixed(1));
    const noteOverlapPct = notesWithText ? Math.round((totalOverlapSum / notesWithText) * 100) : 0;
    if (noteOverlapPct > 65) {
      warnings.push({ code: 'NOTES_HIGH_OVERLAP', noteOverlapPct, message: 'Speaker notes heavily repeat on-slide text (>65%)' });
    }

    return {
      warnings,
      telemetry: {
        slideCount: slides.length,
        avgChars,
        totalSvgs,
        estSpeakMinutes,
        noteOverlapPct,
        factAnchorsChecked: factMap.size,
        slides: perSlide,
      },
    };
  };
}

export async function inspectHtml(htmlPath, opts = {}, sharedBrowser = null) {
  const absIn = path.resolve(htmlPath);
  if (!fs.existsSync(absIn)) {
    return { ok: false, issues: [{ code: 'FILE_NOT_FOUND', message: `File not found: ${absIn}` }], warnings: [], telemetry: null };
  }
  const rawHtml = fs.readFileSync(absIn, 'utf8').replace(/^\uFEFF/, '');
  const staticRes = scanStaticHtml(rawHtml, opts.mode);

  // Load SSOT design
  let design;
  try {
    const designKey = opts['design-file'] || opts.design || staticRes.manifest?.design || 'apple';
    design = loadDesign(designKey, { isFilePath: Boolean(opts['design-file']) });
  } catch (err) {
    staticRes.warnings.push({ code: 'DESIGN_LOAD_FALLBACK', message: err.message });
    design = loadDesign('apple');
  }

  const allowedSizes = opts.sizes
    ? opts.sizes.split(',').map(Number).filter(n => Number.isFinite(n) && n > 0)
    : design.sizes;

  if (opts['static-only']) {
    const allIssues = [...staticRes.issues];
    if (opts.strict) allIssues.push(...staticRes.warnings);
    return {
      ok: allIssues.length === 0,
      mode: staticRes.mode,
      design: design.id,
      staticOnly: true,
      issues: allIssues,
      warnings: opts.strict ? [] : staticRes.warnings,
      telemetry: null,
    };
  }

  let browser = sharedBrowser;
  let ownsBrowser = false;
  const allIssues = [...staticRes.issues];
  const allWarnings = [...staticRes.warnings];
  let telemetry = null;

  try {
    if (!browser) {
      browser = await launchBrowser();
      ownsBrowser = true;
    }

    // Determine primary & secondary viewports
    let viewports = [{ width: 1280, height: 720 }];
    if (opts.viewports) {
      viewports = opts.viewports.split(',').map(v => {
        const m = v.trim().match(/^(\d+)\s*[x×]\s*(\d+)$/i);
        return m ? { width: Math.max(320, Number(m[1])), height: Math.max(320, Number(m[2])) } : null;
      }).filter(Boolean);
    } else if (staticRes.manifest?.viewport) {
      const m = String(staticRes.manifest.viewport).match(/^(\d+)\s*[x×]\s*(\d+)$/i);
      if (m) viewports = [{ width: Math.max(320, Number(m[1])), height: Math.max(320, Number(m[2])) }];
    } else if (staticRes.mode === 'product') {
      viewports = [{ width: 1440, height: 900 }];
    } else if (staticRes.mode === 'poster') {
      const m = rawHtml.match(/\bdata-size\s*=\s*["'](\d+)\s*[x×]\s*(\d+|auto)["']/i);
      if (m) viewports = [{ width: Math.max(320, Number(m[1])), height: m[2].toLowerCase() === 'auto' ? 1200 : Math.min(2400, Number(m[2])) }];
      else viewports = [{ width: 1080, height: 1440 }];
    } else {
      // PPT: match canvas size so outer .stage-wrapper scale >= 1
      const m = rawHtml.match(/\bdata-size\s*=\s*["'](\d+)\s*[x×]\s*(\d+)["']/i);
      if (m) viewports = [{ width: Math.max(1280, Number(m[1])), height: Math.max(720, Number(m[2])) }];
    }

    const context = await browser.newContext({ viewport: viewports[0], deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.setDefaultTimeout((opts.timeout || 90) * 1000);
    const netState = await attachStrictNetwork(page, { baseDir: path.dirname(absIn), offline: opts.offline });

    await page.goto(toFileUrl(absIn), { waitUntil: 'domcontentloaded', timeout: 15000 });
    if (!opts.offline) await page.waitForLoadState('networkidle', { timeout: 3500 }).catch(() => {});

    // Disable CSS transitions during audit (prevents mid-transition opacity false positives & speeds up 3x)
    await page.addStyleTag({ content: '*, *::before, *::after { transition-duration: 0s !important; }' });
    await page.evaluate(async () => {
      for (const img of document.querySelectorAll('img')) {
        if (img.loading === 'lazy') img.loading = 'eager';
        try { await img.decode(); } catch {}
      }
      if (document.fonts) await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 800))]);
      window.JeffySvgHelpers?.runOn?.(document, { force: true });
    });

    const auditFn = buildBrowserAuditFn();
    const auditArgs = {
      allowedSizes,
      coverScale: design.coverScale,
      mode: staticRes.mode,
      submode: staticRes.submode,
      manifest: staticRes.manifest,
    };

    const dedupIssueKeys = new Set();
    const pushDedup = (target, item, stateLabel) => {
      const key = `${item.code}:${JSON.stringify(item.samples?.[0] || item.message || '')}`;
      if (dedupIssueKeys.has(key)) return;
      dedupIssueKeys.add(key);
      target.push(stateLabel ? { ...item, state: stateLabel } : item);
    };

    // Run primary audit
    const primaryRes = await page.evaluate(auditFn, auditArgs);
    primaryRes.issues.forEach(i => pushDedup(allIssues, i, 'initial'));
    primaryRes.warnings.forEach(w => pushDedup(allWarnings, w, 'initial'));

    // PPT multi-slide & export-mode audit (works with OR without #nextBtn!)
    if (staticRes.mode === 'ppt') {
      const slideCount = await page.locator('.slide').count();
      // Verify manifest.pages matches slides.length (respecting --only manifest.subset)
      if (Array.isArray(staticRes.manifest?.pages) && slideCount > 0) {
        const expectedLen = Array.isArray(staticRes.manifest.subset)
          ? staticRes.manifest.subset.length
          : staticRes.manifest.pages.length;
        if (expectedLen !== slideCount) {
          allWarnings.push({ code: 'MANIFEST_PAGES_MISMATCH', expected: expectedLen, actual: slideCount });
        }
      }

      // Inspect slides 2..N by activating each slide cleanly
      for (let i = 1; i < slideCount; i++) {
        await page.evaluate((idx) => {
          const all = Array.from(document.querySelectorAll('.slide'));
          all.forEach((s, k) => s.classList.toggle('active', k === idx));
          window.JeffySvgHelpers?.runOn?.(all[idx]);
        }, i);
        const r = await page.evaluate(auditFn, auditArgs);
        r.issues.forEach(item => pushDedup(allIssues, item, `p${i + 1}`));
        r.warnings.forEach(item => pushDedup(allWarnings, item, `p${i + 1}`));
      }

      // Export-mode verification (all slides visible, no chrome leaking, no hidden steps)
      await page.evaluate(() => {
        document.body.classList.add('export-mode');
        window.dispatchEvent(new Event('resize'));
        window.JeffySvgHelpers?.runOn?.(document, { force: true });
      });
      const exportCheck = await page.evaluate(() => {
        const vis = (el) => {
          let cur = el;
          while (cur && cur.nodeType === 1) {
            const cs = getComputedStyle(cur);
            if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
            cur = cur.parentElement;
          }
          const r = el.getBoundingClientRect();
          return r.width > 0.5 && r.height > 0.5;
        };
        const badChrome = Array.from(document.querySelectorAll('[data-print-hide], aside.speaker-notes')).filter(vis).length;
        const hiddenSteps = Array.from(document.querySelectorAll('.slide [data-step]')).filter(el => !vis(el)).length;
        return { badChrome, hiddenSteps };
      });
      if (exportCheck.badChrome > 0) allIssues.push({ code: 'EXPORT_VISIBLE_CHROME', count: exportCheck.badChrome });
      if (exportCheck.hiddenSteps > 0) allIssues.push({ code: 'EXPORT_HIDDEN_STEPS', count: exportCheck.hiddenSteps });

      // Telemetry
      const telRes = await page.evaluate(buildPptTelemetryFn(), staticRes.manifest);
      telRes.warnings.forEach(w => allWarnings.push(w));
      telemetry = { ...telRes.telemetry, fontFallback: netState.fontFallback, exemptions: primaryRes.exemptions };

      // Optional 1x preview shot (compact for multimodal visual check!)
      if (opts.shot) {
        const absShot = path.resolve(opts.shot);
        fs.mkdirSync(path.dirname(absShot), { recursive: true });
        if (slideCount <= 1) {
          await page.locator('.slide').first().screenshot({ path: absShot });
        } else {
          const ext = path.extname(absShot) || '.png';
          const base = absShot.slice(0, -ext.length);
          for (let i = 0; i < slideCount; i++) {
            await page.locator('.slide').nth(i).screenshot({ path: `${base}.p${String(i + 1).padStart(2, '0')}${ext}` });
          }
        }
      }
    } else if (staticRes.mode === 'product') {
      // Stratified multi-state + multi-viewport audit
      const triggers = page.locator('[data-inspect-state]');
      const tCount = await triggers.count();
      const checkedStates = [];
      for (let i = 0; i < tCount; i++) {
        const t = triggers.nth(i);
        const rawLabel = (await t.getAttribute('data-inspect-state')) || '';
        const safeLabel = rawLabel.replace(/[^a-zA-Z0-9_-]/g, '');
        if (!safeLabel) continue;
        // Close any explicit modal trigger before clicking next state
        const closeBtn = page.locator('[data-close-modal]:visible').first();
        if (await closeBtn.count() > 0) await closeBtn.click({ timeout: 1500 }).catch(() => {});
        if (!(await t.isVisible())) continue;
        try {
          await t.click({ timeout: 3000 });
        } catch {
          allIssues.push({ code: 'STATE_TRIGGER_BLOCKED', state: safeLabel, fix: 'Ensure previous modal/overlay closes cleanly before switching states' });
          continue;
        }
        await page.waitForTimeout(80);
        const curState = await page.evaluate(() => document.body.getAttribute('data-current-state'));
        if (curState === null || curState !== rawLabel) {
          allIssues.push({ code: 'STATE_NO_RESPONSE', expected: rawLabel, actual: curState, fix: 'Update document.body.dataset.currentState on click' });
        }
        checkedStates.push(safeLabel);
        const sr = await page.evaluate(auditFn, auditArgs);
        sr.issues.forEach(it => pushDedup(allIssues, it, safeLabel));
        sr.warnings.forEach(w => pushDedup(allWarnings, w, safeLabel));
      }
      if (staticRes.submode === 'workspace') {
        const missingStates = ['normal', 'empty', 'error'].filter(s => !checkedStates.includes(s));
        if (missingStates.length) {
          allWarnings.push({ code: 'PRODUCT_STATES_INCOMPLETE', missing: missingStates, message: `Workspace prototype missing states: ${missingStates.join(', ')}` });
        }
      }
      // Secondary viewports: initial state only (prevents 3x5=15 explosion)
      for (let vi = 1; vi < viewports.length; vi++) {
        await page.setViewportSize(viewports[vi]);
        await page.waitForTimeout(80);
        const vr = await page.evaluate(auditFn, auditArgs);
        const vTag = `${viewports[vi].width}x${viewports[vi].height}`;
        vr.issues.forEach(it => pushDedup(allIssues, it, vTag));
        vr.warnings.forEach(w => pushDedup(allWarnings, w, vTag));
      }
      if (opts.shot) {
        const absShot = path.resolve(opts.shot);
        fs.mkdirSync(path.dirname(absShot), { recursive: true });
        await page.setViewportSize(viewports[0]);
        await page.screenshot({ path: absShot, fullPage: true });
      }
      telemetry = { checkedStates, viewports: viewports.map(v => `${v.width}x${v.height}`), fontFallback: netState.fontFallback, exemptions: primaryRes.exemptions };
    } else {
      // Poster mode shot & telemetry
      if (opts.shot) {
        const absShot = path.resolve(opts.shot);
        fs.mkdirSync(path.dirname(absShot), { recursive: true });
        const c = page.locator('[data-canvas]').first();
        if (await c.count() > 0) await c.screenshot({ path: absShot });
        else await page.screenshot({ path: absShot, fullPage: true });
      }
      telemetry = { mode: 'poster', fontFallback: netState.fontFallback, exemptions: primaryRes.exemptions };
    }

    await context.close();
  } finally {
    if (ownsBrowser && browser) await browser.close().catch(() => {});
  }

  const finalIssues = opts.strict ? [...allIssues, ...allWarnings] : allIssues;
  const finalWarnings = opts.strict ? [] : allWarnings;

  return {
    ok: finalIssues.length === 0,
    mode: staticRes.mode,
    design: design.id,
    issues: finalIssues,
    warnings: finalWarnings,
    telemetry,
  };
}

if (import.meta.url === `file://${path.resolve(process.argv[1]).replace(/\\/g, '/')}` || process.argv[1]?.endsWith('inspect.mjs')) {
  (async () => {
    assertNodeVersion();
    const { flags, positional } = parseCli(process.argv.slice(2), CLI_SCHEMA);
    if (!positional[0]) {
      console.error('Usage: node scripts/inspect.mjs <target.html> [--shot=preview.png] [--mode=ppt|poster|product] [--viewports=1440x900,390x844] [--offline] [--strict] [--static-only]');
      process.exit(1);
    }
    const res = await inspectHtml(positional[0], flags);
    console.log(JSON.stringify(res, null, 2));
    process.exit(res.ok ? 0 : 1);
  })().catch((err) => {
    console.error(JSON.stringify({ ok: false, issues: [{ code: 'INSPECT_ERROR', message: err.message }], warnings: [], telemetry: null }, null, 2));
    process.exit(2);
  });
}
