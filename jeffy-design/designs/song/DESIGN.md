---
id: song
polarity: light
modes: [ppt, poster, landing]
sizes: [11, 12, 14, 16, 20, 24, 28, 44, 60]
coverScale: [1.0, 1.4]
slidePad: "48px 76px 36px"
densityScale: 1.04
chartPreset: ink-minimal
fonts:
  - "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@500;600&family=Noto+Sans+SC:wght@400;600;700&family=Noto+Serif+SC:wght@400;500;600;700&display=swap"
---

# Song · 宋韵新中式宣纸风

> **一句话定位**：以古宣素白（`#F5F1E8`）、松烟浓墨（`#1C1D1A`）、天青远山绿（`#29524C`）与方寸朱砂印（`#A62B22`）构筑“计白当黑”的东方策展美学，彻底撤除网页卡片网格。  
> **适用场合**：文旅目的地、非遗与博物馆策展、茶酒/国潮消费品牌提案、文化艺术汇报与品牌落地页  
> **避坑提示**：不推荐用于复杂 B 端工作台或高密度财务报表；底部墨晕远山区文字必须用浓墨 `var(--fg)` 并留足安全缓冲。

---

## 1. 构图几何原语（决定 70% 风格辨识度）

- **低水墨地平线 + 六成计白当黑**：画布下方 25% 沉入三层淡墨远山，上方 60%+ 留作纯净宣纸素白，主标题与无框数据悬空浮于留白之上（远山区域禁放浅灰小字，页脚强制用 `var(--fg)`）。
- **非对称孤立竖排题跋 + 朱砂方印压秤**：右上或右下角用 `writing-mode: vertical-rl` 放 6–12 字纯中文卷首题跋（禁混长英文），紧邻一枚 `32px` 宽实心朱砂竖印。
- **开放式枯笔禅圆与 L-05 器物留白对开**：极大半径不闭合弧线轻托短语，配器物/茶席实拍走无框切齐。
- **反默认禁令**：严禁“顶部标题 + 并排 2–3 个四边封闭方卡片”，严禁大红配大金与廉价祥云回字纹。

---

## 2. 种子色与统一 9 档排版类（严禁在 `:root` 外写裸色号）

```css
:root {
  /* Tier-1 核心种子色（古宣素白 + 素绢浅底 + 松烟浓墨） */
  --bg: #F5F1E8;             --fg: #1C1D1A;            /* 松烟浓墨，宣纸底 15.4:1 */
  --surface: #EAE4D6;        --surface-fg: #1C1D1A;    /* 素绢极轻辅助底，慎用 */
  --muted-fg: #50524C;                                 /* 淡墨石青灰，宣纸底 7.3:1 / 素绢底 6.4:1 */
  --accent: #A62B22;         --accent-fg: #F5F1E8;     /* 朱砂印红（品牌点睛），宣纸底 6.1:1 */
  --accent-hover: #862019;
  --border: color-mix(in srgb, var(--fg) 16%, transparent);

  /* 状态种子色（分离品牌朱砂与业务告警，宣纸/素绢底全线 ≥4.5:1） */
  --ok: #1E5A4F;             --warn: #874D0F;          --danger: #7D1B2D;

  /* 5 色分类色板（超 5 类用线型/纹理区分，拒绝违和杂色） */
  --chart-1: #29524C;        --chart-2: #A62B22;
  --chart-3: #28496B;        --chart-4: #874D0F;       --chart-5: #50524C;

  /* 跨平台字体栈（离线 Windows 锁定纯中式衬线栈，绝不混入无衬线黑体） */
  --font-display: "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STZhongsong", "FangSong", "KaiTi", "SimSun", Georgia, serif;
  --font-body: "Inter", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-mono: "JetBrains Mono", "SF Mono", Consolas, Menlo, monospace;

  /* 4px 模数与书画装裱微圆角 */
  --unit: 4px;
  --radius-sm: 2px;          --radius-md: 4px;         --radius-pill: 9999px;
  --line-thin: 1px;          --line-strong: 2px;
  --dur-fast: 180ms;         --dur-base: 300ms;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --expressive: none;
}
```

```css
/* 统一 9 档排版类（明体大字用 400/500/600 避免离线伪粗） */
.t-hero    { font: 600 60px/1.18 var(--font-display); letter-spacing: 0.08em; }
.t-display { font: 600 44px/1.20 var(--font-display); letter-spacing: 0.06em; }
.t-h1      { font: 600 28px/1.28 var(--font-display); letter-spacing: 0.04em; }
.t-h2      { font: 600 20px/1.36 var(--font-display); }
.t-h3      { font: 600 16px/1.40 var(--font-body); }
.t-body    { font: 400 14px/1.64 var(--font-body); }
.t-body-sm { font: 400 14px/1.44 var(--font-body); }
.t-caption { font: 400 12px/1.44 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 500 11px/1.30 var(--font-mono); letter-spacing: 0.08em; color: var(--muted-fg); }
```

- **派生律**：远山墨晕由 `color-mix(in srgb, var(--chart-1) 10%, transparent)` 与 `color-mix(in srgb, var(--fg) 7%, transparent)` 派生。

---

## 3. 材质、反直觉微规律与语感

- **4px 空间模数**：页面留白 `48px 76px 36px`，画布留白占比 `≥50%`；零投影、零毛玻璃、零大圆角、零左侧粗彩条。
- **反直觉微规律**：九分宣纸松烟墨 + 一分天青釉 + 方寸朱砂印（全页最多 1–2 处）；竖排只给短题跋、正文严守横排；远山用不对称三次贝塞尔曲线。
- **动效与语感**：温润舒缓（`240–360ms`）；清雅凝练有分寸感，严禁“千年华夏瑰宝 / 匠心独运”等空洞古风套话。
