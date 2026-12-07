# Huawei · 华为内部工程胶片风

> **一句话定位**：以纯白画布（70%+）为底、冷灰工程模块（20%）立骨、克制华为红（≤10%）点睛的理性决策胶片——结论先行、编号成体系、用架构与数据说话。  
> **适用场合**：企业经营分析、战略复盘、政企/ICT 解决方案、技术架构与项目交付汇报 PPT  
> **禁用场合**：强促销打折海报、感性生活方式杂志、花哨霓虹/3D 炫技展示  
> **字体来源**：`hybrid`（本机已装优先命中 `HarmonyOS Sans / SC`，未安装时零配置自动加载 `Noto Sans SC` Webfont，离线无感回落系统字体）  
> **风格旋钮（1–10）**：版式变化度 `5` ｜ 动效克制度 `2` ｜ 信息密度 `6`

---

## 1. 种子色与数学派生律（严禁在 `:root` 之外写任何裸色号）

```css
:root {
  /* 种子表面与文字（纯白底 + 冷灰工程块，强投影可读性） */
  --bg: #FFFFFF;             --fg: #1F2329;
  --surface: #F6F7F9;        --surface-fg: #1F2329;
  --muted-fg: #5C626B;
  --accent: #CF0A2C;         --accent-fg: #FFFFFF;     /* 官方华为红，白底 5.63:1 */
  --accent-hover: #A80723;
  --border: color-mix(in srgb, var(--fg) 12%, transparent);

  /* 务实工程质感，全面禁渐变、禁玻璃与厚重阴影 */
  --expressive: none;

  /* 状态种子色（均保证白底、冷灰底及 6%–10% 浅派生底对比度 ≥4.5:1；深告警红与品牌红区分层级） */
  --ok: #146C2E;             --warn: #9A4300;          --danger: #9E001C;

  /* 分类种子色板（多类别严格按序取用：华为红主导，工程蓝托底架构，灰阶退居对照） */
  --chart-1: #CF0A2C;        --chart-2: #1D4E89;
  --chart-3: #146C2E;        --chart-4: #9A4300;       --chart-5: #5C626B;

  /* 跨平台字体栈（原版优先：HarmonyOS Sans + HarmonyOS Sans SC，未安装时回落 Noto Sans SC） */
  --font-display: "HarmonyOS Sans", "HarmonyOS Sans SC", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", "Segoe UI", Arial, sans-serif;
  --font-body: "HarmonyOS Sans", "HarmonyOS Sans SC", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", "Segoe UI", Arial, sans-serif;
  --font-mono: "HarmonyOS Sans", "SF Mono", Consolas, Arial, monospace;

  /* 4px 基准模数与硬朗工程形体（拒绝消费级大圆角） */
  --unit: 4px;
  --radius-sm: 4px;          --radius-md: 8px;         --radius-pill: 9999px;
  --line-thin: 1px;          --line-strong: 2px;       /* 2px 顶部/表头细强调线 */
  --dur-fast: 150ms;         --dur-base: 240ms;
  --ease-out: cubic-bezier(0.2, 0, 0, 1);              /* 干脆利落，零多余回弹 */
}
```

- **跨平台零安装 Webfont 引入（推荐放 `<head>`，联网生效、离线自动回落）**：
```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;600;700&display=swap" />
```
- **派生律（永不穷举灰阶或色阶）**：多档中性灰阶由 `color-mix(in srgb, var(--fg) <比例>, var(--bg))` 派生（如 `65% / 38% / 20% / 8%`）；模块淡红锚底严格控制在 `5%–6%`（`color-mix(in srgb, var(--accent) 6%, var(--bg))`，确保 `--accent` 文字对比度 ≥5.0:1），热力图高浓色块使用白字反白。
- **品牌红与告警红防冲突律**：`--accent`（`#CF0A2C`）专用于**模块编号、页面顶栏细红线、核心指标与主角焦点**；表达业务风险/负面指标时使用深告警红 `--danger`（`#9E001C`）并强制配显式负号或“风险/偏差”文字标签，绝不靠单色猜测语义。

---

## 2. 无断档字阶、中英文字距与可直接挂用的排版类

- **允许字号白名单（px）**：`11, 12, 14, 16, 20, 26, 40, 56`（适配 16:9 投影与高信息密度经营胶片；封面大字可按 `1.2x–1.5x` 放大）。
- **三档行高律**：结论主标题紧 `1.15–1.24` ｜ 正文与要点 `1.45` ｜ 表格与图表紧凑标签 `1.30–1.38`。
- **中英文字距分离律**：中文正文与常规标题字距保持 **`0`**；负字距仅用于英文、等宽数字及 `40px+` 英雄指标。

