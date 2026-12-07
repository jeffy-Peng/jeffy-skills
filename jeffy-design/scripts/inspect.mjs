#!/usr/bin/env node
/**
 * jeffy-design 确定性体检器 v5（三路压测加固版）
 * 1. 静态源码：仅扫描 <style>、内联 style 与 SVG 颜色属性，严禁 :root 外裸色号；SVG 禁硬编码字体（豁免 var(--*) 与 inherit）；拦截废弃 data-notes
 * 2. 智能白名单：自动从 #jeffy-manifest.design 识别 5 套风格的合法字号白名单（--sizes 可显式覆盖），豁免 data-cover-scale 封面大字
 * 3. 浏览器实测：祖先链可见性递归过滤（根治隐藏页 SVG 白字 1.00:1 误报）/ 多层半透明底色合成 / 防 scale(<1) 与 SVG viewBox 隐性缩字
 *    / 对比度≥4.5:1 / 叶子文本碰撞 / 画布溢出与容器内吞字(INNER_CLIP) / 零裂图拉伸 / 禁左侧粗彩条
 * 4. 质量与结构审计（warnings，--strict 升级为 error）：MANIFEST_INCOMPLETE / TEXT_OVERLOAD / LAYOUT_VOID / EMPTY_SPEAKER_NOTES
 * 5. 跨平台自愈：自动探测带 playwright 的 Python 解释器；国内环境 Google Fonts 4s 超时自动降级回落本地字体
 *
 * 用法：node scripts/inspect.mjs <input.html> [--sizes=...] [--shot=out.png] [--strict]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const DESIGN_SIZES = {
  apple:     [11, 12, 14, 17, 20, 28, 44, 72],
  huawei:    [11, 12, 14, 16, 20, 26, 40, 56],
  mckinsey:  [11, 12, 14, 16, 20, 28, 44, 60],
  linear:    [11, 12, 14, 16, 20, 28, 44, 60],
  anthropic: [11, 12, 14, 16, 20, 28, 42, 60],
};

function detectPython() {
  const candidates = process.platform === 'win32'
    ? [['python', []], ['py', ['-3']], ['python3', []]]
    : [['python3', []], ['python', []]];
  for (const [cmd, prefix] of candidates) {
    const r = spawnSync(cmd, [...prefix, '-c', 'import playwright'], { encoding: 'utf8' });
    if (r.status === 0) return { cmd, prefix };
  }
  return { cmd: 'python', prefix: [] };
}

const args = process.argv.slice(2);
const htmlArg = args.find(a => !a.startsWith('--'));
if (!htmlArg) {
  console.error('用法: node scripts/inspect.mjs <input.html> [--sizes=11,12,14,...] [--shot=out.png] [--strict]');
  process.exit(1);
}

const htmlPath = path.resolve(htmlArg);
const sizesFlag = args.find(a => a.startsWith('--sizes='))?.split('=')[1];
const shotArg = args.find(a => a.startsWith('--shot='))?.split('=')[1];
const strictMode = args.includes('--strict');

const raw = fs.readFileSync(htmlPath, 'utf8');
const issues = [];
const warnings = [];

// 解析 #jeffy-manifest（用于自动推断风格字号白名单与结构完整性校验）
let manifestObj = null;
const manifestMatch = raw.match(/<script[^>]*id=["']jeffy-manifest["'][^>]*>([\s\S]*?)<\/script>/i);
if (manifestMatch) {
  try {
    manifestObj = JSON.parse(manifestMatch[1].trim());
  } catch (e) {
    warnings.push({ code: 'MANIFEST_INVALID_JSON', message: `#jeffy-manifest JSON 解析失败: ${e.message}` });
  }
}

const detectedDesign = (manifestObj?.design || '').toLowerCase();
const allowedSizes = sizesFlag
  ? sizesFlag.split(',').map(Number).filter(n => !Number.isNaN(n))
  : (DESIGN_SIZES[detectedDesign] || DESIGN_SIZES.apple);

const cleanHtml = raw
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<script[\s\S]*?<\/script>/gi, '');

// 1. 精准裸色号扫描（剥离 :root 块，安全处理注释与括号）
function stripRootBlocks(css) {
  let out = '';
  let i = 0;
  while (i < css.length) {
    const idx = css.indexOf(':root', i);
    if (idx === -1) { out += css.slice(i); break; }
    out += css.slice(i, idx);
    const braceStart = css.indexOf('{', idx);
    if (braceStart === -1) { out += css.slice(idx); break; }
    let depth = 0, j = braceStart;
    for (; j < css.length; j++) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}') { depth--; if (depth === 0) { j++; break; } }
    }
    i = j;
  }
  return out;
}

const styleSources = [];
const cleanNoMask = cleanHtml.replace(/<mask[\s\S]*?<\/mask>/gi, '');
for (const m of cleanHtml.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) {
  const css = stripRootBlocks(m[1].replace(/\/\*[\s\S]*?\*\//g, ''));
  styleSources.push(css);
}
for (const m of cleanNoMask.matchAll(/\bstyle\s*=\s*["']([^"']+)["']/gi)) {
  styleSources.push(m[1]);
}
for (const m of cleanNoMask.matchAll(/\b(?:fill|stroke|stop-color|flood-color|lighting-color|color)\s*=\s*["']([^"']+)["']/gi)) {
  styleSources.push(m[1]);
}
const colorText = styleSources.join('\n').replace(/url\s*\([^)]+\)/gi, '');
const rawColors = [...new Set([...colorText.matchAll(/(#[0-9a-fA-F]{3,8}\b|(?:rgba?|hsla?|oklch)\s*\([^)]+\))/gi)].map(m => m[1]))];
if (rawColors.length > 0) {
  issues.push({ code: 'RAW_COLOR', message: `:root 之外发现 ${rawColors.length} 处裸色号，须改用 var(--...) 或 color-mix()`, samples: rawColors.slice(0, 8) });
}

// 2. SVG 硬编码字体（豁免 var(--*) 与 inherit）+ 废弃 data-notes 拦截
const badSvgFonts = [];
const isAllowedSvgFont = v => v.includes('var(--') || /^inherit$/i.test(v.trim());
for (const svg of [...cleanHtml.matchAll(/<svg[\s\S]*?<\/svg>/gi)].map(m => m[0])) {
  for (const m of svg.matchAll(/<(?:svg|g|text|tspan)[^>]*\bfont-family\s*=\s*["']([^"']+)["']/gi)) {
    if (!isAllowedSvgFont(m[1])) badSvgFonts.push(m[1]);
  }
  for (const m of svg.matchAll(/<(?:svg|g|text|tspan)[^>]*\bstyle\s*=\s*["'][^"']*font-family\s*:\s*([^;"']+)/gi)) {
    if (!isAllowedSvgFont(m[1])) badSvgFonts.push(m[1].trim());
  }
}
if (badSvgFonts.length > 0) {
  issues.push({ code: 'SVG_RAW_FONT', message: 'SVG 元素发现硬编码字体名，须改用 var(--font-*) 或 inherit', samples: [...new Set(badSvgFonts)].slice(0, 5) });
}
if (/\bdata-notes\s*=/i.test(cleanHtml)) {
  issues.push({ code: 'DEPRECATED_DATA_NOTES', message: '检测到已废弃的 data-notes 属性，请改用每页内部 <aside class="speaker-notes">' });
}

// 3. PPT Manifest 完整性检查
const isPptHtml = /class=["'][^"']*\bslide\b/.test(cleanHtml);
if (isPptHtml) {
  const missing = [];
  if (!manifestObj) missing.push('#jeffy-manifest');
  else {
    if (!manifestObj.coreQuestion || !String(manifestObj.coreQuestion).trim()) missing.push('coreQuestion');
    if (!manifestObj.ask || !String(manifestObj.ask).trim()) missing.push('ask');
    if (!Array.isArray(manifestObj.facts) || manifestObj.facts.length === 0) missing.push('facts');
    if (!Array.isArray(manifestObj.pages) || manifestObj.pages.length === 0) missing.push('pages');
  }
  if (missing.length > 0) {
    warnings.push({ code: 'MANIFEST_INCOMPLETE', message: `PPT 缺少关键元数据字段: ${missing.join(', ')}` });
  }
}

// 4. 浏览器确定性实测
const fileUrl = pathToFileURL(htmlPath).href;
const pyProbe = `
import json, os, re, sys
from playwright.sync_api import sync_playwright

url, sizes_json, shot, mode_json = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
allowed = json.loads(sizes_json)
consumption_mode = json.loads(mode_json)

CHECK_JS = """(allowedArr) => {
  const allowed = new Set(allowedArr);
  const badSizes = new Set(), scaled = [], svgScaled = [], lowContrast = [], collisions = [], fonts = new Set();
  const brokenImages = [], distortedImages = [], safeZoneOverflows = [], innerClips = [], leftAccentBars = [];

  function isVisible(el) {
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const cs = getComputedStyle(cur);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
      cur = cur.parentElement;
    }
    return true;
  }
  function parseRGB(str) {
    if (!str) return null;
    const m = str.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?/);
    if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
    const s = str.match(/color\\(srgb\\s+([\\d.]+)\\s+([\\d.]+)\\s+([\\d.]+)(?:\\s*\\/\\s*([\\d.]+))?\\)/);
    if (s) return [Math.round(+s[1]*255), Math.round(+s[2]*255), Math.round(+s[3]*255), s[4] === undefined ? 1 : +s[4]];
    return null;
  }
  function lum([r, g, b]) {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  function blendRGB(fg, bg) {
    const a = fg[3];
    return [
      Math.round(fg[0] * a + bg[0] * (1 - a)),
      Math.round(fg[1] * a + bg[1] * (1 - a)),
      Math.round(fg[2] * a + bg[2] * (1 - a)),
      1
    ];
  }
  function effectiveBg(el) {
    // 收集祖先链背景色从外到内逐层合成，兼容 color-mix 半透明浅底
    const layers = [];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const c = parseRGB(getComputedStyle(cur).backgroundColor);
      if (c && c[3] > 0.02) {
        layers.push(c);
        if (c[3] >= 0.99) break;
      }
      cur = cur.parentElement;
    }
    let acc = [255, 255, 255, 1];
    for (let i = layers.length - 1; i >= 0; i--) {
      acc = blendRGB(layers[i], acc);
    }
    const svg = el.closest('svg');
    if (svg) {
      const tr = el.getBoundingClientRect();
      if (tr.width > 0 && tr.height > 0) {
        const cx = tr.left + tr.width / 2, cy = tr.top + tr.height / 2;
        for (const s of svg.querySelectorAll('rect, circle, ellipse, polygon, path')) {
          if (s.closest('defs, mask')) continue;
          if (!(el.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_PRECEDING)) continue;
          const sr = s.getBoundingClientRect();
          if (sr.width < 4 || sr.height < 4) continue;
          if (cx >= sr.left && cx <= sr.right && cy >= sr.top && cy <= sr.bottom) {
            const scs = getComputedStyle(s);
            const fc = parseRGB(scs.fill);
            if (!fc) continue;
            const fo = parseFloat(scs.fillOpacity || '1') * parseFloat(scs.opacity || '1');
            const alpha = fc[3] * (isNaN(fo) ? 1 : fo);
            if (alpha > 0.02) acc = blendRGB([fc[0], fc[1], fc[2], alpha], acc);
          }
        }
      }
    }
    return acc;
  }

  // 1. 容器与元素级 scale(<1) 检测
  for (const el of document.querySelectorAll('body *')) {
    if (el.classList.contains('stage-wrapper') || el.closest('[data-print-hide]') || el.closest('aside.speaker-notes')) continue;
    if (!isVisible(el)) continue;
    const cs = getComputedStyle(el);
    const tf = cs.transform;
    if (!tf || tf === 'none') continue;
    let sx = 1, sy = 1;
    if (tf.startsWith('matrix(')) {
      const n = tf.slice(7, -1).split(',').map(Number);
      sx = Math.hypot(n[0], n[1]); sy = Math.hypot(n[2], n[3]);
    } else if (tf.startsWith('matrix3d(')) {
      const n = tf.slice(9, -1).split(',').map(Number);
      sx = Math.hypot(n[0], n[1], n[2]); sy = Math.hypot(n[4], n[5], n[6]);
    }
    if (sx < 0.99 || sy < 0.99) scaled.push(el.tagName + ':' + Math.min(sx, sy).toFixed(2));
  }

  // 2. SVG viewBox 隐性缩字检测
  for (const svg of document.querySelectorAll('svg')) {
    if (svg.closest('[data-print-hide]') || svg.closest('aside.speaker-notes') || !isVisible(svg)) continue;
    const vb = svg.viewBox && svg.viewBox.baseVal;
    if (!vb || !vb.width || !vb.height) continue;
    const r = svg.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) continue;
    const ratio = Math.min(r.width / vb.width, r.height / vb.height);
    if (ratio < 0.72) {
      for (const t of svg.querySelectorAll('text')) {
        const fs = parseFloat(getComputedStyle(t).fontSize || '12');
        if (fs * ratio < 9.5) {
          svgScaled.push((t.textContent || '').trim().slice(0, 12) + ' (等效' + (fs * ratio).toFixed(1) + 'px)');
          break;
        }
      }
    }
  }

  // 3. [data-canvas] 溢出 + 卡片容器内部 overflow:hidden 吞字检测
  for (const cv of document.querySelectorAll('[data-canvas]')) {
    if (!isVisible(cv)) continue;
    if (cv.scrollWidth > cv.clientWidth + 2 || cv.scrollHeight > cv.clientHeight + 2) {
      safeZoneOverflows.push('canvas scroll overflow ' + cv.scrollWidth + 'x' + cv.scrollHeight + ' > ' + cv.clientWidth + 'x' + cv.clientHeight);
    }
    const cr = cv.getBoundingClientRect();
    for (const child of cv.querySelectorAll('img, svg, p, h1, h2, h3, h4, table, ul, li')) {
      if (child.closest('[data-print-hide]') || child.closest('aside.speaker-notes') || !isVisible(child)) continue;
      const r = child.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (r.left < cr.left - 1 || r.top < cr.top - 1 || r.right > cr.right + 1 || r.bottom > cr.bottom + 1) {
        safeZoneOverflows.push(child.tagName + ' 越出画布边界');
        break;
      }
    }
    for (const box of cv.querySelectorAll('div, section, article, td, th')) {
      if (box === cv || box.closest('[data-print-hide]') || box.closest('aside.speaker-notes') || !isVisible(box)) continue;
      const bcs = getComputedStyle(box);
      if ((bcs.overflowY === 'hidden' || bcs.overflowY === 'clip') && box.clientHeight > 20 && box.scrollHeight > box.clientHeight + 4) {
        const txt = (box.textContent || '').trim().slice(0, 14);
        if (txt) innerClips.push(txt + ' (' + box.scrollHeight + '>' + box.clientHeight + ')');
      }
    }
  }

  // 4. 零裂图与零拉伸检测
  for (const img of document.querySelectorAll('img')) {
    if (img.closest('[data-print-hide]') || img.closest('aside.speaker-notes') || !isVisible(img)) continue;
    const cs = getComputedStyle(img);
    if (!img.complete || img.naturalWidth === 0) {
      brokenImages.push(img.getAttribute('src') || '(no src)');
      continue;
    }
    const r = img.getBoundingClientRect();
    if (r.width > 4 && r.height > 4 && cs.objectFit !== 'contain' && cs.objectFit !== 'scale-down' && cs.objectFit !== 'cover') {
      const natRatio = img.naturalWidth / img.naturalHeight;
      const renRatio = r.width / r.height;
      if (Math.abs(natRatio - renRatio) / natRatio > 0.04) {
        distortedImages.push((img.getAttribute('alt') || img.getAttribute('src') || 'img').slice(0, 24));
      }
    }
  }

  // 5. 叶子文本字号、对比度与跨元素碰撞检测（仅扫描真正可见节点）
  const rects = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walk.nextNode())) {
    const txt = (node.nodeValue || '').trim();
    if (!txt) continue;
    const el = node.parentElement;
    if (!el || el.closest('[data-print-hide]') || el.closest('aside.speaker-notes') || !isVisible(el)) continue;

    const range = document.createRange();
    range.selectNodeContents(node);
    const r = range.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;

    const cs = getComputedStyle(el);
    const fs = Math.round(parseFloat(cs.fontSize) * 10) / 10;
    const maxAllowed = Math.max(...allowedArr);
    const inCoverH1 = Boolean(el.closest('.slide:first-of-type h1')) && fs >= maxAllowed && fs <= maxAllowed * 1.75;
    const isCoverScale = Boolean(el.closest('[data-cover-scale]')) || inCoverH1;
    if (!isCoverScale && !allowed.has(fs)) badSizes.add(fs + 'px (' + txt.slice(0, 12) + ')');
    fonts.add(cs.fontFamily.split(',')[0].replace(/["']/g, '').trim());

    const rawFg = parseRGB(el.closest('svg') ? (cs.fill || cs.color) : cs.color);
    const bg = effectiveBg(el);
    if (rawFg && bg) {
      const elOp = parseFloat(cs.opacity || '1');
      const alpha = rawFg[3] * (isNaN(elOp) ? 1 : elOp);
      if (alpha > 0.02) {
        const fg = alpha < 0.99 ? blendRGB([rawFg[0], rawFg[1], rawFg[2], alpha], bg) : rawFg;
        const L1 = Math.max(lum(fg), lum(bg)), L2 = Math.min(lum(fg), lum(bg));
        const ratio = (L1 + 0.05) / (L2 + 0.05);
        if (ratio < 4.5) lowContrast.push(txt.slice(0, 10) + ' (' + ratio.toFixed(2) + ':1 < 4.5)');
      }
    }

    if (r.width > 2 && r.height > 2) rects.push({ el, txt: txt.slice(0, 10), r });
  }

  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (ox > 3 && oy > 3) collisions.push(a.txt + ' <> ' + b.txt);
    }
  }

  // 6. 左侧粗彩条硬拦截
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg') || el.closest('[data-print-hide]') || el.closest('aside.speaker-notes') || !isVisible(el)) continue;
    const cs = getComputedStyle(el);
    const bl = parseFloat(cs.borderLeftWidth || '0');
    const br = parseFloat(cs.borderRightWidth || '0');
    const bt = parseFloat(cs.borderTopWidth || '0');
    if (bl >= 2.5 && cs.borderLeftStyle !== 'none' && (bl > br + 0.5 || bl > bt + 0.5)) {
      leftAccentBars.push(el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).trim().split(/\\s+/)[0] : '') + ' (border-left:' + bl + 'px)');
    }
  }

  const overflowX = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
  return {
    badSizes: [...badSizes], scaled: scaled.slice(0, 6), svgScaled: svgScaled.slice(0, 6),
    lowContrast: lowContrast.slice(0, 6), collisions: collisions.slice(0, 6),
    brokenImages, distortedImages, safeZoneOverflows: safeZoneOverflows.slice(0, 6),
    innerClips: innerClips.slice(0, 6), leftAccentBars: leftAccentBars.slice(0, 6),
    fonts: [...fonts], overflowX
  };
}"""

QUALITY_JS = """(mode) => {
  const limits = { keynote: 240, hybrid: 480, 'read-ahead': 650 };
  const limit = limits[mode] || 480;
  const textOverloads = [], layoutVoids = [], emptyNotes = [], perSlide = [];
  const slides = [...document.querySelectorAll('.slide[data-canvas]')];
  let totalChars = 0, totalSvgs = 0, maxChars = 0, maxCharsPage = '';
  slides.forEach((sl, idx) => {
    const pLabel = 'P' + (idx + 1);
    const clone = sl.cloneNode(true);
    clone.querySelectorAll('aside.speaker-notes, [data-print-hide], style, script').forEach(n => n.remove());
    const chars = (clone.textContent || '').replace(/\\s+/g, '').length;
    totalChars += chars;
    if (chars > maxChars) { maxChars = chars; maxCharsPage = pLabel; }
    if (chars > limit) {
      textOverloads.push(pLabel + ': ' + chars + '字 > ' + limit + ' (' + mode + ')');
    }
    const noteEl = sl.querySelector('aside.speaker-notes');
    const noteChars = noteEl ? (noteEl.textContent || '').replace(/\\s+/g, '').length : 0;
    if (mode !== 'read-ahead' && noteChars === 0) {
      emptyNotes.push(pLabel);
    }
    const svgCount = sl.querySelectorAll('svg').length;
    totalSvgs += svgCount;
    let voidH = null;
    if (idx > 0) {
      const body = sl.querySelector('.slide-body') || sl;
      const br = body.getBoundingClientRect();
      let maxBottom = br.top;
      for (const ch of body.querySelectorAll('*')) {
        if (ch.closest('aside.speaker-notes, [data-print-hide], .slide-foot')) continue;
        const cs = getComputedStyle(ch);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = ch.getBoundingClientRect();
        if (r.width > 4 && r.height > 4 && r.bottom <= br.bottom + 2) {
          const hasBg = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent';
          const hasTxt = [...ch.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim());
          if (hasTxt || ch.tagName === 'SVG' || ch.tagName === 'IMG' || hasBg) {
            if (r.bottom > maxBottom) maxBottom = r.bottom;
          }
        }
      }
      voidH = Math.max(0, Math.round(br.bottom - maxBottom));
      if (voidH > 150) layoutVoids.push(pLabel + ' 底部留白 ' + voidH + 'px (>150px)');
    }
    perSlide.push({ page: pLabel, chars, bottomVoidPx: voidH, svgCount, noteChars });
  });
  return {
    textOverloads, layoutVoids, emptyNotes,
    telemetry: {
      consumptionMode: mode,
      slideCount: slides.length,
      avgCharsPerSlide: slides.length ? Math.round(totalChars / slides.length) : 0,
      maxCharsSlide: maxCharsPage ? (maxCharsPage + ':' + maxChars) : '',
      totalSvgs,
      perSlide
    }
  };
}"""

EXPORT_CHECK_JS = """() => {
  const hiddenSteps = [...document.querySelectorAll('[data-step]')].filter(el => {
    const cs = getComputedStyle(el);
    return cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.99;
  }).length;
  const visibleNotes = [...document.querySelectorAll('aside.speaker-notes, [data-print-hide]')].filter(el => getComputedStyle(el).display !== 'none').length;
  return { hiddenSteps, visibleNotes };
}"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1420, 'height': 980}, device_scale_factor=2)
    # 防止国内环境直连 Google Fonts 卡死 30s 超时
    def handle_fonts(route):
        try:
            resp = route.fetch(timeout=4000)
            route.fulfill(response=resp)
        except Exception:
            route.abort()
    page.route('**/*fonts.googleapis.com/**', handle_fonts)
    page.route('**/*fonts.gstatic.com/**', handle_fonts)

    page.goto(url, wait_until='load', timeout=15000)
    try:
        page.wait_for_load_state('networkidle', timeout=5000)
    except Exception:
        pass
    page.evaluate('() => document.fonts.ready')

    vp_info = page.evaluate("""() => {
      const c = document.querySelector('[data-canvas]');
      const ds = c ? (c.getAttribute('data-size') || '') : '';
      let mv = '';
      const mEl = document.getElementById('jeffy-manifest');
      if (mEl) { try { const j = JSON.parse(mEl.textContent || '{}'); mv = j.viewport || ''; } catch {} }
      return { ds, mv };
    }""")
    if vp_info.get('mv'):
        mm = re.search(r'(\\d+)\\s*[x×]\\s*(\\d+)', vp_info['mv'], re.I)
        if mm:
            page.set_viewport_size({'width': int(mm.group(1)), 'height': int(mm.group(2))})
            page.wait_for_timeout(120)
    elif vp_info.get('ds'):
        dm = re.search(r'(\\d+)\\s*[x×]\\s*(\\d+|auto)', vp_info['ds'], re.I)
        if dm:
            cw = int(dm.group(1))
            ch = int(dm.group(2)) if dm.group(2).lower() != 'auto' else 980
            if cw > 1420 or ch > 980:
                page.set_viewport_size({'width': max(1420, cw + 40), 'height': max(980, ch + 60)})
                page.wait_for_timeout(120)

    has_slides = page.locator('.slide[data-canvas]').count() > 0
    states = [{'state': 'initial', **page.evaluate(CHECK_JS, allowed)}]
    if shot and not has_slides:
        page.screenshot(path=shot, full_page=True)

    state_mismatches = []
    triggers = page.locator('[data-inspect-state]')
    for i in range(triggers.count()):
        t = triggers.nth(i)
        if not t.is_visible():
            continue
        label = t.get_attribute('data-inspect-state') or f'state-{i+1}'
        t.click()
        page.wait_for_timeout(320)
        cur_state = page.evaluate("""() => {
          const el = document.querySelector('[data-current-state]');
          return el ? el.getAttribute('data-current-state') : null;
        }""")
        if cur_state is not None and cur_state != label:
            state_mismatches.append(f'clicked {label}, got {cur_state}')
        states.append({'state': label, **page.evaluate(CHECK_JS, allowed)})
        if shot:
            base, ext = os.path.splitext(shot)
            page.screenshot(path=f'{base}.{label}{ext}', full_page=True)

    if has_slides and page.locator('#nextBtn').count() > 0:
        slide_count = page.locator('.slide[data-canvas]').count()
        for s_idx in range(slide_count):
            step_btn = page.locator('#stepBtn')
            if step_btn.count() > 0 and step_btn.is_visible():
                pending = page.locator('.slide.active [data-step]:not(.is-revealed)').count()
                for st_i in range(pending):
                    step_btn.click()
                    page.wait_for_timeout(180)
                    states.append({'state': f'p{s_idx+1}-step{st_i+1}', **page.evaluate(CHECK_JS, allowed)})
            if s_idx < slide_count - 1:
                next_btn = page.locator('#nextBtn')
                if next_btn.is_visible() and not next_btn.is_disabled():
                    next_btn.click()
                    page.wait_for_timeout(180)
                    states.append({'state': f'p{s_idx+2}-init', **page.evaluate(CHECK_JS, allowed)})

    export_audit = None
    quality_audit = None
    if has_slides or page.locator('[data-step]').count() > 0:
        page.evaluate("() => { document.body.classList.add('export-mode'); window.dispatchEvent(new Event('resize')); }")
        page.evaluate('() => document.fonts.ready')
        page.evaluate('() => Promise.all([...document.images].map(img => img.decode().catch(() => {})))')
        page.wait_for_timeout(150)
        export_audit = page.evaluate(EXPORT_CHECK_JS)
        states.append({'state': 'export-mode', **page.evaluate(CHECK_JS, allowed)})
        if has_slides:
            quality_audit = page.evaluate(QUALITY_JS, consumption_mode)
        if shot and has_slides:
            base, ext = os.path.splitext(shot)
            os.makedirs(os.path.dirname(os.path.abspath(shot)), exist_ok=True)
            slides = page.locator('.slide[data-canvas]')
            for i in range(slides.count()):
                slides.nth(i).screenshot(path=f'{base}.p{i+1}{ext}')

    browser.close()
print(json.dumps({'states': states, 'exportAudit': export_audit, 'qualityAudit': quality_audit, 'stateMismatches': state_mismatches}, ensure_ascii=False))
`;

const py = detectPython();
const consumptionMode = manifestObj?.consumptionMode || 'hybrid';
const res = spawnSync(py.cmd, [...py.prefix, '-c', pyProbe, fileUrl, JSON.stringify(allowedSizes), shotArg || '', JSON.stringify(consumptionMode)], { encoding: 'utf8' });

if (res.status !== 0) {
  issues.push({ code: 'BROWSER_FAIL', message: '浏览器实测失败', detail: (res.stderr || res.stdout).trim() });
} else {
  const { states, exportAudit, qualityAudit, stateMismatches } = JSON.parse(res.stdout.trim());
  const allFonts = new Set();
  for (const s of states) {
    s.fonts.forEach(f => allFonts.add(f));
    if (s.badSizes.length) issues.push({ code: 'OFF_SCALE_FONT_SIZE', state: s.state, samples: s.badSizes.slice(0, 6) });
    if (s.scaled.length) issues.push({ code: 'SCALE_CHEAT', state: s.state, samples: s.scaled });
    if (s.svgScaled.length) issues.push({ code: 'SVG_SCALE_CHEAT', state: s.state, samples: s.svgScaled });
    if (s.lowContrast.length) issues.push({ code: 'LOW_CONTRAST', state: s.state, samples: s.lowContrast });
    if (s.collisions.length) issues.push({ code: 'TEXT_COLLISION', state: s.state, samples: s.collisions });
    if (s.brokenImages.length) issues.push({ code: 'BROKEN_IMAGE', state: s.state, samples: s.brokenImages });
    if (s.distortedImages.length) issues.push({ code: 'DISTORTED_IMAGE', state: s.state, samples: s.distortedImages });
    if (s.safeZoneOverflows.length) issues.push({ code: 'SAFE_ZONE_OVERFLOW', state: s.state, samples: s.safeZoneOverflows });
    if (s.innerClips.length) issues.push({ code: 'INNER_CLIP', state: s.state, message: '检测到容器内 overflow:hidden 截断吞字', samples: s.innerClips });
    if (s.leftAccentBars.length) issues.push({ code: 'LEFT_ACCENT_BAR', state: s.state, message: '严禁卡片/提示框/标题使用左侧粗彩条（border-left）', samples: s.leftAccentBars });
    if (s.overflowX) issues.push({ code: 'OVERFLOW_X', state: s.state });
  }
  if (stateMismatches && stateMismatches.length) {
    issues.push({ code: 'STATE_NOT_CHANGED', message: '点击 [data-inspect-state] 后 [data-current-state] 未切换至目标态', samples: stateMismatches });
  }
  if (exportAudit) {
    if (exportAudit.hiddenSteps > 0) issues.push({ code: 'EXPORT_HIDDEN_STEP', message: `export-mode 下仍有 ${exportAudit.hiddenSteps} 个 [data-step] 未展开至终态` });
    if (exportAudit.visibleNotes > 0) issues.push({ code: 'EXPORT_VISIBLE_CHROME', message: `export-mode 下仍有 ${exportAudit.visibleNotes} 个讲稿或 [data-print-hide] 控件未隐藏` });
  }
  let telemetry = null;
  if (qualityAudit) {
    telemetry = qualityAudit.telemetry || null;
    if (telemetry) telemetry.factsCount = Array.isArray(manifestObj?.facts) ? manifestObj.facts.length : 0;
    const targetList = strictMode ? issues : warnings;
    if (qualityAudit.textOverloads?.length) targetList.push({ code: 'TEXT_OVERLOAD', message: '单页可见字数超出所选消费模式推荐上限，建议拆页或精简文案', samples: qualityAudit.textOverloads });
    if (qualityAudit.layoutVoids?.length) targetList.push({ code: 'LAYOUT_VOID', message: '页面主体底部留白过大，建议调整垂直排版或补充实质支撑内容', samples: qualityAudit.layoutVoids });
    if (qualityAudit.emptyNotes?.length) targetList.push({ code: 'EMPTY_SPEAKER_NOTES', message: '以下页面缺少内嵌逐字稿 <aside class="speaker-notes">', samples: qualityAudit.emptyNotes });
  }
  console.log(JSON.stringify({
    ok: issues.length === 0,
    design: detectedDesign || 'auto-default(apple)',
    allowedSizes,
    checkedStates: states.map(s => s.state),
    fonts: [...allFonts],
    issues,
    warnings,
    telemetry
  }, null, 2));
  process.exit(issues.length === 0 ? 0 : 1);
}

console.log(JSON.stringify({ ok: false, issues, warnings }, null, 2));
process.exit(1);
