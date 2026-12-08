# Linear · 暗色精密科技风

> **一句话定位**：以极深石墨黑（`#0B0C0E`）为幕、深炭面板（`#141518`）配 `1px` 发丝暗线立骨、冷白主墨与克制薰衣草紫蓝（`#828FFF`）点睛的软件工艺暗色体系。  
> **适用场合**：开发者工具与 SaaS 产品原型、技术架构/工程效能汇报 PPT、硬核科技发布会与暗色数据看板  
> **禁用场合**：打印留档型传统政企公文、明亮生活消费海报、高饱和赛博霓虹风  
> **字体来源**：`hybrid`（原版名排首位，跨平台零安装自动加载 `Inter + JetBrains Mono + Noto Sans SC` Webfont，离线无感回落系统字体）  
> **风格旋钮（1–10）**：版式变化度 `5` ｜ 动效克制度 `3` ｜ 信息密度 `5`

---

## 1. 种子色与数学派生律（严禁在 `:root` 之外写任何裸色号）

```css
:root {
  /* 种子表面与文字（极深石墨黑 + 深炭面板 + 冷白主墨，纯暗色单模式） */
  --bg: #0B0C0E;             --fg: #F7F8F8;            /* 冷白主墨，暗底 18.2:1 */
  --surface: #141518;        --surface-fg: #F7F8F8;    /* 深炭精密面板 */
  --muted-fg: #9BA1AA;                                 /* 冷银灰次级字，暗底 7.5:1 / 面板底 7.1:1 */
  --accent: #828FFF;         --accent-fg: #0B0C0E;     /* Linear 薰衣草紫蓝（暗底文字/图形 6.9:1） */
  --accent-solid: #5E6AD2;   --accent-solid-fg: #FFFFFF;/* 实心主按钮底（白字 4.6:1） */
  --border: color-mix(in srgb, var(--fg) 11%, transparent);

  /* 精密软件工艺质感，禁赛博霓虹发光与廉价大面积渐变 */
  --expressive: none;

  /* 状态种子色（专为暗底校准高对比度 ≥5.5:1） */
  --ok: #3DD68C;             --warn: #F5A623;          --danger: #FF6B72;

  /* 分类种子色板（薰衣草紫蓝主导，冷青/翡翠/琥珀/银灰按序取用） */
  --chart-1: #828FFF;        --chart-2: #38BDF8;
  --chart-3: #3DD68C;        --chart-4: #F5A623;       --chart-5: #9BA1AA;

  /* 跨平台字体栈（原版优先：Linear Display/Inter + SF Pro SC/Noto Sans SC 高质量回落） */
  --font-display: "Linear Display", "Inter", "SF Pro Display", "SF Pro SC", "PingFang SC", "Segoe UI Variable Display", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-body: "Inter", "SF Pro Text", "SF Pro SC", "PingFang SC", "Segoe UI Variable Text", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-mono: "SF Mono", "JetBrains Mono", Consolas, monospace;

  /* 4px 基准模数与克制精密圆角 */
  --unit: 4px;
  --radius-sm: 6px;          --radius-md: 10px;        --radius-pill: 9999px;
  --line-thin: 1px;          --line-strong: 2px;
  --dur-fast: 150ms;         --dur-base: 240ms;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
}
```

- **跨平台零安装 Webfont 引入（推荐放 `<head>`，联网生效、离线自动回落）**：
```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Noto+Sans+SC:wght@400;500;600;700&display=swap" />
```
- **派生律（永不穷举灰阶或色阶）**：多档暗灰表面与灰阶由 `color-mix(in srgb, var(--fg) <比例>, var(--bg))` 派生（如 `4% / 8% / 16% / 35%`）；淡紫蓝高亮底或热力色阶由 `color-mix(in srgb, var(--accent) <比例>, var(--surface))` 派生（如 `10% / 22% / 45% / 80% / 100%`）。
- **暗底按钮对比律**：暗底上的高亮文字、折线与焦点数值用 `--accent`（`#828FFF`）；实心主按钮若配白字，底色用 `--accent-solid`（`#5E6AD2`）配 `--accent-solid-fg`（`#FFFFFF`），确保正反对比度全线 ≥4.5:1。

---

## 2. 无断档字阶、中英文字距与可直接挂用的排版类

- **允许字号白名单（px）**：`11, 12, 14, 16, 20, 28, 44, 60`（精密工程界面与暗色汇报；封面主字可按 `1.2x–1.4x` 放大）。
- **三档行高律**：大标题紧 `1.06–1.20` ｜ 正文清晰 `1.46` ｜ 紧凑技术指标与表格 `1.30–1.38`。
- **中英文字距分离律**：中文正文与常规标题字距保持 **`0`**；英文与数字大标题用 `-0.025em` 负字距强化精密紧凑感。

