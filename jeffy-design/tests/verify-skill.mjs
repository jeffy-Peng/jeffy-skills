#!/usr/bin/env node
/**
 * Jeffy Design v3.0 — Single-Browser Dual-Benchmark Automated Verification Guard (tests/verify-skill.mjs)
 * Runs:
 *   1. SSOT + WCAG 2.1 + OKLCH Brand Override + Hygiene static checks
 *   2. Positive Golden Suite (8 official previews --offline --strict + Poster + Product multi-state/viewport)
 *   3. Negative Adversarial Suite (Red-team exploits from Round 1 & Round 2)
 *   4. E2E Pipeline Smoke Test (build -> inspect -> export PDF/PNG -> unpack -> rebuild)
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  SKILL_ROOT,
  contrastRatio,
  deriveBrandOverride,
  launchBrowser,
  listBuiltinDesigns,
  loadDesign,
  mixSrgb,
} from '../scripts/lib/common.mjs';
import { inspectHtml } from '../scripts/inspect.mjs';
import { precompileChartsInHtml } from '../scripts/chart-gen.mjs';

const t0 = Date.now();
let passed = 0;
let failed = 0;
const failures = [];

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    failed++;
    failures.push({ name, error: err.message });
    console.error(`  [FAIL] ${name}\n         ${err.message}`);
  }
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jeffy-verify-'));
function writeFixture(name, html) {
  const p = path.join(tmpDir, name);
  fs.writeFileSync(p, html, 'utf8');
  return p;
}

async function run() {
  console.log('=== 1. Static SSOT, WCAG 2.1, OKLCH Brand & Hygiene Checks ===');

  await test('Repo hygiene: no obsolete requirements.txt / _deferred / patterns/refs; SKILL.md <= 85 lines', () => {
    assert.equal(fs.existsSync(path.join(SKILL_ROOT, 'requirements.txt')), false, 'requirements.txt should be removed');
    assert.equal(fs.existsSync(path.join(SKILL_ROOT, '_deferred')), false, '_deferred should be removed');
    assert.equal(fs.existsSync(path.join(SKILL_ROOT, 'patterns', 'refs')), false, 'empty patterns/refs should be removed');
    const skillLines = fs.readFileSync(path.join(SKILL_ROOT, 'SKILL.md'), 'utf8').split('\n').length;
    assert.ok(skillLines <= 85, `SKILL.md too long: ${skillLines} lines`);
    const pptLines = fs.readFileSync(path.join(SKILL_ROOT, 'modes', 'ppt.md'), 'utf8').split('\n').length;
    assert.ok(pptLines <= 155, `modes/ppt.md too long: ${pptLines} lines`);
  });

  const designs = listBuiltinDesigns(SKILL_ROOT);
  await test(`All 8 builtin designs exist (${designs.join(', ')})`, () => {
    assert.equal(designs.length, 8);
  });

  const REQUIRED_CLASSES = ['.t-hero', '.t-display', '.t-h1', '.t-h2', '.t-h3', '.t-body', '.t-body-sm', '.t-caption', '.t-mono'];
  for (const name of designs) {
    await test(`Design [${name}]: SSOT YAML, 9 typography classes & WCAG 2.1 contrast`, () => {
      const d = loadDesign(name);
      assert.equal(d.id, name);
      assert.ok(d.sizes.length >= 8, `${name} sizes missing`);
      for (const cls of REQUIRED_CLASSES) {
        assert.ok(d.css.includes(cls), `${name} missing ${cls}`);
      }
      const bg = d.seedVars['--bg'];
      const surface = d.seedVars['--surface'];
      assert.ok(contrastRatio(d.seedVars['--fg'], bg) >= 4.5, `${name} --fg on --bg < 4.5`);
      assert.ok(contrastRatio(d.seedVars['--surface-fg'], surface) >= 4.5, `${name} --surface-fg on --surface < 4.5`);
      assert.ok(contrastRatio(d.seedVars['--muted-fg'], bg) >= 4.5, `${name} --muted-fg on --bg < 4.5`);
      assert.ok(contrastRatio(d.seedVars['--accent'], bg) >= 4.5, `${name} --accent on --bg < 4.5`);
      for (const st of ['--ok', '--warn', '--danger']) {
        assert.ok(contrastRatio(d.seedVars[st], bg) >= 4.5, `${name} ${st} on --bg < 4.5`);
      }
      for (let i = 1; i <= 5; i++) {
        assert.ok(contrastRatio(d.seedVars[`--chart-${i}`], bg) >= 3.0, `${name} --chart-${i} on --bg < 3.0`);
      }
      // Verify 6% accent tint on light themes remains >= 4.5:1
      if (d.polarity === 'light') {
        const tint = mixSrgb(d.seedVars['--accent'], 6, surface);
        assert.ok(contrastRatio(d.seedVars['--accent'], tint) >= 4.5, `${name} --accent on 6% tint < 4.5`);
      }
    });
  }

  await test('OKLCH brand override handles extreme brands (Meituan #FFD000, Alipay #1677FF, WeChat #07C160, XHS #FF2442)', () => {
    for (const hex of ['#FFD000', '#1677FF', '#07C160', '#FF2442']) {
      const derived = deriveBrandOverride(hex, 'light', '#FFFFFF', '#F6F7F9');
      assert.ok(contrastRatio(derived.accentInk, '#FFFFFF') >= 4.5, `${hex} ink on #FFF < 4.5`);
      assert.ok(contrastRatio(derived.accentInk, '#F6F7F9') >= 4.5, `${hex} ink on #F6F7F9 < 4.5`);
      assert.ok(contrastRatio(derived.accentFg, derived.accentFill) >= 4.5, `${hex} fg on fill < 4.5`);
    }
  });

  await test('Security: build-deck rejects --design path traversal & prevents $/</script>/g10 bugs', () => {
    const sDir = path.join(tmpDir, 'sec-slides');
    fs.mkdirSync(sDir, { recursive: true });
    fs.writeFileSync(path.join(sDir, 'p01.html'), `<section class="slide active" data-canvas data-size="1280x720" data-rhythm="anchor">
      <h1 class="t-h1">Price $'25 $&amp; $$100M</h1>
      <svg viewBox="0 0 100 40" width="100" height="40"><defs><linearGradient id="g1"><stop offset="0" stop-color="var(--accent)"/></linearGradient><linearGradient id="g10"><stop offset="0" stop-color="var(--ok)"/></linearGradient></defs><rect width="40" height="20" fill="url(#g1)"/><rect x="50" width="40" height="20" fill="url(#g10)"/></svg>
      <aside class="speaker-notes">Note &lt;img src=x onerror=alert(1)&gt;</aside>
    </section>`);
    fs.writeFileSync(path.join(sDir, 'manifest.json'), JSON.stringify({
      mode: 'ppt', design: 'huawei', title: 'Test </title><script>alert(1)</script>',
      facts: [{ id: 'F1', value: '</script><script>alert(1)</script>' }],
      pages: [{ id: 'p01', rhythm: 'anchor', claim: 'ok' }],
    }));
    // 1. Reject traversal
    assert.throws(() => {
      execFileSync(process.execPath, [path.join(SKILL_ROOT, 'scripts', 'build-deck.mjs'), '--design', '../../evil', '--slides', sDir, '--out', path.join(tmpDir, 'bad.html')], { stdio: 'pipe' });
    });
    // 2. Build safely (even if --out is inside --slides!)
    const selfOut = path.join(sDir, 'deck.html');
    execFileSync(process.execPath, [path.join(SKILL_ROOT, 'scripts', 'build-deck.mjs'), '--design', 'huawei', '--slides', sDir, '--manifest', path.join(sDir, 'manifest.json'), '--out', selfOut], { stdio: 'pipe' });
    // Rebuild second time to verify NO recursive self-ingestion
    execFileSync(process.execPath, [path.join(SKILL_ROOT, 'scripts', 'build-deck.mjs'), '--design', 'huawei', '--slides', sDir, '--manifest', path.join(sDir, 'manifest.json'), '--out', selfOut], { stdio: 'pipe' });
    const built = fs.readFileSync(selfOut, 'utf8');
    assert.equal((built.match(/<html\b/gi) || []).length, 1, 'Recursive self-ingestion detected');
    assert.ok(built.includes("Price $'25"), "$' replace corruption detected");
    assert.ok(!built.includes('</title><script>'), 'Unescaped title tag');
    assert.ok(built.includes('\\u003c/script>'), 'Unescaped </script> in manifest');
    assert.ok(built.includes('url(#s1_g1)') && built.includes('url(#s1_g10)'), 'SVG g1/g10 prefix collision');
  });

  console.log('\n=== 2. Positive Golden Suite (Single Shared Browser) ===');
  const browser = await launchBrowser();
  try {
    for (const name of designs) {
      await test(`Preview [${name}]: inspect --offline --strict passes 0 issues & 0 warnings`, async () => {
        const res = await inspectHtml(path.join(SKILL_ROOT, 'designs', name, 'preview.html'), { offline: true, strict: true }, browser);
        assert.equal(res.ok, true, `${name} preview failed: ${JSON.stringify(res.issues)}`);
      });
    }

    await test('Positive Poster fixture (1080x1440 + precompiled donut + poster-hero) passes --strict', async () => {
      const d = loadDesign('apple');
      let html = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><style>${d.css}
        body{margin:0;background:var(--bg);color:var(--fg);} .poster{width:1080px;height:1440px;padding:48px;box-sizing:border-box;display:flex;flex-direction:column;gap:24px;}
      </style></head><body><article class="poster" data-canvas data-size="1080x1440">
        <div class="t-mono">ANNUAL REPORT · 2026</div>
        <h1 class="t-hero" data-poster-hero style="font-size:96px;line-height:1.05;">核心增长突破</h1>
        <figure class="jd-chart" data-chart='{"type":"donut","centerLabel":"100%","data":[{"label":"研发","value":45},{"label":"交付","value":35},{"label":"生态","value":20}]}'></figure>
        <p class="t-body">全部数据经审计复核，采用静态零交互海报标准交付。</p>
      </article><script type="application/json" id="jeffy-manifest">{"mode":"poster","submode":"key-visual","design":"apple","canvas":"1080x1440"}</script></body></html>`;
      html = precompileChartsInHtml(html).html;
      const p = writeFixture('pos-poster.html', html);
      const res = await inspectHtml(p, { mode: 'poster', offline: true, strict: true }, browser);
      assert.equal(res.ok, true, `Poster failed: ${JSON.stringify(res.issues)}`);
    });

    await test('Positive Product workspace fixture (3 states + Modal + ellipsis + multi-viewport) passes', async () => {
      const d = loadDesign('linear');
      const html = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><style>${d.css}
        *{box-sizing:border-box;margin:0;padding:0;} body{background:var(--bg);color:var(--fg);font-family:var(--font-body);padding:24px;}
        .wrap{max-width:1200px;margin:0 auto;display:flex;flex-direction:column;gap:16px;}
        .bar{display:flex;gap:8px;} .bar button{min-height:44px;min-width:64px;padding:8px 16px;background:var(--surface);color:var(--fg);border:1px solid var(--border);border-radius:6px;cursor:pointer;}
        .panel{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:20px;}
        .ellip{max-width:180px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
        .modal{display:none;position:fixed;inset:0;background:var(--backdrop);align-items:center;justify-content:center;}
        .modal.open{display:flex;} .modal-box{background:var(--surface);padding:24px;border:1px solid var(--border);border-radius:10px;}
        .state-view{display:none;} body[data-current-state="normal"] .s-normal, body[data-current-state="empty"] .s-empty, body[data-current-state="error"] .s-error{display:block;}
      </style></head><body data-current-state="normal"><div class="wrap">
        <h1 class="t-h1">质检工单工作台</h1>
        <div class="bar">
          <button type="button" class="t-body-sm" data-inspect-state="normal">正常态</button>
          <button type="button" class="t-body-sm" data-inspect-state="empty">空态</button>
          <button type="button" class="t-body-sm" data-inspect-state="error">异常态</button>
        </div>
        <div class="panel state-view s-normal"><div class="t-body ellip">超长工单编号-WO-2026-998877665544332211</div></div>
        <div class="panel state-view s-empty"><div class="t-body">当前暂无待处理工单</div></div>
        <div class="panel state-view s-error"><div class="t-body" style="color:var(--danger);">同步服务连接超时，请稍后重试</div></div>
      </div>
      <div class="modal" id="m"><div class="modal-box"><p class="t-body">弹窗内容</p><button type="button" data-close-modal>关闭</button></div></div>
      <script type="application/json" id="jeffy-manifest">{"mode":"product","submode":"workspace","design":"linear","viewport":"1440x900"}</script>
      <script>document.querySelectorAll('[data-inspect-state]').forEach(b=>b.onclick=()=>{document.body.dataset.currentState=b.dataset.inspectState;});</script></body></html>`;
      const p = writeFixture('pos-product.html', html);
      const res = await inspectHtml(p, { mode: 'product', viewports: '1440x900,390x844', offline: true }, browser);
      assert.equal(res.ok, true, `Product failed: ${JSON.stringify(res.issues)}`);
      assert.deepEqual(res.telemetry.checkedStates, ['normal', 'empty', 'error']);
    });

    console.log('\n=== 3. Negative Adversarial Suite (Red-Team Exploit Guards) ===');
    const appleCss = loadDesign('apple').css;
    const baseWrap = (body, extraCss = '', manifest = '{"mode":"ppt","design":"apple"}') =>
      `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${appleCss}\n.slide{width:1280px;height:720px;padding:36px;box-sizing:border-box;background:var(--bg);color:var(--fg);}\n${extraCss}</style></head><body>${body}<script type="application/json" id="jeffy-manifest">${manifest}</script></body></html>`;

    const negCases = [
      ['Bypass: :root .card raw color', baseWrap('<section class="slide active" data-canvas data-size="1280x720"><div class="card t-body">Hi</div></section>', ':root .card { color: #ff0000; }'), {}, 'RAW_COLOR'],
      ['Bypass: CSS zoom shrinking', baseWrap('<section class="slide active" data-canvas data-size="1280x720"><div class="t-body" style="zoom:0.65">Shrunk text</div></section>'), {}, 'SCALE_CHEAT'],
      ['Bypass: CSS standalone scale', baseWrap('<section class="slide active" data-canvas data-size="1280x720"><div class="t-body" style="scale:0.7">Shrunk text</div></section>'), {}, 'SCALE_CHEAT'],
      ['Bypass: oklch low contrast', baseWrap('<section class="slide active" data-canvas data-size="1280x720"><p class="t-body" style="color:var(--x)">Faint text</p></section>', ':root { --x: oklch(0.88 0.02 90); }'), {}, 'LOW_CONTRAST'],
      ['Bypass: inset box-shadow left bar', baseWrap('<section class="slide active" data-canvas data-size="1280x720"><div class="t-body" style="box-shadow: inset 4px 0 0 var(--accent); padding:16px;">Card</div></section>'), {}, 'LEFT_ACCENT_BAR'],
      ['Bypass: horizontal INNER_CLIP', baseWrap('<section class="slide active" data-canvas data-size="1280x720"><div class="t-body" style="width:60px;overflow-x:hidden;white-space:nowrap;">超长标题被横向截断无法完整阅读</div></section>'), {}, 'INNER_CLIP'],
      ['Bypass: Poster executable <script>', `<!DOCTYPE html><html><head><style>${appleCss}</style></head><body><article data-canvas data-size="1080x1440" style="width:1080px;height:1440px"><h1 class="t-h1">Poster</h1></article><script>window.x=1;</script><script type="application/json" id="jeffy-manifest">{"mode":"poster","design":"apple"}</script></body></html>`, { mode: 'poster' }, 'POSTER_DYNAMIC_CONTENT'],
      ['Bypass: Product dead state button', `<!DOCTYPE html><html><head><style>${appleCss}</style></head><body data-current-state="normal"><button data-inspect-state="empty">Empty</button><script type="application/json" id="jeffy-manifest">{"mode":"product","design":"apple"}</script></body></html>`, { mode: 'product' }, 'STATE_NO_RESPONSE'],
      ['Bypass: breathing >90 words RHYTHM_ABUSE', baseWrap(`<section class="slide active" data-canvas data-size="1280x720" data-rhythm="breathing"><p class="t-body">${'这是一段故意塞满留白页的冗余测试文本用来触发滥用检测'.repeat(8)}</p></section>`), { strict: true }, 'RHYTHM_ABUSE'],
      ['Bypass: conceptual tier with quantitative claims', baseWrap('<section class="slide active" data-canvas data-size="1280x720"><p class="t-body">2025年增长 32%，营收达到 180万，成本下降 15%。</p></section>', '', '{"mode":"ppt","design":"apple","evidenceTier":"conceptual"}'), { strict: true }, 'TIER_MISCLASSIFICATION'],
      ['Guard: unreplaced QR placeholder', baseWrap('<section class="slide active" data-canvas data-size="1280x720"><div data-placeholder="qr" class="t-body">【此处替换二维码】</div></section>'), { strict: true }, 'UNREPLACED_PLACEHOLDER'],
      ['Guard: data-fact mismatch across slides', baseWrap('<section class="slide active" data-canvas data-size="1280x720"><span class="t-body" data-fact="F01">32%</span></section><section class="slide" data-canvas data-size="1280x720"><span class="t-body" data-fact="F01">35%</span></section>'), { strict: true }, 'FACT_MISMATCH'],
    ];

    for (const [label, html, opts, expectedCode] of negCases) {
      await test(label, async () => {
        const p = writeFixture(`neg-${passed + failed}.html`, html);
        const res = await inspectHtml(p, { offline: true, ...opts }, browser);
        const codes = res.issues.map(i => i.code);
        assert.ok(codes.includes(expectedCode), `Expected ${expectedCode}, got ${JSON.stringify(codes)}`);
      });
    }

    console.log('\n=== 4. Full E2E Pipeline Smoke Test (build -> inspect -> export PDF/PNG -> unpack -> rebuild) ===');
    await test('E2E: 2-slide build -> inspect --strict -> export PDF (pdfjs CJK check) -> PNG --all-pages -> unpack -> rebuild', async () => {
      const e2eDir = path.join(tmpDir, 'e2e');
      const sDir = path.join(e2eDir, 'slides');
      fs.mkdirSync(sDir, { recursive: true });
      fs.writeFileSync(path.join(sDir, 'p01.html'), `<section class="slide active" data-canvas data-size="1280x720" data-rhythm="anchor">
        <div class="slide-head"><h1 class="t-h1">双活架构升级使运维成本下降 <span data-fact="F01">32%</span></h1></div>
        <div class="slide-body"><p class="t-body">全链路端到端自动化验证覆盖构建、体检与矢量导出。</p></div>
        <div class="slide-foot"><span class="t-caption">来源：内部实测</span><span class="t-mono">P{{page}} / {{total}}</span></div>
        <aside class="speaker-notes">第一页介绍核心降本结果，数据口径已锁定。</aside>
      </section>`);
      fs.writeFileSync(path.join(sDir, 'p02.html'), `<section class="slide" data-canvas data-size="1280x720" data-rhythm="dense">
        <div class="slide-head"><h1 class="t-h1">分项归因瀑布拆解：净降本 <span data-fact="F01">32%</span></h1></div>
        <div class="slide-body"><figure class="jd-chart" data-chart='{"type":"waterfall","unit":"%","data":[{"label":"基期","value":100,"total":true},{"label":"算力整合","value":-20},{"label":"运维自动","value":-12},{"label":"现期","value":68,"total":true}]}'></figure></div>
        <div class="slide-foot"><span class="t-caption">来源：财务归因</span><span class="t-mono">P{{page}} / {{total}}</span></div>
        <aside class="speaker-notes">第二页展示由预编译器精确计算的归因瀑布图，无手算误差。</aside>
      </section>`);
      const mf = path.join(e2eDir, 'manifest.json');
      fs.writeFileSync(mf, JSON.stringify({ mode: 'ppt', design: 'huawei', title: 'E2E Smoke', evidenceTier: 'internal', pages: [{ id: 'p01' }, { id: 'p02' }] }));

      const deckOut = path.join(e2eDir, 'deck.html');
      execFileSync(process.execPath, [path.join(SKILL_ROOT, 'scripts', 'build-deck.mjs'), '--design', 'huawei', '--slides', sDir, '--manifest', mf, '--out', deckOut, '--offline'], { stdio: 'pipe' });

      const insp = await inspectHtml(deckOut, { offline: true, strict: true }, browser);
      assert.equal(insp.ok, true, `E2E inspect failed: ${JSON.stringify(insp.issues)}`);

      const pdfOut = path.join(e2eDir, 'deck.pdf');
      execFileSync(process.execPath, [path.join(SKILL_ROOT, 'scripts', 'export.mjs'), deckOut, pdfOut, '--offline', '--strict'], { stdio: 'pipe' });
      assert.ok(fs.existsSync(pdfOut) && fs.statSync(pdfOut).size > 2000);

      const pngOut = path.join(e2eDir, 'deck.png');
      execFileSync(process.execPath, [path.join(SKILL_ROOT, 'scripts', 'export.mjs'), deckOut, pngOut, '--all-pages', '--scale=1', '--offline'], { stdio: 'pipe' });
      assert.ok(fs.existsSync(path.join(e2eDir, 'deck.p1.png')) && fs.existsSync(path.join(e2eDir, 'deck.p2.png')));

      const unpackDir = path.join(e2eDir, 'unpacked');
      execFileSync(process.execPath, [path.join(SKILL_ROOT, 'scripts', 'build-deck.mjs'), '--unpack', deckOut, '--out', unpackDir], { stdio: 'pipe' });
      assert.ok(fs.existsSync(path.join(unpackDir, 'slides', 'p01.html')) && fs.existsSync(path.join(unpackDir, 'slides', 'p02.html')));

      const rebuilt = path.join(e2eDir, 'rebuilt.html');
      execFileSync(process.execPath, [path.join(SKILL_ROOT, 'scripts', 'build-deck.mjs'), '--design', 'huawei', '--slides', path.join(unpackDir, 'slides'), '--manifest', path.join(unpackDir, 'manifest.json'), '--out', rebuilt, '--offline'], { stdio: 'pipe' });
      assert.ok(fs.existsSync(rebuilt));
    });
  } finally {
    await browser.close().catch(() => {});
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const sec = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`\n=== SUMMARY: ${passed} passed, ${failed} failed (${sec}s) ===`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
