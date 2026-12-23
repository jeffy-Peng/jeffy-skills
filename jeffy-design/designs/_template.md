---
id: custom-style
polarity: light
modes: [ppt, poster, product]
sizes: [11, 12, 14, 16, 20, 24, 28, 40, 72]
coverScale: [1.0, 1.5]
slidePad: "36px 48px 32px"
densityScale: 1.00
chartPreset: standard
fonts: []
---

# <风格名称>

> **一句话定位**：<一句话说明这套风格的视觉气质与核心秩序>  
> **适用场合**：<例如：深度商业汇报、理性科技产品、极简品牌海报>  
> **避坑提示**：<例如：不推荐用于强促销打折海报；是否适合复杂后台工作台>  
> **说明**：顶部 YAML Frontmatter 与下方 `:root`/`.t-*` CSS 块即为唯一真相源（SSOT），`build-deck.mjs` / `inspect.mjs` / `export.mjs` 会自动解析，**无需修改任何脚本源码**；亦可通过 `--design-file <path>` 加载项目外置自定义风格。

---

## 1. 构图几何原语（决定 70% 风格辨识度，必填）

- **专属画布切法（写死 3–4 种骨架）**：<明确画布切分方式，打破通用网页卡片模板>
- **反默认卡片禁令**：<明确禁止退回哪种默认构图>
- **配套影像 / 无图确定性降级**：<指定摄影/图形画风，以及无真实图片时的安全回落方案>

---

## 2. 种子色与统一 9 档排版类（严禁在 `:root` 外写裸色号）

```css
:root {
  /* Tier-1 核心种子色（纯底/浅底对比度均需 ≥4.5:1；Tier-2 由加载器自动派生） */
  --bg: #FFFFFF;             --fg: #141413;
  --surface: #F6F6F4;        --surface-fg: #141413;
  --muted-fg: #595955;
  --accent: #0052D9;         --accent-fg: #FFFFFF;
  --accent-hover: #003EB3;
  --border: color-mix(in srgb, var(--fg) 16%, transparent);

  /* 状态种子色（全线 ≥4.5:1 on --bg & --surface） */
  --ok: #157338;             --warn: #944A00;          --danger: #B41D1D;

  /* 5 色分类色板（图形 ≥3.0:1，文字标注用 var(--fg)） */
  --chart-1: #0052D9;        --chart-2: #1E6F62;
  --chart-3: #944A00;        --chart-4: #6D4288;       --chart-5: #52606D;

  /* 跨平台字体栈 */
  --font-display: "Noto Serif SC", "Songti SC", "Cambria", Georgia, serif;
  --font-body: "Inter", "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif;
  --font-mono: "JetBrains Mono", "SF Mono", Consolas, Menlo, monospace;

  /* 4px 基准模数与形体 */
  --unit: 4px;
  --radius-sm: 4px;          --radius-md: 8px;         --radius-pill: 9999px;
  --line-thin: 1px;          --line-strong: 2px;
  --dur-fast: 160ms;         --dur-base: 260ms;
  --ease-out: cubic-bezier(0.2, 0.8, 0.2, 1);
  --expressive: none;
}
```

```css
/* 统一 9 档排版类（必须同时包含 .t-h3 与 .t-body-sm） */
.t-hero    { font: 700 72px/1.04 var(--font-display); letter-spacing: -0.03em; }
.t-display { font: 700 40px/1.12 var(--font-display); letter-spacing: -0.02em; }
.t-h1      { font: 700 28px/1.22 var(--font-display); }
.t-h2      { font: 600 20px/1.30 var(--font-body); }
.t-h3      { font: 600 16px/1.36 var(--font-body); }
.t-body    { font: 400 16px/1.50 var(--font-body); }
.t-body-sm { font: 400 14px/1.42 var(--font-body); }
.t-caption { font: 400 12px/1.40 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 500 11px/1.30 var(--font-mono); letter-spacing: 0.06em; color: var(--muted-fg); }
```

- **派生律**：浅底高亮控在 `6%`（`color-mix(in srgb, var(--accent) 6%, var(--surface))`）；禁止将 `<36%` 极弱灰用于文字。

---

## 3. 材质、反直觉微规律与语感

- **4px 空间模数**：所有 `padding / gap / margin` 为 `4px` 整数倍（推荐主按钮高 `36px`）；零左侧粗彩条；`--accent` 单页限 `1–2` 处。
- **反直觉微规律**：<写出 3–4 条决定风格“神似”的细节密码>
- **动效与语感**：仅动 `transform / opacity`（`<300ms`），`body.export-mode` 直出终态；短句、具体、去黑话。
