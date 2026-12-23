#!/usr/bin/env node
// Jeffy Design v3.0 — Lightweight 5-Geometry Math Precompiler (pie/donut, radar, waterfall, sankey, gantt)
// Precompiles <figure class="jd-chart" data-chart='{...}'></figure> in-place into pure static SVG (zero runtime JS).
import fs from 'node:fs';
import path from 'node:path';
import { assertNodeVersion, escapeHtml, parseCli, writeFileAtomic } from './lib/common.mjs';

const CHART_VARS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];
const colorAt = (i) => CHART_VARS[i % CHART_VARS.length];

function patternDefs(uid) {
  return `<defs>
    <pattern id="${uid}_p5" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="var(--chart-1)" fill-opacity="0.22"/><line x1="0" y1="0" x2="0" y2="8" stroke="var(--chart-1)" stroke-width="2.5"/></pattern>
    <pattern id="${uid}_p6" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="var(--chart-2)" fill-opacity="0.20"/><circle cx="4" cy="4" r="1.8" fill="var(--chart-2)"/></pattern>
    <pattern id="${uid}_p7" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="8" height="8" fill="var(--chart-3)" fill-opacity="0.20"/><line x1="0" y1="0" x2="0" y2="8" stroke="var(--chart-3)" stroke-width="2.5"/></pattern>
  </defs>`;
}
const fillAt = (i, uid) => (i < 5 ? colorAt(i) : `url(#${uid}_p${5 + ((i - 5) % 3)})`);

function renderPie(cfg, uid) {
  const w = cfg.width || 480, h = cfg.height || 300;
  const cx = w * 0.36, cy = h * 0.5, r = Math.min(cx - 24, cy - 20);
  const innerR = cfg.type === 'donut' ? r * (cfg.innerRatio || 0.56) : 0;
  const items = (cfg.data || []).filter(d => Number(d.value) > 0);
  const total = items.reduce((s, d) => s + Number(d.value), 0);
  if (!total) return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><text x="${cx}" y="${cy}" text-anchor="middle" fill="var(--muted-fg)" font-size="14">无有效正值数据</text></svg>`;

  let angle = -Math.PI / 2;
  const slices = items.map((d, i) => {
    const frac = Number(d.value) / total;
    const sweep = frac * Math.PI * 2;
    const fill = fillAt(i, uid);
    if (frac >= 0.9999) {
      return innerR > 0
        ? `<circle cx="${cx}" cy="${cy}" r="${((r + innerR) / 2).toFixed(1)}" fill="none" stroke="${fill}" stroke-width="${(r - innerR).toFixed(1)}"/>`
        : `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="${fill}"/>`;
    }
    const a1 = angle, a2 = angle + sweep;
    angle = a2;
    const large = sweep > Math.PI ? 1 : 0;
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
    if (innerR > 0) {
      const ix1 = cx + innerR * Math.cos(a2), iy1 = cy + innerR * Math.sin(a2);
      const ix2 = cx + innerR * Math.cos(a1), iy2 = cy + innerR * Math.sin(a1);
      return `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 ${large},1 ${x2.toFixed(1)},${y2.toFixed(1)} L${ix1.toFixed(1)},${iy1.toFixed(1)} A${innerR.toFixed(1)},${innerR.toFixed(1)} 0 ${large},0 ${ix2.toFixed(1)},${iy2.toFixed(1)} Z" fill="${fill}" stroke="var(--bg)" stroke-width="1.5"/>`;
    }
    return `<path d="M${cx.toFixed(1)},${cy.toFixed(1)} L${x1.toFixed(1)},${y1.toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 ${large},1 ${x2.toFixed(1)},${y2.toFixed(1)} Z" fill="${fill}" stroke="var(--bg)" stroke-width="1.5"/>`;
  });

  const lx = Math.round(w * 0.68), ly0 = Math.max(28, cy - items.length * 13);
  const legend = items.map((d, i) => {
    const pct = ((Number(d.value) / total) * 100).toFixed(1) + '%';
    const y = ly0 + i * 26;
    return `<g><rect x="${lx}" y="${y - 10}" width="10" height="10" rx="2" fill="${fillAt(i, uid)}"/><text x="${lx + 16}" y="${y}" fill="var(--fg)" font-size="12" font-family="var(--font-body)">${escapeHtml(d.label)} ${pct}</text></g>`;
  });
  const center = cfg.centerLabel ? `<text x="${cx}" y="${cy + 6}" text-anchor="middle" fill="var(--fg)" font-size="20" font-weight="700" font-family="var(--font-display)">${escapeHtml(cfg.centerLabel)}</text>` : '';
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${escapeHtml(cfg.title || 'Chart')}">${patternDefs(uid)}${slices.join('')}${center}${legend.join('')}</svg>`;
}

