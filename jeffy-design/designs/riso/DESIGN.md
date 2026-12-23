---
id: riso
polarity: dark
modes: [ppt, poster, landing]
sizes: [11, 12, 14, 16, 20, 24, 28, 44, 64]
coverScale: [1.0, 1.6]
slidePad: "36px 56px 32px"
densityScale: 1.00
chartPreset: riso-halftone
fonts:
  - "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@600&family=Noto+Sans+SC:wght@400;700;900&family=Space+Grotesk:wght@700&display=swap"
---

# Riso · 满版复古招贴与高张力创意风

> **一句话定位**：致敬 1960s 复古印刷招贴与 Risograph（孔版印刷），以**满版深钴蓝天幕（`#13294B`）**、**复古陶橘太阳圆盘（`#B23A18`）**、**暖芥末黄地平线色带（`#E6B325`）**与粗黑硬线构建线下海报级第一眼张力。  
> **适用场合**：新消费品牌提案、市场营销/整合传播比稿、线下快闪/音乐节/联名策划、社交传播海报与活动落地页  
> **避坑提示**：不推荐用于严肃董事会财报或 B 端后台工作台；严格区分奶油卡纸 `--surface` 与芥末黄色带 `--band-accent`。

---

## 1. 构图几何原语（决定 70% 风格辨识度）

- **巨型太阳圆盘 / 拱门 + 微错位虚线环**：直径 `500px+` 陶橘圆盘从一侧出血升起，叠加半色调圆点与偏置 `8–12px` 虚线套印环（正文文字严格避让圆盘边缘缓冲带，或落在奶油白圆章内）。
- **满版地平线色带切分天地**：用 100% 通栏暖芥末黄 `--band-accent`（顶部 `3px solid var(--ink)` + 内部 `2px` 竖线分栏，文字强制用 `--ink` 油墨黑，**严禁在色带上放 `--muted-fg` 浅字**）替代漂浮小卡片。
- **圆形邮戳（Rosette Stamp）与明暗交替**：`160px–190px` 奶油白圆章配 `3px` 黑框压在色块边缘；整册在“深钴蓝天幕页 ↔ 奶油厚卡纸 `--surface` 页”间交替。
- **反默认禁令**：严禁退回通用 SaaS 灰卡片网格，严禁模糊软阴影与柔光渐变。

---

## 2. 种子色与统一 9 档排版类（严禁在 `:root` 外写裸色号）

```css
:root {
  /* Tier-1 核心种子色（严守 3+1 孔版油墨灵魂 + 全线 WCAG ≥4.5:1） */
  --bg: #13294B;             --fg: #FAF2E1;            /* 奶油白墨，深蓝天幕底 13.0:1 */
  --surface: #FAF2E1;        --surface-fg: #141412;    /* 奶油厚卡纸，油墨黑字 16.5:1 */
  --band-accent: #E6B325;    --band-fg: #141412;       /* 暖芥末黄满版色带，油墨黑字 9.5:1 */
  --muted-fg: #D4CBB8;                                 /* 浅暖米次级字（仅用于 --bg 深蓝底，9.0:1） */
  --accent: #F07B4E;         --accent-fg: #141412;     /* 深蓝底高亮陶橘油墨（5.5:1 on #13294B） */
  --accent-fill: #B23A18;    --accent-solid-fg: #FAF2E1;/* 实心复古陶橘圆盘/色块（奶油字 5.4:1） */
  --accent-hover: #D4582C;
  --ink: #141412;                                      /* 印刷油墨黑 */
  --border: color-mix(in srgb, var(--ink) 92%, transparent);
  --expressive: 4px 4px 0 var(--ink);

  /* 状态种子色（深钴蓝底全线 ≥4.5:1） */
  --ok: #4FD19B;             --warn: #E6B325;          --danger: #FF785A;

  /* 3+1 孔版图表色板（全线 ≥4.5:1 on 深蓝底；第 4-8 分类由孔版半色调网点/斜纹 SVG <pattern> 区分） */
  --chart-1: #F07B4E;        --chart-2: #E6B325;
  --chart-3: #FAF2E1;        --chart-4: #7DB8FF;       --chart-5: #4FD19B;

  /* 跨平台字体栈 */
  --font-display: "Space Grotesk", "Inter", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-body: "Inter", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-mono: "JetBrains Mono", "SF Mono", Consolas, Menlo, monospace;

  /* 4px 模数与粗黑印刷边框 */
  --unit: 4px;
  --radius-sm: 4px;          --radius-md: 8px;         --radius-pill: 9999px;
  --line-thin: 2px;          --line-strong: 3px;
  --dur-fast: 140ms;         --dur-base: 220ms;
  --ease-out: cubic-bezier(0.2, 0, 0, 1);
}
```

```css
/* 统一 9 档排版类 */
.t-hero    { font: 700 64px/1.06 var(--font-display); letter-spacing: -0.02em; }
.t-display { font: 700 44px/1.08 var(--font-display); letter-spacing: -0.02em; }
.t-h1      { font: 700 28px/1.16 var(--font-display); }
.t-h2      { font: 700 20px/1.24 var(--font-display); }
.t-h3      { font: 700 16px/1.32 var(--font-body); }
.t-body    { font: 400 14px/1.50 var(--font-body); }
.t-body-sm { font: 400 14px/1.40 var(--font-body); }
.t-caption { font: 400 12px/1.36 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 600 11px/1.24 var(--font-mono); letter-spacing: 0.08em; color: var(--muted-fg); }
```

- **派生律**：放射扇面用 `color-mix(in srgb, var(--fg) 6%, transparent)`；半色调网点用 `color-mix(in srgb, var(--fg) 14%, transparent)`；在奶油底 `--surface` 或芥末黄 `--band-accent` 上，`.t-caption` / `.t-mono` 显式改用 `color: var(--ink)`。

---

## 3. 材质、反直觉微规律与语感

- **4px 空间模数**：页边距 `36px 56px 32px`，通栏色带内边距 `20px 28px`；零模糊软阴影、零毛玻璃、零左侧粗彩条。
- **反直觉微规律**：严守 3+1 孔版油墨（深钴蓝 + 复古陶橘 + 暖芥末黄 + 奶油白/油墨黑），多系列靠网点/斜纹而非彩虹杂色；芥末黄上绝不写白字；主圆盘外偏置 `8–12px` 虚线环是灵魂。
- **动效与语感**：利落干脆（`140–220ms`）；短促有记忆点像街头招贴主标语，严禁官话黑话。
