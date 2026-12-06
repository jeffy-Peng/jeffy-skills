#!/usr/bin/env node
/**
 * jeffy-design 按媒介一键导出器 v3（双模型红队加固版）
 * - 海报/单帧 PNG：若含 .slide 先切入 export-mode 隐藏控件，精准截取 [data-canvas]，2x~3x 无灰边高清输出
 * - PPT 分页 PDF：先切入 body.export-mode + print 媒体，再等全部字体与懒加载图片解码完成后，按画幅矢量分页导出
 *
 * 用法：
 *   node scripts/export.mjs <input.html> <output.png|output.pdf> [--scale=2]
 */
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const positional = args.filter(a => !a.startsWith('--'));
if (positional.length < 2) {
  console.error('用法: node scripts/export.mjs <input.html> <output.png|output.pdf> [--scale=2]');
  process.exit(1);
}

const inputPath = path.resolve(positional[0]);
const outputPath = path.resolve(positional[1]);
const scale = Number(args.find(a => a.startsWith('--scale='))?.split('=')[1] || 2);
const ext = path.extname(outputPath).toLowerCase();
if (ext !== '.png' && ext !== '.pdf') {
  console.error('目前仅支持导出 .png（海报/单帧）或 .pdf（分页演示）');
  process.exit(1);
}

const pyExport = `
import re, sys
from playwright.sync_api import sync_playwright

url, out, ext, scale = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4])

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1440, 'height': 960}, device_scale_factor=scale)
    page.goto(url, wait_until='networkidle')

    if ext == '.png':
        if page.locator('.slide').count() > 0:
            page.evaluate("() => { document.body.classList.add('export-mode'); window.dispatchEvent(new Event('resize')); }")
        page.evaluate('() => document.fonts.ready')
        bad_imgs = page.evaluate("""async () => {
            const bad = [];
            for (const img of document.images) {
                if (img.closest('[data-print-hide]') || img.closest('aside.speaker-notes')) continue;
                const cs = getComputedStyle(img);
                if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                try { await img.decode(); } catch { bad.push(img.getAttribute('src') || '(no src)'); continue; }
                if (!img.complete || img.naturalWidth === 0) bad.push(img.getAttribute('src') || '(no src)');
            }
            return bad;
        }""")
        if bad_imgs:
            print('IMAGE_DECODE_FAILED:', bad_imgs, file=sys.stderr)
            sys.exit(2)
        page.wait_for_timeout(100)
        target = page.locator('[data-canvas]').first
        if target.count() > 0:
            ds = target.get_attribute('data-size') or ''
            dm = re.search(r'(\\d+)\\s*[x×]\\s*(\\d+|auto)', ds, re.I)
            box = target.bounding_box()
            if dm and box:
                ew = int(dm.group(1))
                eh = None if dm.group(2).lower() == 'auto' else int(dm.group(2))
                if abs(box['width'] - ew) > 2 or (eh is not None and abs(box['height'] - eh) > 2):
                    print(f'CANVAS_SIZE_MISMATCH: declared={ds}, actual={round(box["width"])}x{round(box["height"])}', file=sys.stderr)
                    sys.exit(3)
            target.screenshot(path=out)
        else:
            page.screenshot(path=out, full_page=True)
    else:
        page.evaluate("() => { document.body.classList.add('export-mode'); window.dispatchEvent(new Event('resize')); }")
        size_str = page.evaluate("""() => {
            const el = document.querySelector('[data-canvas]');
            return el ? (el.getAttribute('data-size') || '') : '';
        }""")
        m = re.search(r'(\\d+)\\s*[x×]\\s*(\\d+)', size_str, re.I)
        w, h = (int(m.group(1)), int(m.group(2))) if m else (1280, 720)
        page.add_style_tag(content=f'@page {{ size: {w}px {h}px; margin: 0; }}')
        page.emulate_media(media='print')
        # 切入导出与打印态后再等全部页面字体与懒加载图片就绪
        page.evaluate('() => document.fonts.ready')
        bad_imgs = page.evaluate("""async () => {
            const bad = [];
            for (const img of document.images) {
                if (img.closest('[data-print-hide]') || img.closest('aside.speaker-notes')) continue;
                const cs = getComputedStyle(img);
                if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                try { await img.decode(); } catch { bad.push(img.getAttribute('src') || '(no src)'); continue; }
                if (!img.complete || img.naturalWidth === 0) bad.push(img.getAttribute('src') || '(no src)');
            }
            return bad;
        }""")
        if bad_imgs:
            print('IMAGE_DECODE_FAILED:', bad_imgs, file=sys.stderr)
            sys.exit(2)
        page.wait_for_timeout(120)
        page.pdf(path=out, print_background=True, prefer_css_page_size=True)

    browser.close()
print('EXPORTED:', out)
`;

const res = spawnSync('python', ['-c', pyExport, pathToFileURL(inputPath).href, outputPath, ext, String(scale)], {
  encoding: 'utf8',
});

if (res.status !== 0) {
  console.error(res.stderr || res.stdout);
  process.exit(1);
}
console.log(res.stdout.trim());
