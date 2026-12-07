# <风格名称>

> **一句话定位**：<一句话说明这套风格的视觉气质与核心秩序>  
> **适用场合**：<例如：深度商业汇报、理性科技产品、极简品牌海报>  
> **禁用场合**：<例如：强促销打折海报、儿童卡通风>  
> **字体来源**：`system`（纯离线，推荐默认） / `web`（允许加载在线字体）  
> **风格旋钮（1–10）**：版式变化度 `<1-10>` ｜ 动效克制度 `<1-10>` ｜ 信息密度 `<1-10>`

---

## 1. 种子色与数学派生律（严禁在 `:root` 之外写任何裸色号）

```css
:root {
  /* 种子表面与文字（强制成对使用） */
  --bg: #FFFFFF;             --fg: #141413;
  --surface: #F7F7F5;        --surface-fg: #141413;
  --muted-fg: #5C5C58;
  --accent: #0052D9;         --accent-fg: #FFFFFF;
  --border: color-mix(in srgb, var(--fg) 12%, transparent);

  /* 可选：当期表现色（受第 4 节白名单严格限制，不需要填 none） */
  --expressive: none;

  /* 状态种子色（产品 UI & 涨跌图表共用） */
  --ok: #15803D;             --warn: #B45309;          --danger: #B91C1C;

  /* 分类种子色板（多类别严格按序取用，兼顾色盲区分度） */
  --chart-1: #0052D9;        --chart-2: #2A7B6F;
  --chart-3: #C27803;        --chart-4: #7C5295;       --chart-5: #64748B;

  /* 跨平台字体栈 */
  --font-display: "Noto Serif SC", "Songti SC", "STSong", Georgia, serif;
  --font-body: "PingFang SC", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  /* 4px 基准模数与常用形体 */
  --unit: 4px;
  --radius-sm: 4px;          --radius-md: 8px;         --radius-pill: 9999px;
  --line-thin: 1px;          --line-strong: 2px;
  --dur-fast: 160ms;         --dur-base: 260ms;
  --ease-out: cubic-bezier(0.2, 0.8, 0.2, 1);
}
```

- **派生律（永不穷举中间色，永不写裸色）**：一切灰阶、热力图连续色阶、流带浅底、网格线、悬停态，**一律由种子色通过 `color-mix(in srgb, <种子色> <比例>, var(--bg) | transparent)` 或 `opacity` 阶梯派生**（例如多档灰阶取 `var(--fg)` 的 `55% / 36% / 20% / 10%` 混入 `var(--bg)`；热力图取 `var(--accent)` 的 `12% / 28% / 50% / 75% / 100%`）。

---

## 2. 无断档字阶、中英文字距与可直接挂用的排版类

- **允许字号白名单（px）**：`11, 12, 14, 16, 20, 28, 40, 72`（跨媒介倍率：海报主标题 `1.3x–1.7x`；移动端 `h1` `0.85x`）。
- **三档行高律**：大标题紧 `1.05–1.22` ｜ 正文舒展 `1.45–1.60` ｜ 图表与紧凑标签 `1.30–1.42`。
- **中英文字距分离律**：中文正文与常规标题字距一律保持 **`0`**；负字距（`-0.02em` ~ `-0.04em`）仅用于英文、数字及 `40px+` 超大标题。

```css
/* 直接挂 class，不手敲散装字号与行高 */
.t-hero    { font: 700 72px/1.02 var(--font-display); letter-spacing: -0.04em; }
.t-display { font: 700 40px/1.12 var(--font-display); letter-spacing: -0.02em; }
.t-h1      { font: 700 28px/1.22 var(--font-display); }
.t-h2      { font: 600 20px/1.30 var(--font-body); }
.t-body    { font: 400 16px/1.55 var(--font-body); }
.t-body-sm { font: 400 14px/1.40 var(--font-body); }
.t-caption { font: 400 12px/1.40 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 500 11px/1.30 var(--font-mono); letter-spacing: 0.06em; color: var(--muted-fg); }
```

---

## 3. 空间模数、材质血统与焦点克制

- **4px 空间模数**：所有 `padding / gap / margin` 必须是 `4px` 的整数倍（默认推荐：卡片内边距 `24px`、模块间隙 `16–24px`、标题与正文间距 `8px`、主按钮高 `38px`）。
- **材质与层级（写死）**：<纯平细线 / 明暗色块交替 / 微阴影浮起>。
- **表现色白名单**：<若 `--expressive` 为 `none` 则全面禁渐变与光效；若启用，必须写死仅允许的 1–2 个位置>。
- **招牌构图（可选）**：<例如 Bento Grid 便当盒，无则留空>。
- **视觉克制**：`--accent` 单屏/单页最多 **1–2 处**（面积占比 ≤10%）；正文对比度 **≥ 4.5:1**，图形关键线 **≥ 3:1**。
- **图表血统（不规定具体图种怎么摆，只管统一气质）**：单焦点对比首选 `var(--accent)` + 派生灰阶；多分类严格按 `--chart-1..5` 顺序；状态色 `--ok / --danger` 按指标的**业务利弊**映射并在 `#jeffy-manifest` 中锁定；SVG 内文字与线条同样必须使用 `var(--...)`。
- **反直觉微规律（3–5 条隐形质感密码）**：<写出让该风格“神似而非形似”的关键细节，如特定字重取舍、正文基准字号、唯一允许的材质例外、或非原生平台字体回落补偿>。

---

## 4. 动效物理红线

- 仅动 `transform / opacity`；微交互 `<300ms`；禁 `scale(0)` 起步（最低 `0.95`）；无动效模式或 `body.export-mode` / 静态导出直出终态。

---

## 5. 文案语感（Voice）与禁忌

- **句式与节奏**：<例：短句优先，善用对比与留白，少用长从句>
- **用词倾向**：<例：克制、具体、去形容词堆砌，用事实和动作说话>
- **禁忌腔调**：<例：禁止营销感叹号、禁止堆砌“全面赋能/打造闭环/颠覆性”等空泛热词>
- **正反短例**：*不好*：“全面赋能业务增长新引擎” → *好*：“首单路径从 5 步压到 2 步，次周留存提升 14%”
- **视觉禁忌**：严禁未经白名单的渐变、严禁三等宽默认卡片、严禁把无关元素全涂满 `--accent`。

> *配套人类视图*：每套正式风格独立成目录 `designs/<name>/`，内含 `DESIGN.md`（供模型读取）与视觉预览卡 `preview.html` / `preview.png`（供人验收，模型不读）。
