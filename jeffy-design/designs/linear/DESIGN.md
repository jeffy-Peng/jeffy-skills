---
id: linear
polarity: dark
modes: [ppt, poster, product]
sizes: [11, 12, 14, 16, 20, 24, 28, 44, 60]
coverScale: [1.0, 1.4]
slidePad: "32px 44px 28px"
densityScale: 0.98
chartPreset: dark-precision
fonts:
  - "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Noto+Sans+SC:wght@400;500;600;700&display=swap"
---

# Linear · 暗色精密科技风

> **一句话定位**：以极深石墨黑（`#0B0C0E`）为幕、深炭面板（`#141518`）配 `1px` 发丝暗线立骨、冷白主墨与克制薰衣草紫蓝（`#828FFF`）点睛的软件工艺暗色体系。  
> **适用场合**：开发者工具与 SaaS 产品原型、技术架构/工程效能汇报 PPT、硬核科技发布会与暗色数据看板  
> **避坑提示**：严守纯暗色单模式（不强转浅色打印，需纸质打印留档请在停点改选 `mckinsey` / `apple`）；外部白底/黑字 Logo 须包入 `.logo-plate` 或单色反白处理。

---

## 1. 构图几何原语（决定 70% 风格辨识度）

- **精密分屏工作台**：模仿 IDE 的非对称左右/上下控制台切分（窄侧边元数据/状态栏 + 宽主视区架构拓扑或实时曲线），用 `1px` 发丝暗线严丝合缝贴合。
- **等宽指标带 + 高精度暗色曲线**：顶部一排 `tabular-nums` 等宽性能指标（`P99`、`THROUGHPUT`、`CYCLE`），下方铺满暗底极细网格折线图，仅主角曲线点亮薰衣草紫蓝。
- **代码 / 机制对照双栏**：左放精简配置/流程图，右放状态演进或 Before/After 量化收益，配快捷键徽章（`⌘K`）。
- **反默认禁令**：严禁赛博霓虹发光（彩色 `box-shadow`）、严禁大面积紫蓝渐变、严禁直接贴大块白底截图。

---

## 2. 种子色与统一 9 档排版类（严禁在 `:root` 外写裸色号）

```css
:root {
  /* Tier-1 核心种子色（纯暗色单模式；--border 提至 18% 保投影仪可见度 ≥1.6:1） */
  --bg: #0B0C0E;             --fg: #F7F8F8;            /* 冷白主墨，暗底 18.2:1 */
  --surface: #141518;        --surface-fg: #F7F8F8;    /* 深炭精密面板 */
  --muted-fg: #9BA1AA;                                 /* 冷银灰次级字，暗底 7.5:1 / 面板底 7.1:1 */
  --accent: #828FFF;         --accent-fg: #0B0C0E;     /* 暗底文字/图形高亮 6.9:1 */
  --accent-fill: #5E6AD2;    --accent-solid: #5E6AD2;  /* 实心白字按钮底（白字 4.6:1） */
  --accent-solid-fg: #FFFFFF;
  --accent-hover: #9AA5FF;
  --border: color-mix(in srgb, var(--fg) 18%, transparent);

  /* 状态种子色（暗底全线 ≥5.5:1） */
  --ok: #3DD68C;             --warn: #F5A623;          --danger: #FF6B72;

  /* 5 色分类色板 */
  --chart-1: #828FFF;        --chart-2: #38BDF8;
  --chart-3: #3DD68C;        --chart-4: #F5A623;       --chart-5: #9BA1AA;

  /* 跨平台字体栈 */
  --font-display: "Linear Display", "Inter", "SF Pro Display", "SF Pro SC", "PingFang SC", "Segoe UI Variable Display", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-body: "Inter", "SF Pro Text", "SF Pro SC", "PingFang SC", "Segoe UI Variable Text", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-mono: "JetBrains Mono", "SF Mono", Consolas, Menlo, monospace;

  /* 4px 模数与精密圆角 */
  --unit: 4px;
  --radius-sm: 6px;          --radius-md: 10px;        --radius-pill: 9999px;
  --line-thin: 1px;          --line-strong: 2px;
  --dur-fast: 150ms;         --dur-base: 240ms;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --expressive: none;
}
```

```css
/* 统一 9 档排版类 + 暗底 Logo 适配容器 */
.t-hero    { font: 600 60px/1.06 var(--font-display); letter-spacing: -0.03em; }
.t-display { font: 600 44px/1.10 var(--font-display); letter-spacing: -0.025em; }
.t-h1      { font: 600 28px/1.20 var(--font-display); letter-spacing: -0.015em; }
.t-h2      { font: 600 20px/1.30 var(--font-display); }
.t-h3      { font: 600 16px/1.35 var(--font-display); }
.t-body    { font: 400 14px/1.46 var(--font-body); }
.t-body-sm { font: 400 14px/1.40 var(--font-body); }
.t-caption { font: 400 12px/1.38 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 500 11px/1.30 var(--font-mono); letter-spacing: 0.05em; color: var(--muted-fg); }
.logo-plate { display: inline-flex; align-items: center; padding: 4px 8px; border-radius: var(--radius-sm); background: color-mix(in srgb, var(--fg) 92%, var(--bg)); }
```

- **派生律**：多档暗灰表面由 `color-mix(in srgb, var(--fg) 4%/8%/16%, var(--bg))` 派生；实心白字主按钮用 `var(--accent-fill)` 配 `var(--accent-solid-fg)`，暗底文字高亮用 `var(--accent)`。

---

## 3. 材质、反直觉微规律与语感

- **4px 空间模数**：页面留白 `32px 44px 28px`，面板内边距 `16px–20px`，栅格间隙 `16px`；严禁非 4px 间距与左侧粗彩条。
- **反直觉微规律**：用 3 档微阶深灰配 `1px` 发丝线建层级；标题偏 `600` 半粗防暗底亮白光晕；高频用 `11px` 等宽眉标与快捷键徽章；紫蓝面积严控 `≤8%`。
- **动效与语感**：极速干脆（`150–240ms`）；像顶级工程团队的 Changelog——直击延迟、吞吐、架构机制，惜字如金。