function renderRadar(cfg, uid) {
  const w = cfg.width || 460, h = cfg.height || 340;
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.34;
  const axes = cfg.axes || [];
  const series = cfg.series || [];
  const maxVal = Number(cfg.max) || Math.max(1, ...series.flatMap(s => s.values.map(Number)));
  const n = axes.length || 3;
  const pt = (idx, frac) => {
    const a = -Math.PI / 2 + (idx * 2 * Math.PI) / n;
    return [cx + r * frac * Math.cos(a), cy + r * frac * Math.sin(a)];
  };
  const rings = [0.25, 0.5, 0.75, 1].map(f => {
    const pts = axes.map((_, i) => pt(i, f).map(v => v.toFixed(1)).join(',')).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="var(--border)" stroke-width="1"/>`;
  });
  const spokes = axes.map((label, i) => {
    const [x, y] = pt(i, 1);
    const [tx, ty] = pt(i, 1.18);
    const anchor = Math.abs(tx - cx) < 10 ? 'middle' : tx > cx ? 'start' : 'end';
    return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-width="1"/><text x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(1)}" text-anchor="${anchor}" fill="var(--fg)" font-size="12" font-family="var(--font-body)">${escapeHtml(label)}</text>`;
  });
  const polys = series.map((s, si) => {
    const pts = axes.map((_, i) => pt(i, Math.max(0, Number(s.values[i] || 0)) / maxVal).map(v => v.toFixed(1)).join(',')).join(' ');
    const c = colorAt(si);
    return `<polygon points="${pts}" fill="${c}" fill-opacity="0.16" stroke="${c}" stroke-width="2"/>`;
  });
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${escapeHtml(cfg.title || 'Radar')}">${patternDefs(uid)}${rings.join('')}${spokes.join('')}${polys.join('')}</svg>`;
}

function renderWaterfall(cfg, uid) {
  const w = cfg.width || 680, h = cfg.height || 320;
  const pad = { t: 28, r: 20, b: 48, l: 48 };
  const plotW = w - pad.l - pad.r, plotH = h - pad.t - pad.b;
  const items = cfg.data || [];
  let running = 0;
  const bars = items.map((d) => {
    const v = Number(d.value) || 0;
    if (d.total) {
      const top = Math.max(0, v), bot = Math.min(0, v);
      running = v;
      return { ...d, start: bot, end: top, raw: v, isTotal: true };
    }
    const start = running, end = running + v;
    running = end;
    return { ...d, start, end, raw: v, isTotal: false };
  });
  const minV = Math.min(0, ...bars.flatMap(b => [b.start, b.end]));
  const maxV = Math.max(1, ...bars.flatMap(b => [b.start, b.end]));
  const span = maxV - minV || 1;
  const yOf = v => pad.t + plotH * (1 - (v - minV) / span);
  const zeroY = yOf(0);
  const step = plotW / Math.max(1, bars.length);
  const bw = Math.min(64, step * 0.58);

  const rects = bars.map((b, i) => {
    const x = pad.l + i * step + (step - bw) / 2;
    const y1 = yOf(Math.max(b.start, b.end));
    const y2 = yOf(Math.min(b.start, b.end));
    const bh = Math.max(2, y2 - y1);
    const fill = b.isTotal ? 'var(--chart-1)' : (b.raw >= 0 ? 'var(--ok)' : 'var(--danger)');
    const sign = !b.isTotal && b.raw > 0 ? '+' : '';
    const valStr = `${sign}${b.raw}${cfg.unit || ''}`;
    const ly = b.raw >= 0 || b.isTotal ? y1 - 8 : y2 + 14;
    const conn = i < bars.length - 1 ? `<line x1="${(x + bw).toFixed(1)}" y1="${yOf(b.end).toFixed(1)}" x2="${(x + step).toFixed(1)}" y2="${yOf(b.end).toFixed(1)}" stroke="var(--border)" stroke-dasharray="3 3"/>` : '';
    return `${conn}<rect x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${fill}"/><text x="${(x + bw / 2).toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" fill="var(--fg)" font-size="12" font-weight="600" font-family="var(--font-mono)">${escapeHtml(valStr)}</text><text x="${(x + bw / 2).toFixed(1)}" y="${(h - 16).toFixed(1)}" text-anchor="middle" fill="var(--fg)" font-size="12" font-family="var(--font-body)">${escapeHtml(b.label)}</text>`;
  });
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${escapeHtml(cfg.title || 'Waterfall')}">${patternDefs(uid)}<line x1="${pad.l}" y1="${zeroY.toFixed(1)}" x2="${w - pad.r}" y2="${zeroY.toFixed(1)}" stroke="var(--fg)" stroke-width="1"/>${rects.join('')}</svg>`;
}