```css
/* 直接挂 class，不手敲散装字号与行高 */
.t-hero    { font: 700 56px/1.14 var(--font-display); letter-spacing: -0.02em; }
.t-display { font: 700 40px/1.16 var(--font-display); letter-spacing: -0.02em; }
.t-h1      { font: 700 26px/1.22 var(--font-display); }
.t-h2      { font: 700 20px/1.30 var(--font-display); }
.t-h3      { font: 600 16px/1.35 var(--font-display); }
.t-body    { font: 400 14px/1.45 var(--font-body); }
.t-caption { font: 400 12px/1.38 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 600 11px/1.30 var(--font-mono); letter-spacing: 0.05em; color: var(--muted-fg); }
```

---

## 3. 空间模数、材质血统与焦点克制

- **4px 空间模数**：所有 `padding / gap / margin` 必须是 `4px` 的整数倍（推荐：页面留白 `32px 44px`、工程模块内边距 `16px–20px`、模块间隙 `16px`、编号与标题间距 `8px`）。
- **材质与层级（写死）**：**零阴影、零渐变、零玻璃特效、零左侧粗彩条**；以纯白画布（`--bg`）托起冷灰结构块（`--surface`），配统一 `1px solid var(--border)` 细线边界与硬朗微圆角（`4px / 8px`）；仅在整页顶部用一条极细华为红眉线定锚。
- **招牌构图**：**顶部 Action Title 结论横幅 + `01 / 02 / 03` 编号工程模块 / 分层能力架构栈 / 细线决策矩阵**——让听众先看结构骨架，再扫量化证据。
- **视觉克制（7:2:1 铁律）**：白/浅灰占 ≥70%、深灰正文占 ~20%、华为红强调严格控制在 **≤10%**（严禁大面积铺红底或把整段正文染红）；正文与标签对比度统一 **≥ 4.5:1**。
- **图表血统**：数据为王、去装饰化（去 3D、去冗余网格）；单焦点数据用 `var(--accent)` + 中性灰阶；架构/技术拓扑多用 `--chart-2`（工程蓝）与浅灰分层表达技术底座，仅用 `--accent` 点出核心差异或瓶颈；状态色 `--ok / --danger` 严格按**业务利弊**映射；SVG 内可见配色与字体一律使用 `var(--...)`（仅 `<mask>` 内显隐黑白值豁免）。
- **反直觉微规律（神似密码）**：
  - **深灰主墨而非纯黑**：大面积正文用 `#1F2329` / `#5C626B` 灰阶分层，比纯黑 `#000000` 在投影幕布上更耐看、不刺眼。
  - **硬朗微圆角（`4px / 8px`）**：刻意拒绝 16px+ 消费电子大圆角，用克制直角感建立 B2B 工程可信度。
  - **红蓝严格分权**：华为红 `#CF0A2C` 只定焦结论与编号，工程蓝 `#1D4E89` 托底技术架构，绝不红蓝平分秋色。
  - **编号即骨架**：用 `01 / 02 / 03` 与等宽细边框建立秩序，绝不靠左侧粗彩条或花哨图标撑场。

---

## 4. 动效物理红线

- 极简克制：仅动 `transform / opacity`；干脆短促（`150–240ms`，`var(--ease-out)`，无弹跳）；静态 PPT 优先直出终态，`body.export-mode` / 导出态零动画残留。

---

## 5. 文案语感（Voice）与禁忌

- **句式与节奏**：**结论先行、编号成体系、一页一判断**；主标题必须给出明确业务结论或决策动作（Action Title），不写“市场情况介绍”这类空泛名词。
- **用词倾向**：务实、硬核、可验证——紧扣“业务痛点 → 架构/方案机制 → 量化 ROI → 责任与节奏”，善用具体指标、对比基期与里程碑日期。
- **禁忌腔调**：严禁消费电子式抒情口号（如“致敬非凡、重新定义”），严禁空洞套话（如“全面赋能、深度抓手、打造生态闭环”）。
- **正反短例**：*不好*：“全面赋能企业数智化转型，打造领先云底座” → *好*：“01 架构升级：核心交易迁移至双活底座，RPO 降至 0、运维成本降 32%。”
- **视觉禁忌**：严禁任何卡片/提示框/标题左侧粗彩条（`border-left` 强调条）、严禁大面积铺满华为红背景、严禁无意义的装饰插画与 3D 小人、严禁消费级大圆角（≥16px）削弱工程严谨感、严禁连续 3 页以上纯文字堆砌而无架构图/矩阵/数据图。

> *配套视觉预览卡*：[preview.html](preview.html)
