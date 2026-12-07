#!/usr/bin/env node
/**
 * jeffy-design 按媒介一键导出器 v4（三路压测加固版）
 * - 自动探测带 playwright 的 Python 解释器；Google Fonts 4s 超时自动降级防国内卡死
 * - PNG 导出：按 data-size 动态扩展视口（不再写死 1440x960）；支持 --all-pages 批量导出逐页原分辨率 PNG
 * - PDF 导出：矢量分页导出后自动校验 PDF 总页数与 .slide 数量一致（需 pypdf 时附验中文文本可提取）
 *
 * 用法：
 *   node scripts/export.mjs <input.html> <output.png|output.pdf> [--scale=2] [--all-pages]
 */
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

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
const positional = args.filter(a => !a.startsWith('--'));
if (positional.length < 2) {
  console.error('用法: node scripts/export.mjs <input.html> <output.png|output.pdf> [--scale=2] [--all-pages]');
  process.exit(1);
}

const inputPath = path.resolve(positional[0]);
const outputPath = path.resolve(positional[1]);
const scale = Number(args.find(a => a.startsWith('--scale='))?.split('=')[1] || 2);
const allPages = args.includes('--all-pages');
const ext = path.extname(outputPath).toLowerCase();
if (ext !== '.png' && ext !== '.pdf') {
  console.error('目前仅支持导出 .png（海报/单帧/逐页图）或 .pdf（分页演示）');
  process.exit(1);
}

const pyExport = `
import os, re, sys
from playwright.sync_api import sync_playwright

url, out, ext, scale, all_pages = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]), sys.argv[5] == '1'
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1440, 'height': 960}, device_scale_factor=scale)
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

    # 按 data-size 动态扩视口，防止大尺寸海报被 1440 挤压
    ds_top = page.evaluate("""() => {
        const el = document.querySelector('[data-canvas]');
        return el ? (el.getAttribute('data-size') || '') : '';
    }""")
    dm_top = re.search(r'(\\d+)\\s*[x×]\\s*(\\d+|auto)', ds_top, re.I)
    if dm_top:
        cw = int(dm_top.group(1))
        ch = int(dm_top.group(2)) if dm_top.group(2).lower() != 'auto' else 960
        if cw > 1440 or ch > 960:
            page.set_viewport_size({'width': max(1440, cw + 40), 'height': max(960, ch + 60)})
            page.wait_for_timeout(100)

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

        slides = page.locator('.slide[data-canvas]')
        if all_pages and slides.count() > 0:
            base, fext = os.path.splitext(out)
            exported = []
            for i in range(slides.count()):
                p_out = f'{base}.p{i+1}{fext}'
                slides.nth(i).screenshot(path=p_out)
                exported.append(p_out)
            browser.close()
            print(f'EXPORTED {len(exported)} PAGES:', exported[0], '...', exported[-1])
            sys.exit(0)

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
        browser.close()
        print('EXPORTED:', out)
    else:
        slide_count = page.locator('.slide[data-canvas]').count()
        page.evaluate("() => { document.body.classList.add('export-mode'); window.dispatchEvent(new Event('resize')); }")
        m = re.search(r'(\\d+)\\s*[x×]\\s*(\\d+)', ds_top, re.I)
        w, h = (int(m.group(1)), int(m.group(2))) if m else (1280, 720)
        page.add_style_tag(content=f'@page {{ size: {w}px {h}px; margin: 0; }}')
        page.emulate_media(media='print')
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

        # 若本机装有 pypdf，自动校验总页数与中文文本可提取性
        verify_msg = ''
        try:
            from pypdf import PdfReader
            reader = PdfReader(out)
            pdf_pages = len(reader.pages)
            if slide_count > 0 and pdf_pages != slide_count:
                print(f'PDF_PAGE_MISMATCH: slides={slide_count}, pdf_pages={pdf_pages}', file=sys.stderr)
                sys.exit(4)
            sample_text = (reader.pages[0].extract_text() or '').strip()
            verify_msg = f' (verified {pdf_pages} pages, text_len_p1={len(sample_text)})'
        except ImportError:
            pass
        print('EXPORTED:', out + verify_msg)
`;

const py = detectPython();
const res = spawnSync(py.cmd, [...py.prefix, '-c', pyExport, pathToFileURL(inputPath).href, outputPath, ext, String(scale), allPages ? '1' : '0'], {
  encoding: 'utf8',
});

if (res.status !== 0) {
  console.error(res.stderr || res.stdout);
  process.exit(1);
}
console.log(res.stdout.trim());
