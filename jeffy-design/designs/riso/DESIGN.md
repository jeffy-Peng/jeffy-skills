# Riso · 满版复古招贴与高张力创意风

> **一句话定位**：致敬 1960s 复古印刷招贴与 Risograph（孔版印刷），以**满版深钴蓝天幕（`#13294B`）**、**复古陶橘太阳圆盘（`#B23A18`）**、**满版暖芥末黄地平线色带（`#E6B325`）**与粗黑硬线构建线下海报级第一眼张力，彻底告别性冷淡米黄卡片模板。  
> **适用场合**：新消费品牌提案、市场营销/整合传播比稿、线下快闪/音乐节/联名策划、创意复盘与社交传播海报/PPT  
> **禁用场合**：严肃董事会财报、政府公文、医疗与法律合规文档  
> **字体来源**：`hybrid`（跨平台零安装自动加载 `Space Grotesk + Inter + Noto Sans SC + JetBrains Mono` Webfont，离线无感回落粗黑体）  
> **风格旋钮（1–10）**：版式变化度 `9` ｜ 动效克制度 `4` ｜ 信息密度 `4`

---

## 1. 种子色与数学派生律（严禁在 `:root` 之外写任何裸色号）

```css
:root {
  /* 种子表面与文字（满版深钴蓝天幕 + 暖芥末黄地平线 + 奶油白主墨） */
  --bg: #13294B;             --fg: #FAF2E1;            /* 奶油白墨，深蓝天幕底 12.6:1 */
  --surface: #E6B325;        --surface-fg: #141412;    /* 暖芥末黄满版色带，配油墨黑字 10.2:1 */
  --muted-fg: #D4CBB8;                                 /* 浅暖米次级字，深蓝底 9.4:1 */
  --accent: #B23A18;         --accent-fg: #FAF2E1;     /* 复古陶橘油墨，白字 5.2:1 / 奶油底 5.6:1 */
  --accent-hover: #912D10;
  --ink: #141412;                                      /* 印刷油墨黑（专用于粗框与浅/黄块文字） */
  --border: color-mix(in srgb, var(--ink) 92%, transparent);

  /* 印刷套色实心硬偏移（非模糊投影，专供重点徽章或色块使用） */
  --expressive: 4px 4px 0 var(--ink);

  /* 状态种子色 */
  --ok: #1D7A52;             --warn: #E6B325;          --danger: #B23A18;

  /* 分类种子色板（陶橘 + 芥末黄 + 奶油白 + 浅钴蓝 + 孔雀绿） */
  --chart-1: #B23A18;        --chart-2: #E6B325;
  --chart-3: #FAF2E1;        --chart-4: #5C8FD6;       --chart-5: #2D9D6F;

  /* 跨平台字体栈（几何强张力招贴标题 + 清晰无衬线正文 + 等宽印刷标） */
  --font-display: "Space Grotesk", "Inter", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-body: "Inter", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-mono: "JetBrains Mono", "SF Mono", Consolas, Menlo, monospace;

  /* 4px 基准模数与粗黑印刷边框 */
  --unit: 4px;
  --radius-sm: 4px;          --radius-md: 8px;         --radius-pill: 9999px;
  --line-thin: 2px;          --line-strong: 3px;
  --dur-fast: 140ms;         --dur-base: 220ms;
  --ease-out: cubic-bezier(0.2, 0, 0, 1);
}
```

- **跨平台零安装 Webfont 引入（推荐放 `<head>`，联网生效、离线自动回落）**：
```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@600&family=Noto+Sans+SC:wght@400;700;900&family=Space+Grotesk:wght@700&display=swap" />
```
- **派生律（永不穷举灰阶或色阶）**：放射状轻扇面由 `color-mix(in srgb, var(--fg) 6%, transparent)` 派生；半色调网点由 `color-mix(in srgb, var(--fg) 14%, transparent)` 派生；明暗交替内页可将 `--fg`（奶油厚卡纸）铺底、`--ink` 作字，依然严守 3 色油墨套印律。

---

## 2. 无断档字阶、中英文字距与可直接挂用的排版类

