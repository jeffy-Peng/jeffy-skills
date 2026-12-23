#!/usr/bin/env node
/**
 * Jeffy Design v3.0 — Pure Node.js Multi-Media Exporter & Dual-Source PDF Verifier (export.mjs)
 * - Supports PNG (--all-pages, multi-canvas, >16384px safe downgrade/split) and vector PDF (--with-notes)
 * - Runs JeffySvgHelpers.runOn(document, { force: true }) before capture
 * - Dual-source PDF verification via pdfjs-dist (exact page count + DOM-vs-PDF CJK text recall)
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  assertNodeVersion,
  attachStrictNetwork,
  launchBrowser,
  parseCli,
  toFileUrl,
  writeFileAtomic,
} from './lib/common.mjs';

const CLI_SCHEMA = {
  scale: { type: 'number', default: 2, min: 0.5, max: 4 },
  'all-pages': { type: 'boolean', default: false },
  'with-notes': { type: 'boolean', default: false },
  offline: { type: 'boolean', default: false },
  strict: { type: 'boolean', default: false },
  'allow-downgrade': { type: 'boolean', default: true },
  timeout: { type: 'number', default: 120, min: 15, max: 600 },
};

const MAX_TEX = 16384;

function cleanStalePagePngs(outPath) {
  const dir = path.dirname(outPath);
  const ext = path.extname(outPath);
  const base = path.basename(outPath, ext);
  if (!fs.existsSync(dir)) return;
  const re = new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.p\\d+\\${ext}$`, 'i');
  for (const f of fs.readdirSync(dir)) {
    if (re.test(f)) {
      try { fs.unlinkSync(path.join(dir, f)); } catch {}
    }
  }
}

async function verifyPdfDualSource(pdfBuffer, domPages, { withNotes = false, strict = false } = {}) {
  let pdfjs;
  try {
    pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  } catch {
    if (strict) throw new Error('pdfjs-dist not installed; run `npm install` inside jeffy-design/');
    return { skipped: true, warnings: ['PDF_VERIFY_SKIPPED: pdfjs-dist not installed'] };
  }

  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(pdfBuffer), verbosity: 0 });
  const doc = await loadingTask.promise;
  const pdfPages = doc.numPages;
  const expected = domPages.length;
  const warnings = [];

  if (expected > 0) {
    if (withNotes ? pdfPages < expected : pdfPages !== expected) {
      throw new Error(`PDF_PAGE_MISMATCH: expected ${withNotes ? `>=${expected}` : expected} page(s), got ${pdfPages}`);
    }
  }

  // Dual-source CJK/text recall check per page
  const checkCount = Math.min(pdfPages, domPages.length);
  for (let i = 0; i < checkCount; i++) {
    const page = await doc.getPage(i + 1);
    const tc = await page.getTextContent();
    const pdfText = tc.items.map(it => it.str || '').join('');
    const domInfo = domPages[i];
    if (domInfo.domChars >= 10) {
      const pdfCleanLen = pdfText.replace(/\s+/g, '').length;
      if (pdfCleanLen === 0) {
        if (domInfo.hasFilterOrMask && !strict) {
          warnings.push(`PDF_RASTERIZED_PAGE_P${i + 1}: page contains filter/mask`);
        } else {
          throw new Error(`PDF_TEXT_UNEXTRACTABLE: page ${i + 1} has ${domInfo.domChars} DOM chars but 0 extracted PDF chars`);
        }
      } else if (domInfo.cjkSample.length >= 4) {
        const hits = domInfo.cjkSample.filter(ch => pdfText.includes(ch)).length;
        const recall = hits / domInfo.cjkSample.length;
        if (recall < 0.6) {
          const msg = `PDF_CJK_LOW_RECALL: page ${i + 1} CJK recall ${(recall * 100).toFixed(0)}% (<60%)`;
          if (domInfo.hasFilterOrMask && !strict) warnings.push(msg);
          else throw new Error(msg);
        }
      }
    }
  }
  await doc.destroy();
  return { pdfPages, warnings };
}

async function main() {
  assertNodeVersion();
  const { flags, positional } = parseCli(process.argv.slice(2), CLI_SCHEMA);
  if (positional.length < 2) {
    throw new Error('Usage: node scripts/export.mjs <input.html> <out.png|out.pdf> [--scale=2] [--all-pages] [--with-notes] [--offline] [--strict]');
  }

  const absIn = path.resolve(positional[0]);
  const absOut = path.resolve(positional[1]);
  if (!fs.existsSync(absIn)) throw new Error(`Input HTML not found: ${absIn}`);

  const ext = path.extname(absOut).toLowerCase();
  if (ext !== '.png' && ext !== '.pdf') {
    throw new Error(`Unsupported output format "${ext}" (only .png and .pdf supported)`);
  }
  if (flags['with-notes'] && ext !== '.pdf') {
    throw new Error('--with-notes is only valid for .pdf output');
  }

  fs.mkdirSync(path.dirname(absOut), { recursive: true });
  let browser;
  try {
    browser = await launchBrowser();
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: flags.scale,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(flags.timeout * 1000);
    const netState = await attachStrictNetwork(page, { baseDir: path.dirname(absIn), offline: flags.offline });

    await page.goto(toFileUrl(absIn), { waitUntil: 'domcontentloaded', timeout: 15000 });
    if (!flags.offline) await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});

    // Enter export-mode & force-load lazy images + run JeffySvgHelpers across all pages
    const prep = await page.evaluate(async (withNotes) => {
      document.body.classList.add('export-mode');
      if (withNotes) document.body.classList.add('export-with-notes');
      window.dispatchEvent(new Event('resize'));

      // Force eager decode on all visible images
      const imgs = Array.from(document.querySelectorAll('img')).filter(img => {
        if (img.closest('[data-print-hide], aside.speaker-notes')) return false;
        return true;
      });
      await Promise.all(imgs.map(async (img) => {
        if (img.loading === 'lazy') img.loading = 'eager';
        if (!img.complete) {
          await new Promise(res => {
            img.addEventListener('load', res, { once: true });
            img.addEventListener('error', res, { once: true });
            setTimeout(res, 3000);
          });
        }
        try { await img.decode(); } catch {}
      }));

      if (document.fonts) {
        await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 800))]);
      }
      window.JeffySvgHelpers?.runOn?.(document, { force: true });
      await new Promise(r => setTimeout(r, 120));

      // Check broken images (<img>, SVG <image>, CSS background-image)
      const badImgs = [];
      for (const img of imgs) {
        const cs = getComputedStyle(img);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        if (!img.complete || img.naturalWidth === 0) badImgs.push(img.getAttribute('src') || '<img>');
      }
      for (const si of document.querySelectorAll('svg image')) {
        const r = si.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) badImgs.push(si.getAttribute('href') || si.getAttribute('xlink:href') || '<svg image>');
      }

      // Inspect canvases & collect DOM text signatures for PDF verification
      const canvases = Array.from(document.querySelectorAll('[data-canvas]'));
      const firstSize = canvases[0]?.getAttribute('data-size') || '';
      const domPages = canvases.map((c) => {
        const clone = c.cloneNode(true);
        clone.querySelectorAll('aside.speaker-notes,[data-print-hide],script,style').forEach(n => n.remove());
        const txt = (clone.textContent || '').replace(/\s+/g, '');
        const cjk = [...new Set((txt.match(/[\u4e00-\u9fff]/g) || []))].slice(0, 20);
        const hasFilterOrMask = Boolean(c.querySelector('[mask],[filter]'));
        return { domChars: txt.length, cjkSample: cjk, hasFilterOrMask, rect: c.getBoundingClientRect() };
      });

      return {
        badImgs,
        canvasCount: canvases.length,
        firstSize,
        domPages,
        scrollWidth: document.documentElement.scrollWidth,
        scrollHeight: document.documentElement.scrollHeight,
      };
    }, flags['with-notes']);

    if (prep.badImgs.length) {
      throw new Error(`IMAGE_DECODE_FAILED: ${JSON.stringify(prep.badImgs.slice(0, 5))}`);
    }

    if (ext === '.png') {
      const canvases = page.locator('[data-canvas]');
      const count = await canvases.count();

      if (flags['all-pages'] && count > 1) {
        cleanStalePagePngs(absOut);
        const base = absOut.slice(0, -ext.length);
        const padW = String(count).length;
        const written = [];
        for (let i = 0; i < count; i++) {
          const target = `${base}.p${String(i + 1).padStart(padW, '0')}${ext}`;
          const buf = await canvases.nth(i).screenshot({ type: 'png' });
          writeFileAtomic(target, buf);
          written.push(target);
        }
        console.log(`EXPORTED_ALL: ${written.length} page(s) -> ${base}.p*${ext} (scale=${flags.scale}${netState.fontFallback ? ', font-fallback' : ''})`);
      } else {
        const targetLoc = count > 0 ? canvases.first() : null;
        const box = targetLoc ? await targetLoc.boundingBox() : { x: 0, y: 0, width: prep.scrollWidth, height: prep.scrollHeight };
        let effScale = flags.scale;
        const estH = (box?.height || prep.scrollHeight) * effScale;

        if (estH > MAX_TEX) {
          const safeScale = Math.max(1, Math.floor((MAX_TEX / (box?.height || prep.scrollHeight)) * 2) / 2);
          if (safeScale < effScale && flags['allow-downgrade'] && (box?.height || prep.scrollHeight) <= MAX_TEX) {
            console.warn(`WARN: Canvas height*scale (${Math.round(estH)}px) exceeds ${MAX_TEX}px; downgrading scale ${effScale} -> ${safeScale}`);
            const ctx2 = await browser.newContext({ viewport: { width: Math.ceil(box.width), height: 960 }, deviceScaleFactor: safeScale });
            const p2 = await ctx2.newPage();
            await attachStrictNetwork(p2, { baseDir: path.dirname(absIn), offline: flags.offline });
            await p2.goto(toFileUrl(absIn), { waitUntil: 'domcontentloaded', timeout: 15000 });
            await p2.evaluate(() => { document.body.classList.add('export-mode'); window.JeffySvgHelpers?.runOn?.(document, { force: true }); });
            const buf = count > 0 ? await p2.locator('[data-canvas]').first().screenshot({ type: 'png' }) : await p2.screenshot({ fullPage: true, type: 'png' });
            writeFileAtomic(absOut, buf);
            await ctx2.close();
          } else {
            // Ultra-tall (>16384px at 1x): split cleanly into non-overlapping .part1.png, .part2.png
            const totalH = Math.ceil(box?.height || prep.scrollHeight);
            const totalW = Math.ceil(box?.width || prep.scrollWidth);
            const sliceH = 12000;
            const parts = Math.ceil(totalH / sliceH);
            const base = absOut.slice(0, -ext.length);
            for (let p = 0; p < parts; p++) {
              const y = (box?.y || 0) + p * sliceH;
              const h = Math.min(sliceH, totalH - p * sliceH);
              const buf = await page.screenshot({ clip: { x: box?.x || 0, y, width: totalW, height: h }, type: 'png' });
              writeFileAtomic(`${base}.part${p + 1}${ext}`, buf);
            }
            console.log(`EXPORTED_SPLIT: ${parts} part(s) -> ${base}.part*${ext}`);
            return;
          }
        } else {
          const buf = targetLoc
            ? await targetLoc.screenshot({ type: 'png' })
            : await page.screenshot({ fullPage: true, type: 'png' });
          writeFileAtomic(absOut, buf);
        }
        console.log(`EXPORTED: ${absOut} (scale=${effScale}${netState.fontFallback ? ', font-fallback' : ''})`);
      }
    } else {
      // PDF export with exact dynamic @page size (including 1080xauto!)
      let w = 1280, h = 720;
      const mFixed = prep.firstSize.match(/^(\d+)\s*[x×]\s*(\d+)$/i);
      const mAuto = prep.firstSize.match(/^(\d+)\s*[x×]\s*auto$/i);
      if (mFixed) {
        w = Number(mFixed[1]);
        h = Number(mFixed[2]);
      } else if (mAuto) {
        w = Number(mAuto[1]);
        h = Math.max(400, Math.ceil(prep.domPages[0]?.rect?.height || prep.scrollHeight));
      } else if (prep.domPages[0]?.rect) {
        w = Math.max(320, Math.ceil(prep.domPages[0].rect.width));
        h = Math.max(320, Math.ceil(prep.domPages[0].rect.height));
      }

      await page.addStyleTag({ content: `@page { size: ${w}px ${h}px; margin: 0; } * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }` });
      await page.emulateMedia({ media: 'print' });
      const pdfBuf = await page.pdf({
        printBackground: true,
        preferCSSPageSize: true,
        margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' },
      });

      const verify = await verifyPdfDualSource(pdfBuf, prep.domPages, {
        withNotes: flags['with-notes'],
        strict: flags.strict,
      });
      writeFileAtomic(absOut, pdfBuf);
      console.log(`EXPORTED: ${absOut} (pages=${verify.pdfPages ?? '?'}, size=${w}x${h}${verify.warnings?.length ? `, warnings=${verify.warnings.length}` : ''})`);
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

main().catch((err) => {
  console.error(`EXPORT_ERROR: ${err.message}`);
  process.exit(1);
});
