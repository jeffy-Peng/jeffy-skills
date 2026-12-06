#!/usr/bin/env node
/**
 * jeffy-design 确定性体检器 v4（双模型红队加固版）
 * 1. 静态源码：仅扫描 <style>、内联 style 与 SVG 颜色属性，严禁 :root 外裸色号（不误杀正文 #2025 / url(#id)）
 * 2. 静态源码：SVG (<svg|g|text|tspan>) 严禁硬编码字体；拦截已废弃的 data-notes 属性
 * 3. 浏览器实测：字号白名单 / 矩阵模长防容器与元素 scale(<1)（不误杀 rotate）/ 对比度≥4.5:1（兼容 tspan & color-mix）
 *    / 叶子文本碰撞 / [data-canvas] 纵向与安全区溢出 / 零裂图与零拉伸（豁免 contain/scale-down）
 * 4. 交互态与导出终态：逐个点击 [data-inspect-state]；含 .slide/[data-step] 自动切入 body.export-mode 复核并产出纯净逐页截图
 *
 * 用法：node scripts/inspect.mjs <input.html> [--sizes=11,12,14,17,20,28,44,72] [--shot=out.png]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const htmlArg = args.find(a => !a.startsWith('--'));
if (!htmlArg) {
  console.error('用法: node scripts/inspect.mjs <input.html> [--sizes=11,12,14,17,20,28,44,72] [--shot=out.png]');
  process.exit(1);
}

const htmlPath = path.resolve(htmlArg);
const sizesArg = args.find(a => a.startsWith('--sizes='))?.split('=')[1] || '11,12,14,17,20,28,44,72';
const allowedSizes = sizesArg.split(',').map(Number).filter(n => !Number.isNaN(n));
const shotArg = args.find(a => a.startsWith('--shot='))?.split('=')[1];

const raw = fs.readFileSync(htmlPath, 'utf8');
const issues = [];

const cleanHtml = raw
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<script[\s\S]*?<\/script>/gi, '');

// 1. 精准裸色号扫描：仅查 <style> 块（剥离 :root）、内联 style="" 与 SVG 颜色属性，排除 url(#...) 与 <mask> 内部显隐控制值
const styleSources = [];
const cleanNoMask = cleanHtml.replace(/<mask[\s\S]*?<\/mask>/gi, '');
for (const m of cleanHtml.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) {
  const css = m[1]
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/:root[^{]*\{[\s\S]*?\}/g, '');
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

// 2. SVG 硬编码字体（覆盖 svg/g/text/tspan 的属性与内联 style）+ 废弃 data-notes 拦截
const badSvgFonts = [];
for (const svg of [...cleanHtml.matchAll(/<svg[\s\S]*?<\/svg>/gi)].map(m => m[0])) {
  for (const m of svg.matchAll(/<(?:svg|g|text|tspan)[^>]*\bfont-family\s*=\s*["']([^"']+)["']/gi)) {
    if (!m[1].includes('var(--')) badSvgFonts.push(m[1]);
  }
  for (const m of svg.matchAll(/<(?:svg|g|text|tspan)[^>]*\bstyle\s*=\s*["'][^"']*font-family\s*:\s*([^;"']+)/gi)) {
    if (!m[1].includes('var(--')) badSvgFonts.push(m[1].trim());
  }
}
if (badSvgFonts.length > 0) {
  issues.push({ code: 'SVG_RAW_FONT', message: 'SVG 元素发现硬编码字体名，须改用 var(--font-*) 或继承 CSS 类', samples: [...new Set(badSvgFonts)].slice(0, 5) });
}
if (/\bdata-notes\s*=/i.test(cleanHtml)) {
  issues.push({ code: 'DEPRECATED_DATA_NOTES', message: '检测到已废弃的 data-notes 属性，请改用每页内部 <aside class="speaker-notes">' });
}

// 3 & 4. 浏览器确定性实测
const fileUrl = pathToFileURL(htmlPath).href;
const pyProbe = `
import json, os, sys
from playwright.sync_api import sync_playwright

url, sizes_json, shot = sys.argv[1], sys.argv[2], sys.argv[3]
allowed = json.loads(sizes_json)

CHECK_JS = """(allowedArr) => {
  const allowed = new Set(allowedArr);
  const badSizes = new Set(), scaled = [], lowContrast = [], collisions = [], fonts = new Set();
  const brokenImages = [], distortedImages = [], safeZoneOverflows = [], leftAccentBars = [];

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
    let baseBg = [255, 255, 255, 1];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const c = parseRGB(getComputedStyle(cur).backgroundColor);
      if (c && c[3] > 0.85) { baseBg = c; break; }
      cur = cur.parentElement;
    }
    const svg = el.closest('svg');
    if (svg) {
      const tr = el.getBoundingClientRect();
      const cx = tr.left + tr.width / 2, cy = tr.top + tr.height / 2;
      let acc = baseBg;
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
      return acc;
    }
    return baseBg;
  }

  // 容器与元素级 scale(<1) 检测（用矩阵基向量模长，不误杀 rotate）
  for (const el of document.querySelectorAll('body *')) {
    if (el.classList.contains('stage-wrapper') || el.closest('[data-print-hide]') || el.closest('aside.speaker-notes')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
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

  // [data-canvas] 画布与安全区溢出检测（防止 overflow:hidden 吞掉越界内容）
  for (const cv of document.querySelectorAll('[data-canvas]')) {
    const cs = getComputedStyle(cv);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (cv.scrollWidth > cv.clientWidth + 2 || cv.scrollHeight > cv.clientHeight + 2) {
      safeZoneOverflows.push('canvas scroll overflow ' + cv.scrollWidth + 'x' + cv.scrollHeight + ' > ' + cv.clientWidth + 'x' + cv.clientHeight);
    }
    const cr = cv.getBoundingClientRect();
    for (const child of cv.querySelectorAll('img, svg, p, h1, h2, h3, table')) {
      if (child.closest('[data-print-hide]') || child.closest('aside.speaker-notes')) continue;
      const ccs = getComputedStyle(child);
      if (ccs.display === 'none' || ccs.visibility === 'hidden' || parseFloat(ccs.opacity) === 0) continue;
      const r = child.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (r.left < cr.left - 1 || r.top < cr.top - 1 || r.right > cr.right + 1 || r.bottom > cr.bottom + 1) {
        safeZoneOverflows.push(child.tagName + ' 越出画布边界');
        break;
      }
    }
  }

  // 零裂图与零拉伸检测（豁免 contain / scale-down）
  for (const img of document.querySelectorAll('img')) {
    if (img.closest('[data-print-hide]') || img.closest('aside.speaker-notes')) continue;
    const cs = getComputedStyle(img);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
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

  // 叶子文本字号、对比度（兼容 SVG tspan）与跨元素碰撞检测
  const rects = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walk.nextNode())) {
    const txt = (node.nodeValue || '').trim();
    if (!txt) continue;
    const el = node.parentElement;
    if (!el || el.closest('[data-print-hide]') || el.closest('aside.speaker-notes')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;

    const fs = Math.round(parseFloat(cs.fontSize) * 10) / 10;
    if (!allowed.has(fs)) badSizes.add(fs + 'px (' + txt.slice(0, 12) + ')');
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

    const range = document.createRange();
    range.selectNodeContents(node);
    const r = range.getBoundingClientRect();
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

  // 左侧粗彩条硬拦截（所有设计严禁卡片/提示框/标题使用 border-left 强调条）
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg') || el.closest('[data-print-hide]') || el.closest('aside.speaker-notes')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const bl = parseFloat(cs.borderLeftWidth || '0');
    const br = parseFloat(cs.borderRightWidth || '0');
    const bt = parseFloat(cs.borderTopWidth || '0');
    if (bl >= 2.5 && cs.borderLeftStyle !== 'none' && (bl > br + 0.5 || bl > bt + 0.5)) {
      leftAccentBars.push(el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).trim().split(/\s+/)[0] : '') + ' (border-left:' + bl + 'px)');
    }
  }

  const overflowX = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
  return {
    badSizes: [...badSizes], scaled: scaled.slice(0, 6), lowContrast: lowContrast.slice(0, 6),
    collisions: collisions.slice(0, 6), brokenImages, distortedImages,
    safeZoneOverflows: safeZoneOverflows.slice(0, 6), leftAccentBars: leftAccentBars.slice(0, 6),
    fonts: [...fonts], overflowX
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
    page.goto(url, wait_until='networkidle')
    page.evaluate('() => document.fonts.ready')

    # 按画布声明（如 1920x1080 海报）或 manifest.viewport（如 390x844 移动端）动态对齐视口
    vp_info = page.evaluate("""() => {
      const c = document.querySelector('[data-canvas]');
      const ds = c ? (c.getAttribute('data-size') || '') : '';
      let mv = '';
      const mEl = document.getElementById('jeffy-manifest');
      if (mEl) { try { const j = JSON.parse(mEl.textContent || '{}'); mv = j.viewport || ''; } catch {} }
      return { ds, mv };
    }""")
    import re as _re
    if vp_info.get('mv'):
        mm = _re.search(r'(\\d+)\\s*[x×]\\s*(\\d+)', vp_info['mv'], _re.I)
        if mm:
            page.set_viewport_size({'width': int(mm.group(1)), 'height': int(mm.group(2))})
            page.wait_for_timeout(120)
    elif vp_info.get('ds'):
        dm = _re.search(r'(\\d+)\\s*[x×]\\s*(\\d+|auto)', vp_info['ds'], _re.I)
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

    # 标准演示壳体逐页 + 分步揭晓过程巡检（覆盖中间页与每一步展开）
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
    if has_slides or page.locator('[data-step]').count() > 0:
        page.evaluate("() => { document.body.classList.add('export-mode'); window.dispatchEvent(new Event('resize')); }")
        page.evaluate('() => document.fonts.ready')
        page.evaluate('() => Promise.all([...document.images].map(img => img.decode().catch(() => {})))')
        page.wait_for_timeout(150)
        export_audit = page.evaluate(EXPORT_CHECK_JS)
        states.append({'state': 'export-mode', **page.evaluate(CHECK_JS, allowed)})
        if shot and has_slides:
            base, ext = os.path.splitext(shot)
            slides = page.locator('.slide[data-canvas]')
            for i in range(slides.count()):
                slides.nth(i).screenshot(path=f'{base}.p{i+1}{ext}')

    browser.close()
print(json.dumps({'states': states, 'exportAudit': export_audit, 'stateMismatches': state_mismatches}, ensure_ascii=False))
`;

const res = spawnSync('python', ['-c', pyProbe, fileUrl, JSON.stringify(allowedSizes), shotArg || ''], { encoding: 'utf8' });
if (res.status !== 0) {
  issues.push({ code: 'BROWSER_FAIL', message: '浏览器实测失败', detail: (res.stderr || res.stdout).trim() });
} else {
  const { states, exportAudit, stateMismatches } = JSON.parse(res.stdout.trim());
  const allFonts = new Set();
  for (const s of states) {
    s.fonts.forEach(f => allFonts.add(f));
    if (s.badSizes.length) issues.push({ code: 'OFF_SCALE_FONT_SIZE', state: s.state, samples: s.badSizes.slice(0, 6) });
    if (s.scaled.length) issues.push({ code: 'SCALE_CHEAT', state: s.state, samples: s.scaled });
    if (s.lowContrast.length) issues.push({ code: 'LOW_CONTRAST', state: s.state, samples: s.lowContrast });
    if (s.collisions.length) issues.push({ code: 'TEXT_COLLISION', state: s.state, samples: s.collisions });
    if (s.brokenImages.length) issues.push({ code: 'BROKEN_IMAGE', state: s.state, samples: s.brokenImages });
    if (s.distortedImages.length) issues.push({ code: 'DISTORTED_IMAGE', state: s.state, samples: s.distortedImages });
    if (s.safeZoneOverflows.length) issues.push({ code: 'SAFE_ZONE_OVERFLOW', state: s.state, samples: s.safeZoneOverflows });
    if (s.leftAccentBars.length) issues.push({ code: 'LEFT_ACCENT_BAR', state: s.state, message: '严禁卡片/提示框/标题使用左侧粗彩条（border-left），请改为统一细边框、编号或留白分层', samples: s.leftAccentBars });
    if (s.overflowX) issues.push({ code: 'OVERFLOW_X', state: s.state });
  }
  if (stateMismatches && stateMismatches.length) {
    issues.push({ code: 'STATE_NOT_CHANGED', message: '点击 [data-inspect-state] 后 [data-current-state] 未切换至目标态', samples: stateMismatches });
  }
  if (exportAudit) {
    if (exportAudit.hiddenSteps > 0) issues.push({ code: 'EXPORT_HIDDEN_STEP', message: `export-mode 下仍有 ${exportAudit.hiddenSteps} 个 [data-step] 未展开至终态` });
    if (exportAudit.visibleNotes > 0) issues.push({ code: 'EXPORT_VISIBLE_CHROME', message: `export-mode 下仍有 ${exportAudit.visibleNotes} 个讲稿或 [data-print-hide] 控件未隐藏` });
  }
  console.log(JSON.stringify({ ok: issues.length === 0, checkedStates: states.map(s => s.state), fonts: [...allFonts], issues }, null, 2));
  process.exit(issues.length === 0 ? 0 : 1);
}

console.log(JSON.stringify({ ok: false, issues }, null, 2));
process.exit(1);
