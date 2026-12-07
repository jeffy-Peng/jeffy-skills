/**
 * jeffy-design 极薄 SVG 后处理辅助（v2：兼容多页 PPT 隐藏 slide，幂等执行）
 * 1. maskLineLabels(svg, pad=4)   连线透明遮线（遇 [data-line-label] 自动在连线上抠出透明缺口）
 * 2. wrapLegend(svg, maxWidth)    底部图例自动居中换行（标记 [data-legend-item]）
 * 3. fitViewBox(svg, pad=12)      按实际文字与图元 getBBox() 自动外扩 viewBox 防切边
 * 4. runOn(root)                  在目标页可见后按序执行 fitViewBox -> maskLineLabels -> wrapLegend
 */
function isRendered(svg) {
  if (!svg || !svg.isConnected) return false;
  const r = svg.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

export function maskLineLabels(svg, pad = 4) {
  if (!isRendered(svg)) return;
  const NS = 'http://www.w3.org/2000/svg';
  const labels = [...svg.querySelectorAll('[data-line-label]')];
  const edges = [...svg.querySelectorAll('[data-edge]')];
  if (!labels.length || !edges.length) return;

  let defs = svg.querySelector('defs');
  if (!defs) {
    defs = document.createElementNS(NS, 'defs');
    svg.prepend(defs);
  }
  const maskId = `jd-mask-${Math.random().toString(36).slice(2, 7)}`;
  const vb = svg.viewBox.baseVal;
  const mask = document.createElementNS(NS, 'mask');
  mask.setAttribute('id', maskId);
  mask.setAttribute('maskUnits', 'userSpaceOnUse');

  const bg = document.createElementNS(NS, 'rect');
  bg.setAttribute('x', vb.x - 100); bg.setAttribute('y', vb.y - 100);
  bg.setAttribute('width', (vb.width || 1000) + 200);
  bg.setAttribute('height', (vb.height || 600) + 200);
  bg.setAttribute('fill', '#fff');
  mask.appendChild(bg);

  for (const el of labels) {
    const b = el.getBBox();
    if (!b.width || !b.height) continue;
    const cut = document.createElementNS(NS, 'rect');
    cut.setAttribute('x', b.x - pad); cut.setAttribute('y', b.y - pad);
    cut.setAttribute('width', b.width + pad * 2); cut.setAttribute('height', b.height + pad * 2);
    cut.setAttribute('rx', 3); cut.setAttribute('fill', '#000');
    mask.appendChild(cut);
  }
  defs.appendChild(mask);
  edges.forEach(e => e.setAttribute('mask', `url(#${maskId})`));
}

export function wrapLegend(svg, maxWidth, gapX = 18, gapY = 22) {
  if (!isRendered(svg)) return;
  const group = svg.querySelector('[data-legend]');
  if (!group) return;
  const items = [...group.querySelectorAll('[data-legend-item]')];
  if (!items.length) return;

  const rows = [[]];
  let rowW = 0;
  for (const item of items) {
    const w = item.getBBox().width;
    if (rows[rows.length - 1].length && rowW + gapX + w > maxWidth) {
      rows.push([item]);
      rowW = w;
    } else {
      rowW += (rows[rows.length - 1].length ? gapX : 0) + w;
      rows[rows.length - 1].push(item);
    }
  }
  rows.forEach((row, rIdx) => {
    const total = row.reduce((s, el) => s + el.getBBox().width, 0) + gapX * (row.length - 1);
    let x = (maxWidth - total) / 2;
    for (const el of row) {
      const b = el.getBBox();
      el.setAttribute('transform', `translate(${(x - b.x).toFixed(1)}, ${(rIdx * gapY).toFixed(1)})`);
      x += b.width + gapX;
    }
  });
}

export function fitViewBox(svg, pad = 12) {
  if (!isRendered(svg)) return;
  const b = svg.getBBox();
  if (!b.width || !b.height) return;
  const x = Math.floor(b.x - pad);
  const y = Math.floor(b.y - pad);
  const w = Math.ceil(b.width + pad * 2);
  const h = Math.ceil(b.height + pad * 2);
  svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
}

export function runOn(root = document) {
  for (const svg of root.querySelectorAll('svg')) {
    if (svg.dataset.svgFixed === '1' || !isRendered(svg)) continue;
    if (svg.hasAttribute('data-fit-viewbox')) fitViewBox(svg);
    maskLineLabels(svg);
    const legendW = Number(svg.getAttribute('data-legend-width') || 0);
    if (legendW > 0) wrapLegend(svg, legendW);
    svg.dataset.svgFixed = '1';
  }
}

if (typeof window !== 'undefined') {
  window.JeffySvgHelpers = { fitViewBox, maskLineLabels, wrapLegend, runOn };
}
