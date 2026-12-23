---
id: patagonia
polarity: light
modes: [ppt, poster, landing]
sizes: [11, 12, 14, 16, 20, 24, 28, 44, 64]
coverScale: [1.0, 1.5]
slidePad: "36px 48px 32px"
densityScale: 1.00
chartPreset: field-report
fonts:
  - "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=JetBrains+Mono:wght@500;600&family=Noto+Sans+SC:wght@400;600;700&display=swap"
---

# Patagonia / Arc'teryx · 硬核山野纪实风

> **一句话定位**：以高海拔自然实拍大片（无图时降级为确定性等高线地形底纹 + 海拔剖面图）配未漂白砂岩纸（`#F4F1EA`）、岩壁深墨（`#141A17`）、高山冷杉绿（`#24523A`）与信号陶橙（`#A33D1E`）构筑户外机能纪实美学。  
> **适用场合**：户外/运动品牌提案、文旅目的地与徒步画报、环保/ESG 实地报告、装备测评 PPT/海报/品牌落地页  
> **避坑提示**：不推荐用于复杂 B 端后台工作台；**无真实照片时严禁编造 URL 或盗链图床，必须走内置等高线矢量降级**。

---

## 1. 构图几何原语与无图确定性降级（决定 70% 风格辨识度）

- **全出血雪山/岩壁封面 + 分级定向 Scrim**：文字落于定向压暗侧，实色 `--on-scrim`（`#F4F1EA`，禁用半透明稀释）：`44px+` 大标题侧配 **52%** 局部渐变 Scrim，正文侧配 **65%** 局部渐变 Scrim（确保雪地白底 ≥4.8:1，且让 55%+ 画面 0 遮挡透出大片质感）；角落铭牌用 `80%` 深墨紧贴胶囊底。
- **L-05 无边框图文对开（55% 图 / 45% 文，与 `patterns/layout-tables.md` 统一）**：实拍图与未漂白砂岩纸利落切齐，不加圆角、阴影或白边画框。
- **无图确定性降级协议**：若用户未提供实拍素材，**严禁 LLM 徒手编造等高线路径或外链图片**，直接内联 `snippets/topo-contour.svg` 等高线底纹 + `2px` 粗黑水平标尺装备实测表 + `chart-gen.mjs` 生成高山冷杉绿海拔剖面图。
- **反默认禁令**：严禁纯白 `#FFFFFF` 背景、严禁 16px+ 大圆角四边卡片、严禁把白字直接贴在未压暗亮雪地上。

---

## 2. 种子色与统一 9 档排版类（严禁在 `:root` 外写裸色号）

```css
:root {
  /* Tier-1 核心种子色（未漂白砂岩纸 + 砾石辅助块 + 岩壁深墨） */
  --bg: #F4F1EA;             --fg: #141A17;            /* 岩壁深墨，砂岩底 16.0:1 */
  --surface: #EAE5D9;        --surface-fg: #141A17;    /* 砾石辅助块 */
  --muted-fg: #4B544E;                                 /* 风化板岩灰，砂岩底 6.9:1 / 砾石底 6.1:1 */
  --accent: #9E391B;         --accent-fg: #F4F1EA;     /* 信号陶橙微调加深，砂岩底 6.0:1 / 砾石底 5.4:1 */
  --accent-hover: #7F2C14;
  --border: color-mix(in srgb, var(--fg) 18%, transparent);
  --scrim-dark: rgba(20, 26, 23, 0.72);
  --on-scrim: #F4F1EA;

  /* 状态种子色（砂岩/砾石底全线 ≥4.5:1，区分色相） */
  --ok: #1E603B;             --warn: #8A4500;          --danger: #9E1B24;

  /* 5 色分类色板（超 5 类用 SVG 纹理/线型编码） */
  --chart-1: #24523A;        --chart-2: #9E391B;
  --chart-3: #244F6E;        --chart-4: #7A4B0E;       --chart-5: #4B544E;

  /* 跨平台字体栈 */
  --font-display: "Inter", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-body: "Inter", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-mono: "JetBrains Mono", "SF Mono", Consolas, Menlo, monospace;

  /* 4px 模数与硬朗水洗标微圆角 */
  --unit: 4px;
  --radius-sm: 2px;          --radius-md: 4px;         --radius-pill: 9999px;
  --line-thin: 1px;          --line-strong: 2px;
  --dur-fast: 160ms;         --dur-base: 240ms;
  --ease-out: cubic-bezier(0.2, 0, 0, 1);
  --expressive: none;
}
```

```css
/* 统一 9 档排版类 */
.t-hero    { font: 700 64px/1.08 var(--font-display); letter-spacing: -0.02em; }
.t-display { font: 700 44px/1.12 var(--font-display); letter-spacing: -0.015em; }
.t-h1      { font: 700 28px/1.20 var(--font-display); }
.t-h2      { font: 700 20px/1.30 var(--font-display); }
.t-h3      { font: 600 16px/1.36 var(--font-body); }
.t-body    { font: 400 14px/1.50 var(--font-body); }
.t-body-sm { font: 400 14px/1.40 var(--font-body); }
.t-caption { font: 400 12px/1.38 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 600 11px/1.30 var(--font-mono); letter-spacing: 0.08em; color: var(--muted-fg); }
```

- **派生律**：定向压暗走 `linear-gradient(90deg, color-mix(in srgb, var(--fg) 76%, transparent) 0%, color-mix(in srgb, var(--fg) 65%, transparent) 38%, transparent 62%)`；信息页用 `2px solid var(--fg)` 水平标尺切分模块。

---

## 3. 材质、反直觉微规律与语感

- **4px 空间模数**：常规页留白 `36px 48px 32px`，全出血图页由内层承担 `36px 48px`；零阴影、零毛玻璃、零左侧粗彩条。
- **反直觉微规律**：绝不用纯白 `#FFFFFF`；`2px–4px` 装备铭牌微圆角；固定用等宽地理/机能参数眉标（如 `50°56'S · ELEV 3,050M`）；粗黑水平标尺代替封闭方盒。
- **动效与语感**：直白克制带风沙感，落到海拔、风级、克重与真实取舍，禁用矫情文艺腔（“诗与远方”）与大促口号。
