# Song · 宋韵新中式宣纸风

> **一句话定位**：以古宣素白（`#F5F1E8`）、松烟浓墨（`#1C1D1A`）、天青远山绿（`#29524C`）与方寸朱砂印（`#A62B22`）构筑“计白当黑”的东方策展美学，彻底撤除网页卡片网格，用低水墨地平线、开放枯笔禅圆与孤立竖排题跋说话。  
> **适用场合**：文旅目的地、非遗与博物馆策展、茶酒/国潮消费品牌提案、中医康养、文化艺术与人文汇报 PPT/海报  
> **禁用场合**：高频金融终端、SaaS 暗黑工作台、强促销电商大促  
> **字体来源**：`hybrid`（跨平台零安装自动加载 `Noto Serif SC + Inter + JetBrains Mono` Webfont，离线无感回落宋体/系统字体）  
> **风格旋钮（1–10）**：版式变化度 `6` ｜ 动效克制度 `2` ｜ 信息密度 `3`

---

## 1. 种子色与数学派生律（严禁在 `:root` 之外写任何裸色号）

```css
:root {
  /* 种子表面与文字（古宣素白 + 素绢浅底 + 松烟浓墨） */
  --bg: #F5F1E8;             --fg: #1C1D1A;            /* 松烟浓墨，宣纸底 15.4:1 */
  --surface: #EAE4D6;        --surface-fg: #1C1D1A;    /* 素绢极轻辅助底，慎用 */
  --muted-fg: #545650;                                 /* 淡墨石青灰，宣纸底 6.8:1 */
  --accent: #A62B22;         --accent-fg: #F5F1E8;     /* 朱砂印红，宣纸底 6.1:1 */
  --accent-hover: #862019;
  --border: color-mix(in srgb, var(--fg) 16%, transparent);

  /* 宋韵清雅，严禁霓虹渐变、毛玻璃与厚重阴影 */
  --expressive: none;

  /* 状态种子色（按宣纸底校准，均保证对比度 ≥4.5:1） */
  --ok: #29524C;             --warn: #8C5315;          --danger: #A62B22;

  /* 分类种子色板（天青远山绿主导，朱砂点睛，青花靛蓝/秋香赭/淡墨托底） */
  --chart-1: #29524C;        --chart-2: #A62B22;
  --chart-3: #2E4E6E;        --chart-4: #8C5315;       --chart-5: #545650;

  /* 跨平台字体栈（宋韵明体主标题 + 温润无衬线正文 + 等宽编号） */
  --font-display: "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", Georgia, serif;
  --font-body: "Inter", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-mono: "JetBrains Mono", "SF Mono", Consolas, Menlo, monospace;

  /* 4px 基准模数与极克制书画装裱微圆角 */
  --unit: 4px;
  --radius-sm: 2px;          --radius-md: 4px;         --radius-pill: 9999px;
  --line-thin: 1px;          --line-strong: 2px;
  --dur-fast: 180ms;         --dur-base: 300ms;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
}
```

- **跨平台零安装 Webfont 引入（推荐放 `<head>`，联网生效、离线自动回落）**：
```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=JetBrains+Mono:wght@500&family=Noto+Sans+SC:wght@400;600&family=Noto+Serif+SC:wght@400;500;600;700&display=swap" />
```
- **派生律（永不穷举灰阶或色阶）**：三层浓淡墨晕远山由 `color-mix(in srgb, var(--chart-1) 11%, transparent)` 与 `color-mix(in srgb, var(--fg) 8%–10%, transparent)` 派生。

---

## 2. 无断档字阶、中英文字距与可直接挂用的排版类

- **允许字号白名单（px）**：`11, 12, 14, 16, 20, 28, 44, 60`（明体大字配大片素白）。
- **三档行高律**：明体大标题 `1.18–1.28` ｜ 正文舒朗 `1.66` ｜ 题跋与注脚 `1.44`。
- **中英文字距分离律**：中文明体大标题放宽至 `+0.06em–0.08em` 显书卷气；中文正文保持 **`0`**；竖排题跋放宽至 `+0.22em–0.28em`。