- **允许字号白名单（px）**：`11, 12, 14, 16, 20, 28, 44, 64`（特粗招贴标题 + 高反差大号指标）。
- **三档行高律**：特粗招贴大标题极紧 `1.04–1.10` ｜ 正文利落 `1.50` ｜ 印刷徽章 `1.24`。
- **中英文字距分离律**：大标题微收 `-0.02em` 显紧实招贴感；中文正文保持 **`0`**；胶囊徽章等宽字 `+0.08em`。

```css
/* 直接挂 class，不手敲散装字号与行高 */
.t-hero    { font: 700 64px/1.06 var(--font-display); letter-spacing: -0.02em; }
.t-display { font: 700 44px/1.08 var(--font-display); letter-spacing: -0.02em; }
.t-h1      { font: 700 28px/1.16 var(--font-display); }
.t-h2      { font: 700 20px/1.24 var(--font-display); }
.t-h3      { font: 700 16px/1.32 var(--font-body); }
.t-body    { font: 400 14px/1.50 var(--font-body); }
.t-caption { font: 400 12px/1.36 var(--font-body); }
.t-mono    { font: 600 11px/1.24 var(--font-mono); letter-spacing: 0.08em; }
```

---

## 3. 构图几何原语与配套影像（决定 70% 风格辨识度）

- **专属画布切法（写死 4 种 1960s 招贴骨架）**：
  1. **巨型太阳圆盘 / 拱门 + 放射扇面**：直径 `500px+` 的满饱和陶橘圆盘或拱门从画布一侧出血升起，叠加 SVG 半色调圆点与微错位虚线套印环，切入几何山脊或建筑剪影；
  2. **满版地平线色带切分天地**：用通栏 100% 宽的暖芥末黄地平线色带（顶部 `3px solid var(--ink)` + 内部 `2px` 竖线分栏）替代漂浮圆角小卡片，尾栏直接翻成陶橘行动结论块；
  3. **圆形邮戳 / 玫瑰花章（Rosette Stamp）**：用 `160px–190px` 奶油白圆章配 `3px` 黑框压在焦点色块边缘，突出限时天数、核心倍数或活动期号；
  4. **满版撞色交替节奏**：整套 PPT 在“满版深钴蓝天幕页 ↔ 奶油厚卡纸配大色块页”之间明暗切换，避免单调。
- **反默认卡片禁令**：**严禁退回“米黄背景上画 3 个带黑框的圆角小卡片”的通用 SaaS 网页骨架**；色块必须敢于顶边出血、互相重叠切分画布。
- **配套影像 / 图形画风**：平涂几何插画、半色调网点剪影、双色调（Duotone）高对比实拍人物/产品图，严禁柔光渐变和写实 3D 渲染。

---

## 4. 空间模数、材质血统与反直觉微规律

- **4px 空间模数**：所有 `padding / gap / margin` 必须是 `4px` 的整数倍（推荐：页边距 `36px 56px`，通栏色带内边距 `20px 28px`）。
- **材质与层级（写死）**：**零模糊软阴影、零毛玻璃、零彩色渐变、零左侧粗彩条**；依靠平涂高饱和色块重叠、`2px–3px` 油墨黑硬线、半色调网点与实心套色偏移建立印刷质感。
- **反直觉微规律（神似密码）**：
  - **严守 3 色油墨套印**：深钴蓝 + 复古陶橘 + 暖芥末黄（配奶油白与油墨黑），绝不引入第 4 种高饱和色。
  - **暖芥末黄上绝不写白字**：`--surface`（`#E6B325`）上强制使用油墨黑 `--surface-fg`（`#141412`，对比度 10.2:1）。
  - **微错位虚线环是孔版印刷灵魂**：在主圆盘/主色块外偏置 `8–12px` 描一条细虚线环，一秒带出实体丝网/孔版印刷味。

---

## 5. 动效物理红线与文案语感

- **动效**：利落干脆，仅动 `opacity / transform`（`140–220ms`，无拖泥带水）；`body.export-mode` 零残留。
- **文案语感**：短促、有记忆点、像街头招贴主标语；严禁“全面赋能、深度抓手、闭环生态”等官话黑话。

> *配套视觉预览卡*：[preview.html](preview.html)