function renderSankey(cfg, uid) {
  const w = cfg.width || 680, h = cfg.height || 320;
  const padX = 110, padY = 24, nodeW = 14, gapY = 14;
  const links = (cfg.links || []).filter(l => Number(l.value) > 0);
  const leftNames = [...new Set(links.map(l => l.source))];
  const rightNames = [...new Set(links.map(l => l.target))];
  const leftTot = Object.fromEntries(leftNames.map(n => [n, links.filter(l => l.source === n).reduce((s, l) => s + Number(l.value), 0)]));
  const rightTot = Object.fromEntries(rightNames.map(n => [n, links.filter(l => l.target === n).reduce((s, l) => s + Number(l.value), 0)]));
  const sum = Math.max(1, Object.values(leftTot).reduce((a, b) => a + b, 0));
  const availH = h - padY * 2 - gapY * Math.max(leftNames.length, rightNames.length);
  const scale = availH / sum;

  const leftPos = {}, rightPos = {};
  let y = padY;
  leftNames.forEach((n, i) => { const nh = Math.max(4, leftTot[n] * scale); leftPos[n] = { x: padX, y, h: nh, off: 0, i }; y += nh + gapY; });
  y = padY;
  rightNames.forEach((n, i) => { const nh = Math.max(4, rightTot[n] * scale); rightPos[n] = { x: w - padX - nodeW, y, h: nh, off: 0, i }; y += nh + gapY; });

  const flowPaths = links.map(l => {
    const s = leftPos[l.source], t = rightPos[l.target];
    const bw = Math.max(1.5, Number(l.value) * scale);
    const y0 = s.y + s.off + bw / 2, y1 = t.y + t.off + bw / 2;
    s.off += bw; t.off += bw;
    const x0 = s.x + nodeW, x1 = t.x, mx = (x0 + x1) / 2;
    return `<path d="M${x0},${y0.toFixed(1)} C${mx.toFixed(1)},${y0.toFixed(1)} ${mx.toFixed(1)},${y1.toFixed(1)} ${x1},${y1.toFixed(1)}" fill="none" stroke="${colorAt(s.i)}" stroke-opacity="0.35" stroke-width="${bw.toFixed(1)}"/>`;
  });
  const nodes = [
    ...leftNames.map((n, i) => {
      const p = leftPos[n];
      return `<rect x="${p.x}" y="${p.y.toFixed(1)}" width="${nodeW}" height="${p.h.toFixed(1)}" rx="2" fill="${colorAt(i)}"/><text x="${p.x - 8}" y="${(p.y + p.h / 2 + 4).toFixed(1)}" text-anchor="end" fill="var(--fg)" font-size="12" font-family="var(--font-body)">${escapeHtml(n)} (${leftTot[n]})</text>`;
    }),
    ...rightNames.map((n, i) => {
      const p = rightPos[n];
      return `<rect x="${p.x}" y="${p.y.toFixed(1)}" width="${nodeW}" height="${p.h.toFixed(1)}" rx="2" fill="${colorAt(i + 2)}"/><text x="${p.x + nodeW + 8}" y="${(p.y + p.h / 2 + 4).toFixed(1)}" text-anchor="start" fill="var(--fg)" font-size="12" font-family="var(--font-body)">${escapeHtml(n)} (${rightTot[n]})</text>`;
    }),
  ];
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${escapeHtml(cfg.title || 'Sankey')}">${patternDefs(uid)}${flowPaths.join('')}${nodes.join('')}</svg>`;
}

