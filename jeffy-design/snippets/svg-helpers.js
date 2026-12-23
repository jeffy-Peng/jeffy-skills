/**
 * Jeffy Design v3.0 — SVG Deterministic Helpers (IIFE / UMD, zero ESM export, file:// CORS-free)
 * Execution order: isolateDefs -> wrapLegend -> fitViewBox (<=1.15x cap) -> maskLineLabels (CTM OBB)
 */
(function (global) {
  'use strict';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  let maskSeq = 0;

  function isRendered(svg) {
    if (!svg || !svg.isConnected) return false;
    const r = svg.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  }

  function safeBBox(el) {
    try { return el.getBBox(); } catch { return null; }
  }

  function directSvgChildren(svg, selector) {
    return Array.from(svg.querySelectorAll(selector)).filter(el => el.closest('svg') === svg);
  }

  function ensureRootDefs(svg) {
    let defs = Array.from(svg.children).find(c => c.tagName && c.tagName.toLowerCase() === 'defs');
    if (!defs) {
      defs = document.createElementNS(SVG_NS, 'defs');
      svg.insertBefore(defs, svg.firstChild);
    }
    return defs;
  }

  /** Runtime <defs> ID isolation for direct single-file multi-slide decks */
  function isolateDuplicateDefs(root) {
    const seen = new Set();
    const svgs = root.querySelectorAll ? Array.from(root.querySelectorAll('svg')) : [];
    svgs.forEach((svg, sIdx) => {
      const defs = Array.from(svg.children).find(c => c.tagName && c.tagName.toLowerCase() === 'defs');
      if (!defs) return;
      const rename = new Map();
      Array.from(defs.querySelectorAll('[id]')).forEach(node => {
        const oldId = node.getAttribute('id');
        if (!oldId || oldId.startsWith('jd-mask-')) return;
        if (seen.has(oldId)) {
          const newId = `jds${sIdx}_${oldId}`;
          rename.set(oldId, newId);
          node.setAttribute('id', newId);
          seen.add(newId);
        } else {
          seen.add(oldId);
        }
      });
      if (!rename.size) return;
      const all = [svg, ...svg.querySelectorAll('*')];
      for (const el of all) {
        for (const attr of Array.from(el.attributes || [])) {
          let v = attr.value;
          if (!v || !v.includes('#')) continue;
          const nv = v
            .replace(/url\(\s*(['"]?)#([^\s)'"]+)\1\s*\)/g, (m, q, id) => rename.has(id) ? `url(#${rename.get(id)})` : m)
            .replace(/^#([^\s]+)$/, (m, id) => rename.has(id) ? `#${rename.get(id)}` : m);
          if (nv !== v) el.setAttribute(attr.name, nv);
        }
      }
    });
  }

  /** Wrap legend items horizontally & center within maxWidth, preserving base transform & y */
  function wrapLegend(svg, maxWidth, gapX = 16, gapY = 22) {
    const legend = directSvgChildren(svg, '[data-legend]')[0];
    if (!legend) return;
    const items = Array.from(legend.querySelectorAll('[data-legend-item]')).filter(el => el.closest('svg') === svg);
    if (!items.length) return;
    items.forEach(el => {
      if (el.dataset.jdOrigTransform === undefined) {
        el.dataset.jdOrigTransform = el.getAttribute('transform') || '';
      } else {
        if (el.dataset.jdOrigTransform) el.setAttribute('transform', el.dataset.jdOrigTransform);
        else el.removeAttribute('transform');
      }
    });
    const boxes = items.map(el => ({ el, b: safeBBox(el) })).filter(x => x.b && x.b.width > 0);
    if (!boxes.length) return;
    const baseY = boxes[0].b.y;
    const rows = [];
    let row = [], curW = 0;
    for (const item of boxes) {
      const addW = row.length ? gapX + item.b.width : item.b.width;
      if (row.length && curW + addW > maxWidth) {
        rows.push({ items: row, total: curW });
        row = [item];
        curW = item.b.width;
      } else {
        row.push(item);
        curW += addW;
      }
    }
    if (row.length) rows.push({ items: row, total: curW });

    rows.forEach((r, rIdx) => {
      let x = Math.max(0, (maxWidth - r.total) / 2);
      for (const { el, b } of r.items) {
        const dx = x - b.x;
        const dy = baseY + rIdx * gapY - b.y;
        const orig = el.dataset.jdOrigTransform;
        const t = `translate(${dx.toFixed(1)}, ${dy.toFixed(1)})`;
        el.setAttribute('transform', orig ? `${orig} ${t}` : t);
        x += b.width + gapX;
      }
    });
  }

  /** Expand viewBox safely (hard cap 1.15x to prevent silent text shrinking) */
  function fitViewBox(svg, pad = 12) {
    if (svg.dataset.jdOrigViewbox === undefined) {
      svg.dataset.jdOrigViewbox = svg.getAttribute('viewBox') || '';
    } else if (svg.dataset.jdOrigViewbox) {
      svg.setAttribute('viewBox', svg.dataset.jdOrigViewbox);
    }
    const orig = (svg.dataset.jdOrigViewbox || '').trim().split(/[\s,]+/).map(Number);
    const b = safeBBox(svg);
    if (!b || b.width <= 0 || b.height <= 0) return;

    let maxStroke = 2;
    directSvgChildren(svg, '[stroke-width]').forEach(el => {
      const sw = parseFloat(el.getAttribute('stroke-width'));
      if (Number.isFinite(sw) && sw > maxStroke) maxStroke = sw;
    });
    const effPad = Math.max(pad, Math.ceil(maxStroke / 2) + 4);
    const targetW = b.width + effPad * 2;
    const targetH = b.height + effPad * 2;

    if (orig.length === 4 && orig[2] > 0 && orig[3] > 0) {
      const ratio = Math.max(targetW / orig[2], targetH / orig[3]);
      if (ratio > 1.15) {
        svg.setAttribute('data-viewbox-overflow', ratio.toFixed(2));
        return; // Do NOT silently shrink text beyond 1.15x; let inspect.mjs flag it
      }
      svg.removeAttribute('data-viewbox-overflow');
    }
    svg.setAttribute('viewBox', `${(b.x - effPad).toFixed(1)} ${(b.y - effPad).toFixed(1)} ${targetW.toFixed(1)} ${targetH.toFixed(1)}`);
  }

  /** CTM-aware rotated OBB line-label masking (supports data-for-edge binding & grouped masks) */
  function maskLineLabels(svg, padX = 6, padY = 4) {
    const defs = ensureRootDefs(svg);
    // Clean previous generated masks for true idempotency
    Array.from(defs.querySelectorAll('mask[data-jd-gen="1"]')).forEach(m => m.remove());
    const edges = directSvgChildren(svg, '[data-edge]');
    const labels = directSvgChildren(svg, '[data-line-label]');
    edges.forEach(e => {
      if (e.dataset.jdOrigMask === undefined) e.dataset.jdOrigMask = e.getAttribute('mask') || '';
      else if (e.dataset.jdOrigMask) e.setAttribute('mask', e.dataset.jdOrigMask);
      else e.removeAttribute('mask');
    });
    if (!edges.length || !labels.length) return;

    // Batch read geometries
    const labelMeta = labels.map((el, i) => {
      const b = safeBBox(el);
      const r = el.getBoundingClientRect();
      let ctm = null;
      try { ctm = el.getScreenCTM(); } catch {}
      return { i, el, b, r, ctm, forEdge: el.getAttribute('data-for-edge') || el.getAttribute('data-for') || '' };
    }).filter(x => x.b && x.b.width > 0 && x.ctm);

    const hasBase = !!document.querySelector('base[href]');
    const docUrl = hasBase ? location.href.split('#')[0] : '';

    const edgeMeta = edges.map(el => {
      const b = safeBBox(el);
      const r = el.getBoundingClientRect();
      let ctm = null;
      try { ctm = el.getScreenCTM(); } catch {}
      return { el, b, r, ctm, edgeId: el.getAttribute('data-edge-id') || el.getAttribute('id') || '' };
    }).filter(x => x.b && x.ctm);

    // Apply per-edge mask using relative CTM (handles transforms & rotation accurately)
    for (const edge of edgeMeta) {
      let invEdge;
      try { invEdge = edge.ctm.inverse(); } catch { continue; }
      const hits = labelMeta.filter(l => {
        if (l.forEdge) return l.forEdge === edge.edgeId;
        return !(l.r.right + 2 < edge.r.left || l.r.left - 2 > edge.r.right || l.r.bottom + 2 < edge.r.top || l.r.top - 2 > edge.r.bottom);
      });
      if (!hits.length) continue;

      const maskId = `jd-mask-${++maskSeq}`;
      const mask = document.createElementNS(SVG_NS, 'mask');
      mask.setAttribute('id', maskId);
      mask.setAttribute('data-jd-gen', '1');
      mask.setAttribute('maskUnits', 'userSpaceOnUse');

      const bg = document.createElementNS(SVG_NS, 'rect');
      bg.setAttribute('x', (edge.b.x - 200).toFixed(1));
      bg.setAttribute('y', (edge.b.y - 200).toFixed(1));
      bg.setAttribute('width', (edge.b.width + 400).toFixed(1));
      bg.setAttribute('height', (edge.b.height + 400).toFixed(1));
      bg.setAttribute('fill', '#ffffff');
      mask.appendChild(bg);

      for (const l of hits) {
        let rel;
        try { rel = invEdge.multiply(l.ctm); } catch { continue; }
        const hole = document.createElementNS(SVG_NS, 'rect');
        hole.setAttribute('x', (l.b.x - padX).toFixed(1));
        hole.setAttribute('y', (l.b.y - padY).toFixed(1));
        hole.setAttribute('width', (l.b.width + padX * 2).toFixed(1));
        hole.setAttribute('height', (l.b.height + padY * 2).toFixed(1));
        hole.setAttribute('rx', '3');
        hole.setAttribute('fill', '#000000');
        hole.setAttribute('transform', `matrix(${rel.a} ${rel.b} ${rel.c} ${rel.d} ${rel.e} ${rel.f})`);
        mask.appendChild(hole);
      }
      defs.appendChild(mask);
      edge.el.setAttribute('mask', `url(${docUrl}#${maskId})`);
    }
  }

  function runImmediate(root, opts) {
    const force = Boolean(opts && opts.force);
    const scope = root || document;
    isolateDuplicateDefs(scope);
    const svgs = scope.tagName && scope.tagName.toLowerCase() === 'svg'
      ? [scope]
      : Array.from(scope.querySelectorAll('svg')).filter(s => !s.parentElement?.closest('svg'));

    for (const svg of svgs) {
      if (!isRendered(svg)) continue;
      if (svg.dataset.svgFixed === '1' && !force) continue;
      const legendW = Number(svg.getAttribute('data-legend-width') || 0);
      if (legendW > 0) wrapLegend(svg, legendW);
      if (svg.hasAttribute('data-fit-viewbox')) fitViewBox(svg);
      maskLineLabels(svg);
      svg.dataset.svgFixed = '1';
    }
  }

  function runOn(root, opts) {
    runImmediate(root, opts);
    if (document.fonts && document.fonts.status !== 'loaded') {
      Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 800))])
        .then(() => runImmediate(root, { force: true }))
        .catch(() => {});
    }
  }

  // Re-calibrate when CJK unicode-range font slices finish loading
  if (document.fonts && typeof document.fonts.addEventListener === 'function') {
    let timer = null;
    document.fonts.addEventListener('loadingdone', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const active = document.querySelector('.slide.active') || document;
        runImmediate(active, { force: true });
      }, 80);
    });
  }

  global.JeffySvgHelpers = { runOn, wrapLegend, fitViewBox, maskLineLabels, isolateDuplicateDefs };
})(typeof window !== 'undefined' ? window : globalThis);
