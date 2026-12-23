---
id: apple
polarity: light
modes: [ppt, poster, product-light]
sizes: [11, 12, 14, 16, 17, 20, 24, 28, 44, 72]
coverScale: [1.0, 1.7]
slidePad: "36px 48px 32px"
densityScale: 1.08
chartPreset: gallery
fonts:
  - "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@600&family=Noto+Sans+SC:wght@400;600;700&display=swap"
---

# Apple · 经典极简画廊风

> **一句话定位**：雾面铝灰与纯白交替的大留白画廊，以深炭主墨、超大英雄数字与 Bento 便当盒建立秩序，全页只留一个克制交互蓝。  
> **适用场合**：科技/硬件汇报与发布会 PPT、消费级/轻 SaaS 产品 UI、极简品牌海报  
> **避坑提示**：高密度多表 B2B 后台优先改用 `huawei` / `mckinsey` / `linear`；禁用强促销大促海报与霓虹特效。

---

## 1. 构图几何原语（决定 70% 风格辨识度）

- **画廊单焦点居中舞台**：整页只放 1 句超大短标题 + 1 枚 `72px` 英雄数字或居中高清产品图，四周保留 40%+ 雾面铝灰呼吸留白。
- **非对称 Bento 便当盒**：主角大格占 45%–55% 视觉权重，辅格用纯白 `20px` 大圆角静静错落，每格只放 1 个核心事实。
- **双屏对比展台**：左右 50/50 无框大字对比（旧代灰字 vs 新代深炭+交互蓝数字），靠字号落差而非表格线建立对比。
- **反默认禁令**：严禁三等宽默认卡片、严禁彩色渐变背景与厚重投影、严禁把多个无关元素涂满 `--accent`。

---

## 2. 种子色与统一 9 档排版类（严禁在 `:root` 外写裸色号）

```css
:root {
  /* Tier-1 核心种子色（均经 WCAG 2.1 ≥4.5:1 验算） */
  --bg: #F5F5F7;             --fg: #1D1D1F;            /* 深炭主墨，铝灰底 15.5:1 */
  --surface: #FFFFFF;        --surface-fg: #1D1D1F;
  --muted-fg: #636368;                                 /* 次级灰，铝灰底 5.6:1 / 白底 6.1:1 */
  --accent: #0062C4;         --accent-fg: #FFFFFF;     /* 交互蓝，铝灰底 5.5:1 / 6%浅底 4.9:1 */
  --accent-hover: #004E9E;                             /* 悬停深蓝，铝灰底 7.5:1 */
  --border: color-mix(in srgb, var(--fg) 15%, transparent);

  /* 状态种子色（铝灰底/白底/6%浅底全线 ≥4.5:1） */
  --ok: #196F2D;             --warn: #A34800;          --danger: #C70014;

  /* 5 色分类色板（超 5 类叠加线型/纹理） */
  --chart-1: #0062C4;        --chart-2: #196F2D;
  --chart-3: #A34800;        --chart-4: #4E4CC2;       --chart-5: #636368;

  /* 跨平台字体栈 */
  --font-display: "SF Pro Display", "SF Pro SC", "PingFang SC", "Inter", "Segoe UI Variable Display", "Noto Sans SC", "Microsoft YaHei", -apple-system, sans-serif;
  --font-body: "SF Pro Text", "SF Pro SC", "PingFang SC", "Inter", "Segoe UI Variable Text", "Noto Sans SC", "Microsoft YaHei", -apple-system, sans-serif;
  --font-mono: "SF Mono", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  /* 4px 模数与形体 */
  --unit: 4px;
  --radius-sm: 10px;         --radius-md: 20px;        --radius-pill: 9999px;
  --line-thin: 1px;          --line-strong: 2px;
  --dur-fast: 180ms;         --dur-base: 300ms;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --expressive: none;
}
```

```css
/* 统一 9 档排版类（表格/紧凑控件固定用 .t-body-sm） */
.t-hero    { font: 700 72px/1.10 var(--font-display); letter-spacing: -0.03em; }
.t-display { font: 700 44px/1.14 var(--font-display); letter-spacing: -0.02em; }
.t-h1      { font: 600 28px/1.20 var(--font-display); letter-spacing: -0.015em; }
.t-h2      { font: 600 20px/1.30 var(--font-display); }
.t-h3      { font: 600 16px/1.36 var(--font-display); }
.t-body    { font: 400 16px/1.48 var(--font-body); }
.t-body-sm { font: 400 14px/1.42 var(--font-body); }
.t-caption { font: 400 12px/1.42 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 600 11px/1.30 var(--font-mono); letter-spacing: 0.06em; color: var(--muted-fg); }
```

- **派生律**：浅底徽章用 `color-mix(in srgb, var(--accent) 6%, var(--surface))` 配 `var(--accent)`；中性灰阶由 `var(--fg)` 混入 `var(--bg)`（禁止将 `<36%` 弱灰用于文字）。

---

## 3. 材质、反直觉微规律与语感

- **4px 空间模数**：所有 `padding / gap / margin` 为 `4px` 整数倍（卡片内边距 `24px`、栅格间隙 `16px`、按钮高 `36px`）；零投影、零渐变、零左侧粗彩条。
- **反直觉微规律**：刻意跳过 `font-weight: 500`（仅用 `400/600/700`）；流式长文/产品可用 `17px` 正文，固定 16:9 PPT 收敛为 `16px` 防换肤溢出；UI 零阴影，仅透明底产品实拍允许轻接触投影。
- **动效与语感**：仅动 `transform / opacity`（`180–300ms`）；短句具体、用可感知量化事实说话，禁用“全面赋能 / 生态闭环 / 颠覆性”与感叹号。