function renderGantt(cfg, uid) {
  const w = cfg.width || 720, tasks = cfg.tasks || [];
  const rowH = 34, pad = { t: 28, r: 24, b: 20, l: 150 };
  const h = cfg.height || (pad.t + pad.b + Math.max(1, tasks.length) * rowH);
  const plotW = w - pad.l - pad.r;
  const minT = Math.min(...tasks.map(t => Number(t.start) || 0), 0);
  const maxT = Math.max(...tasks.map(t => Number(t.end) || 1), minT + 1);
  const xOf = t => pad.l + ((t - minT) / (maxT - minT)) * plotW;

  const rows = tasks.map((t, i) => {
    const y = pad.t + i * rowH;
    const x1 = xOf(Number(t.start) || 0), x2 = xOf(Number(t.end) || 1);
    const fill = t.critical ? 'var(--accent)' : colorAt(i);
    return `<line x1="${pad.l}" y1="${y + rowH - 2}" x2="${w - pad.r}" y2="${y + rowH - 2}" stroke="var(--border)" stroke-width="1"/><text x="${pad.l - 10}" y="${y + 20}" text-anchor="end" fill="var(--fg)" font-size="12" font-family="var(--font-body)">${escapeHtml(t.label)}</text><rect x="${x1.toFixed(1)}" y="${y + 6}" width="${Math.max(6, x2 - x1).toFixed(1)}" height="18" rx="3" fill="${fill}"/>`;
  });
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${escapeHtml(cfg.title || 'Gantt')}">${patternDefs(uid)}${rows.join('')}</svg>`;
}

export function renderChartSvg(cfg, idx = 0) {
  const uid = `jdc${idx}`;
  switch (cfg.type) {
    case 'pie':
    case 'donut': return renderPie(cfg, uid);
    case 'radar': return renderRadar(cfg, uid);
    case 'waterfall': return renderWaterfall(cfg, uid);
    case 'sankey': return renderSankey(cfg, uid);
    case 'gantt': return renderGantt(cfg, uid);
    default: throw new Error(`Unsupported chart-gen type: ${cfg.type} (supported: pie, donut, radar, waterfall, sankey, gantt)`);
  }
}

export function precompileChartsInHtml(html) {
  let count = 0;
  const out = html.replace(
    /(<figure\b[^>]*\bdata-chart=(["'])([\s\S]*?)\2[^>]*>)([\s\S]*?)(<\/figure>)/gi,
    (full, open, _q, rawJson, _inner, close) => {
      const decoded = rawJson.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
      const cfg = JSON.parse(decoded);
      const svg = renderChartSvg(cfg, ++count);
      return `${open}\n${svg}\n${close}`;
    }
  );
  return { html: out, count };
}

if (import.meta.url === `file://${path.resolve(process.argv[1]).replace(/\\/g, '/')}` || process.argv[1]?.endsWith('chart-gen.mjs')) {
  assertNodeVersion();
  const { positional } = parseCli(process.argv.slice(2), {});
  if (!positional[0]) {
    console.error('Usage: node scripts/chart-gen.mjs <target.html>');
    process.exit(1);
  }
  const abs = path.resolve(positional[0]);
  const src = fs.readFileSync(abs, 'utf8');
  const { html, count } = precompileChartsInHtml(src);
  if (count > 0) writeFileAtomic(abs, html);
  console.log(`CHART_GEN: compiled ${count} chart(s) in ${abs}`);
}
