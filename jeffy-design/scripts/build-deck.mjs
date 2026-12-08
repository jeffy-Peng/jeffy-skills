#!/usr/bin/env node
/**
 * jeffy-design 官方分块 PPT 组装器 v1
 * 解决单文件长 HTML 一次性写入截断问题，并原生支持代表页子集构建（--only=p01,p03,p06）。
 *
 * 目录约定：
 *   slides/
 *     p01.html   (每页仅写 <section class="slide" data-canvas data-size="1280x720">...</section>)
 *     p02.html
 *   extra.css    (可选：本套演示自定义局部组件样式)
 *   manifest.json (可选：标准 #jeffy-manifest JSON)
 *
 * 用法：
 *   node scripts/build-deck.mjs --design=huawei --slides=./slides --out=./deck.html [--title="演示标题"] [--manifest=./manifest.json] [--css=./extra.css] [--only=p01,p03]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const skillRoot = path.resolve(__dirname, '..');

function getArg(name) {
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith(`--${name}=`)) return argv[i].slice(name.length + 3);
    if (argv[i] === `--${name}` && i + 1 < argv.length && !argv[i + 1].startsWith('--')) return argv[i + 1];
  }
  return '';
}

function readUtf8(p) {
  return fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
}

const designName = (getArg('design') || 'apple').toLowerCase();
const slidesDir = getArg('slides');
const outPath = getArg('out');
const titleArg = getArg('title');
const manifestPath = getArg('manifest');
const extraCssPath = getArg('css');
const onlyArg = getArg('only');

if (!slidesDir || !outPath) {
  console.error('用法: node scripts/build-deck.mjs --design=<apple|huawei|mckinsey|anthropic|linear|patagonia|song|riso> --slides=<dir> --out=<out.html> [--title=...] [--manifest=...] [--css=...] [--only=p01,p03]');
  process.exit(1);
}

const designMdPath = path.join(skillRoot, 'designs', designName, 'DESIGN.md');
const shellPath = path.join(skillRoot, 'snippets', 'deck-shell.html');
if (!fs.existsSync(designMdPath)) {
  console.error(`未找到风格规范: ${designMdPath}`);
  process.exit(1);
}

// 1. 从 DESIGN.md 提取 :root / .t-* CSS 块与 Webfont <link>
const designMd = readUtf8(designMdPath);
const cssBlocks = [...designMd.matchAll(/```css\s*\r?\n([\s\S]*?)```/gi)].map(m => m[1].trim());
const fontLinks = [...designMd.matchAll(/<link\s+rel="stylesheet"\s+href="https:\/\/fonts\.googleapis\.com\/[^"]+"\s*\/?>/gi)].map(m => m[0]);

const STYLE_PADDING = {
  apple:     '48px 64px 48px',
  huawei:    '28px 44px 28px',
  mckinsey:  '36px 48px 32px',
  anthropic: '40px 56px 36px',
  linear:    '32px 44px 28px',
  patagonia: '36px 48px 32px',
  song:      '48px 76px 36px',
  riso:      '36px 56px 32px',
};

let designTokens = cssBlocks.join('\n\n');
designTokens += `\n:root { --slide-pad: ${STYLE_PADDING[designName] || '36px 48px 32px'}; }`;
if (extraCssPath && fs.existsSync(path.resolve(extraCssPath))) {
  designTokens += '\n\n/* Custom Deck CSS */\n' + readUtf8(path.resolve(extraCssPath));
}

// 2. 读取 slides/ 目录下的页面片段并按文件名排序（支持 --only 子集）
const absSlidesDir = path.resolve(slidesDir);
let slideFiles = fs.readdirSync(absSlidesDir)
  .filter(f => f.toLowerCase().endsWith('.html'))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

if (onlyArg) {
  const allowSet = new Set(onlyArg.split(',').map(s => s.trim().toLowerCase().replace(/\.html$/, '')));
  slideFiles = slideFiles.filter(f => allowSet.has(f.toLowerCase().replace(/\.html$/, '')));
}

if (slideFiles.length === 0) {
  console.error(`目录中未找到匹配的页面片段: ${absSlidesDir}`);
  process.exit(1);
}

const slidesHtml = slideFiles.map(f => {
  const content = readUtf8(path.join(absSlidesDir, f)).trim();
  return `<!-- ${f} -->\n${content}`;
}).join('\n\n');

// 3. 读取可选 manifest.json
let manifestJson = null;
if (manifestPath && fs.existsSync(path.resolve(manifestPath))) {
  manifestJson = JSON.parse(readUtf8(path.resolve(manifestPath)));
  manifestJson.design = designName;
}

// 4. 注入 deck-shell.html
let shell = readUtf8(shellPath);
const deckTitle = titleArg || manifestJson?.title || `Presentation · ${designName}`;
if (fontLinks.length > 0 && !shell.includes('fonts.googleapis.com')) {
  shell = shell.replace('</title>', `</title>\n  ${fontLinks[0]}`);
}
shell = shell
  .replace('__DECK_TITLE__', deckTitle)
  .replace('__DESIGN_TOKENS__', designTokens)
  .replace('__SLIDES__', slidesHtml)
  .replace('__DESIGN_NAME__', designName);

if (manifestJson) {
  shell = shell.replace(
    /<script type="application\/json" id="jeffy-manifest">[\s\S]*?<\/script>/i,
    `<script type="application/json" id="jeffy-manifest">\n${JSON.stringify(manifestJson, null, 2)}\n  </script>`
  );
}

const absOut = path.resolve(outPath);
fs.mkdirSync(path.dirname(absOut), { recursive: true });
fs.writeFileSync(absOut, shell, 'utf8');
console.log(`BUILT: ${absOut} (${slideFiles.length} slides, design=${designName}${onlyArg ? ', subset=' + onlyArg : ''})`);