```css
/* 直接挂 class，不手敲散装字号与行高 */
.t-hero    { font: 600 60px/1.06 var(--font-display); letter-spacing: -0.03em; }
.t-display { font: 600 44px/1.10 var(--font-display); letter-spacing: -0.025em; }
.t-h1      { font: 600 28px/1.20 var(--font-display); letter-spacing: -0.015em; }
.t-h2      { font: 600 20px/1.30 var(--font-display); }
.t-h3      { font: 600 16px/1.35 var(--font-display); }
.t-body    { font: 400 14px/1.46 var(--font-body); }
.t-caption { font: 400 12px/1.38 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 500 11px/1.30 var(--font-mono); letter-spacing: 0.05em; color: var(--muted-fg); }
```

---

## 3. 空间模数、材质血统与焦点克制

- **4px 空间模数**：所有 `padding / gap / margin` 必须是 `4px` 的整数倍（推荐：页面留白 `32px 44px`、面板内边距 `18px–20px`、栅格间隙 `16px`）。
- **材质与层级（写死）**：**零霓虹发光、零厚重投影、零左侧粗彩条**；严格靠极深石墨底（`#0B0C0E`）→ 深炭面板（`#141518`）→ 微升表层（`color-mix` 派生）+ `1px` 发丝暗线建立精密机械感。
- **构图几何原语（精密暗色控制台骨架）**：
  - **精密分屏工作台**：模仿 Linear / IDE 的非对称左右或上下控制台切分（窄侧边元数据/状态栏 + 宽主视区架构拓扑或实时曲线），用 `1px` 发丝暗线严丝合缝贴合，而非散落漂浮的圆角小卡；
  - **等宽指标带 + 高精度暗色曲线**：顶部一排 `tabular-nums` 等宽性能指标（`P99`、`THROUGHPUT`、`CYCLE`），下方铺满暗底极细网格折线图，仅主角曲线点亮薰衣草紫蓝；
  - **代码 / 机制对照双栏**：左放精简配置/流程图，右放状态演进或 Before/After 量化收益，配快捷键徽章（`⌘K`）；
  - **配套影像画风**：暗色高对比产品界面局部特写、精密等轴测线框架构图，绝不插入大块白底截图破坏暗幕连贯性。
- **视觉克制**：薰衣草紫蓝 `--accent` 全屏占比严格控在 **≤8%**（仅给焦点曲线、选中态边框、品牌锚点与唯一主按钮）；全页文字对比度 **≥ 4.5:1**。
- **图表血统**：暗色极简高精——极浅暗网格线、冷白/紫蓝高亮主角线、等宽数字（`tabular-nums`）直标末端；状态色 `--ok / --danger` 按**业务利弊**映射；SVG 内可见配色与字体一律使用 `var(--...)`（仅 `<mask>` 内显隐黑白值豁免）。
- **反直觉微规律（神似密码）**：
  - **用 3 档微阶深灰（而非发光/阴影）做层级**：`#0B0C0E` → `#141518` → 浅升 4% 面板配 `1px` 发丝线，才能做出 Linear 的静谧精密感，而不是廉价网吧暗黑风。
  - **全篇标题偏 `600` 半粗而非 `800` 超粗**：暗底上过粗的亮白字会产生光晕糊边，600 半粗配负字距才锋利。
  - **高频使用 `11px` 等宽眉标与快捷键徽章**：如 `CYCLE 14`、`P99 LATENCY`、`⌘K`，瞬间建立工程工艺可信度。
  - **严控紫蓝面积**：一旦把卡片背景大面积涂成紫蓝渐变，Linear 的克制高级感会立刻崩塌。

---

## 4. 动效物理红线

- 极速干脆：仅动 `transform / opacity`（`150–240ms`，无弹跳）；交互切态零布局抖动，`body.export-mode` 静态直出。

---

## 5. 文案语感（Voice）与禁忌

- **句式与节奏**：**极简、锋利、工程化**，像给顶级工程师和产品负责人看的发布说明（Changelog）。
- **用词倾向**：直击性能指标、延迟、吞吐、架构演进与具体机制（如 `P99 < 42ms`、`零阻塞切态`），惜字如金。
- **禁忌腔调**：严禁浮夸营销词、严禁冗长铺垫与空洞口号。
- **正反短例**：*不好*：“极致丝滑的次世代智能协同体验” → *好*：“同步引擎重构：冷启动降至 120ms，万级条目筛选零掉帧。”
- **视觉禁忌**：严禁赛博朋克霓虹发光（`box-shadow` 彩色辉光）、严禁大面积紫蓝渐变、严禁暗底上使用未校准的低对比度暗字、严禁左侧粗彩条（`border-left`）。

> *配套视觉预览卡*：[preview.html](preview.html)
