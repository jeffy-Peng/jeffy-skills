---
id: anthropic
polarity: light
modes: [ppt, poster, product]
sizes: [11, 12, 14, 16, 20, 24, 28, 42, 60]
coverScale: [1.0, 1.4]
slidePad: "40px 56px 32px"
densityScale: 1.02
chartPreset: editorial
fonts:
  - "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@500;600&family=Noto+Sans+SC:wght@400;600;700&family=Noto+Serif+SC:wght@500;600;700&family=Source+Serif+4:wght@500;600;700&display=swap"
---

# Anthropic · 暖纸克制编辑风

> **一句话定位**：以暖象牙纸面（`#FAF9F5`）、燕麦浅卡（`#F0EFE7`）与暖炭黑墨（`#141413`）营造研究实验室的静谧书卷感，用“典雅衬线大标题 + 干净无衬线正文”和克制陶土色点睛。  
> **适用场合**：AI 研究与方法论汇报、思想领导力白皮书、深度长文信息图、创作/知识型产品界面  
> **避坑提示**：禁用冰冷科技蓝/霓虹紫、强促销电商海报与高密度堆砌塞满整页。

---

## 1. 构图几何原语（决定 70% 风格辨识度）

- **左窄右宽书籍双栏**：左侧 30% 留给章节序码、核心短判断或拉页引语，右侧 70% 放舒展论据或简洁图表，靠留白与 `1px` 细线分隔。
- **水平细线编排流**：用顶部 `1px solid var(--border)` 水平分割线取代四边封闭方盒，让文字直接呼吸在暖象牙纸面上。
- **L-05 纪实摄影对开**：研究现场或人物故事页走左图右文无边框切齐，暗图覆字统一走 `var(--scrim-dark)` + `var(--on-scrim)`。
- **反默认禁令**：严禁每页堆 3 个并排燕麦色小卡片、严禁厚重阴影与左侧粗彩条。

---

## 2. 种子色与统一 9 档排版类（严禁在 `:root` 外写裸色号）

```css
:root {
  /* Tier-1 核心种子色（暖象牙纸 + 燕麦浅卡 + 暖炭黑墨） */
  --bg: #FAF9F5;             --fg: #141413;            /* 暖炭黑，暖纸底 17.6:1 */
  --surface: #F0EFE7;        --surface-fg: #141413;    /* 燕麦浅卡 */
  --muted-fg: #595853;                                 /* 暖石板灰，暖纸底 6.8:1 / 燕麦底 6.2:1 */
  --accent: #9C4221;         --accent-fg: #FAF9F5;     /* 深陶土赤褐，暖纸底 6.1:1 / 燕麦底 5.6:1 / 6%浅底 5.2:1 */
  --accent-hover: #7D3318;
  --border: color-mix(in srgb, var(--fg) 15%, transparent);

  /* 状态种子色（拉开与陶土主色的明度/色相，全线 ≥4.5:1） */
  --ok: #216138;             --warn: #7A4B00;          --danger: #A61B29;

  /* 5 色分类色板（全线 ≥4.5:1 on 暖纸/燕麦底） */
  --chart-1: #9C4221;        --chart-2: #141413;
  --chart-3: #216138;        --chart-4: #2F506B;       --chart-5: #595853;

  /* 跨平台字体栈（Windows 离线 Cambria 排 Georgia 前防折行膨胀） */
  --font-display: "Anthropic Serif", "Source Serif 4", "Cambria", Georgia, "Noto Serif SC", "Source Han Serif SC", "Songti SC", "Microsoft YaHei", serif;
  --font-body: "Anthropic Sans", "Inter", "Segoe UI Variable Text", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-mono: "SF Mono", "JetBrains Mono", Consolas, Menlo, monospace;

  /* 4px 模数与温润圆角 */
  --unit: 4px;
  --radius-sm: 6px;          --radius-md: 12px;        --radius-pill: 9999px;
  --line-thin: 1px;          --line-strong: 2px;
  --dur-fast: 160ms;         --dur-base: 260ms;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --expressive: none;
}
```

```css
/* 统一 9 档排版类 */
.t-hero    { font: 500 60px/1.10 var(--font-display); }
.t-display { font: 500 42px/1.14 var(--font-display); }
.t-h1      { font: 600 28px/1.24 var(--font-display); }
.t-h2      { font: 600 20px/1.32 var(--font-display); }
.t-h3      { font: 600 16px/1.38 var(--font-body); }
.t-body    { font: 400 14px/1.54 var(--font-body); }
.t-body-sm { font: 400 14px/1.42 var(--font-body); }
.t-caption { font: 400 12px/1.42 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 500 11px/1.30 var(--font-mono); letter-spacing: 0.05em; color: var(--muted-fg); }
```

- **派生律**：淡陶土高亮底控在 `6%`（`color-mix(in srgb, var(--accent) 6%, var(--surface))`）；按钮首选暖炭黑 `--fg` 实心或燕麦线框，陶土色 `--accent` 全页限 `1–2` 处。

---

## 3. 材质、反直觉微规律与语感

- **4px 空间模数**：页面留白 `40px 56px 32px`，卡片内边距 `20px–24px`；零投影、零渐变、零玻璃。
- **反直觉微规律**：拒绝纯白 `#FFFFFF` 与纯黑 `#000000`；大字号用 `500` 中细衬线而非粗黑；小眉标用无衬线、主判断用衬线。
- **动效与语感**：平静克制（`160–260ms`）；平和诚实、坦诚披露边界前提，禁用“最强 / 颠覆 / 炸裂”与感叹号轰炸。
