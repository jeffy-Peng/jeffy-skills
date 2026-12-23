---
id: huawei
polarity: light
modes: [ppt, poster, product]
sizes: [11, 12, 14, 16, 20, 24, 26, 40, 56]
coverScale: [1.0, 1.5]
slidePad: "32px 44px 28px"
densityScale: 0.96
chartPreset: engineering
fonts:
  - "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Noto+Sans+SC:wght@400;600;700&display=swap"
---

# Huawei · 华为内部工程胶片风

> **一句话定位**：以纯白画布（70%+）为底、冷灰工程模块（20%）立骨、克制华为红（≤10%）点睛的理性决策胶片——结论先行、编号成体系、用架构与数据说话。  
> **适用场合**：企业经营分析、战略复盘、政企/ICT 解决方案、技术架构与 B2B 高密工作台  
> **避坑提示**：禁用感性生活方式杂志、强促销海报与 16px+ 消费级大圆角。

---

## 1. 构图几何原语（决定 70% 风格辨识度）

- **顶栏 2px 红线 + Action Title 结论横幅**：整页顶部 `2px` 华为红细眉线定锚，结论主标题直给量化判断，下方直接进入结构骨架。
- **分层架构栈（上应用 / 中底座 / 下基础设施）**：用冷灰 `--surface` 与工程蓝 `--chart-1` 满宽横带叠层，仅在关键瓶颈或突破层点亮华为红。
- **左图右表 / `01·02·03` 编号工程矩阵**：左侧数据图或架构拓扑（60%），右侧编号拆解与责任/里程碑表（40%），靠 `1px` 细灰线对齐。
- **反默认禁令**：严禁左侧粗彩条、严禁大面积铺满华为红底、严禁消费级大圆角与连续 3 页纯文字堆砌。

---

## 2. 种子色与统一 9 档排版类（严禁在 `:root` 外写裸色号）

```css
:root {
  /* Tier-1 核心种子色（纯白底 + 冷灰工程块，强投影可读性） */
  --bg: #FFFFFF;             --fg: #1F2329;            /* 深灰主墨，白底 15.8:1 */
  --surface: #F6F7F9;        --surface-fg: #1F2329;
  --muted-fg: #596069;                                 /* 冷灰次级字，白底 6.3:1 / 浅灰底 5.9:1 */
  --accent: #C70A2A;         --accent-fg: #FFFFFF;     /* 华为红，白底 5.9:1 / 6%浅底 5.1:1 */
  --accent-hover: #9E0720;
  --border: color-mix(in srgb, var(--fg) 16%, transparent);

  /* 状态种子色（深褐告警红与华为红拉开明度/色相，并强制配文字/符号标签） */
  --ok: #146C2E;             --warn: #8F4500;          --danger: #7A1220;

  /* 5 色分类色板（工程蓝主导架构，华为红点睛焦点，摆脱红绿灯默认语义） */
  --chart-1: #1D4E89;        --chart-2: #C70A2A;
  --chart-3: #146C2E;        --chart-4: #8F4500;       --chart-5: #596069;

  /* 跨平台字体栈（修复 --font-mono 仅用真等宽字体） */
  --font-display: "HarmonyOS Sans", "HarmonyOS Sans SC", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", "Segoe UI", sans-serif;
  --font-body: "HarmonyOS Sans", "HarmonyOS Sans SC", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", "SF Mono", Consolas, Menlo, monospace;

  /* 4px 模数与硬朗工程形体 */
  --unit: 4px;
  --radius-sm: 4px;          --radius-md: 8px;         --radius-pill: 9999px;
  --line-thin: 1px;          --line-strong: 2px;
  --dur-fast: 150ms;         --dur-base: 240ms;
  --ease-out: cubic-bezier(0.2, 0, 0, 1);
  --expressive: none;
}
```

```css
/* 统一 9 档排版类 */
.t-hero    { font: 700 56px/1.14 var(--font-display); letter-spacing: -0.02em; }
.t-display { font: 700 40px/1.16 var(--font-display); letter-spacing: -0.02em; }
.t-h1      { font: 700 26px/1.22 var(--font-display); }
.t-h2      { font: 700 20px/1.30 var(--font-display); }
.t-h3      { font: 600 16px/1.35 var(--font-display); }
.t-body    { font: 400 14px/1.46 var(--font-body); }
.t-body-sm { font: 400 14px/1.40 var(--font-body); }
.t-caption { font: 400 12px/1.38 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 600 11px/1.30 var(--font-mono); letter-spacing: 0.05em; color: var(--muted-fg); }
```

- **派生律**：淡红锚底严格控在 `5%–6%`（`color-mix(in srgb, var(--accent) 6%, var(--bg))`）；品牌红 `--accent` 专用于编号/顶栏线/主角焦点，负面风险用深褐红 `--danger` 并配显式负号或“风险/偏差”标签。

---

## 3. 材质、反直觉微规律与语感

- **4px 空间模数**：页面留白 `32px 44px 28px`，工程块内边距 `16px–20px`，间隙 `16px`；零阴影、零渐变、零玻璃。
- **反直觉微规律**：深灰 `#1F2329` 主墨防投影刺眼；硬朗微圆角 `4px/8px`；工程蓝托底技术底座、华为红只定焦结论（7:2:1 铁律）；用 `01/02/03` 编号建秩序。
- **动效与语感**：干脆短促（`150–240ms`）；结论先行、量化 ROI、明确责任与节奏，禁用抒情口号与“全面赋能 / 深度抓手”。