```css
/* 直接挂 class，不手敲散装字号与行高 */
.t-hero    { font: 600 60px/1.18 var(--font-display); letter-spacing: 0.08em; }
.t-display { font: 600 44px/1.20 var(--font-display); letter-spacing: 0.06em; }
.t-h1      { font: 600 28px/1.28 var(--font-display); letter-spacing: 0.04em; }
.t-h2      { font: 600 20px/1.36 var(--font-display); }
.t-h3      { font: 600 16px/1.40 var(--font-body); }
.t-body    { font: 400 14px/1.66 var(--font-body); }
.t-caption { font: 400 12px/1.44 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 500 11px/1.30 var(--font-mono); letter-spacing: 0.08em; color: var(--muted-fg); }
```

---

## 3. 构图几何原语与配套影像（决定 70% 风格辨识度）

- **专属画布切法（写死 4 种宋画空间骨架）**：
  1. **低水墨地平线 + 六成计白当黑**：画布下方 25%–30% 沉入三层不规则 SVG 墨晕远山，上方 60%+ 留作纯净宣纸素白，主标题与无框数据直接悬空浮于留白之上；
  2. **非对称孤立竖排题跋 + 朱砂方印压秤**：右上或右下角用 `writing-mode: vertical-rl` 放 6–12 字卷首题跋，紧邻一枚 `32px` 宽实心朱砂竖印（`宋韵 / 卷一`），与左侧主体形成宋画特有的失衡平衡；
  3. **开放式枯笔禅圆（Ensō）或斜向淡墨主轴**：用极大半径、极低透明度的不闭合弧线轻托核心短语或章节序，绝不用规整闭合圆形装饰；
  4. **无框漂浮数据与 L-05 器物留白对开**：数据指标直接无边框、无底色横排浮于留白之上；配器物/茶席/园林实拍时走左右无框切齐。
- **反默认卡片禁令**：**严禁把页面做成“顶部标题 + 下面并排 2–3 个四边封闭方卡片”的网页模板**；一旦画满方盒子，宋韵“计白当黑”的魂立刻死掉。
- **配套影像 / 图形画风**：水墨/水彩留白插画、素净东方器物/茶席/江南园林自然光静物摄影，严禁廉价金色祥云、龙凤花纹与回字纹边框。

---

## 4. 空间模数、材质血统与反直觉微规律

- **4px 空间模数**：所有 `padding / gap / margin` 必须是 `4px` 的整数倍（推荐：页面留白 `48px 76px 36px`，画布留白占比 **≥ 50%**）。
- **材质与层级（写死）**：**零投影、零毛玻璃、零大圆角、零左侧粗彩条**；全页靠字号落差、1px 极细游丝线（`64px` 朱砂短线或水平水岸线）与墨色浓淡分层。
- **反直觉微规律（神似密码）**：
  - **绝不用大红配大金**：九分宣纸松烟墨 + 一分天青釉 + 方寸朱砂印（全页最多 1–2 处）。
  - **竖排只给短题跋，正文严守横排**：保住东方一眼辨识度，同时不牺牲商业阅读效率。
  - **不规则手绘曲线代替规则波浪**：远山轮廓用不对称三次贝塞尔曲线绘制，杜绝机械正弦波。

---

## 5. 动效物理红线与文案语感

- **动效**：温润舒缓，仅动 `opacity / transform`（`240–360ms`，`ease-out` 零弹跳）；`body.export-mode` 零残留。
- **文案语感**：清雅、凝练、有分寸感；严禁堆砌“千年华夏瑰宝、盛世华章、匠心独运”等空洞古风套话，严禁网红大促感叹号。

> *配套视觉预览卡*：[preview.html](preview.html)
