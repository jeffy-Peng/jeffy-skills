---
id: mckinsey
polarity: light
modes: [ppt, poster, product]
sizes: [11, 12, 14, 16, 20, 24, 28, 44, 60]
coverScale: [1.0, 1.4]
slidePad: "36px 48px 32px"
densityScale: 0.98
chartPreset: consulting
fonts:
  - "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Noto+Sans+SC:wght@400;600;700&family=Noto+Serif+SC:wght@500;600;700&family=Source+Serif+4:wght@500;600;700&display=swap"
---

# McKinsey · 顶级咨询深蓝纸面风

> **一句话定位**：以纯白纸面与 `0px` 锐利直角构筑绝对权威感，深海蓝定骨架、电光蓝做唯一行动点睛，用金字塔结论与精密图表说服决策层。  
> **适用场合**：战略咨询报告、董事会/投委会汇报 PPT、行业白皮书、复杂经营分析长图与数据工作台  
> **避坑提示**：禁用圆角卡片/胶囊按钮、投影渐变与强促销娱乐风格。

---

## 1. 构图几何原语（决定 70% 风格辨识度）

- **咨询页眉页脚夹心结构**：顶部两行内 Action Title + `2px` 深海蓝通栏横线，底部 `1px` 灰线 + `Source:` 数据来源脚注，中间严守零圆角证据区。
- **Exhibit 编号主图 + 右侧 Key Takeaway 窄栏**：左侧 68% 为带 `Exhibit 1:` 编号的瀑布桥/堆叠柱/四象限精密图表，右侧 32% 用 `1px` 竖线隔出无底色洞察条。
- **经典细线战略矩阵**：深海蓝实心表头 + 水平细灰线 + 推荐列淡蓝底锚定，用直角秩序取代封闭方盒子。
- **反默认禁令**：严禁大圆角、严禁把多个无关柱子全涂电光蓝、严禁左侧粗彩条。

---

## 2. 种子色与统一 9 档排版类（严禁在 `:root` 外写裸色号）

```css
:root {
  /* Tier-1 核心种子色（纯白纸面 + 深海蓝主墨 + 极浅冷灰辅助块） */
  --bg: #FFFFFF;             --fg: #051C2C;            /* 深海蓝，白底 17.3:1 */
  --surface: #F7F7F7;        --surface-fg: #051C2C;
  --muted-fg: #54616B;                                 /* 冷灰次级字，白底 6.3:1 / 浅灰底 5.9:1 */
  --accent: #1B47E5;         --accent-fg: #FFFFFF;     /* 电光蓝微调加深，白底 6.3:1 / 6%浅底 5.6:1 */
  --accent-hover: #1436B8;
  --border: color-mix(in srgb, var(--fg) 16%, transparent);

  /* 状态种子色（白底/浅灰底全线 ≥4.5:1） */
  --ok: #137333;             --warn: #9E4600;          --danger: #B8182A;

  /* 5 色分类色板（全部 ≥4.5:1 且色盲/灰度可分；解绑电光蓝焦点保留在 --chart-4） */
  --chart-1: #051C2C;        --chart-2: #00669E;
  --chart-3: #2E6F5E;        --chart-4: #1B47E5;       --chart-5: #54616B;

  /* 跨平台字体栈（衬线优先；Windows 离线 Cambria 排 Georgia 前防宽度暴涨） */
  --font-display: "Bower", "Source Serif 4", "Cambria", Georgia, "Noto Serif SC", "Source Han Serif SC", "Songti SC", "Microsoft YaHei", serif;
  --font-body: "McKinsey Sans", "Inter", "Segoe UI Variable Text", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-mono: "SF Mono", "JetBrains Mono", Consolas, Menlo, monospace;

  /* 4px 模数与 0px 锐利直角（仅交互 Toggle 开关例外允许 2px/圆角） */
  --unit: 4px;
  --radius-sm: 0px;          --radius-md: 0px;         --radius-pill: 0px;
  --line-thin: 1px;          --line-strong: 2px;
  --dur-fast: 150ms;         --dur-base: 220ms;
  --ease-out: cubic-bezier(0.2, 0, 0, 1);
  --expressive: none;
}
```

```css
/* 统一 9 档排版类 */
.t-hero    { font: 600 60px/1.08 var(--font-display); }
.t-display { font: 600 44px/1.12 var(--font-display); }
.t-h1      { font: 600 28px/1.24 var(--font-display); }
.t-h2      { font: 600 20px/1.30 var(--font-body); }
.t-h3      { font: 600 16px/1.35 var(--font-body); }
.t-body    { font: 400 14px/1.48 var(--font-body); }
.t-body-sm { font: 400 14px/1.40 var(--font-body); }
.t-caption { font: 400 12px/1.40 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 600 11px/1.30 var(--font-mono); letter-spacing: 0.06em; color: var(--muted-fg); }
```

- **派生律**：推荐列淡蓝底控在 `6%`（`color-mix(in srgb, var(--accent) 6%, var(--bg))`）；多系列图表优先用 `--chart-1..3` + `--chart-5`，电光蓝 `--accent` 全页限 `1–2` 处核心焦点。

---

## 3. 材质、反直觉微规律与语感

- **4px 空间模数**：页面留白 `36px 48px 32px`，板块间隙 `20px`，表头下粗线 `2px solid var(--fg)`；全站 `0px` 零圆角、零投影、零渐变。
- **反直觉微规律**：衬线大标题克制用 `600` 而非超粗黑；双蓝严格分权（深海蓝管结构、电光蓝只点焦）；水平细线取代封闭四边盒子。
- **动效与语感**：静默直出（`150–220ms`）；金字塔原理 + MECE 穷尽，交代基期、口径与边界条件，禁用情绪化感叹号与营销吹捧。
